import test from 'node:test';import assert from 'node:assert/strict';import http from 'node:http';
import {chromium} from 'playwright-core';import sp from '@sparticuz/chromium';import {mkdir} from 'node:fs/promises';
import {DataSource} from '../dist/index.js';import {startServer} from '../demo/server.mjs';
test('OData v2 and v4 real HTTP paging, escaped filters, invalid descriptors and truncated pages',async()=>{
 const {server,url}=await startServer();let inspect;try{
 const calls=[];server.on('request',req=>calls.push(req.url));
 for(const [type,version] of [['odata',2],['odata-v4',4]]){
  const path=url+'/api/odata-v'+version,ds=new DataSource({type,transport:{read:path+'?tenant=demo'},pageSize:2,schema:{model:{id:'id',fields:{id:{type:'number'},amount:{type:'number'}}}}});
  await ds.read();assert(ds.snapshot.settled,ds.snapshot.error?.message);assert.equal(ds.total(),5);assert.deepEqual(ds.data().map(r=>r.id),[1,2]);await ds.page(2);assert.deepEqual(ds.data().map(r=>r.id),[3,4]);await ds.sort([{field:'amount',dir:'asc'}]);assert.deepEqual(ds.data().map(r=>r.id),[2,4]);
  await ds.filter({field:'name',operator:'contains',value:"O'Brien & Sons"});assert(ds.snapshot.settled,ds.snapshot.error?.message);assert.equal(ds.total(),1);assert.equal(ds.data()[0].id,1);
  const request=new URL(calls.at(-1),url);assert.equal(request.searchParams.get('tenant'),'demo');assert.equal(request.searchParams.get('$filter'),version===4?"(name ne null and contains(tolower(name),'o''brien & sons') eq true)":"(name ne null and substringof('o''brien & sons',tolower(name)) eq true)");assert.equal(request.searchParams.get(version===4?'$count':'$inlinecount'),version===4?'true':'allpages');assert(!request.search.includes('+'));assert.equal(request.searchParams.get('$top'),'2');
  const n=calls.length;await ds.group([{field:'name',dir:'asc'}]);assert.match(ds.snapshot.error.message,/grouping/);await ds.setQuery({group:[],filter:{field:'name) eq true or (name',operator:'eq',value:'x'}});assert.match(ds.snapshot.error.message,/field path/);await ds.setQuery({filter:{field:'name',operator:'eq',value:'x',strictType:true}});assert.match(ds.snapshot.error.message,/strictType/);assert.equal(calls.length,n);
  const short=new DataSource({type,transport:{read:path+'?short=1'},pageSize:2});await short.read();assert(!short.snapshot.settled);assert.match(short.snapshot.error.message,/page or count/);
  const pre=new DataSource({type,transport:{read:path+'?$filter=foo'}});await pre.read();assert.match(pre.snapshot.error.message,/predefine/);assert.throws(()=>new DataSource({type,transport:{read:{url:path,method:'POST'}}}),/OData/);assert.throws(()=>new DataSource({type,transport:{read:path},batch:true}),/read-only/);
  ds.dispose();short.dispose();pre.dispose();
 }
 // Capture exact nested expression independently of the narrowly scoped demo evaluator.
 let received;inspect=http.createServer((req,res)=>{received=new URL(req.url,'http://localhost');res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify({value:[],'@odata.count':0}))});await new Promise(r=>inspect.listen(0,'127.0.0.1',r));
 const ds=new DataSource({type:'odata-v4',transport:{read:'http://127.0.0.1:'+inspect.address().port},filter:{logic:'or',filters:[{field:'parent.date',operator:'gte',value:new Date('2024-02-29T12:00:00Z')},{logic:'and',filters:[{field:'paid',operator:'eq',value:false},{field:'note',operator:'isnotempty'}]}]}});
 await ds.read();assert(ds.snapshot.settled,ds.snapshot.error?.message);assert.equal(received.searchParams.get('$filter'),"((parent/date ne null and parent/date ge 2024-02-29T12:00:00.000Z) or (paid eq false and (note ne null and note ne '')))");assert.equal(ds.total(),0);
 assert.throws(()=>new DataSource({type:'signalr',transport:{read:url}}),/Unsupported/);assert.throws(()=>new DataSource({type:'odata'}),/explicit/);
 }finally{if(inspect)await new Promise(r=>inspect.close(r));await new Promise(r=>server.close(r))}
});
test('Chromium Grid OData collection actual header sorting, search and paging desktop and mobile',async()=>{
 const {server,url}=await startServer();let browser;try{
 browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
 for(const [type,config] of [['odata-v4',{viewport:{width:1280,height:850}}],['odata',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}]]){
  const p=await browser.newPage(config);const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/grid-uid.html');
  await p.evaluate(async type=>{const {DataSource,Grid}=await import('/dist/index.js');document.body.replaceChildren();const host=document.createElement('div');host.style.width='100%';document.body.append(host);const ds=new DataSource({type,transport:{read:type==='odata'?'/api/odata-v2':'/api/odata-v4'},pageSize:2});const grid=new Grid(host,{dataSource:ds,columns:[{field:'name',title:'Tên khách'},{field:'amount',title:'Số tiền'}],sortable:true,pageable:true,filterMode:'row'});window.odataDemo={ds,grid};await ds.read()},type);
  await p.waitForFunction(()=>odataDemo.ds.snapshot.settled&&document.querySelector('tbody tr[data-row-id]'));
  await p.locator('thead th[data-field="amount"]').getByRole('button').first().click();await p.waitForFunction(()=>odataDemo.ds.snapshot.settled&&odataDemo.ds.data()[0]?.id===2);
  // Assert actual filter row control, then page through the filtered collection.
  const filter=p.locator('thead input').first();await filter.fill('an');await p.waitForFunction(()=>odataDemo.ds.snapshot.settled&&odataDemo.ds.snapshot.total===2);
  await filter.fill('');await p.waitForFunction(()=>odataDemo.ds.snapshot.settled&&odataDemo.ds.snapshot.total===5);
  await p.getByRole('button',{name:'Trang sau',exact:true}).click();await p.waitForFunction(()=>odataDemo.ds.snapshot.settled&&odataDemo.ds.query.offset===2);assert.equal(await p.locator('tbody tr[data-row-id]').count(),2);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));assert.deepEqual(errors,[]);await mkdir('artifacts',{recursive:true});await p.screenshot({path:config.isMobile?'artifacts/alpha45-odata-mobile.png':'artifacts/alpha45-odata-desktop.png'});await p.close()
 }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
