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

test('revision-attested complete HTTP push create update destroy recomputes whole collection on desktop and touch',{timeout:90000},async()=>{
 const {createServer}=await import('node:http');const {server,url}=await startServer();let b,feed,rows,rev,reads,writes,gate;
 try{
  feed=createServer(async(req,res)=>{
   res.setHeader('access-control-allow-origin',url);res.setHeader('content-type','application/json');
   if(req.method!=='GET'){writes++;res.writeHead(405).end();return}reads++;if(gate){gate.entered();await gate.wait}
   res.end(JSON.stringify({data:rows,total:rows.length,revision:rev}));
  });await new Promise(r=>feed.listen(0,'127.0.0.1',r));const endpoint='http://127.0.0.1:'+feed.address().port+'/collection';
  b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
  for(const mobile of [false,true]){
   rows=structuredClone(initial);rev='r1';reads=0;writes=0;gate=undefined;
   const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:850},isMobile:mobile,hasTouch:mobile});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/layout.html');
   await p.evaluate(async endpoint=>{
    const {DataSource,Grid}=await import('/dist/index.js');const host=document.createElement('main'),bar=document.createElement('div'),gridHost=document.createElement('div');host.append(bar,gridHost);document.body.replaceChildren(host);
    const ds=new DataSource({serverPaging:false,clientReadLimit:5,pageSize:2,aggregate:[{field:'amount',aggregate:'sum'}],read:async(q,signal)=>{if(q.offset!==0||q.take!==6||q.filter||q.sort.length||q.group.length||q.aggregate.length)throw Error('unexpected wire projection');return (await fetch(endpoint,{signal})).json()}});
    const grid=new Grid(gridHost,{dataSource:ds,autoBind:false,columns:['id','name',{field:'amount',type:'number'},'group'],height:420});const events=[],changes=[];ds.on('push',function(e){if(this!==ds||e.sender!==ds)throw Error('wrong push sender');events.push([e.type,e.ids,e.items.map(r=>r.amount)]);e.items[0].amount=999});ds.on('change',e=>changes.push([e.action,e.snapshot.revision]));
    const actions={create:()=>ds.pushCreate({id:4,name:'Four',amount:5,group:'A'},{baseRevision:'r1',revision:'r2'}),update:()=>ds.pushUpdate([{id:'1',amount:25},{id:4,amount:15}],{revision:{baseRevision:'r2',revision:'r3'}}),destroy:()=>ds.pushDestroy([ds.record(1),ds.record(3)],{baseRevision:'r3',revision:'r4'})};for(const [id,fn]of Object.entries(actions)){const button=document.createElement('button');button.id=id;button.textContent=id;button.addEventListener('click',()=>void fn());bar.append(button)}await ds.read();window.pushRemote={ds,grid,events,changes,old:ds.record(1),keep:ds.record('1')};
   },endpoint);
   const click=id=>mobile?p.locator('#'+id).tap():p.locator('#'+id).click();const ready=(ids,total,sum,revision)=>p.waitForFunction(({ids,total,sum,revision})=>{const {ds,grid}=pushRemote;return ds.snapshot.settled&&ds.snapshot.revision===revision&&ds.total()===total&&ds.aggregates().amount.sum===sum&&JSON.stringify(grid.items().map(tr=>grid.dataItem(tr)?.id))===JSON.stringify(ids)},{ids,total,sum,revision});
   await ready([1,'1'],4,100,'r1');assert.equal(reads,1);
   rows.push({id:4,name:'Four',amount:5,group:'A'});rev='r2';await click('create');await ready([1,'1'],5,105,'r2');
   const invalid=await p.evaluate(()=>{const {ds}=pushRemote,before=JSON.stringify(ds.snapshot),fail=[];let getters=0;for(const fn of [()=>ds.pushCreate({id:5},{baseRevision:'r1',revision:'r3'}),()=>ds.pushCreate({id:5},{baseRevision:'r2',revision:'r3'}),()=>ds.pushUpdate({id:4,amount:9},{revision:{baseRevision:'r2',revision:'r2'}}),()=>ds.pushDestroy([1,99],{baseRevision:'r2',revision:'r3'}),()=>ds.pushUpdate({id:4,amount:9},{get revision(){getters++;return {baseRevision:'r2',revision:'r3'}}}),()=>ds.pushCreate({id:7},{get baseRevision(){getters++;return 'r2'},revision:'r3'})])try{fn();fail.push(false)}catch{fail.push(true)}return {fail,getters,same:before===JSON.stringify(ds.snapshot)}});assert.deepEqual(invalid,{fail:[true,true,true,true,true,true],getters:0,same:true});
   rows.find(r=>r.id==='1').amount=25;rows.find(r=>r.id===4).amount=15;rev='r3';await click('update');await ready([1,'1'],5,120,'r3');assert.equal(await p.evaluate(()=>pushRemote.keep.get('amount')),25);
   await p.evaluate(()=>pushRemote.ds.page(3));await ready([4],5,120,'r3');rows=rows.filter(r=>r.id!==1&&r.id!==3);rev='r4';await click('destroy');await ready([4],3,70,'r4');
   assert.deepEqual(await p.evaluate(()=>({ids:pushRemote.ds.rows.map(r=>r.id),events:pushRemote.events,changes:pushRemote.changes.filter(x=>x[0]==='push'),old:pushRemote.old.available,keep:pushRemote.keep.available,dirty:pushRemote.ds.hasChanges(),page:pushRemote.ds.page()})),{ids:['1',2,4],events:[['create',[4],[5]],['update',['1',4],[25,15]],['destroy',[1,3],[10,40]]],changes:[['push','r2'],['push','r3'],['push','r4']],old:false,keep:true,dirty:false,page:2});assert.equal(reads,1);assert.equal(writes,0);
   rows.push({id:7,name:'Seven',amount:7,group:'B'});rev='r5';await p.evaluate(()=>pushRemote.ds.pushUpdate({id:7,name:'Seven',amount:7,group:'B'},{upsert:true,revision:{baseRevision:'r4',revision:'r5'}}));await ready([4,7],4,77,'r5');assert.equal(await p.evaluate(()=>pushRemote.ds.get(7).name),'Seven');assert.equal(reads,1);
   await p.evaluate(()=>pushRemote.ds.setQuery({filter:{field:'group',operator:'eq',value:'A'},group:[{field:'group',dir:'asc',aggregates:[{field:'amount',aggregate:'sum'}]}]}));await ready([2,4],2,45,'r5');assert.equal(await p.evaluate(()=>pushRemote.ds.snapshot.groups[0].aggregates.amount.sum),45);assert.equal(reads,1);
   let entered,release;const entry=new Promise(r=>entered=r),wait=new Promise(r=>release=r);gate={entered,wait};const pending=p.evaluate(()=>pushRemote.ds.read());await entry;assert.equal(await p.evaluate(()=>{try{pushRemote.ds.pushCreate({id:9},{baseRevision:'r5',revision:'r6'});return false}catch{return true}}),true);release();await pending;gate=undefined;assert.equal(reads,2);assert.equal(writes,0);await ready([2,4],2,45,'r5');assert.deepEqual(errors,[]);
   if(process.env.PUSH_SHOTS)await p.screenshot({path:process.env.PUSH_SHOTS+'/alpha214-complete-push-'+(mobile?'touch':'desktop')+'.png'});await p.close();
  }
 }finally{await b?.close();if(feed)await new Promise(r=>feed.close(r));await new Promise(r=>server.close(r))}
});

