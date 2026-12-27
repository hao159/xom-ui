import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import chromiumBinary from '@sparticuz/chromium';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const bundle=await build({absWorkingDir:root,stdin:{contents:"import './src/core-widgets.js';import {installGrid} from './src/grid.js';installGrid(window.jQuery,window.kendo);",resolveDir:root},bundle:true,format:'iife',platform:'browser',target:'es2020',write:false,logLevel:'warning'});
const jquery=await readFile(path.join(root,'node_modules/jquery/dist/jquery.min.js'));
const css=await readFile(path.join(root,'src/grid.css'));
let requests=[],inFlight=0,peak=0,slowOffset=null,badOffset=null,changedTotal=null,revisionMismatch=null,duplicateOffset=null,partialOffset=null,slowTimeoutOffset=null;
const leaves=f=>f?.filters?f.filters.flatMap(leaves):f?[f]:[];
const server=createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname==='/jquery.js'){res.setHeader('Content-Type','text/javascript');res.end(jquery);return}
  if(url.pathname==='/bundle.js'){res.setHeader('Content-Type','text/javascript');res.end(bundle.outputFiles[0].contents);return}
  if(url.pathname==='/grid.css'){res.setHeader('Content-Type','text/css');res.end(css);return}
  if(url.pathname==='/rows'){
    const q=JSON.parse(url.searchParams.get('q')??'{}'),skip=Number(q.skip??0),take=Number(q.take??100);
    const kind=leaves(q.filter).find(f=>f.field==='kind')?.value;
    const even=String(kind).toLowerCase()==='even',tiny=kind==='tiny',none=kind==='none';
    const desc=(q.sort??[]).some(x=>x.field==='id'&&x.dir==='desc'),total=none?0:tiny?7:even?50000:100000;
    const delay=skip===slowTimeoutOffset?1550:skip===slowOffset&&!even?380:15;
    const bad=skip===badOffset,drift=skip===changedTotal,revision=skip===revisionMismatch?'rev2':'rev1';
    const rowRequest={skip,take,even,desc,completed:false};requests.push(rowRequest);inFlight++;peak=Math.max(peak,inFlight);
    await new Promise(r=>setTimeout(r,delay));
    const data=Array.from({length:Math.max(0,Math.min(take,total-skip)-(skip===partialOffset?1:0))},(_,i)=>{const index=(skip===duplicateOffset?0:skip)+i;const id=even?2*(desc?total-index:index+1):desc?total-index:index+1;return {id,name:'Record '+id,kind:id%2?'odd':'even',amount:id*10}});
    rowRequest.completed=true;inFlight--;
    res.setHeader('Content-Type','application/json');res.end(JSON.stringify({skip:bad?skip+1:skip,take,total:drift?total+1:total,data,revision}));return;
  }
  if(url.pathname==='/'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/grid.css"><script src="/jquery.js"></script><script src="/bundle.js"></script><div id="fixture"></div>');return}
  res.writeHead(404);res.end();
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:await chromiumBinary.executablePath(),args:[...chromiumBinary.args,'--no-sandbox'],headless:true});
const page=await browser.newPage({viewport:{width:1280,height:900}});page.setDefaultTimeout(7000);
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const reset=async(opts={})=>{
  requests=[];peak=0;slowOffset=badOffset=changedTotal=revisionMismatch=duplicateOffset=partialOffset=slowTimeoutOffset=null;
  await page.goto(base);await page.waitForFunction(()=>Boolean(window.jQuery?.fn?.haoGrid));
  await page.evaluate(opts=>{
    window.make=(over={})=>{
      const model={id:'id',fields:{id:{type:'number',editable:false},name:{type:'string'},kind:{type:'string'},amount:{type:'number'}}};
      const dataSource={serverPaging:true,serverSorting:true,serverFiltering:true,pageSize:100,schema:{data:'data',total:'total',model},transport:{read:{url:'/rows',dataType:'json'},parameterMap(data){return {q:JSON.stringify(data)}}}};
      $('#fixture').haoGrid({dataSource,columns:['id','name','kind','amount'],height:440,scrollable:{virtual:{remote:true,rowHeight:36,overscan:5,cachePages:4,maxConcurrent:2,snapshotField:'revision'}},sortable:true,filterable:{mode:'row'},pageable:{input:true,pageSizes:[20,100,200,'all'],refresh:true},selectable:'multiple,row',persistSelection:true,navigatable:true,...over});
      return window.grid=$('#fixture').data('haoGrid');
    };make(opts);
  },opts)
};
const loaded=async(index,id)=>page.waitForFunction(({index,id})=>{const row=document.querySelector('tr[data-row-key][data-virtual-index="'+index+'"]');return row&&grid.dataItem(row)?.id===id},{index,id});
try{
 await test('100k row window, page jumps, bounded cache/concurrency, pager and tail',async()=>{
  await reset();await loaded(0,1);
  assert.equal(await page.evaluate(()=>grid.virtualState().total),100000);
  assert.ok(await page.locator('.hao-grid-data-row').count()<60);
  await page.waitForFunction(()=>grid.dataSource.total()===100000);
  assert.ok(requests.every(r=>r.take===100));
  assert.equal(await page.evaluate(()=>grid.scrollToIndex(50000)),true);await loaded(50000,50001);
  assert.equal(await page.locator('input[data-role=page-input]').inputValue(),'501');
  for(const index of [100,3000,8000,25000,77000,40000]){
    await page.evaluate(i=>grid.scrollToIndex(i),index);await loaded(index,index+1);
    const state=await page.evaluate(()=>grid.virtualState());assert.ok(state.cachedPages<=4&&state.cachedRows<=400&&state.inFlight<=2);
  }
  await page.locator('input[data-role=page-input]').fill('13');await page.locator('input[data-role=page-input]').press('Enter');await loaded(1200,1201);
  assert.equal(await page.locator('input[data-role=page-input]').inputValue(),'13');
  await page.evaluate(()=>grid.scrollToIndex(99999));await loaded(99999,100000);
  assert.ok(await page.locator('.hao-grid-data-row').count()<60);
  assert.equal(await page.locator('select[data-role=page-size] option[value=all]').count(),0);
  assert.ok(peak<=3,'unexpected in-flight requests '+peak);
  assert.ok(requests.every(r=>r.take===100),'remote virtualization fetched full dataset');
 });
 await test('Slow obsolete pages never overwrite a new filter/sort generation',async()=>{
  await reset();await loaded(0,1);slowOffset=30000;
  await page.evaluate(()=>grid.scrollToIndex(30000));
  for(let n=0;n<60&&!requests.some(r=>r.skip===30000&&!r.completed);n++)await new Promise(r=>setTimeout(r,10));
  assert.ok(requests.some(r=>r.skip===30000&&!r.completed));
  const filter=page.locator('input[aria-label="Filter: kind"]');
  await filter.fill('even');await filter.press('Enter');
  await loaded(0,2);assert.equal(await page.evaluate(()=>grid.virtualState().total),50000);
  await page.waitForTimeout(450);
  assert.equal(await page.evaluate(()=>grid.dataItem(0).id),2);
  assert.ok(await page.evaluate(()=>Array.from(grid.items()).every(row=>grid.dataItem(row).kind==='even')));
  await page.locator('th [data-action=sort]').filter({hasText:'id'}).click();await loaded(0,2);
  await page.locator('th [data-action=sort]').filter({hasText:'id'}).click();await loaded(0,100000);
  await page.evaluate(()=>grid.scrollToIndex(40000));await loaded(40000,20000);
  assert.ok(requests.some(r=>r.skip===40000&&r.even&&r.desc));
  assert.equal(await page.evaluate(()=>grid.virtualState().total),50000);
  await page.evaluate(()=>grid.scrollToIndex(49999));await loaded(49999,2);
 });
 await test('Malformed offsets, changed totals and snapshot drift fail closed and recover',async()=>{
  await reset();await loaded(0,1);
  badOffset=20000;await page.evaluate(()=>grid.scrollToIndex(20000));
  await page.waitForFunction(()=>grid.virtualState().error?.includes('offset/take'));
  assert.equal(await page.locator('.hao-grid-data-row').count(),0);assert.equal(await page.evaluate(()=>grid.virtualState().cachedRows),0);
  badOffset=null;await page.locator('button[data-action=retry]').click();await loaded(20000,20001);
  changedTotal=40000;await page.evaluate(()=>grid.scrollToIndex(40000));
  await page.waitForFunction(()=>grid.virtualState().error?.includes('dataset changed'));
  assert.equal(await page.locator('.hao-grid-data-row').count(),0);
  changedTotal=null;await page.locator('button[data-action=retry]').click();await loaded(40000,40001);
  revisionMismatch=50000;await page.evaluate(()=>grid.scrollToIndex(50000));
  await page.waitForFunction(()=>grid.virtualState().error?.includes('dataset changed'));
  assert.equal(await page.locator('.hao-grid-data-row').count(),0);
 });
 await test('Virtual selection, keyboard cross-window, export and incompatible modes',async()=>{
  await reset();await loaded(0,1);
  await page.locator('tr[data-virtual-index="0"] td[data-field=id]').click();
  await page.keyboard.press('Control+End');await loaded(99999,100000);
  await page.waitForFunction(()=>document.activeElement?.closest('tr')?.dataset.virtualIndex==='99999');
  assert.equal(await page.evaluate(()=>grid.selectedKeyNames()[0]),1);
  await page.locator('tr[data-virtual-index="99999"] td[data-field=id]').click({modifiers:['Control']});
  assert.deepEqual(await page.evaluate(()=>grid.selectedKeyNames()),[1,100000]);
  assert.equal(await page.evaluate(async()=>{try{await grid._exportRows(true);return false}catch(e){return e.message.includes('server export')}}),true);
  assert.ok(await page.evaluate(async()=>{const rows=await grid._exportRows(false);return rows.length===100&&rows[0].id===99901}));
  await page.evaluate(()=>grid.setOptions({editable:'inline'}));
  assert.match(await page.evaluate(()=>grid.virtualState().error),/read-only/);assert.equal(await page.locator('.hao-grid-data-row').count(),0);
  assert.equal(await page.evaluate(()=>grid.scrollToIndex(1)),false);
 });
 await test('Zero/short results, page-size changes, state roundtrip and explicit autoBind',async()=>{
  await reset({autoBind:false});await page.waitForTimeout(100);
  assert.equal(requests.length,0);assert.equal(await page.evaluate(()=>grid.virtualState().active),false);
  await page.evaluate(()=>grid.dataSource.fetch());await loaded(0,1);
  await page.locator('select[data-role=page-size]').selectOption('20');
  await page.waitForFunction(()=>grid.virtualState().pageSize===20&&grid.virtualState().total===100000);
  await page.evaluate(()=>grid.scrollToIndex(4100));await loaded(4100,4101);
  assert.ok(requests.some(r=>r.skip===4100&&r.take===20));
  await page.evaluate(()=>grid.setOptions({...grid.getOptions(),autoBind:true}));await loaded(4100,4101);
  assert.equal(await page.evaluate(()=>grid.virtualState().pageSize),20);
  const filter=page.locator('input[aria-label="Filter: kind"]');
  await filter.fill('none');await filter.press('Enter');await page.waitForFunction(()=>grid.virtualState().total===0);
  assert.equal(await page.locator('.hao-grid-data-row').count(),0);assert.equal(await page.evaluate(()=>grid.scrollToIndex(0)),false);
  await filter.fill('tiny');await filter.press('Enter');await loaded(6,7);
  assert.equal(await page.evaluate(()=>grid.virtualState().total),7);
  assert.equal(await page.locator('.hao-grid-data-row').count(),7);
  await filter.fill('');await filter.press('Enter');await loaded(0,1);
  assert.equal(await page.evaluate(()=>grid.virtualState().total),100000);
 });
 await test('Duplicate or partial pages fail closed, tall content does not move row offsets',async()=>{
  await reset();await loaded(0,1);
  duplicateOffset=100;await page.evaluate(()=>grid.scrollToIndex(100));
  await page.waitForFunction(()=>grid.virtualState().error?.includes('overlap'));
  assert.equal(await page.locator('.hao-grid-data-row').count(),0);
  duplicateOffset=null;await page.locator('button[data-action=retry]').click();await loaded(100,101);
  partialOffset=1000;await page.evaluate(()=>grid.scrollToIndex(1000));
  await page.waitForFunction(()=>grid.virtualState().error?.includes('partial'));
  partialOffset=null;await page.locator('button[data-action=retry]').click();await loaded(1000,1001);
  await page.evaluate(()=>grid.setOptions({columns:[{field:'id',template(m){const node=document.createElement('div');node.style.height='700px';node.textContent=m.id;return node}},{field:'name'}]}));
  await loaded(1000,1001);
  const sizes=await page.evaluate(()=>Array.from(grid.items()).map(r=>r.getBoundingClientRect().height));
  assert.ok(sizes.every(h=>h<=37&&h>=35),JSON.stringify(sizes));
 });
 await test('Invalid options do not start reads; timed-out page and stale range selection',async()=>{
  await reset({editable:'popup'});assert.equal(await page.evaluate(()=>grid.virtualState().error?.includes('read-only')),true);assert.equal(requests.length,0);
  await reset({scrollable:{virtual:{remote:true,rowHeight:36,cachePages:4,maxConcurrent:2,requestTimeout:1000}}});
  await loaded(0,1);
  await page.locator('tr[data-virtual-index="0"] td[data-field=id]').click();
  await page.evaluate(()=>grid.scrollToIndex(1000));await loaded(1000,1001);
  await page.locator('tr[data-virtual-index="1000"] td[data-field=id]').click({modifiers:['Shift']});
  assert.deepEqual(await page.evaluate(()=>grid.selectedKeyNames()),[1]);
  slowTimeoutOffset=2000;await page.evaluate(()=>grid.scrollToIndex(2000));
  await page.waitForFunction(()=>grid.virtualState().error!==null);
  assert.equal(await page.locator('.hao-grid-data-row').count(),0);
  slowTimeoutOffset=null;await page.locator('button[data-action=retry]').click();await loaded(2000,2001);
 });
 assert.deepEqual(errors,[]);
}finally{await browser.close();await new Promise(r=>server.close(r))}
