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
const bundle=await build({absWorkingDir:root,stdin:{contents:"import './src/core-widgets.js';import {installGrid} from './src/grid.js';installGrid(window.jQuery,window.kendo);",resolveDir:root},bundle:true,platform:'browser',format:'iife',target:'es2020',write:false,logLevel:'warning'});
const jquery=await readFile(path.join(root,'node_modules/jquery/dist/jquery.min.js')),css=await readFile(path.join(root,'src/grid.css'));
const records=Array.from({length:100000},(_,i)=>({id:i+1,area:i<50000?'North':'South',dept:i%2===0?'A':'B',amount:i+1,bucket:Math.floor(i/500),day:'2026-12-27T12:00:00.000Z'}));
const pathKey=p=>JSON.stringify(p.map(x=>[x.field,x.value]));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const requests=[];let corrupt=null,slow=null,peak=0,inFlight=0,primaryHold=null;const fixtureCache=new Map();
function matches(r,f){
  if(!f)return true;
  if(f.filters)return f.logic==='or'?f.filters.some(x=>matches(r,x)):f.filters.every(x=>matches(r,x));
  let a=r[f.field],b=f.value;
  if(typeof a==='string'&&typeof b==='string'&&f.ignoreCase!==false){a=a.toLowerCase();b=b.toLowerCase()}
  switch(f.operator){case 'eq':return a===b;case 'contains':return String(a).includes(String(b));case 'gt':return a>b;case 'lt':return a<b;default:throw new Error('unsupported mock filter '+f.operator)}
}
function sortBy(rows,sort=[]){return [...rows].sort((a,b)=>{for(const s of sort??[]){const x=a[s.field],y=b[s.field];if(x!==y)return (x<y?-1:1)*(s.dir==='desc'?-1:1)}return a.id-b.id;})}
function aggregates(items,defs=[]){
  const result={};
  for(const {field,aggregate} of defs??[]){
    const out=result[field]??(result[field]={}),v=items.map(r=>r[field]);
    if(aggregate==='sum'||aggregate==='average'){const sum=v.reduce((s,x)=>s+x,0);out[aggregate]=aggregate==='sum'?sum:v.length?sum/v.length:null}
    else if(aggregate==='count')out[aggregate]=v.length;
    else if(aggregate==='min'||aggregate==='max')out[aggregate]=v.length?v.reduce((a,b)=>aggregate==='min'?(a<b?a:b):(a>b?a:b)):null;
  }
  return result;
}
function groups(items,groupDefs,level=0,full=items){
  if(level>=groupDefs.length)return items;
  const {field,dir,aggregates:agg}=groupDefs[level],keys=[...new Set(items.map(r=>r[field]))].sort((a,b)=>a===b?0:a<b?-1:1);if(dir==='desc')keys.reverse();
  return keys.map(value=>{const subset=items.filter(r=>r[field]===value),all=full.filter(r=>r[field]===value);return {field,value,hasSubgroups:level+1<groupDefs.length,items:groups(subset,groupDefs,level+1,all),aggregates:aggregates(all,agg),itemCount:all.length}});
}
function groupedDataset(q){
  const key=JSON.stringify({sort:q.sort,filter:q.filter,group:q.group,aggregate:q.aggregate,expandedGroups:q.expandedGroups,includeFooters:q.includeFooters});
  if(fixtureCache.has(key))return fixtureCache.get(key);
  const data=sortBy(records.filter(r=>matches(r,q.filter)),q.sort),groupDefs=q.group??[],expanded=new Set(q.expandedGroups.map(pathKey)),slots=[];
  function visit(items,level,ancestors){
    if(level===groupDefs.length){for(const data of items)slots.push({kind:'record',path:ancestors,data});return}
    const {field,dir,aggregates:ag}=groupDefs[level],keys=[...new Set(items.map(r=>r[field]))].sort((a,b)=>a===b?0:a<b?-1:1);if(dir==='desc')keys.reverse();
    for(const value of keys){
      const subset=items.filter(r=>r[field]===value),path=[...ancestors,{field,value}],meta={path,count:subset.length,aggregates:aggregates(subset,ag)};
      slots.push({kind:'group',...meta});
      if(expanded.has(pathKey(path))){visit(subset,level+1,path);if(q.includeFooters)slots.push({kind:'footer',...meta})}
    }
  }
  visit(data,0,[]);
  const result={slots,total:slots.length,recordTotal:data.length,aggregates:aggregates(data,q.aggregate)};
  fixtureCache.set(key,result);while(fixtureCache.size>8)fixtureCache.delete(fixtureCache.keys().next().value);return result;
}
function json(res,status,value){res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify(value))}
const server=createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost');
    if(url.pathname==='/jquery.js'){res.writeHead(200,{'content-type':'text/javascript'});res.end(jquery);return}
    if(url.pathname==='/bundle.js'){res.writeHead(200,{'content-type':'text/javascript'});res.end(bundle.outputFiles[0].contents);return}
    if(url.pathname==='/grid.css'){res.writeHead(200,{'content-type':'text/css'});res.end(css);return}
    if(url.pathname==='/'){res.writeHead(200,{'content-type':'text/html'});res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/grid.css"><script src="/jquery.js"></script><script src="/bundle.js"></script><div id="fixture"></div>');return}
    if(url.pathname==='/records'||url.pathname==='/group-window'){
      const q=url.pathname==='/records'?JSON.parse(url.searchParams.get('q')??'{}'):JSON.parse(await Array.fromAsync(req).then(x=>Buffer.concat(x).toString()));
      assert.ok(Number.isSafeInteger(q.skip)&&q.skip>=0&&Number.isSafeInteger(q.take)&&q.take<=500&&q.take>=20);
      if(url.pathname==='/records'){
        const marker={kind:'primary',q,done:false};requests.push(marker);
        if(primaryHold)await primaryHold;
        const data=sortBy(records.filter(r=>matches(r,q.filter)),[...(q.group??[]),...(q.sort??[])]);
        const p=data.slice(q.skip,q.skip+q.take),response={total:data.length,data:p,groups:groups(p,q.group??[],0,data),aggregates:aggregates(data,q.aggregate)};
        marker.done=true;json(res,200,response);return;
      }
      const marker={kind:'window',q,done:false};requests.push(marker);inFlight++;peak=Math.max(peak,inFlight);
      if(slow?.offset===q.skip&&(!slow.when||slow.when(q)))await sleep(400);
      const ds=groupedDataset(q),rows=structuredClone(ds.slots.slice(q.skip,q.skip+q.take));
      const response={requestId:q.requestId,skip:q.skip,take:q.take,total:ds.total,recordTotal:ds.recordTotal,revision:'data-1',aggregates:structuredClone(ds.aggregates),rows};
      if(corrupt?.offset===q.skip)switch(corrupt.kind){
        case 'offset':response.skip++;break;
        case 'requestId':response.requestId='wrong';break;
        case 'rowCount':response.rows.pop();break;
        case 'revision':response.revision='data-2';break;
        case 'recordTotal':response.recordTotal++;break;
        case 'globalAggregate':response.aggregates.amount.sum+=1;break;
        case 'missingAggregate':delete response.aggregates.amount.sum;break;
        case 'path':{const row=response.rows.find(x=>x.kind==='record');if(row)row.path.at(-1).value='bad';break}
        case 'groupAggregate':{const foot=response.rows.find(x=>x.kind==='footer');if(foot)foot.aggregates.amount.sum++;break}
        case 'groupMissing':{const foot=response.rows.find(x=>x.kind==='footer');if(foot)delete foot.aggregates.amount.sum;break}
        case 'duplicate':{const row=response.rows.find(x=>x.kind==='record');const previous=ds.slots.slice(0,q.skip).findLast(x=>x.kind==='record'&&pathKey(x.path)===pathKey(row?.path??[]));if(row&&previous)row.data.id=previous.data.id;break}
      }
      marker.done=true;inFlight--;json(res,200,response);return;
    }
    json(res,404,{});
  }catch(e){json(res,400,{message:e.message})}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:await chromiumBinary.executablePath(),args:[...chromiumBinary.args,'--no-sandbox'],headless:true});
