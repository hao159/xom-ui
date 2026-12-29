import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {DataSource} from '../dist/index.js';
import {startServer} from '../demo/server.mjs';
const initial=[{id:1,name:'Alpha',amount:10,group:'A'},{id:'1',name:'Text',amount:20,group:'B'},{id:2,name:'Two',amount:30,group:'A'},{id:3,name:'Three',amount:40,group:'B'}];
const ids=ds=>ds.data().map(r=>r.id);
test('authoritative push batches preserve typed identity, atomicity and detached event order',async()=>{
 const logs=[],changes=[],first=[];
 const ds=new DataSource({data:initial,pageSize:2,batch:true,aggregate:[{field:'amount',aggregate:'sum'}],events:{push(e){assert.equal(this,ds);assert.equal(e.sender,ds);first.push([e.kind,e.type,e.items.map(r=>r.name)]);e.ids.length=0;e.items[0].name='listener mutation';}}});
 ds.on('change',e=>changes.push([e.action,e.snapshot.total]));
 ds.on('push',function(e){assert.equal(this,ds);assert.equal(e.sender,ds);logs.push([e.kind,e.type,[...e.ids],e.items.map(r=>r.name)])});
 const u=ds.record(1),uid=u.uid,foreign=new DataSource({data:initial}).record(1),before=ds.snapshot;
 const rejected=[()=>ds.pushInsert(0,[{id:4},{id:2}]),()=>ds.pushInsert(0,[{id:4},{id:4}]),()=>ds.pushInsert(0,[{id:4},null]),()=>ds.pushInsert(99,[]),()=>ds.pushUpdate([{id:1,name:'bad'},{id:5,name:'unknown'}]),()=>ds.pushUpdate([{id:1},{id:5}],{upsert:'yes'}),()=>ds.pushMoveAt(0,[u,foreign]),()=>ds.pushMoveAt(0,[1,1]),()=>ds.pushMoveAt(99,[1]),()=>ds.pushMoveAt(0,Array(1)),()=>ds.pushDestroy([1,7]),()=>ds.pushCreate(Array.from({length:10001},(_,i)=>({id:i+10})))];
 for(const f of rejected)assert.throws(f);assert.deepEqual(ds.snapshot,before);assert.deepEqual(ds.data(),initial);assert.deepEqual(logs,[]);
 const rows=[{id:4,name:'Four',amount:5,group:'A'},{id:'4',name:'Text four',amount:6,group:'B'}];
 await ds.pushInsert(1,rows);rows[0].name='caller mutation';assert.deepEqual(ids(ds),[1,4,'4','1',2,3]);assert.equal(ds.get(4).name,'Four');assert.equal(ds.get(1).name,'Alpha');assert.equal(ds.aggregates().amount.sum,111);
 await ds.pushMove(2,[ds.record('1'),ds.at(1)]);assert.deepEqual(ids(ds),[1,'4','1',4,2,3]);await ds.pushMove(3,0);assert.deepEqual(ids(ds),[3,1,'4','1',4,2]); // legacy numeric/numeric
 await ds.pushMoveAt(0,2);assert.deepEqual(ids(ds),[2,3,1,'4','1',4]);
 const n=logs.length;await ds.pushMoveAt(0,[2,3]);assert.equal(logs.length,n);
 await ds.pushUpdate([{id:1,name:'One updated',amount:22},{id:8,name:'Eight',amount:8,group:'A'}],{upsert:true});assert.deepEqual(ids(ds),[2,3,1,'4','1',4,8]);assert.equal(ds.get(1).group,'A');assert.equal(u.uid,uid);assert.equal(u.available,true);assert.equal(ds.aggregates().amount.sum,131);
 await ds.pushDestroy([ds.record('1'),ds.record(4)]);assert.equal(ds.get('1'),undefined);assert.equal(ds.get(4),undefined);assert.equal(ds.aggregates().amount.sum,106);
 assert.deepEqual(logs,[['insert','create',[4,'4'],['Four','Text four']],['move','move',['1',4],['Text','Four']],['move','move',[3],['Three']],['move','move',[2],['Two']],['update','update',[1,8],['One updated','Eight']],['destroy','destroy',['1',4],['Text','Four']]]);assert.equal(first.length,logs.length);assert.equal(ds.hasChanges(),false);assert.equal(changes.length,logs.length);
 await ds.add({id:99,name:'Draft',group:'A',amount:99});const dirty=ds.snapshot;assert.throws(()=>ds.pushInsert(0,{id:100}),/pending/);assert.throws(()=>ds.pushMoveAt(0,1),/pending/);assert.throws(()=>ds.pushUpdate({id:1,name:'bad'}),/pending/);assert.throws(()=>ds.pushDestroy([1]),/pending/);assert.deepEqual(ds.snapshot,dirty);await ds.cancelChanges();assert(!ds.hasChanges());assert.equal(logs.length,6);
 let nested;const stop=ds.on('change',e=>{if(e.action==='push'&&e.snapshot.total===6&&!nested){nested=ds.pushUpdate({id:9,name:'Nested'})}});await ds.pushCreate({id:9,name:'Outer',amount:1,group:'B'});await nested;stop();assert.deepEqual(logs.slice(-2),[['create','create',[9],['Outer']],['update','update',[9],['Nested']]]);assert.equal(ds.get(9).name,'Nested');
 ds.dispose();assert.throws(()=>ds.pushInsert(0,{id:101}));
});
test('schema push validation is atomic, remote source cannot turn push into outbound mutation',async()=>{
 const model={id:'id',fields:{id:{type:'number',editable:false},amount:{type:'number'},name:{type:'string'}}};
 const ds=new DataSource({schema:{model},data:[{id:1,amount:2,name:'A'}]});const start=ds.snapshot;
 assert.throws(()=>ds.pushInsert(0,[{id:2,amount:'3'},{id:'3',amount:4}]),/normalized/);assert.deepEqual(ds.snapshot,start);
 await ds.pushInsert(1,[{id:2,amount:'3',name:'B'},{id:3,amount:'4',name:'C'}]);assert.equal(ds.get(2).amount,3);
 const same=ds.snapshot;assert.throws(()=>ds.pushUpdate([{id:2,amount:'9'},{id:3,amount:'invalid'}]));assert.deepEqual(ds.snapshot,same);await ds.pushUpdate([{id:2,amount:'9'},{id:4,amount:'10',name:'D'}],{upsert:true});assert.equal(ds.get(2).amount,9);assert.equal(ds.get(4).amount,10);
 let reentrant,trigger=false;const parsed={id:'id',fields:{id:{type:'number'},amount:{type:'number',parse(v){if(trigger){trigger=false;void reentrant.replace([{id:99,amount:99}])}return Number(v)}}}};reentrant=new DataSource({schema:{model:parsed},data:[{id:1,amount:1}]});let emits=0;reentrant.on('push',()=>{emits++});trigger=true;assert.throws(()=>reentrant.pushInsert(0,[{id:2,amount:2},{id:3,amount:3}]),/changed during push validation/);assert.deepEqual(reentrant.data(),[{id:99,amount:99}]);assert.equal(emits,0);
 const {server,url}=await startServer();try{for(const complete of [false,true]){
  let reads=0,writes=0;const remote=new DataSource(complete?{serverPaging:false,clientReadLimit:10,read:async()=>{reads++;return {data:initial,total:initial.length}}}:{pageSize:5,read:async(q,signal)=>{reads++;const r=await fetch(url+'/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(q),signal});return r.json()},batch:true,commitBatch:async()=>{writes++;throw Error('not expected')}});
  await remote.read();const snapshot=remote.snapshot;assert.throws(()=>remote.pushUpdate({id:1,amount:22}),/refresh/);assert.throws(()=>remote.pushInsert(0,{id:9}),/refresh/);assert.throws(()=>remote.pushMoveAt(0,1),/refresh/);assert.throws(()=>remote.pushDestroy(1),/refresh/);assert.deepEqual(remote.snapshot,snapshot);assert.equal(reads,1);assert.equal(writes,0);remote.dispose()
 }}finally{await new Promise(r=>server.close(r))}
});
test('actual Grid authoritative insert and move with filtered/grouped totals on desktop and touch',{timeout:90000},async()=>{
 const {server,url}=await startServer();let b;try{b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
 for(const mobile of [false,true]){
  const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:850},isMobile:mobile,hasTouch:mobile});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/layout.html');
  await p.evaluate(async rows=>{
   const {DataSource,Grid}=await import('/dist/index.js');const host=document.createElement('main'),bar=document.createElement('div'),gridHost=document.createElement('div');host.id='push-host';host.append(bar,gridHost);document.body.replaceChildren(host);
   const ds=new DataSource({data:rows,batch:true,pageSize:2,aggregate:[{field:'amount',aggregate:'sum'}]});const grid=new Grid(gridHost,{dataSource:ds,columns:['id','name',{field:'amount',type:'number'},{field:'group'}],height:420,selectable:'multiple',persistSelection:true});const audit=[];
   ds.on('push',e=>audit.push([e.kind,e.ids,e.items.map(r=>r.amount)]));const actions={insert:()=>ds.pushInsert(0,[{id:4,name:'Four',amount:5,group:'A'},{id:'4',name:'Text four',amount:6,group:'B'}]),move:()=>ds.pushMove(0,[ds.record('1'),ds.record(2)]),filter:()=>ds.filter({field:'group',operator:'eq',value:'A'}),group:()=>ds.group([{field:'group',dir:'asc',aggregates:[{field:'amount',aggregate:'sum'}]}]),delete:()=>ds.pushDestroy([4])};for(const [id,fn]of Object.entries(actions)){const button=document.createElement('button');button.type='button';button.id=id;button.textContent=id;button.addEventListener('click',()=>void fn());bar.append(button)}window.pushCase={ds,grid,audit};
  },initial);
  const click=async id=>mobile?p.locator('#'+id).tap():p.locator('#'+id).click();const ready=async(ids,total,sum)=>p.waitForFunction(({ids,total,sum})=>{const {ds,grid}=pushCase;return ds.snapshot.settled&&ds.total()===total&&ds.aggregates().amount.sum===sum&&JSON.stringify(grid.items().map(tr=>grid.dataItem(tr)?.id))===JSON.stringify(ids)},{ids,total,sum});
  await ready([1,'1'],4,100);await click('insert');await ready([4,'4'],6,111);await click('move');await ready(['1',2],6,111);await click('filter');await ready([2,4],3,45);
  await click('group');await p.waitForFunction(()=>pushCase.ds.snapshot.groups?.[0]?.aggregates.amount.sum===45&&document.querySelector('#push-host .xv-group-row'));
  await click('delete');await ready([2,1],2,40);assert.equal(await p.evaluate(()=>pushCase.ds.snapshot.groups[0].aggregates.amount.sum),40);assert.deepEqual(await p.evaluate(()=>pushCase.audit),[['insert',[4,'4'],[5,6]],['move',['1',2],[20,30]],['destroy',[4],[5]]]);assert.equal(await p.evaluate(()=>pushCase.ds.pendingCount()),0);assert.deepEqual(errors,[]);await p.close();
 }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});
