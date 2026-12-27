import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
const selectFilter=(loc,value)=>loc.evaluate((node,v)=>{const widget=window.jQuery(node).data('kendoDropDownList');if(widget){widget.value(v);widget.trigger('change')}else{node.value=v;node.dispatchEvent(new Event('change',{bubbles:true}))}},value);
const filterSection=async page=>{const b=page.locator('[data-menu-section=filter]');if(await b.count())await b.click()};

import {chromium} from 'playwright-core';
import cp from '@sparticuz/chromium';
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
let browser,server,base,page,errors=[];
let lookup=[],records=[];
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const data=[
 {id:1,name:'Alpha',team:'North',amount:10},
 {id:2,name:'Alphabet',team:'South',amount:20},
 {id:3,name:'Alpha',team:'North',amount:30},
 {id:4,name:'Beta',team:'North',amount:40},
 {id:5,name:'Beta One',team:'South',amount:50},
 {id:6,name:'<img src=x onerror=alert(1)>',team:'North',amount:60}
];
const flat=f=>f?.filters?f.filters.flatMap(flat):f?[f]:[];
function match(row,f){
 if(!f)return true;
 if(f.filters)return f.logic==='or'?f.filters.some(x=>match(row,x)):f.filters.every(x=>match(row,x));
 const v=row[f.field],q=f.value;
 if(f.operator==='eq')return typeof v==='string'&&f.ignoreCase!==false?v.toLowerCase()===String(q).toLowerCase():v===q;
 if(f.operator==='isnull')return v==null;
 if(f.operator==='contains')return String(v).toLowerCase().includes(String(q).toLowerCase());
 if(f.operator==='startswith')return String(v).toLowerCase().startsWith(String(q).toLowerCase());
 return true;
}
before(async()=>{
 server=http.createServer(async(req,res)=>{
  const u=new URL(req.url,'http://localhost');
  if(u.pathname==='/'){
    res.setHeader('Content-Type','text/html');res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/dist/xom-ui.css"><script src="/dist/jquery.min.js"></script><script src="/dist/xom-ui.min.js"></script><main><input id="ac"><input id="combo"><select id="ddl"></select><select id="multi" multiple></select><div id="grid"></div><button id="outside">outside</button></main>');return;
  }
  if(u.pathname.startsWith('/dist/')){
    const file=resolve('dist',u.pathname.slice(6));try{res.setHeader('Content-Type',extname(file)==='.css'?'text/css':'text/javascript');res.end(await readFile(file))}catch{res.writeHead(404).end()}return
  }
  if(['/records','/suggest'].includes(u.pathname)){
    let raw='';for await(const chunk of req)raw+=chunk;
    const q=JSON.parse(raw||'{}');res.setHeader('Content-Type','application/json');
    if(u.pathname==='/suggest'){
      lookup.push(q);const filter=flat(q.filter).find(f=>f.field==='label');
      const term=String(filter?.value||'').toLowerCase();
      if(term==='al')await wait(350); // intentionally stale
      if(term==='zz'){res.writeHead(500).end('{}');return}
      const labels=[...new Set(data.map(x=>x.name))].map(label=>({label})).filter(row=>match(row,q.filter));
      res.end(JSON.stringify({data:labels.slice(q.skip||0,(q.skip||0)+(q.take||100)),total:labels.length}));return
    }
    records.push(q);const rows=data.filter(row=>match(row,q.filter));
    res.end(JSON.stringify({data:rows.slice(q.skip||0,(q.skip||0)+(q.take||100)),total:rows.length}));return
  }
  res.writeHead(404).end()
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||await cp.executablePath(),args:process.env.CHROMIUM_PATH?['--no-sandbox','--disable-dev-shm-usage']:cp.args,headless:true});
 page=await browser.newPage({viewport:{width:1200,height:800}});page.setDefaultTimeout(6000);page.on('pageerror',e=>errors.push(e.message));
});
after(async()=>{await browser?.close();await new Promise(r=>server?.close(r))});
async function reset(){
 errors=[];lookup=[];records=[];await page.goto(base);await page.waitForFunction(()=>window.XomUI);
 await page.evaluate(rows=>{
  window.rows=rows;
  window.model={id:'id',fields:{id:{type:'number'},name:{type:'string'},team:{type:'string'},amount:{type:'number'}}};
  const read=url=>({read:{url,type:'POST',contentType:'application/json'},parameterMap:data=>JSON.stringify(data)});
  window.remote={transport:read('/records'),schema:{data:'data',total:'total',model},serverPaging:true,serverFiltering:true,pageSize:2};
  window.lookupSource={transport:read('/suggest'),schema:{data:'data',total:'total'},serverFiltering:true};
  window.make=opts=>{$('#grid').xomGrid({height:400,dataSource:{data:rows,pageSize:10,schema:{model}},filterable:{mode:'menu, row'},columns:[{field:'name',width:240},{field:'team',width:180},{field:'amount',width:140}],...opts});return window.grid=$('#grid').data('xomGrid')};
 },data);
}
const rowField=name=>page.locator('.xom-grid-filter-row input[aria-label="Filter: '+name+'"]');
const popupItem=text=>page.locator('.k-list-item:visible').filter({hasText:new RegExp('^'+text+'$')});
const rowWidget=field=>page.evaluate(field=>!!jQuery('.xom-grid-filter-row input[aria-label="Filter: '+field+'"]').data('kendoAutoComplete'),field);
test('classic official AutoComplete and ComboBox, searchable dropdown and MultiSelect',async()=>{
 await reset();
 await page.evaluate(()=>{
  window.ac=XomUI.createAutoComplete('#ac',{dataSource:['Alpha','Beta','Alphabet'],filter:'contains',delay:0,animation:false});
  window.combo=XomUI.createComboBox('#combo',{dataSource:[{id:1,name:'Alpha'},{id:2,name:'Beta'}],filter:'contains',dataTextField:'name',dataValueField:'id',delay:0,animation:false});
  window.dd=XomUI.createDropDownList('#ddl',{dataSource:['Alpha','Beta'],filter:'contains',delay:0,animation:false});
  window.ms=XomUI.createMultiSelect('#multi',{dataSource:['Alpha','Beta'],filter:'contains',delay:0,animation:false});
 });
 await page.locator('#ac').fill('Al');await popupItem('Alpha').first().click();assert.equal(await page.evaluate(()=>ac.value()),'Alpha');
 await page.evaluate(()=>combo.input.focus());await page.locator('.k-combobox input.k-input-inner:visible').fill('Be');await popupItem('Beta').first().click();assert.equal(await page.evaluate(()=>combo.value()),'2');
 await page.evaluate(()=>{dd.open();dd.search('Al')});await popupItem('Alpha').first().click();assert.equal(await page.evaluate(()=>dd.value()),'Alpha');
 await page.evaluate(()=>ms.search('Be'));await popupItem('Beta').first().click();assert.deepEqual(await page.evaluate(()=>Array.from(ms.value())),['Beta']);
 assert.deepEqual(errors,[]);
});
test('local row distinct suggestions, independent operators and typed values',async()=>{
 await reset();
 await page.evaluate(()=>make({columns:[{field:'name',width:240,filterable:{cell:{operator:'eq',suggestionOperator:'contains',minLength:1,delay:0}}},{field:'team',width:180},{field:'amount',width:140}]}));
 assert.equal(await rowWidget('name'),true);
 assert.equal(await page.evaluate(()=>!!jQuery('.xom-grid-filter-row input[aria-label="Filter: amount"]').data('kendoAutoComplete')),false);
 await rowField('name').fill('lpha');await popupItem('Alpha').first().waitFor();assert.equal(await popupItem('Alpha').count(),1);
 await popupItem('Alpha').click();await page.waitForFunction(()=>grid.dataSource.total()===2);
 assert.deepEqual(await page.evaluate(()=>grid.dataSource.filter().filters.map(x=>[x.field,x.operator,x.value])),[['name','eq','Alpha']]);
 await page.locator('button[aria-label="Clear name"]').click();await page.waitForFunction(()=>grid.dataSource.total()===6);
 await rowField('name').fill('<img');await page.locator('.k-list-item:visible').filter({hasText:'<img'}).waitFor();
 assert.equal(await page.locator('.k-list-item:visible img').count(),0,'untrusted suggestion remains text');
 await rowField('name').fill('Custom');await rowField('name').press('Enter');await page.waitForFunction(()=>grid.dataSource.total()===0);
 assert.equal(await page.evaluate(()=>grid.dataSource.filter().filters[0].value),'Custom');
 assert.deepEqual(errors,[]);
});
test('menu autocomplete does not close menu; custom dropdown hook preserves typed numeric value',async()=>{
 await reset();
 await page.evaluate(()=>make({columns:[
  {field:'name',filterable:{cell:{delay:0},extra:false}},
  {field:'amount',filterable:{extra:false,ui:element=>element.kendoDropDownList({dataSource:[{id:10,caption:'Ten'},{id:20,caption:'Twenty'}],dataTextField:'caption',dataValueField:'id',filter:'contains',animation:false})}}
 ]}));
 await page.locator('button[aria-label="Filter: name"]').click();await filterSection(page);
 await page.locator('.xom-grid-popover input[aria-label="Filter value"]').fill('Be');
 await popupItem('Beta').click();assert.equal(await page.locator('.xom-grid-popover').count(),1);
 await selectFilter(page.locator('.xom-grid-popover select[aria-label="Filter operator"]'),'eq');
 await page.locator('.xom-grid-popover button[type=submit]').click();await page.waitForFunction(()=>grid.dataSource.total()===1);
 await page.locator('button[aria-label="Clear name"]').click();await page.waitForFunction(()=>grid.dataSource.total()===6);
 await page.locator('button[aria-label="Filter: amount"]').click();await filterSection(page);
 await page.evaluate(()=>{const w=$('.xom-grid-popover input[data-role=dropdownlist]').data('kendoDropDownList');w.open();w.search('Twenty')});
 await popupItem('Twenty').click();assert.equal(await page.locator('.xom-grid-popover').count(),1);
 await page.locator('.xom-grid-popover button[type=submit]').click();await page.waitForFunction(()=>grid.dataSource.total()===1);
 assert.equal(await page.evaluate(()=>grid.dataSource.filter().filters[0].value),20);
 assert.deepEqual(errors,[]);
});
test('remote dedicated suggestions: minLength, bounded paging, stale response cannot replace new term',async()=>{
 await reset();
 await page.evaluate(()=>make({dataSource:remote,columns:[{field:'name',filterable:{cell:{
  dataSource:lookupSource,dataTextField:'label',suggestionOperator:'contains',operator:'eq',minLength:2,delay:30,maxSuggestions:2
 }}}]}));await page.waitForFunction(()=>grid.dataSource.total()===6);
 assert.equal(lookup.length,0);
 const readCount=records.length;
 await rowField('name').fill('a');await page.waitForTimeout(150);assert.equal(lookup.length,0);
 await rowField('name').fill('al');await page.waitForFunction(()=>document.querySelector('[data-suggestion-state="loading"]'));
 await rowField('name').fill('be');await popupItem('Beta').first().waitFor();await page.waitForTimeout(100);
 assert.equal(await popupItem('Alpha').count(),0);assert.equal(records.length,readCount,'suggestions never call record endpoint');
 assert.ok(lookup.length>=2);assert.ok(lookup.every(x=>x.skip===0&&x.take===2));assert.equal(flat(lookup.at(-1).filter).find(x=>x.field==='label').value,'be');
 await popupItem('Beta').click();await page.waitForFunction(()=>grid.dataSource.total()===1);
 assert.equal(flat(records.at(-1).filter)[0].value,'Beta');
 assert.equal(await page.evaluate(()=>grid.dataSource.filter().filters[0].operator),'eq');
 assert.deepEqual(errors,[]);
});
test('remote no dedicated source does not fetch suggestions; failures permit typing; destroy clears portals',async()=>{
 await reset();
 await page.evaluate(()=>make({dataSource:remote,columns:[{field:'name'}]}));await page.waitForFunction(()=>grid.dataSource.total()===6);
 assert.equal(await rowWidget('name'),false);assert.equal(lookup.length,0);
 await page.evaluate(()=>grid.setOptions({columns:[{field:'name',filterable:{cell:{dataSource:lookupSource,dataTextField:'label',delay:0,minLength:2}}}]}));
 await rowField('name').fill('zz');await page.waitForFunction(()=>document.querySelector('[data-suggestion-state="error"]'));
 await rowField('name').fill('al');await page.waitForFunction(()=>document.querySelector('[data-suggestion-state="loading"]'));
 await page.evaluate(()=>grid.destroy());await page.waitForTimeout(500);
 assert.equal(await page.locator('.k-autocomplete-popup').count(),0);
 assert.deepEqual(errors,[]);
});
test('shared dedicated local DataSource stays untouched; custom filter template and opt-out',async()=>{
 await reset();
 await page.evaluate(()=>{
  window.shared=new kendo.data.DataSource({data:[{full:'North'},{full:'South'}]});
  shared.filter({field:'full',operator:'eq',value:'North'});
  make({columns:[
    {field:'team',width:200,filterable:{cell:{dataSource:shared,dataTextField:'full',suggestionOperator:'contains',delay:0,operator:'eq'}}},
    {field:'name',width:200,filterable:{cell:{autocomplete:false}}},
    {field:'amount',width:200,filterable:{cell:{operator:'eq',template:args=>args.element.kendoComboBox({dataSource:[10,20,30],filter:'contains',animation:false})}}}
  ]});
 });
 assert.equal(await rowWidget('name'),false);
 await rowField('team').fill('Sou');await popupItem('South').click();await page.waitForFunction(()=>grid.dataSource.total()===2);
 assert.equal(await page.evaluate(()=>shared.filter().filters[0].value),'North','shared source was not changed');
 await page.evaluate(()=>{const w=$('.xom-grid-filter-row input[data-role=combobox]').data('kendoComboBox');w.value('20');w.trigger('change')});
 await page.waitForFunction(()=>grid.dataSource.total()===1);
 assert.equal(await page.evaluate(()=>grid.dataSource.view()[0].amount),20);
 assert.deepEqual(errors,[]);
});
test('mobile-sized row autocomplete bounded and keyboard navigable',async()=>{
 await reset();
 await page.setViewportSize({width:390,height:844});
 await page.evaluate(()=>make({columns:[{field:'name',width:230,filterable:{cell:{operator:'eq',suggestionOperator:'contains',delay:0,maxSuggestions:1}}}]}));
 await rowField('name').fill('Al');await popupItem('Alpha').first().waitFor();assert.equal(await page.locator('.k-list-item:visible').count(),1);
 await rowField('name').press('ArrowDown');await rowField('name').press('Enter');await page.waitForFunction(()=>grid.dataSource.total()===2);
 assert.equal(await page.evaluate(()=>grid.dataSource.filter().filters[0].value),'Alpha');
 assert.deepEqual(errors,[]);
 await page.setViewportSize({width:1200,height:800});
});
