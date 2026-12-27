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
const source=Array.from({length:48},(_,i)=>({id:i+1,team:['East','North','South'][i%3],state:i%2?'Open':'Closed',amount:(i+1)*10,name:'Order '+(i+1)}));
const clone=o=>structuredClone(o),wait=ms=>new Promise(r=>setTimeout(r,ms));
const isFilter=(row,f)=>{
  if(!f)return true;if(f.filters)return f.logic==='or'?f.filters.some(x=>isFilter(row,x)):f.filters.every(x=>isFilter(row,x));
  const a=row[f.field],b=f.value;
  if(f.operator==='eq')return a===b;
  if(f.operator==='contains')return String(a).toLowerCase().includes(String(b).toLowerCase());
  if(f.operator==='gte')return a>=b;
  if(f.operator==='gt')return a>b;
  if(f.operator==='lte')return a<=b;
  if(f.operator==='lt')return a<b;
  return true;
};
function aggregates(rows,descriptors=[]){
 const out={};for(const {field,aggregate} of descriptors){const values=rows.map(r=>r[field]);const nums=values.filter(x=>typeof x==='number');const sum=nums.reduce((a,b)=>a+b,0);
 const value=aggregate==='count'?rows.length:aggregate==='sum'?sum:aggregate==='average'?nums.length?sum/nums.length:null:aggregate==='min'?nums.length?Math.min(...nums):null:aggregate==='max'?nums.length?Math.max(...nums):null:undefined;
 (out[field]??={})[aggregate]=value;
 }return out;
}
function grouped(page,full,groups,mode){
 const g=groups[0],key=g.field,keys=[...new Set(page.map(r=>r[key]))];
 return keys.map(value=>{const all=full.filter(r=>r[key]===value),visible=page.filter(r=>r[key]===value),hasSubgroups=groups.length>1;
  return {field:key,value,hasSubgroups,items:hasSubgroups?grouped(visible,all,groups.slice(1),mode):visible,aggregates:aggregates(all,g.aggregates),...(mode==='noGroupCount'?{}:{itemCount:all.length})};
 });
}
function answer(q,mode){
 const groups=q.group??[],sort=[...groups,...(q.sort??[]),{field:'id',dir:'asc'}];
 let rows=source.filter(r=>isFilter(r,q.filter));
 rows.sort((a,b)=>{for(const s of sort){if(a[s.field]===b[s.field])continue;return (a[s.field]<b[s.field]?-1:1)*(s.dir==='desc'?-1:1)}return 0});
 if(mode==='exportShrink'&&q.take>10)rows=rows.slice(1);
 const total=rows.length,skip=Number(q.skip??0),take=Number(q.take??total),page=rows.slice(skip,skip+take);
 if(mode==='partial'&&page.length)page.pop();
 if(mode==='duplicate'&&page.length>1)page[1]=page[0];
 const result={total,aggregates:aggregates(rows,q.aggregate),data:page,groups:groups.length?grouped(page,rows,groups,mode):[]};
 if(mode==='missingGlobal')delete result.aggregates.amount;
 if(mode==='badGlobal')result.aggregates.amount.sum='100';
 if(mode==='missingGroup'&&result.groups[0])delete result.groups[0].aggregates.amount;
 if(mode==='wrongGroup'&&result.groups[0])result.groups[0].field='bogus';
 if(mode==='badMember'&&result.groups[0]){let n=result.groups[0];while(n.hasSubgroups)n=n.items[0];n.items[0]={...n.items[0],team:'Mismatch'}}
 if(mode==='badSubgroup'&&result.groups[0])result.groups[0].hasSubgroups=false;
 if(mode==='badTotal')result.total=-1;
 if(mode==='noGroupCount'&&result.groups[0])delete result.groups[0].aggregates.team;
 if(mode==='appError')return {errors:'Business rule: test rejected.'};
 if(mode==='badParse')return {data:'INVALID',total};
 return result;
}
let requests=[],mode='valid',slow=false;
const errors=[];
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/jquery.js'){res.writeHead(200,{'Content-Type':'text/javascript'});res.end(jquery);return}
 if(url.pathname==='/bundle.js'){res.writeHead(200,{'Content-Type':'text/javascript'});res.end(bundle.outputFiles[0].contents);return}
 if(url.pathname==='/grid.css'){res.writeHead(200,{'Content-Type':'text/css'});res.end(css);return}
 if(url.pathname==='/report'){const q=JSON.parse(url.searchParams.get('q')??'{}');requests.push(clone(q));const result=answer(q,mode);if(slow&&q.skip===5)await wait(250);
 res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(url.searchParams.has('wrapped')?{result}:result));return}
 if(url.pathname==='/'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/grid.css"><script src="/jquery.js"></script><script src="/bundle.js"></script><div id="fixture"></div>');return}
 res.writeHead(404);res.end();
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:await chromiumBinary.executablePath(),args:[...chromiumBinary.args,'--no-sandbox'],headless:true});
const page=await browser.newPage({viewport:{width:1280,height:900},acceptDownloads:true});page.setDefaultTimeout(7000);page.on('pageerror',e=>errors.push(e.message));
const rowIds=()=>page.evaluate(()=>Array.from(grid.items(),r=>grid.dataItem(r).id));
const settle=()=>page.waitForFunction(()=>window.grid&&!grid._reportReadPending&&!grid.node.matches('[aria-busy=true]'));
const loaded=async n=>{await settle();await page.waitForFunction(n=>grid.items().length===n,n);assert.equal(await page.locator('.xom-grid-error').count(),0)};
async function reset(options={}){
 requests=[];mode='valid';slow=false;errors.length=0;
 await page.goto(base);
 await page.evaluate(options=>{
   window.model={id:'id',fields:{id:{type:'number'},team:{type:'string'},state:{type:'string'},amount:{type:'number'},name:{type:'string'}}};
   window.amountAgg=['sum','average','min','max'];window.global=amountAgg.map(aggregate=>({field:'amount',aggregate}));
   window.allAgg=[...global,{field:'id',aggregate:'count'}];
   window.config={transport:{read:{url:'/report',dataType:'json'},parameterMap:q=>({q:JSON.stringify(q)})},
     schema:{data:'data',groups:'groups',total:'total',aggregates:'aggregates',model},
     pageSize:5,serverPaging:true,serverGrouping:true,serverSorting:true,serverFiltering:true,serverAggregates:true,
     group:[{field:'team'},{field:'state'}],aggregate:allAgg};
   if(options.ungrouped)config.group=[];
   if(options.noAgg){config.aggregate=[]}
   if(options.nativeGroupPaging)config.groupPaging=true;
   if(options.wrapped){config.transport.read.url='/report?wrapped=1';config.schema.parse=r=>{if(r.result?.data==='INVALID')throw Error('Synthetic schema parse error');return r.result};config.schema.groups=r=>r.groups;config.schema.total=r=>r.total;config.schema.aggregates=r=>r.aggregates;config.schema.errors=r=>r.errors}
   const cols=[{field:'id',aggregates:options.noAgg?[]:['count'],width:100},{field:'team',width:170,...(options.noAgg?{}:{aggregates:['count']}),...(options.wholeHeader?{groupHeaderTemplate:ctx=>'Whole '+ctx.value+' / '+ctx.aggregates.amount.sum+' / '+ctx.items.length}:{})},
     {field:'state',width:160},{field:'amount',width:160,aggregates:options.noAgg?[]:amountAgg,...(options.noAgg?{}:{
        groupHeaderColumnTemplate:'G #: sum #',groupFooterTemplate:ctx=>'Subtotal '+ctx.sum+' / '+ctx.group.value+' / '+ctx.amount.group.value,
        footerTemplate:ctx=>'Total '+ctx.sum+' / '+ctx.data.amount.average+' / '+ctx.id.count})},{field:'name',width:200}];
   if(options.external){
     // Existing source must retain its original identity and explicit group descriptors.
     config.group=config.group.map(g=>({...g,aggregates:[...allAgg,{field:'team',aggregate:'count'}]}));
     window.ds=new kendo.data.DataSource(config);
   }
   $('#fixture').xomGrid({dataSource:options.external?ds:config,columns:cols,sortable:true,filterable:{mode:'row'},pageable:{refresh:true,input:true,pageSizes:[5,10,20]},groupable:true,selectable:'multiple,row',persistSelection:true,autoBind:!options.noBind,csv:{allPages:true,fileName:'grouped-orders.csv'}});
   window.grid=$('#fixture').data('xomGrid');
 },options);
 if(!options.noBind&&!options.nativeGroupPaging)await loaded(5);
}
try{
 await test('HTTP ordinary server record paging + two nested groups + full query/group aggregate contracts',async()=>{
  await reset();
  assert.deepEqual(await rowIds(),[1,7,13,19,25]);
  assert.equal(await page.evaluate(()=>grid.dataSource.total()),48);
  assert.match(await page.locator('.xom-grid-footer-row').textContent(),/Total 11760 \/ 245 \/ 48/);
  assert.match(await page.locator('.xom-grid-group-row').first().textContent(),/team: East \(16\)/);
  assert.match(await page.locator('.xom-grid-group-row').nth(1).textContent(),/state: Closed \(8\)/);
  assert.match(await page.locator('.xom-grid-group-row').first().textContent(),/G 3760/);
  assert.match(await page.locator('.xom-grid-group-footer').first().textContent(),/Subtotal 1760 \/ Closed \/ Closed/);
  assert.equal(await page.locator('.xom-grid-group-row').first().locator('td').count(),5);
  assert.deepEqual(requests[0].group.map(g=>g.field),['team','state']);
  for(const g of requests[0].group){assert(g.aggregates.some(a=>a.field==='amount'&&a.aggregate==='average'));assert(g.aggregates.some(a=>a.field==='team'&&a.aggregate==='count'))}
  assert.equal(requests[0].take,5);
  await page.locator('[data-action=toggleGroup]').first().click();assert.equal(await page.locator('.xom-grid-data-row').count(),0);
  await page.locator('[data-action=toggleGroup]').first().click();assert.equal(await page.locator('.xom-grid-data-row').count(),5);
  await page.locator('button[aria-label="Page 2"]').click();await loaded(5);
  assert.deepEqual(await rowIds(),[31,37,43,4,10]);
  assert.match(await page.locator('.xom-grid-group-row').first().textContent(),/team: East \(16\)/);
  assert.match(await page.locator('.xom-grid-footer-row').textContent(),/Total 11760/);
  assert.equal(requests.at(-1).skip,5);
 });
 await test('Header/group templates, sorting filtering and regrouping reset the page, aggregate descriptors retained',async()=>{
  await reset({wholeHeader:true});
  assert.match(await page.locator('.xom-grid-group-row').first().textContent(),/Whole East \/ 3760 \/ 1/);
  assert.equal(await page.locator('.xom-grid-group-row').first().locator('td').count(),1);
  await page.locator('button[data-page="3"]').click();await loaded(5);
  await page.locator('th [data-action=sort]').filter({hasText:'amount'}).click();await loaded(5);
  assert.equal(requests.at(-1).skip,0);assert.equal(requests.at(-1).sort[0].field,'amount');
  await page.locator('th [data-action=sort]').filter({hasText:'amount'}).click();await loaded(5);assert.deepEqual(await rowIds(),[43,37,31,25,19]);
  await page.locator('input[aria-label="Filter: team"]').fill('North');await page.locator('input[aria-label="Filter: team"]').press('Enter');
  await loaded(5);assert.equal(await page.evaluate(()=>grid.dataSource.total()),16);assert.match(await page.locator('.xom-grid-footer-row').textContent(),/Total 3920 \/ 245 \/ 16/);
  assert.equal(requests.at(-1).skip,0);
  await page.locator('.xom-grid-group-chip button[data-action=ungroup]').last().click();await loaded(5);assert.equal(requests.at(-1).group.length,1);assert.equal(requests.at(-1).group[0].field,'team');
  await page.locator('.xom-grid-group-chip button[data-action=ungroup]').first().click();await loaded(5);assert.equal(requests.at(-1).group.length,0);assert.equal(await page.locator('.xom-grid-group-row').count(),0);
  await page.locator('button[aria-label="Clear team"]').click();await loaded(5);assert.equal(await page.evaluate(()=>grid.dataSource.total()),48);
 });
 await test('Group count fallback does not label page fragments as full group counts',async()=>{
  await reset({noAgg:true});
  mode='noGroupCount';await page.evaluate(()=>{grid.dataSource.read()});await loaded(5);
  assert.match(await page.locator('.xom-grid-group-row').first().textContent(),/\(5 loaded\)/);
 });
 await test('Malformed server reports fail closed without a numeric footer or stale records; retry restores',async()=>{
  await reset();
  for(const bad of ['missingGlobal','badGlobal','missingGroup','wrongGroup','badMember','badSubgroup','partial','duplicate','badTotal']){
    mode=bad;await page.evaluate(()=>{grid.dataSource.read()});await settle();
    assert.equal(await page.locator('.xom-grid-data-row').count(),0,bad);
    assert.equal(await page.locator('.xom-grid-footer-row').count(),0,bad);
    assert.match(await page.locator('.xom-grid-error').textContent(),/Invalid server report/,bad);
    assert.equal(await page.evaluate(async()=>{try{await grid.saveAsCSV();return false}catch{return true}}),true,bad);
    mode='valid';await page.locator('button[data-action=retry]').click();await loaded(5);
  }
  assert.deepEqual(errors,[]);
 });
 await test('Function schema.parse, groups, total and aggregates; parsing errors and user errors fail safely; state roundtrip',async()=>{
  await reset({wrapped:true});
  assert.match(await page.locator('.xom-grid-footer-row').textContent(),/11760/);
  const state=await page.evaluate(()=>({schemaFunction:typeof grid.getOptions().dataSource.schema.parse,fields:grid.getOptions().dataSource.group.map(g=>g.field)}));
  assert.deepEqual(state,{schemaFunction:'function',fields:['team','state']});
  await page.evaluate(()=>grid.setOptions(grid.getOptions()));await loaded(5);
  mode='badParse';await page.evaluate(()=>{grid.dataSource.read()});await settle();assert.match(await page.locator('.xom-grid-error').textContent(),/schema.parse failed/);
  mode='valid';await page.locator('button[data-action=retry]').click();await loaded(5);
  mode='appError';await page.evaluate(()=>{grid.dataSource.read()});await settle();assert.equal(await page.locator('.xom-grid-data-row').count(),0);assert.equal(await page.locator('.xom-grid-footer-row').count(),0);
 });
 await test('Shared DataSource works unchanged, malformed simple schema response clears Grid and can retry',async()=>{
  await reset({external:true});
  assert.equal(await page.evaluate(()=>grid.dataSource===ds),true);
  mode='missingGlobal';await page.evaluate(()=>{ds.read()});await settle();
  assert.equal(await page.locator('.xom-grid-footer-row').count(),0);assert.match(await page.locator('.xom-grid-error').textContent(),/Invalid server report/);
  mode='valid';await page.locator('button[data-action=retry]').click();await loaded(5);
  assert.equal(await page.evaluate(()=>grid.dataSource===ds),true);
 });
 await test('Slow page followed by filter never paints obsolete grouped summary under the new query',async()=>{
  await reset();slow=true;await page.evaluate(()=>grid.dataSource.page(2));
  await page.waitForFunction(()=>grid._reportReadPending);
  assert.equal(await page.locator('.xom-grid-data-row').count(),0);
  await page.evaluate(()=>grid.dataSource.filter({field:'team',operator:'eq',value:'North'}));
  await loaded(5);assert.equal(await page.evaluate(()=>grid.dataSource.total()),16);
  assert.deepEqual(await page.evaluate(()=>Array.from(grid.items(),r=>grid.dataItem(r).team)),Array(5).fill('North'));
  assert.match(await page.locator('.xom-grid-footer-row').textContent(),/3920/);
 });
 await test('Grouped public CSV allPages export uses a separate query, exact totals and live page preserved',async()=>{
  await reset();await page.locator('button[aria-label="Page 2"]').click();await loaded(5);
  const expected=await rowIds(),download=page.waitForEvent('download');await page.evaluate(()=>grid.saveAsCSV());
  const file=await download,text=await readFile(await file.path(),'utf8');
  assert.match(file.suggestedFilename(),/grouped-orders\.csv/);
  assert.equal(text.trim().split(/\r?\n/).length,49);
  assert.equal(requests.at(-1).take,48);assert.equal(requests.at(-1).group.length,2);
  assert.deepEqual(await rowIds(),expected);assert.equal(await page.evaluate(()=>grid.dataSource.page()),2);
  mode='exportShrink';
  const rejection=await page.evaluate(async()=>{try{await grid.saveAsCSV();return ''}catch(e){return e.message}});
  assert.match(rejection,/changed its total|partial export/);
  assert.deepEqual(await rowIds(),expected);
 });
 await test('Empty query and short final page validate exact cardinality and aggregates',async()=>{
  await reset();await page.evaluate(()=>grid.dataSource.page(10));await loaded(3);
  assert.equal(await page.evaluate(()=>grid.dataSource.total()),48);
  assert.match(await page.locator('.xom-grid-footer-row').textContent(),/11760/);
  await page.evaluate(()=>grid.dataSource.filter({field:'team',operator:'eq',value:'None'}));await settle();
  assert.equal(await page.evaluate(()=>grid.dataSource.total()),0);
  assert.equal(await page.locator('.xom-grid-data-row').count(),0);
  assert.match(await page.locator('.xom-grid-footer-row').textContent(),/Total 0/);
  assert.equal(await page.locator('.xom-grid-error').count(),0);
  await page.evaluate(()=>grid.dataSource.filter({}));await loaded(5);
 });
 await test('Dirty report changes never keep showing old server aggregates as authoritative',async()=>{
  await reset();
  await page.evaluate(()=>grid.dataSource.get(1).set('amount',999));
  await page.waitForFunction(()=>grid._reportTotalsStale===true);
  assert.equal(await page.locator('.xom-grid-group-footer').count(),0);
  assert.match(await page.locator('.xom-grid-footer-row').textContent(),/Server totals pending refresh/);
  assert.equal(await page.evaluate(async()=>{try{await grid.saveAsCSV();return false}catch{return true}}),true);
  await page.evaluate(()=>grid.dataSource.cancelChanges());
  await loaded(5);
  assert.match(await page.locator('.xom-grid-footer-row').textContent(),/Total 11760/);
 });
 await test('Unsupported native groupPaging is explicit and does not send a misleading read',async()=>{
  await reset({nativeGroupPaging:true});
  assert.equal(await page.locator('.xom-grid-data-row').count(),0);
  assert.match(await page.locator('.xom-grid-error').textContent(),/groupPaging is not supported/);
  assert.equal(requests.length,0);
 });
 assert.deepEqual(errors,[]);
}finally{await browser.close();await new Promise(r=>server.close(r))}