test('OData malformed counts and redirects fail closed, canceled requests cannot overwrite new page',async()=>{
 let calls=[];const srv=http.createServer(async(req,res)=>{const u=new URL(req.url,'http://localhost');calls.push(u.pathname);const response=(v,status=200)=>{if(!res.destroyed){res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify(v))}};
 if(u.pathname==='/redirect'){res.writeHead(302,{location:'/unexpected'});res.end();return}
 if(u.pathname==='/bad'){response({value:[], '@odata.count':u.searchParams.get('count')});return}
 if(u.pathname==='/ambiguous'){response({value:[],'@odata.count':0,'@count':1});return}
 if(u.pathname==='/next'){response({value:[], '@odata.count':2,'@odata.nextLink':'/unexpected'});return}
 const skip=Number(u.searchParams.get('$skip'));if(skip===0)await new Promise(r=>setTimeout(r,250));response({value:[{id:skip+1}], '@odata.count':2})});
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+srv.address().port;
 try{for(const path of ['/bad?count=-1','/bad?count=00','/bad?count=9007199254740992','/bad?count=2.5','/ambiguous','/next','/redirect']){const ds=new DataSource({type:'odata-v4',transport:{read:url+path},pageSize:1});await ds.read();assert(!ds.snapshot.settled,path);assert(ds.snapshot.error,path);ds.dispose()}
 const outcomes=[],ds=new DataSource({type:'odata-v4',transport:{read:url+'/rows'},pageSize:1,events:{requestEnd:e=>outcomes.push(e.outcome)}});const first=ds.read();await new Promise(r=>setTimeout(r,25));await ds.page(2);await first;assert(ds.snapshot.settled);assert.equal(ds.data()[0].id,2);assert(outcomes.includes('aborted'));assert(!calls.includes('/unexpected'));ds.dispose();
 }finally{await new Promise(r=>srv.close(r))}
});