const page=await browser.newPage({viewport:{width:1250,height:800}});page.setDefaultTimeout(10000);
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const agg=['sum','count','average','min','max'].map(a=>({field:'amount',aggregate:a}));
const init=async(options={})=>{
  requests.length=0;corrupt=slow=null;peak=0;
  await page.goto(base);await page.waitForFunction(()=>!!window.jQuery?.fn?.haoGrid);
  await page.evaluate(({options,agg})=>{
    const fields={id:{type:'number',editable:false},area:{type:'string'},dept:{type:'string'},amount:{type:'number'},bucket:{type:'number'},day:{type:'date'}};
    window.createGrid=(over={})=>{
      const groups=['area','dept'].map(field=>({field,dir:'asc',aggregates:agg}));
      const base={groupable:true,sortable:true,navigatable:true,selectable:'multiple,row',persistSelection:true,height:470,pageable:{input:true,pageSizes:[20,100,200],refresh:true},filterable:{mode:'row'},
        dataSource:{serverPaging:true,serverSorting:true,serverFiltering:true,serverGrouping:true,serverAggregates:true,pageSize:100,group:groups,aggregate:agg,
          schema:{data:'data',groups:'groups',total:'total',aggregates:'aggregates',model:{id:'id',fields}},
          transport:{read:{url:'/records',dataType:'json'},parameterMap(data){return {q:JSON.stringify(data)}}}},
        scrollable:{virtual:{remote:true,grouped:true,groupedRead:'/group-window',rowHeight:36,overscan:5,cachePages:4,maxConcurrent:2}},
        columns:[{field:'id',title:'ID'},{field:'area',title:'Area'},{field:'dept',title:'Department'},
          {field:'amount',title:'Amount',groupHeaderColumnTemplate:d=>'Group sum '+d.aggregates.amount.sum,groupFooterTemplate:d=>'Subtotal '+d.sum,footerTemplate:d=>'Global '+d.sum},
          {field:'day',format:'yyyy-MM-dd'}]};
      $('#fixture').haoGrid({...base,...over});return window.grid=$('#fixture').data('haoGrid');
    };
    createGrid(options);
  },{options,agg});
};
const waitState=async(target)=>page.waitForFunction(q=>{const s=grid.virtualState();if(s.error)throw new Error(s.error);return Object.entries(q).every(([k,v])=>s[k]===v)},target);
const groupHeader=(name)=>page.locator('tr[data-virtual-kind=group]').filter({hasText:name});
const toggle=async(name)=>groupHeader(name).locator('[data-action=toggleGroup]').click();
const dataAt=(index,id)=>page.waitForFunction(({index,id})=>{const s=grid.virtualState();if(s.error)throw new Error(s.error);const row=document.querySelector('tr[data-row-key][data-virtual-index="'+index+'"]');return row&&grid.dataItem(row)?.id===id},{index,id});
const jump=async(index)=>assert.equal(await page.evaluate(i=>grid.scrollToIndex(i),index),true);
const state=()=>page.evaluate(()=>grid.virtualState());
async function expandNorthA(){
  await waitState({total:2,recordTotal:100000});await toggle('Area: North');await waitState({total:5,expandedGroups:1});
  await toggle('Department: A');await waitState({total:25006,expandedGroups:2});await dataAt(2,1);
}
try{
 await test('lazy nested expansion, aggregates, pager and 100k records',async()=>{
  await init();await waitState({total:2,recordTotal:100000,expandedGroups:0});
  await page.waitForFunction(()=>grid.virtualAggregates()?.amount?.sum===5000050000);
  assert.equal(await page.locator('tr[data-virtual-kind=group]').count(),2);
  assert.equal(await page.locator('tr[data-row-key]').count(),0);
  assert.match(await groupHeader('Area: North').innerText(),/50000/);
  assert.match(await groupHeader('Area: North').innerText(),/1250025000/);
  assert.match(await page.locator('tfoot').innerText(),/5000050000/);
  assert.match(await page.locator('.hao-grid-page-info').innerText(),/100000 records/);
  await toggle('Area: North');await waitState({total:5,expandedGroups:1});
  assert.match(await groupHeader('Department: A').innerText(),/25000/);
  await toggle('Department: A');await waitState({total:25006,expandedGroups:2});
  await dataAt(2,1);assert.equal(await page.evaluate(()=>grid.dataItem(0).day instanceof Date),true);
  await jump(12500);await dataAt(12500,24997);
  await page.waitForFunction(()=>grid.virtualState().inFlight===0);
  const s=await state();assert.ok(s.cachedRows<=400&&s.cachedPages<=4&&peak<=2);
  assert.ok(await page.locator('tr[data-row-key]').count()<50);
  await jump(25002);await page.waitForFunction(()=>document.querySelector('tr[data-virtual-kind=footer][data-virtual-index="25002"]'));
  assert.match(await page.locator('tr[data-virtual-index="25002"]').innerText(),/Subtotal 625000000/);
  await toggle('Department: B');await waitState({total:50007,expandedGroups:3});
  await jump(50006);await page.waitForFunction(()=>!!document.querySelector('tr[data-virtual-kind=group][data-virtual-index="50006"]'));
  await toggle('Area: South');await waitState({total:50010,expandedGroups:4});
  await toggle('Department: A');
  await waitState({total:75011,expandedGroups:5});await jump(75009);
  await page.waitForFunction(()=>!!document.querySelector('tr[data-virtual-kind=group][data-virtual-index="75009"]'));
  await toggle('Department: B');await waitState({total:100012,expandedGroups:6});
  await jump(100010);await page.waitForFunction(()=>!!document.querySelector('tr[data-virtual-kind=footer][data-virtual-index="100010"]'));
  assert.ok((await state()).cachedRows<=400);
  assert.ok(requests.filter(r=>r.kind==='window').every(r=>r.q.take===100));
  assert.ok(requests.some(r=>r.kind==='window'&&r.q.skip>75000));
  await page.waitForFunction(()=>grid.virtualState().inFlight===0);
  const heights=await page.evaluate(()=>[...document.querySelectorAll('tr[data-virtual-kind],tr[data-row-key]')].map(r=>r.getBoundingClientRect().height));
  assert(heights.every(h=>h>=35&&h<=37),'variable virtual row height: '+heights);
  // The tail must be visible, not merely present as an overscan DOM node.
  await jump(100011);
  await page.waitForFunction(()=>{const row=document.querySelector('tr[data-virtual-index="100011"]'),foot=document.querySelector('tfoot');if(!row||!foot)return false;return row.getBoundingClientRect().bottom<=foot.getBoundingClientRect().top+1});

  await jump(0);await page.waitForFunction(()=>!!document.querySelector('tr[data-virtual-kind=group][data-virtual-index="0"]'));
  await toggle('Area: North');await waitState({total:50007,expandedGroups:3});
  assert.equal(await page.evaluate(()=>grid.virtualAggregates().amount.sum),5000050000);
 });
 await test('sort/filter reset expansion, selection identity, exports and stale generation isolation',async()=>{
  await init();await expandNorthA();
  await page.locator('tr[data-virtual-index="2"] td[data-field=id]').click();
  assert.deepEqual(await page.evaluate(()=>grid.selectedKeyNames()),[1]);
  for(const i of [12000,22000,10000,18000]){await jump(i);await dataAt(i,2*(i-2)+1)}
  assert.deepEqual(await page.evaluate(()=>grid.selectedKeyNames()),[1]);
  assert.equal(await page.evaluate(async()=>{try{await grid._exportSelection({selectedOnly:true});return false}catch(e){return e.message.includes('no longer cached')}}),true);
  assert.equal(await page.evaluate(async()=>{try{await grid._exportRows(true);return false}catch(e){return e.message.includes('server export')}}),true);
  slow={offset:4000};await jump(4000);await page.waitForFunction(()=>grid.virtualState().inFlight>0);
  await page.evaluate(()=>grid.dataSource.filter({field:'area',operator:'eq',value:'South'}));
  await waitState({total:1,recordTotal:50000,expandedGroups:0});await page.waitForTimeout(500);
  assert.equal(await page.evaluate(()=>grid.virtualAggregates().amount.sum),3750025000);
  assert.match(await page.locator('.hao-grid-group-row').innerText(),/South/);
  await toggle('Area: South');await waitState({total:4,expandedGroups:1});await toggle('Department: A');
  await waitState({total:25005,expandedGroups:2});await dataAt(2,50001);
  await page.evaluate(()=>grid.dataSource.sort({field:'id',dir:'desc'}));
  await waitState({total:1,expandedGroups:0});
  await toggle('Area: South');await waitState({total:4,expandedGroups:1});await toggle('Department: A');
  await waitState({total:25005,expandedGroups:2});await dataAt(2,99999);
 });
 await test('fail closed: snapshot, aggregate, malformed ranges, paths; explicit retry',async()=>{
  await init();await expandNorthA();
  const problems=[['revision','revision'],['globalAggregate','global aggregate'],['recordTotal','record total'],['requestId','request ID'],['offset','offset'],['rowCount','partial'],['missingAggregate','missing requested aggregate'],['path','collapsed group']];
  for(const [i,[kind,match]] of problems.entries()){
    const index=5000+i*1000;corrupt={kind,offset:index};await jump(index);
    try{await page.waitForFunction(match=>grid.virtualState().error?.includes(match),match)}catch(e){console.error('unexpected corruption result',kind,await state());throw e}
    assert.equal(await page.locator('tr[data-row-key]').count(),0);assert.equal(await page.locator('tr[data-virtual-kind]').count(),0);
    assert.equal(await page.evaluate(()=>grid.virtualAggregates()),null);assert.equal((await state()).cachedRows,0);
    corrupt=null;await page.locator('[data-action=retry]').click();
    await waitState({total:25006,recordTotal:100000,expandedGroups:2});await dataAt(index,2*(index-2)+1);
  }
 });
 await test('group state roundtrip, regroup ungrouped, invalid configs and empty results',async()=>{
  await init({autoBind:false});assert.equal(requests.length,0);await page.evaluate(()=>grid.dataSource.fetch());await expandNorthA();
  await jump(5000);await dataAt(5000,9997);
  await page.evaluate(()=>grid.setOptions({...grid.getOptions(),autoBind:true}));await waitState({expandedGroups:2,total:25006});await dataAt(5000,9997);
  await page.evaluate(()=>grid.dataSource.group([]));await waitState({expandedGroups:0,total:100000});await dataAt(0,1);
  await page.evaluate(()=>grid.dataSource.filter({field:'area',operator:'eq',value:'absent'}));await waitState({total:0,recordTotal:0});
  assert.equal(await page.locator('tr[data-row-key]').count(),0);assert.equal(await page.evaluate(()=>grid.virtualAggregates().amount.sum),0);
  await init({editable:'inline'});assert.match((await state()).error,/read-only/);assert.equal(requests.length,0);
  await init({scrollable:{virtual:{remote:true,grouped:true}}});assert.match((await state()).error,/groupedRead/);assert.equal(requests.length,0);
 });
 await test('200 root groups across virtual pages; no footers; typed async read; expansion limit',async()=>{
  await init();
  await waitState({total:2,recordTotal:100000});
  await page.evaluate(agg=>{
    grid.setOptions({columns:[{field:'bucket',title:'Bucket'},{field:'id'},{field:'amount',footerTemplate:d=>'Global '+d.sum}],
      scrollable:{virtual:{remote:true,grouped:true,maxExpandedGroups:1,cachePages:4,
        async groupedRead(q,signal){const r=await fetch('/group-window',{method:'POST',body:JSON.stringify(q),signal,headers:{'Content-Type':'application/json'}});if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}}}});
    grid.dataSource.group([{field:'bucket',dir:'asc',aggregates:agg}]);
  },agg);
  await waitState({total:200,recordTotal:100000,expandedGroups:0});
  await jump(150);await page.waitForFunction(()=>!!document.querySelector('tr[data-virtual-index="150"][data-virtual-kind=group]'));
  await toggle('Bucket: 150 (500)');await waitState({total:700,expandedGroups:1});
  await dataAt(151,75001);
  await jump(650);await dataAt(650,75500);
  assert.equal(await page.locator('tr[data-virtual-kind=footer]').count(),0);
  await toggle('Bucket: 151 (500)');
  assert.match(await page.locator('.hao-grid-status').innerText(),/expansion limit/);
  assert.equal((await state()).expandedGroups,1);
  await jump(150);await page.waitForFunction(()=>!!document.querySelector('tr[data-virtual-index="150"][data-virtual-kind=group]'));
  await page.evaluate(()=>grid.collapseGroup(document.querySelector('tr[data-virtual-index="150"]')));
  await waitState({total:200,expandedGroups:0});
  assert.ok(requests.some(r=>r.kind==='window'&&r.q.skip===600&&!r.q.includeFooters));
 });
 await test('reject duplicate record overlap and inconsistent group aggregate metadata between cache pages',async()=>{
  await init();await expandNorthA();
  await jump(200);await dataAt(200,397);
  corrupt={kind:'duplicate',offset:300};await jump(300);
  await page.waitForFunction(()=>grid.virtualState().error?.includes('overlap'));
  corrupt=null;await page.locator('[data-action=retry]').click();await waitState({total:25006});await dataAt(300,597);
  await jump(0);await dataAt(2,1);
  corrupt={kind:'groupAggregate',offset:25000};await jump(25002);
  await page.waitForFunction(()=>grid.virtualState().error?.includes('group aggregates changed'));
  assert.equal(await page.evaluate(()=>grid.virtualAggregates()),null);
  corrupt=null;await page.locator('[data-action=retry]').click();await waitState({total:25006});
  await jump(0);await dataAt(2,1);
  // Changing revision during lazy expansion invalidates the entire prior snapshot.
  corrupt={kind:'revision',offset:0};await toggle('Area: North');
  await page.waitForFunction(()=>grid.virtualState().error?.includes('revision'));
  assert.equal(await page.locator('tr[data-virtual-kind]').count(),0);
 });
 await test('deterministic delayed primary ungroup/regroup keeps actual clean old data and rejects Core false positives',async()=>{
  await init();await waitState({total:2,recordTotal:100000});
  await page.waitForFunction(()=>grid.dataSource.data().at(0)?.field==='area');
  assert.equal(await page.evaluate(()=>grid.dataSource.hasChanges()),false);
  let release;
  primaryHold=new Promise(r=>{release=r});
  try{
    await page.evaluate(()=>grid.dataSource.group([]));
    for(let i=0;i<100&&!requests.some(r=>r.kind==='primary'&&!r.done&&!r.q.group?.length);i++)await sleep(5);
    assert.ok(requests.some(r=>r.kind==='primary'&&!r.done&&!r.q.group?.length),'ungroup primary request blocked by false positive');
    const during=await page.evaluate(()=>({descriptor: grid.dataSource.group().length, oldField:grid.dataSource.data().at(0).field, corePending:grid.dataSource.hasChanges(), guardPending:grid._remoteVirtual.hasPendingChanges()}));
    assert.deepEqual(during,{descriptor:0,oldField:'area',corePending:true,guardPending:false});
    await waitState({total:100000,recordTotal:100000});await dataAt(0,1);
  }finally{primaryHold=null;release()}
  await page.waitForFunction(()=>grid.dataSource.data().at(0)?.id===1);
  assert.equal(await page.evaluate(()=>grid.dataSource.hasChanges()),false);
  primaryHold=new Promise(r=>{release=r});
  try{
    await page.evaluate(agg=>grid.dataSource.group(['area','dept'].map(field=>({field,dir:'asc',aggregates:agg}))),agg);
    for(let i=0;i<100&&!requests.some(r=>r.kind==='primary'&&!r.done&&r.q.group?.length===2);i++)await sleep(5);
    assert.ok(requests.some(r=>r.kind==='primary'&&!r.done&&r.q.group?.length===2),'regroup primary request blocked');
    const during=await page.evaluate(()=>({groupLevels:grid.dataSource.group().length,oldFirstId:grid.dataSource.data().at(0).id,guardPending:grid._remoteVirtual.hasPendingChanges()}));
    assert.deepEqual(during,{groupLevels:2,oldFirstId:1,guardPending:false});
    await waitState({total:2,recordTotal:100000});
  }finally{primaryHold=null;release()}
  await page.waitForFunction(()=>grid.dataSource.data().at(0)?.field==='area');
  assert.equal(await page.evaluate(()=>grid._remoteVirtual.hasPendingChanges()),false);
 });
 await test('older primary group response is recognized by its read-start shape while regroup is queued',async()=>{
  await init();await waitState({total:2});await page.waitForFunction(()=>grid.dataSource.data().at(0)?.field==='area');
  let release;primaryHold=new Promise(r=>{release=r});
  try{
    await page.evaluate(()=>{grid.dataSource.read()});
    for(let i=0;i<100&&!requests.some(r=>r.kind==='primary'&&!r.done&&r.q.group?.[0]?.field==='area');i++)await sleep(5);
    assert.ok(requests.some(r=>r.kind==='primary'&&!r.done&&r.q.group?.[0]?.field==='area'));
    await page.evaluate(agg=>grid.dataSource.group([{field:'bucket',dir:'asc',aggregates:agg}]),agg);
    assert.equal(await page.evaluate(()=>grid.dataSource.group()[0].field),'bucket');
  }finally{primaryHold=null;release()}
  await page.waitForFunction(()=>grid.dataSource.data().at(0)?.field==='bucket');
  await waitState({total:200,recordTotal:100000});
  assert.equal(await page.evaluate(()=>grid._remoteVirtual.hasPendingChanges()),false);
 });
 await test('genuine dirty nested and flat records, new group-looking models, and deleted records prevent grouped primary reads',async()=>{
  const primaryCount=()=>requests.filter(r=>r.kind==='primary').length;
  async function verifyBlocked(action){
    const before=primaryCount();
    await page.evaluate(action);
    await page.waitForFunction(()=>grid.virtualState().error?.includes('pending external changes'));
    await page.waitForTimeout(100);
    assert.equal(primaryCount(),before,'a dirty primary read escaped');
    assert.equal(await page.locator('tr[data-row-key]').count(),0);
    assert.equal(await page.evaluate(()=>grid._remoteVirtual.hasPendingChanges()),true);
  }
  await init();await waitState({total:2});await page.waitForFunction(()=>grid.dataSource.data().at(0)?.field==='area');
  await page.evaluate(()=>grid.dataSource.data().at(0).items.at(0).items.at(0).set('amount',999999));
  await verifyBlocked(()=>grid.dataSource.group([]));
  assert.equal(await page.evaluate(()=>grid.dataSource.data().at(0).items.at(0).items.at(0).dirty),true);
  const flat=async()=>{await init();await waitState({total:2});await page.waitForFunction(()=>grid.dataSource.data().at(0)?.field==='area');await page.evaluate(()=>grid.dataSource.group([]));await waitState({total:100000});await page.waitForFunction(()=>grid.dataSource.data().at(0)?.id===1)};
  await flat();await page.evaluate(()=>grid.dataSource.at(0).set('amount',111111));
  await verifyBlocked(()=>grid.dataSource.group({field:'area'}));
  assert.equal(await page.evaluate(()=>grid.dataSource.data().at(0).dirty),true);
  await flat();
  await page.evaluate(()=>grid.sourceNew=grid.dataSource.add({field:'area',value:'North',hasSubgroups:false,items:[{id:5}],aggregates:{},area:'North',dept:'A',amount:5}));
  assert.equal(await page.evaluate(()=>grid.sourceNew.isNew()),true);
  await verifyBlocked(()=>grid.dataSource.group({field:'area'}));
  await flat();await page.evaluate(()=>grid.dataSource.remove(grid.dataSource.at(0)));
  assert.equal(await page.evaluate(()=>grid.dataSource.destroyed().length),1);
  await verifyBlocked(()=>grid.dataSource.group({field:'area'}));
  assert.equal(await page.evaluate(()=>grid.dataSource.destroyed().length),1);
 });
 assert.deepEqual(errors,[]);
}finally{await browser.close();await new Promise(r=>server.close(r))}
