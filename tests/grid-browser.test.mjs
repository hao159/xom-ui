import test from 'node:test';
import assert from 'node:assert/strict';
const selectFilter=(loc,value)=>loc.evaluate((node,v)=>{const widget=window.jQuery(node).data('kendoDropDownList');if(widget){widget.value(v);widget.trigger('change')}else{node.value=v;node.dispatchEvent(new Event('change',{bubbles:true}))}},value);
const filterSection=async page=>{const b=page.locator('[data-menu-section=filter]');if(await b.count())await b.click()};

import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import chromiumBinary from '@sparticuz/chromium';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const bundle=await build({absWorkingDir:root,stdin:{contents:"import './src/core-widgets.js';import {installGrid,Grid} from './src/grid.js'; installGrid(window.jQuery,window.kendo);window.XomGridClass=Grid;",resolveDir:root},bundle:true,format:'iife',platform:'browser',target:'es2020',write:false,logLevel:'warning'});
const jquery=await readFile(path.join(root,'node_modules/jquery/dist/jquery.min.js'));
const css=await readFile(path.join(root,'src/grid.css'));
const data=Array.from({length:47},(_,i)=>({id:i+1,name:'Order '+String(i+1).padStart(2,'0'),team:i%2?'North':'South',amount:(i+1)*10,active:i%3===0}));
let requests=[],failUpdate=false;
const server=createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname==='/jquery.js'){res.setHeader('Content-Type','text/javascript');res.end(jquery);return}
  if(url.pathname==='/bundle.js'){res.setHeader('Content-Type','text/javascript');res.end(bundle.outputFiles[0].contents);return}
  if(url.pathname==='/grid.css'){res.setHeader('Content-Type','text/css');res.end(css);return}
  if(url.pathname==='/remote'){
    let raw='';for await(const chunk of req)raw+=chunk;requests.push({method:req.method,query:Object.fromEntries(url.searchParams),body:raw});
    res.setHeader('Content-Type','application/json');
    if(req.method==='POST'){
      if(failUpdate){res.writeHead(500);res.end(JSON.stringify({message:'Expected update failure'}));return}
      const parsed=Object.fromEntries(new URLSearchParams(raw));let id=Number(parsed.id);if(!id)id=100;
      res.end(JSON.stringify({data:[{id,name:parsed.name??'Order',amount:Number(parsed.amount??0),team:parsed.team??'North',active:parsed.active==='true'}],total:1}));return;
    }
    let rows=[...data],f=url.searchParams.get('filter[filters][0][value]');if(f!=null)rows=rows.filter(x=>x.name.includes(f));
    let dir=url.searchParams.get('sort[0][dir]');if(dir==='desc')rows.reverse();
    const skip=Number(url.searchParams.get('skip')??0),take=Number(url.searchParams.get('take')??10);
    res.end(JSON.stringify({data:rows.slice(skip,skip+take),total:rows.length}));return;
  }
  if(url.pathname==='/'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/grid.css"><script src="/jquery.js"></script><script src="/bundle.js"></script><div id="fixture"></div>');return}
  res.writeHead(404);res.end()
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:await chromiumBinary.executablePath(),args:[...chromiumBinary.args,'--no-sandbox'],headless:true});
const page=await browser.newPage({viewport:{width:1280,height:900}});page.setDefaultTimeout(5000);
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const nextTick=()=>page.waitForTimeout(80);
const reset=async()=>{await page.goto(base);await page.waitForFunction(()=>Boolean(window.jQuery?.fn?.xomGrid));await page.evaluate(()=>{window.fieldModel={id:'id',fields:{id:{type:'number',editable:false},name:{type:'string',validation:{required:true}},team:{type:'string'},amount:{type:'number',validation:{min:0}},active:{type:'boolean'},date:{type:'date'}}};window.rows=Array.from({length:47},(_,i)=>({id:i+1,name:'Order '+String(i+1).padStart(2,'0'),team:i%2?'North':'South',amount:(i+1)*10,active:i%3===0,date:new Date(2026,11,i%27+1)}));window.makeGrid=(options={})=>{$('#fixture').xomGrid({dataSource:{data:rows,schema:{model:fieldModel},pageSize:10},columns:['id','name','team','amount','active'],pageable:true,...options});return window.grid=$('#fixture').data('xomGrid')}})};
try{
 await test('Grid classic widget contract, local data, sorting, paging and selection',async()=>{
  await reset();const result=await page.evaluate(()=>{const ds=new kendo.data.DataSource({data:rows,pageSize:10,schema:{model:fieldModel}});const g=makeGrid({dataSource:ds,sortable:{mode:'multiple'},selectable:'multiple,row',persistSelection:true,columns:[{field:'id',selectable:true},{field:'name'},{field:'amount'}]});window.events=[];g.bind('dataBound',e=>events.push(e.sender===g));return {same:g.dataSource===ds,alias:$('#fixture').data('kendoGrid')===g,rows:g.items().length,total:ds.total()}});assert.deepEqual(result,{same:true,alias:true,rows:10,total:47});
  await page.locator('th[data-col-key] [data-action=sort]').filter({hasText:'name'}).click();await nextTick();
  await page.locator('th[data-col-key] [data-action=sort]').filter({hasText:'amount'}).click();await nextTick();
  assert.deepEqual(await page.evaluate(()=>grid.dataSource.sort().map(s=>[s.field,s.dir])),[['name','asc'],['amount','asc']]);
  await page.locator('tbody input[data-action=checkRow]').first().check();
  assert.deepEqual(await page.evaluate(()=>grid.selectedKeyNames()),[1]);
  await page.locator('button[data-action=page][data-page="2"]').first().click();await nextTick();
  assert.equal(await page.evaluate(()=>grid.dataItem(0).id),11);
  assert.deepEqual(await page.evaluate(()=>grid.selectedKeyNames()),[1]);
  await page.locator('button[data-action=page][data-page="1"]').first().click();await nextTick();assert.equal(await page.locator('tbody input[data-action=checkRow]').first().isChecked(),true);
  await page.evaluate(()=>grid.clearSelection());assert.deepEqual(await page.evaluate(()=>grid.selectedKeyNames()),[]);
  assert.equal(await page.evaluate(()=>events.every(Boolean)),true);
 });
 await test('Filter row and two conditions in a menu preserve unrelated descriptors',async()=>{
  await reset();await page.evaluate(()=>makeGrid({filterable:{mode:'menu, row'},columns:[{field:'name'},{field:'team'},{field:'amount'}],sortable:true}));
  await page.locator('.xom-grid-filter-row input[aria-label="Filter: team"]').fill('North');
  await page.locator('.xom-grid-filter-row input[aria-label="Filter: team"]').press('Enter');await nextTick();
  assert.equal(await page.evaluate(()=>grid.dataSource.total()),23);
  await page.locator('button[aria-label="Filter: amount"]').click();await filterSection(page);
  await selectFilter(page.locator('.xom-grid-popover select[aria-label="Filter operator"]'),'gt');
  await page.locator('.xom-grid-popover input[aria-label="Filter value"]').fill('100');
  await selectFilter(page.locator('.xom-grid-popover select[aria-label="Second filter operator"]'),'lte');
  await page.locator('.xom-grid-popover input[aria-label="Second filter value"]').fill('200');
  await page.locator('.xom-grid-popover button[type=submit]').click();await nextTick();
  assert.deepEqual(await page.evaluate(()=>Array.from(grid.dataSource.view()).map(m=>m.amount)),[120,140,160,180,200]);
  await page.locator('button[aria-label="Clear amount"]').click();await nextTick();
  assert.equal(await page.evaluate(()=>grid.dataSource.total()),23);
 });
 await test('Groups, aggregate templates, multi-level headings, column API and detail lifecycle',async()=>{
  await reset();await page.evaluate(()=>{window.detailCount=0;makeGrid({pageable:false,dataSource:{data:rows,schema:{model:fieldModel},group:[{field:'team',aggregates:[{field:'amount',aggregate:'sum'}]}],aggregate:[{field:'amount',aggregate:'sum'}]},groupable:true,resizable:true,reorderable:true,columns:[{title:'Order',columns:[{field:'id',width:90,locked:true},{field:'name',width:200}]},{field:'team',width:130},{field:'amount',width:130,footerTemplate:'Total #: sum #',groupFooterTemplate:'Sum #: sum #'}],detailTemplate:'<b>#{unsupported} #: name #</b>',detailInit:e=>{detailCount++}})});
  assert.equal(await page.locator('th[scope=colgroup]').first().textContent(),'Order');
  assert.equal(await page.locator('.xom-grid-group-row').count(),2);assert.equal(await page.locator('.xom-grid-group-footer').count(),2);
  assert.match(await page.locator('.xom-grid-footer-row').textContent(),/11280/);
  await page.locator('.xom-grid-group-row button[data-action=toggleGroup]').first().click();assert.ok(await page.locator('.xom-grid-data-row').count()<47);
  await page.locator('.xom-grid-group-row button[data-action=toggleGroup]').first().click();
  await page.locator('button[data-action=toggleDetail]').first().click();assert.equal(await page.locator('.xom-grid-detail-row').count(),1);
  await page.locator('button[data-action=toggleDetail]').first().click();assert.equal(await page.locator('.xom-grid-detail-row').count(),0);
  await page.evaluate(()=>{grid.resizeColumn('name',260);grid.hideColumn('team');grid.reorderColumn(1,'amount');grid.lockColumn('amount')});
  assert.equal(await page.evaluate(()=>grid.columns.find(c=>c.field==='name').width),260);
  assert.equal(await page.locator('th').filter({hasText:'team'}).count(),0);
  assert.equal(await page.locator('th.xom-grid-locked').count(),3); // detail + id + amount
  await page.evaluate(()=>grid.showColumn('team'));assert.equal(await page.evaluate(()=>grid.columns.find(c=>c.field==='team').hidden),false);
 });
 await test('Inline validation, custom editor widget, batch edit and popup cancel',async()=>{
  await reset();await page.evaluate(()=>{window.edits=0;makeGrid({editable:'inline',dataSource:{data:rows,schema:{model:fieldModel},pageSize:10},columns:['id',{field:'name'},{field:'team',editor(container,opts){$('<input name="team">').appendTo(container).kendoDropDownList({dataSource:['North','South'],value:opts.model.team})}},{field:'amount'},{command:['edit','destroy']}],edit:e=>edits++})});
  await page.locator('button[data-action="command:edit"]').first().click();
  await page.locator('tbody input[name="name"]').fill('');
  await page.locator('button[data-action=editSave]').first().click();assert.equal(await page.locator('.xom-grid-validation').count(),1);
  await page.locator('tbody input[name="name"]').fill('Changed name');
  await page.locator('tbody .k-numerictextbox input:visible').click();
  await page.locator('tbody input[name="amount"]').fill('999');
  await page.evaluate(()=>{const input=$('tbody input[name=team]');input.data('kendoDropDownList').value('North')});
  await page.locator('button[data-action=editSave]').first().click();await nextTick();
  assert.equal(await page.evaluate(()=>grid.dataSource.get(1).name),'Changed name');assert.equal(await page.evaluate(()=>grid.dataSource.get(1).amount),999);assert.equal(await page.evaluate(()=>grid.dataSource.get(1).team),'North');
  await page.evaluate(()=>grid.setOptions({editable:'incell',columns:['id','name','amount'],dataSource:{data:rows,schema:{model:fieldModel},batch:true,pageSize:10}}));
  await page.locator('td[data-field=amount]').first().click();await page.locator('tbody input[name=amount]').fill('123');
  await page.locator('button[data-action=editSave]').click();await nextTick();
  assert.equal(await page.evaluate(()=>grid.dataSource.get(1).amount),123);assert.equal(await page.evaluate(()=>grid.dataSource.hasChanges()),true);
  await page.evaluate(()=>grid.cancelChanges());await nextTick();assert.equal(await page.evaluate(()=>grid.dataSource.get(1).amount),999);
  await page.evaluate(()=>grid.setOptions({editable:'popup',columns:['id','name','amount',{command:'edit'}]}));await page.locator('button[data-action="command:edit"]').first().click();
  assert.equal(await page.locator('.xom-grid-editor-dialog').count(),1);
  await page.locator('.xom-grid-editor-dialog input[name=name]').fill('Cancelled');
  await page.locator('.xom-grid-editor-dialog button[data-action=editCancel]').click();
  assert.equal(await page.evaluate(()=>grid.dataSource.get(1).name),'Changed name');
 });
 await test('Remote page/sort/filter requests retain server semantics and CRUD failure is recoverable',async()=>{
  requests=[];failUpdate=false;await reset();await page.evaluate(()=>makeGrid({dataSource:{transport:{read:{url:'/remote',dataType:'json'},update:{url:'/remote',type:'POST',dataType:'json'}},schema:{data:'data',total:'total',model:fieldModel},serverPaging:true,serverSorting:true,serverFiltering:true,pageSize:10},sortable:true,filterable:{mode:'row'},editable:'inline',columns:['id','name','amount',{command:'edit'}]}));
  await page.waitForFunction(()=>grid.dataSource.total()===47);assert.equal(await page.evaluate(()=>grid.items().length),10);
  await page.locator('button[data-action=page][data-page="2"]').first().click();await page.waitForFunction(()=>grid.dataItem(0).id===11);
  assert.ok(requests.some(r=>r.query.skip==='10'&&r.query.take==='10'));
  await page.locator('th [data-action=sort]').filter({hasText:'id'}).click();await page.waitForFunction(()=>grid.dataSource.sort()[0]?.dir==='asc');
  await page.locator('th [data-action=sort]').filter({hasText:'id'}).click();await page.waitForFunction(()=>grid.dataItem(0)?.id===47);
  await page.locator('input[aria-label="Filter: name"]').fill('02');await page.locator('input[aria-label="Filter: name"]').press('Enter');await page.waitForFunction(()=>grid.dataSource.total()===1);
  assert.equal(await page.evaluate(()=>grid.dataItem(0).id),2);assert.ok(requests.some(r=>r.query['filter[filters][0][value]']==='02'));
  failUpdate=true;await page.locator('button[data-action="command:edit"]').first().click();await page.locator('input[name=name]').fill('Updated');await page.locator('button[data-action=editSave]').first().click();
  await page.waitForFunction(()=>Boolean(grid._error));assert.equal(await page.locator('input[name=name]').count(),1);
  assert.equal(await page.evaluate(()=>grid.dataSource.hasChanges()),true);
  failUpdate=false;await page.locator('button[data-action=editSave]').first().click();await page.waitForFunction(()=>!grid._edit);
  assert.equal(await page.evaluate(()=>grid.dataSource.get(2).name),'Updated');
 });
 await test('Virtual loaded rows, keyboard, sanitization, event cancellation and destroy',async()=>{
  await reset();await page.evaluate(()=>{window.unsafe=0;const r=Array.from({length:3000},(_,i)=>({id:i+1,name:i===0?'<img src=x onerror="unsafe=1"><script>unsafe=1</script>':'Row '+(i+1)}));makeGrid({dataSource:{data:r,schema:{model:fieldModel}},pageable:false,scrollable:{virtual:{rowHeight:36}},height:300,navigatable:true,selectable:'multiple,row',columns:[{field:'id',width:100},{field:'name',template:'<span>#: name #</span>',width:300}]})});
  assert.ok(await page.locator('.xom-grid-data-row').count()<60);assert.match(await page.locator('td[data-field=name]').first().textContent(),/<img/);
  await page.evaluate(()=>{grid.contentNode.scrollTop=36000});await page.waitForFunction(()=>grid.dataItem(0).id>900);
  assert.ok(await page.locator('.xom-grid-data-row').count()<60);
  await page.locator('td[data-field=id]').first().click();await page.keyboard.press('ArrowRight');await page.keyboard.press(' ');
  assert.equal(await page.evaluate(()=>grid.select().length),1);assert.equal(await page.evaluate(()=>window.unsafe),0);
  await page.evaluate(()=>{grid.destroy();$('#fixture').xomGrid({dataSource:{data:rows},columns:[{field:'name',template:()=>'<img onerror="unsafe=1" src="bad"><script>unsafe=1</script>'}]});window.grid=$('#fixture').data('xomGrid')});
  assert.equal(await page.locator('td img[onerror]').count(),0);assert.equal(await page.locator('td script').count(),0);assert.equal(await page.evaluate(()=>unsafe),0);
  await page.evaluate(()=>{grid.destroy();window.events=[];const ds=new kendo.data.DataSource({data:rows});makeGrid({dataSource:ds,columns:['name'],sortable:true,sort:e=>{events.push(e.sender===grid);e.preventDefault()}})});
  await page.locator('th [data-action=sort]').click();assert.equal(await page.evaluate(()=>(grid.dataSource.sort()??[]).length),0);
  assert.deepEqual(await page.evaluate(()=>events),[true]);await page.evaluate(()=>{const ds=grid.dataSource;grid.destroy();ds.add({id:99,name:'test'});});
  assert.equal(await page.locator('.xom-grid').count(),0);assert.equal(await page.evaluate(()=>$('#fixture').data('xomGrid')),undefined);
 });
 await test('Multi-checkbox values, row operators and state roundtrip',async()=>{
  await reset();await page.evaluate(()=>makeGrid({columns:[{title:'Info',columns:[{field:'id'},{field:'team',filterable:{multi:true,search:true}}]},{field:'name'},{field:'amount',filterable:{cell:{operator:'gte',showOperators:true}}}],toolbar:['search'],search:{fields:['name','team'],delay:0},filterable:{mode:'menu, row'},sortable:true}));
  await page.locator('button[aria-label="Filter: team"]').click();await filterSection(page);assert.equal(await page.locator('.xom-grid-multi-values input').count(),2);
  await page.locator('.xom-grid-multi-option').filter({hasText:'South'}).locator('input').uncheck();
  await page.locator('.xom-grid-multi-filter button[type=submit]').click();
  assert.equal(await page.evaluate(()=>grid.dataSource.total()),23);
  await page.locator('button[aria-label="Filter: team"]').click();await filterSection(page);
  assert.equal(await page.locator('.xom-grid-multi-option').filter({hasText:'North'}).locator('input').isChecked(),true);
  assert.equal(await page.locator('.xom-grid-multi-option').filter({hasText:'South'}).locator('input').isChecked(),false);
  await page.locator('input[aria-label="Find values…"]').fill('south');assert.equal(await page.locator('.xom-grid-multi-values input').count(),1);
  await page.locator('.xom-grid-multi-values input').check();
  await page.locator('.xom-grid-multi-filter button[type=submit]').click();
  assert.equal(await page.evaluate(()=>grid.dataSource.total()),47);
  await page.locator('input[aria-label="Filter: amount"]').fill('400');await page.locator('input[aria-label="Filter: amount"]').press('Enter');
  assert.equal(await page.evaluate(()=>grid.dataSource.total()),8);
  await selectFilter(page.locator('select[aria-label="Operator: amount"]'),'lte');
  assert.equal(await page.evaluate(()=>grid.dataSource.total()),40);
  await page.locator('[data-role=grid-search]').fill('Order 1');await page.waitForFunction(()=>grid.dataSource.total()===10);
  await page.evaluate(()=>{grid.dataSource.sort({field:'id',dir:'desc'});grid.setOptions(grid.getOptions())});
  assert.equal(await page.locator('thead .xom-grid-multi-header').count(),2);
  assert.equal(await page.evaluate(()=>grid.dataSource.total()),10);
  assert.equal(await page.locator('[data-role=grid-search]').inputValue(),'Order 1');
  await page.locator('[data-role=grid-search]').fill('');await page.waitForFunction(()=>grid.dataSource.total()===40);
  assert.equal(await page.evaluate(()=>grid.dataSource.sort()[0].dir),'desc');
 });
 await test('CSV selected rows, API convenience methods and incell default',async()=>{
  await reset();await page.evaluate(()=>makeGrid({columns:['id','name','amount'],selectable:'multiple,row',persistSelection:true,toolbar:['csv'],csv:{selectedOnly:true,download:false}}));
  await page.locator('td[data-field=name]').first().click();await page.evaluate(()=>grid.dataSource.page(2));
  await page.locator('td[data-field=name]').first().click({modifiers:['Control']});
  assert.deepEqual(await page.evaluate(()=>grid.getSelectedData().map(m=>m.id)),[1,11]);
  const csv=await page.evaluate(async()=>new TextDecoder().decode(await grid.saveAsCSV()));
  assert.ok(csv.includes('Order 01'));assert.ok(csv.includes('Order 11'));assert.ok(!csv.includes('Order 02'));
  assert.equal(await page.locator('[data-action="toolbar:csv"]').count(),1);
  assert.equal(await page.evaluate(()=>grid.cellIndex(grid.items().first().find('[data-field=amount]'))),2);
  await page.evaluate(()=>grid.autoFitColumns(['name','amount']));assert.ok(await page.evaluate(()=>grid.columns.find(c=>c.field==='name').width>48));
  assert.equal(await page.evaluate(()=>grid.scrollToItem(11)),true);
  assert.equal(await page.evaluate(()=>grid.scrollToItem(1)),false);
  await page.evaluate(()=>grid.setOptions({editable:true,selectable:false}));
  await page.locator('td[data-field=name]').first().click();assert.equal(await page.locator('.xom-grid-editing-cell').count(),1);
  await page.locator('input[name=name]').fill('New');await page.keyboard.press('Enter');await nextTick();
  assert.equal(await page.evaluate(()=>grid.dataSource.get(11).name),'New');
 });
 await test('Create/delete sync and active-editor lifecycle integrity',async()=>{
  await reset();const result=await page.evaluate(async()=>{
    const seed=[{id:1,name:'Existing',amount:10,team:'North'}],calls=[];
    const ds=new kendo.data.DataSource({autoSync:true,schema:{model:fieldModel,data:'data',total:'total'},serverPaging:true,pageSize:10,
      transport:{read(o){o.success({data:seed,total:seed.length})},create(o){calls.push(['create',o.data.name]);const item={...o.data,id:2};seed.push(item);o.success({data:[item],total:seed.length})},destroy(o){calls.push(['destroy',o.data.id]);o.success({data:[],total:1})}}});
    makeGrid({editable:'popup',dataSource:ds,columns:['id','name','amount',{command:['edit','destroy']}]});
    grid.addRow();const before=calls.length;
    let replacementBlocked=false;try{grid.setDataSource([])}catch{replacementBlocked=true}
    grid._edit.entries.find(e=>e.c.field==='name').input.value='Created';
    const saved=await grid.saveRow();
    const created=Array.from(grid.items()).find(r=>grid.dataItem(r)?.id===2);
    const deleted=await grid.removeRow(created);
    grid.addRow();grid.destroy();
    return {before,replacementBlocked,saved,deleted,calls,rows:ds.data().length,dirty:ds.hasChanges()};
  });
  assert.deepEqual(result,{before:0,replacementBlocked:true,saved:true,deleted:true,calls:[['create','Created'],['destroy',2]],rows:1,dirty:false});
 });
 assert.deepEqual(errors,[]);
}finally{await browser.close();await new Promise(r=>server.close(r))}