test('revision-attested complete HTTP indexed push preserves logical group paging and typed order on desktop and touch',{timeout:90000},async()=>{
 const {createServer}=await import('node:http');const {server,url}=await startServer();let b,feed,rows,rev,reads,writes;
 try{
  feed=createServer((req,res)=>{res.setHeader('access-control-allow-origin',url);res.setHeader('content-type','application/json');if(req.method!=='GET'){writes++;res.writeHead(405).end();return}reads++;res.end(JSON.stringify({data:rows,total:rows.length,revision:rev}))});await new Promise(r=>feed.listen(0,'127.0.0.1',r));const endpoint='http://127.0.0.1:'+feed.address().port+'/collection';
  b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
  for(const mobile of [false,true]){
   rows=structuredClone(initial);rev='i1';reads=0;writes=0;const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:850},isMobile:mobile,hasTouch:mobile});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/layout.html');
   await p.evaluate(async endpoint=>{
    const {DataSource,Grid}=await import('/dist/index.js');const host=document.createElement('main'),bar=document.createElement('div'),gridHost=document.createElement('div');host.append(bar,gridHost);document.body.replaceChildren(host);
    const sum=[{field:'amount',aggregate:'sum'}],ds=new DataSource({serverPaging:false,clientReadLimit:8,groupPaging:true,pageSize:3,group:[{field:'group',dir:'asc',aggregates:sum}],aggregate:sum,read:async(q,signal)=>{if(q.offset||q.take!==9||q.group.length||q.aggregate.length)throw Error('wrong all-client wire');return (await fetch(endpoint,{signal})).json()}});
    const grid=new Grid(gridHost,{dataSource:ds,autoBind:false,columns:['id','name',{field:'amount',type:'number'},'group'],height:410,pageable:true});const events=[];ds.on('push',e=>events.push([e.kind,e.type,e.ids,e.items.map(r=>r.amount)]));const proof=(baseRevision,revision)=>({baseRevision,revision});
    const actions={insert:()=>ds.pushInsert(1,[{id:4,name:'Four',amount:5,group:'A'},{id:'4',name:'Text four',amount:6,group:'B'}],proof('i1','i2')),move:()=>ds.pushMove(0,[ds.record(2),ds.record(4)],proof('i2','i3')),legacy:()=>ds.pushMove(1,0,proof('i3','i4')),numeric:()=>ds.pushMoveAt(0,4,proof('i4','i5')),destroy:()=>ds.pushDestroy([1,2,4],proof('i5','i6'))};for(const [id,fn]of Object.entries(actions)){const button=document.createElement('button');button.id=id;button.textContent=id;button.addEventListener('click',()=>void fn());bar.append(button)}await ds.read();window.pushIndexed={ds,grid,events,uid:ds.record(1).uid,typed:ds.record('1')};
   },endpoint);
   const click=id=>mobile?p.locator(id).tap():p.locator(id).click();const ready=(ids,logical,records,sum,revision)=>p.waitForFunction(({ids,logical,records,sum,revision})=>{const {ds,grid}=pushIndexed;return ds.snapshot.settled&&ds.snapshot.revision===revision&&ds.total()===logical&&ds.snapshot.recordTotal===records&&ds.aggregates().amount.sum===sum&&JSON.stringify(grid.items().map(tr=>grid.dataItem(tr)?.id))===JSON.stringify(ids)&&document.querySelector('tr.xv-group-row')},{ids,logical,records,sum,revision});
   await ready([],2,4,100,'i1');await click('tr.xv-group-row:first-child .xv-group-toggle');await ready([1,2],4,4,100,'i1');
   rows.splice(1,0,{id:4,name:'Four',amount:5,group:'A'},{id:'4',name:'Text four',amount:6,group:'B'});rev='i2';await click('#insert');await ready([1,4],5,6,111,'i2');assert.equal(await p.evaluate(()=>pushIndexed.ds.getGroupPage()[0].aggregates.amount.sum),45);
   const moveRows=(ids,index)=>{const items=ids.map(id=>rows.find(r=>r.id===id));rows=rows.filter(r=>!ids.includes(r.id));rows.splice(index,0,...items)};
   moveRows([2,4],0);rev='i3';await click('#move');await ready([2,4],5,6,111,'i3');
   moveRows([1],0);rev='i4';await click('#legacy');await ready([1,2],5,6,111,'i4');
   moveRows([4],0);rev='i5';await click('#numeric');await ready([4,1],5,6,111,'i5');assert.equal(await p.evaluate(()=>pushIndexed.ds.record(1).uid===pushIndexed.uid),true);
   const invalid=await p.evaluate(async()=>{const {ds,events}=pushIndexed,before=JSON.stringify(ds.snapshot),n=events.length,fail=[];for(const fn of [()=>ds.pushInsert(0,{id:9},{baseRevision:'i5',revision:'i1'}),()=>ds.pushMoveAt(99,1,{baseRevision:'i5',revision:'i6'}),()=>ds.pushMoveAt(0,[1,1],{baseRevision:'i5',revision:'i6'}),()=>ds.pushInsert(0,[{id:9},{id:2}],{baseRevision:'i5',revision:'i6'}),()=>ds.pushUpdate({id:4,amount:9},{revision:null})])try{fn();fail.push(false)}catch{fail.push(true)}await ds.pushMoveAt(0,[4,1],{baseRevision:'i5',revision:'i6'});return {fail,unchanged:before===JSON.stringify(ds.snapshot)&&events.length===n}});assert.deepEqual(invalid,{fail:[true,true,true,true,true],unchanged:true});
   await p.evaluate(()=>pushIndexed.ds.page(2));await ready([2],5,6,111,'i5');rows=rows.filter(r=>![1,2,4].includes(r.id));rev='i6';await click('#destroy');await ready([],1,3,66,'i6');
   assert.deepEqual(await p.evaluate(()=>({ids:pushIndexed.ds.rows.map(r=>r.id),page:pushIndexed.ds.page(),expanded:pushIndexed.ds.getGroupPagingExpanded(),events:pushIndexed.events,typed:pushIndexed.typed.available,dirty:pushIndexed.ds.hasChanges()})),{ids:['4','1',3],page:1,expanded:[],events:[['insert','create',[4,'4'],[5,6]],['move','move',[2,4],[30,5]],['move','move',[1],[10]],['move','move',[4],[5]],['destroy','destroy',[1,2,4],[10,30,5]]],typed:true,dirty:false});assert.equal(reads,1);assert.equal(writes,0);assert.deepEqual(errors,[]);
   if(process.env.PUSH_SHOTS)await p.screenshot({path:process.env.PUSH_SHOTS+'/alpha215-index-push-'+(mobile?'touch':'desktop')+'.png'});await p.close();
  }
 }finally{await b?.close();if(feed)await new Promise(r=>feed.close(r));await new Promise(r=>server.close(r))}
});
