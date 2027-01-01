import test from 'node:test';
import assert from 'node:assert/strict';
import {DataSource} from '../dist/index.js';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';
import {startBatchServer} from '../demo/batch-server.mjs';
import {mkdir} from 'node:fs/promises';
const post=async(url,q,signal)=>{const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(q),signal});if(!r.ok)throw Error('HTTP '+r.status);return r.json()};
const  opts={model:true};
test('100k independent typed identity and index oracle: one collection scan, O(1) warm lookup, no stale alias',async()=>{
 const rows=Array.from({length:100000},(_,i)=>({id:i%2?String(i>>1):i>>1,name:'R'+i,n:i*3%997,meta:{v:i}}));
 const ds=new DataSource({data:rows,pageSize:5,batch:true,inPlaceSort:true});
 const oracle=new Map(rows.map((r,i)=>[r.id,{r,i}])),count={calls:0};const original=ds.id.bind(ds);ds.id=r=>{count.calls++;return original(r)};
 let seed=0x1b7a3f3c,draw=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed};
 let start=performance.now();const one=ds.get(0);const buildMs=performance.now()-start;assert.equal(one.name,'R0');const cold=count.calls;assert(cold>=100000&&cold<=100005,cold);
 const h=ds.get(0,opts);assert(h&&h===ds.at(0,opts)&&h===ds.record(0));assert.notEqual(h.uid,ds.get('0',opts).uid);
 count.calls=0;start=performance.now();for(let i=0;i<10000;i++){const j=draw()%rows.length,id=rows[j].id,expected=oracle.get(id);assert.equal(ds.get(id).meta.v,expected.r.meta.v);assert.equal(ds.indexOf(id),expected.i);assert.equal(ds.at(expected.i).id,id)}
 const warmMs=performance.now()-start;assert(count.calls<=30010,'warm lookup rescanned '+count.calls);console.log('100k lookup cold '+buildMs.toFixed(2)+'ms, 10k x get/indexOf/at '+warmMs.toFixed(2)+'ms, identity probes '+cold+' then '+count.calls);
 const detached=ds.get(0);detached.meta.v=999;assert.equal(h.get('meta.v'),0);assert.equal(ds.get(0).meta.v,0);
 // An independent stable in-place sort oracle; same record model and snapshot stamp, new position.
 const sorted=[...rows].sort((a,b)=>a.n-b.n),indices=new Map(sorted.map((r,i)=>[r.id,i]));await ds.sort([{field:'n',dir:'asc'}]);
 assert.deepEqual(rows.map(r=>r.id),sorted.map(r=>r.id));assert.equal(ds.get(0,opts),h);assert.equal(ds.indexOf(detached),indices.get(0));assert.equal(ds.at(indices.get(0),opts),h);
 await ds.filter({field:'n',operator:'gt',value:400});await ds.page(2);assert.equal(ds.get(0,opts),h);assert.equal(ds.indexOf(0),indices.get(0));
 await h.set('n',123);assert.equal(h.get('n'),123);assert.equal(ds.get(0).n,123);assert.equal(ds.indexOf(detached),indices.get(0));await h.cancel();assert.equal(h.get('n'),0);
 // No old issued detached snapshot, UID, or model can alias a replacement with the same typed ID.
 const old=ds.get(0),uid=h.uid;await ds.remove(0);await ds.add({id:0,name:'Recreated',n:2,meta:{v:-1}});assert.equal(h.available,false);assert.equal(ds.indexOf(old),-1);assert.equal(ds.getByUid(uid),undefined);assert.throws(()=>ds.remove(old),/reference/);const newer=ds.get(0,opts);assert(newer!==h);assert.notEqual(newer.uid,uid);assert.equal(newer.get('name'),'Recreated');await ds.cancelChanges();assert(!newer.available);assert.equal(ds.indexOf(old),-1);assert.equal(ds.get(0).name,'R0');
 const before=ds.get(1,opts),beforeSnapshot=ds.get(1);await ds.replace([{id:1,name:'Rebound',n:1,meta:{v:9}}]);assert.equal(ds.indexOf(beforeSnapshot),-1);assert(!before.available);assert.notEqual(ds.get(1,opts),before);assert.equal(ds.get(1).name,'Rebound');
 const final=ds.get(1,opts);ds.dispose();assert.equal(final.available,false);assert.equal(final.snapshot().row,null);assert.throws(()=>final.set('name','bad'),/unavailable/);assert.throws(()=>ds.get(1),/disposed/);
});
test('duplicate/no-ID typed lookup fails closed, malformed option and snapshots cannot authorize other rows',async()=>{
 const ds=new DataSource({data:[{id:1,name:'A'},{id:1,name:'B'},{id:'1',name:'C'},{name:'No ID'}]});
 assert.throws(()=>ds.get(1),/Duplicate/);assert.throws(()=>ds.get(1,opts),/Duplicate/);assert.throws(()=>ds.indexOf(1),/Duplicate/);assert.equal(ds.at(0,opts),undefined);assert.equal(ds.at(0).name,'A');assert.equal(ds.get('1').name,'C');
 assert.equal(ds.get(undefined),undefined);assert.equal(ds.get(NaN),undefined);assert.equal(ds.get(Infinity),undefined);assert.equal(ds.at(3,opts),undefined);const noId=ds.at(3);assert.equal(ds.indexOf(noId),3);assert.equal(ds.at(-1),undefined);assert.equal(ds.at(999),undefined);assert.equal(ds.at(1.5),undefined);
 let reads=0;for(const bad of [{model:false},{},null,{model:true,extra:1},{get model(){reads++;return true}},Object.create({model:true})]){assert.throws(()=>ds.get('1',bad),/lookup/);assert.throws(()=>ds.at(2,bad),/lookup/)}assert.equal(reads,0);
 const other=new DataSource({data:[{id:'1',name:'other'}]});assert.equal(ds.indexOf(other.get('1')),-1);assert.equal(ds.indexOf(other.get('1',opts)),-1);const stale=ds.at(0);await ds.replace([{id:1,name:'New'},{id:'1',name:'Old string'},{name:'No ID'}]);assert.equal(ds.indexOf(stale),-1);assert.equal(ds.indexOf(noId),-1);assert.equal(ds.get(1).name,'New');assert.equal(ds.get(1,opts),ds.at(0,opts));other.dispose();ds.dispose()
});
test('real HTTP verified server page scope retires handles even with no subscriber, independent reads and stale results never rebind',async()=>{
 const {server,url}=await startServer();try{
 const endpoint=url+'/api/server-operations',requests=[];let gate,mode='normal';
 const ds=new DataSource({pageSize:5,read:async(q,signal)=>{requests.push(structuredClone(q));const here=mode,r=await post(endpoint,q,signal);if(here==='hold')return new Promise(resolve=>gate=()=>resolve(r));if(here==='error')throw Error('isolated read failed');return r}});
 await ds.read();const h=ds.get(1,opts),snap=ds.get(1),uid=h.uid;assert.equal(ds.at(0,opts),h);assert.equal(ds.get(55),undefined);assert.equal(ds.at(5),undefined);assert.equal(requests.length,1);
 // No change listener and no getter called on the intermediate page.
 await ds.page(2);await ds.page(1);const fresh=ds.get(1,opts);assert.notEqual(fresh,h);assert.notEqual(fresh.uid,uid);assert(!h.available);assert.equal(ds.getByUid(uid),undefined);assert.equal(ds.indexOf(snap),-1);assert.equal(requests.length,3);assert.throws(()=>h.patch({amount:9}),/unavailable/);
 await ds.readQuery({...ds.query,offset:50,take:5});assert.equal(requests.length,4);assert.equal(ds.get(55),undefined);assert.equal(ds.get(1,opts),fresh);
 mode='hold';const slow=ds.read();for(let i=0;i<100&&!gate;i++)await new Promise(r=>setTimeout(r,10));assert(gate);assert.equal(ds.get(1),undefined);assert.equal(ds.at(0),undefined);assert.equal(ds.get(1,opts),undefined);mode='normal';await ds.page(2);const onPage=ds.get(6,opts);assert(onPage);gate();await slow;assert.equal(ds.get(1),undefined);assert.equal(ds.get(6,opts),onPage);assert(!fresh.available);
 // Same-page verified reload keeps the logical handle and UID.
 await ds.read();assert.equal(ds.get(6,opts),onPage);assert.equal(ds.indexOf(onPage),0);const count=requests.length;
 for(let i=0;i<50;i++){assert.equal(ds.at(0,opts),onPage);assert.equal(ds.get(6).id,6);assert.equal(ds.indexOf(6),0)}assert.equal(requests.length,count);
 mode='error';await ds.read();assert.equal(ds.get(6),undefined);assert(!onPage.available);mode='normal';await ds.read();assert.notEqual(ds.get(6,opts),onPage);
 // Real grouped server page exposes only record leaves; never confuses group header and record index.
 await ds.group([{field:'status',dir:'asc'}]);const verified=ds.snapshot.data.map(x=>x.id);assert.equal(verified.length,5);for(let i=0;i<verified.length;i++){assert.equal(ds.at(i).id,verified[i]);assert.equal(ds.get(verified[i],opts),ds.at(i,opts));assert.equal(ds.indexOf(verified[i]),i)}assert.equal(ds.at(5),undefined);
 ds.dispose()
 }finally{await new Promise(r=>server.close(r))}
});
test('real HTTP bounded collection and remote batch draft/receipt, offline scope remain authoritative',async()=>{
 const {server,url}=await startServer(),batch=await startBatchServer();try{
 let calls=0;const flags={serverPaging:false,serverFiltering:false,serverSorting:false,serverGrouping:false,serverAggregates:false};
 const ds=new DataSource({...flags,clientReadLimit:80,pageSize:5,read:(q,s)=>{calls++;return post(url+'/api/server-operations',q,s)}});
 await ds.read();const model=ds.get(55,opts),snap=ds.get(55);assert(model);assert.equal(model,ds.at(54,opts));assert.equal(calls,1);
 await ds.page(4);await ds.sort([{field:'amount',dir:'desc'}]);await ds.filter({field:'amount',operator:'gt',value:500000});await ds.group([{field:'status',dir:'asc'}]);assert.equal(ds.get(55,opts),model);assert.equal(ds.indexOf(snap),54);assert.equal(calls,1);ds.dispose();
 const remote=new DataSource({read:(q,s)=>post(batch.url+'/api/batch/rows',q,s),commitBatch:(q,s)=>post(batch.url+'/api/batch/commit',q,s),batch:true,pageSize:5});await remote.read();
 const h=remote.get(1,opts),old=remote.get(1).name;await h.set('name','Scoped draft');assert.equal(remote.get(1).name,old);assert.equal(h.get('name'),'Scoped draft');assert.equal(remote.at(0,opts),h);assert(h.dirty);assert.equal(batch.diagnostics().attempts,0);
 await remote.page(2);await remote.page(1);const fresh=remote.get(1,opts);assert(!h.available);assert.notEqual(fresh,h);assert.equal(fresh.get('name'),'Scoped draft');
 await remote.remove(1);assert.equal(remote.get(1).name,old);assert.equal(remote.get(1,opts),fresh);assert(!fresh.available);assert(fresh.dirty);await remote.cancelChanges(1);assert(fresh.available);assert.equal(fresh.get('name'),old);assert.equal(batch.diagnostics().attempts,0);
 await fresh.set('name','Verified commit');await remote.sync();assert.equal(batch.diagnostics().attempts,1);assert.equal(remote.get(1).name,'Verified commit');assert.equal(remote.get(1,opts).get('name'),'Verified commit');remote.dispose();
 const storage={raw:null,getItem(){return this.raw},setItem(v){this.raw=v},removeItem(){this.raw=null}};const offline=new DataSource({read:(q,s)=>post(url+'/api/server-operations',q,s),pageSize:5,offlineStorage:storage});await offline.read();const previous=offline.get(1,opts);offline.online(false);assert.equal(offline.get(1),undefined);assert.equal(offline.at(0,opts),undefined);assert(!previous.available);assert.equal(offline.offlineView()[0].id,1);offline.online(true);await offline.fetch();assert.notEqual(offline.get(1,opts),previous);offline.dispose()
 }finally{await new Promise(r=>server.close(r));await new Promise(r=>batch.server.close(r))}
});
test('real Chromium Grid typed IDs and loaded lookup, editor, remote paging/grouping, no extra HTTP, desktop and mobile',async()=>{
 const {server,url}=await startServer();let b;try{b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
 for(const mobile of [false,true]){
  const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile});const tap=l=>mobile?l.tap():l.click(),errors=[],requests=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url().includes('/api/server-operations'))requests.push(r.postDataJSON())});await p.goto(url+'/demo/datasource-lookup.html');
  const ready=()=>p.waitForFunction(()=>lookupDemo.ds.snapshot.settled&&document.querySelectorAll('#grid tbody tr[data-row-id]').length===lookupDemo.ds.snapshot.data.length&&[...document.querySelectorAll('#grid tbody tr[data-row-id]')].every((r,i)=>r.dataset.rowId===String(lookupDemo.ds.snapshot.data[i].id)));
  const result=p.locator('#result'),id=p.getByRole('spinbutton',{name:'Mã tìm',exact:true}),index=p.getByRole('spinbutton',{name:'Vị trí tìm',exact:true}),amount=p.getByRole('spinbutton',{name:'Số tiền chỉnh sửa',exact:true});
  await ready();await tap(p.locator('#by-id'));await result.getByText('An · ID số',{exact:true}).waitFor();assert.equal(await p.evaluate(()=>lookupDemo.handle.id),1);
  await tap(p.locator('#id-string'));await tap(p.locator('#by-id'));await result.getByText('Bình · ID chữ',{exact:true}).waitFor();assert.equal(await p.evaluate(()=>lookupDemo.handle.id),'1');
  await tap(index);await index.fill('0');await index.press('Enter');await tap(p.locator('#by-index'));await result.getByText('An · ID số',{exact:true}).waitFor();assert.equal(await p.evaluate(()=>lookupDemo.handle===lookupDemo.ds.get(1,{model:true})),true);
  const cell=p.locator('#grid tbody tr[data-row-key=\'["number",1]\'] td[data-field=amount]');assert.equal(await cell.innerText(),'1.234,567');await tap(amount);await amount.fill('13,555');await amount.press('Enter');await tap(p.locator('#apply'));await p.waitForFunction(()=>lookupDemo.ds.get(1).amount===13.555&&document.querySelector('#grid tbody tr[data-row-key=\'["number",1]\'] td[data-field=amount]')?.textContent==='13,555');assert.equal(await p.evaluate(()=>lookupDemo.record.amount),1234.567);await tap(p.locator('#cancel'));await p.waitForFunction(()=>lookupDemo.ds.get(1).amount===1234.567);assert.equal(requests.length,0);
  await tap(p.locator('#grid tbody tr[data-row-key=\'["string","1"]\'] td[data-field=customer]'));await result.getByText('Bình · ID chữ',{exact:true}).waitFor();assert.equal(await p.evaluate(()=>lookupDemo.ds.indexOf(lookupDemo.handle)),1);
  await tap(p.locator('#server'));await ready();assert.equal(requests.length,1);await tap(p.locator('#id-number'));await tap(id);await id.fill('55');await id.press('Enter');await tap(p.locator('#by-id'));await result.getByText('Không có bản ghi trong phạm vi',{exact:true}).waitFor();assert.equal(requests.length,1);
  await tap(id);await id.fill('1');await id.press('Enter');await tap(p.locator('#by-id'));await p.waitForFunction(()=>lookupDemo.handle?.id===1);await p.evaluate(()=>window.firstHandle=lookupDemo.handle);
  await tap(p.locator('#grid').getByRole('button',{name:'Trang sau',exact:true}));await ready();await result.getByText('Không có bản ghi trong phạm vi',{exact:true}).waitFor();await tap(p.locator('#grid').getByRole('button',{name:'Trang trước',exact:true}));await ready();await tap(p.locator('#by-id'));await p.waitForFunction(()=>lookupDemo.handle?.id===1&&lookupDemo.handle!==window.firstHandle);assert.equal(requests.length,3);
  await tap(p.locator('#complete'));await ready();const count=requests.length;await tap(id);await id.fill('55');await id.press('Enter');await tap(p.locator('#by-id'));await p.waitForFunction(()=>lookupDemo.handle?.id===55);assert.equal(await p.evaluate(()=>lookupDemo.ds.indexOf(lookupDemo.handle)),54);await tap(p.locator('#group'));await ready();assert(await p.locator('#grid tbody .xv-group-row').count()>0);assert.equal(requests.length,count);assert.equal(await p.evaluate(()=>lookupDemo.handle.available),true);assert(await p.locator('#apply').isDisabled());
  // Independent 100k browser oracle, measure cold and 1,000 warm triples; no timing pass/fail threshold.
  if(!mobile){const measured=await p.evaluate(async()=>{const{DataSource}=await import('/dist/index.js'),rows=Array.from({length:100000},(_,i)=>({id:i%2?String(i>>1):i>>1,n:i})),ds=new DataSource({data:rows,pageSize:5});const original=ds.id.bind(ds);let calls=0;ds.id=r=>{calls++;return original(r)};let t=performance.now();if(ds.get(0).n!==0)throw Error('cold');const coldMs=performance.now()-t,coldProbes=calls;calls=0;t=performance.now();let seed=12345;for(let i=0;i<1000;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=seed%rows.length,id=rows[j].id;if(ds.get(id).n!==j||ds.indexOf(id)!==j||ds.at(j).id!==id)throw Error('oracle')}const warmMs=performance.now()-t;ds.dispose();return {coldMs,coldProbes,warmMs,warmProbes:calls}});console.log('Chromium 100k lookup:',measured);assert(measured.coldProbes>=100000&&measured.coldProbes<=100005);assert(measured.warmProbes<=3010)}
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));assert.deepEqual(errors,[]);
  if(process.env.XOM_LOOKUP_SHOTS){await mkdir(process.env.XOM_LOOKUP_SHOTS,{recursive:true});await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:process.env.XOM_LOOKUP_SHOTS+(mobile?'/lookup-mobile.png':'/lookup-desktop.png'),fullPage:true})}await p.close()
 }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('native model access typed get and unidentified at from real desktop touch and HTTP without fabricated identity', {timeout:120000},async()=>{
 const {server,url}=await startServer();let b;
 try{b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});for(const mobile of [false,true]){
  const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1200,height:800},isMobile:mobile,hasTouch:mobile});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/datasource-lookup.html');await p.waitForFunction(()=>window.lookupDemo);
  await p.evaluate(async()=>{const {DataSource}=await import('/dist/index.js');lookupDemo.grid.destroy();lookupDemo.ds.dispose();const host=document.createElement('div');host.id='model196';document.querySelector('main').prepend(host);const output=document.createElement('output'),btn=document.createElement('button');btn.textContent='Edit unidentified record';host.append(btn,output);
   const ds=new DataSource({data:[{name:'No identity',rank:2},{id:0,name:'Numeric',rank:3},{id:'0',name:'String',rank:1},{name:'Second',rank:1}],pageSize:2});
   const access=ds.modelAccess(),model=access.at(0);let events=[];model.subscribe((s,a)=>events.push([s.available,s.row?.name,a]));btn.onclick=async()=>{await model.set('name','Updated');output.textContent=model.get('name')};
   window.model196={ds,access,model,events,reads:0,remote:null};});
  const press=async l=>mobile?l.tap():l.click();await press(p.getByRole('button',{name:'Edit unidentified record'}));await p.locator('#model196 output').getByText('Updated').waitFor();
  const local=await p.evaluate(async()=>{const m=model196,{ds,access,model}=m,old=ds.at(0);old.name='Detached';const same=access===ds.modelAccess()&&access.at(0)===model&&ds.at(0,{model:true,unidentified:true})===model&&ds.at(0,{model:true})===undefined;await ds.sort([{field:'rank',dir:'asc'}]);await ds.filter({field:'rank',operator:'gte',value:2});await ds.page(1);const after=access.at(0)===model&&model.get('name')==='Updated';let deny=0;for(const patch of [{id:9},{'name.value':'bad'},{get name(){throw Error('must not invoke')}}])try{await model.patch(patch)}catch{deny++}
   const typed=access.get(0)===ds.get(0,{model:true})&&access.get('0')!==access.get(0)&&access.get(999)===undefined&&access.at(100)===undefined;
   await ds.replace([{name:'Replacement'}]);return {same,after,typed,deny,retired:!model.available&&access.at(0)!==model,events:m.events}});assert(local.same&&local.after&&local.typed&&local.retired);assert.equal(local.deny,3);assert(local.events.some(e=>e[1]==='Updated'&&e[2]==='mutation'));
  await p.evaluate(async()=>{const {DataSource}=await import('/dist/index.js');const m=model196;m.remote=new DataSource({pageSize:5,read:async(q,signal)=>{m.reads++;const r=await fetch('/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(q),signal});const result=await r.json();return {...result,data:result.data.map(({id,...row},i)=>i===0?row:{id,...row})}}});await m.remote.read();m.remoteHandle=m.remote.modelAccess().at(0)});
  const remote=await p.evaluate(async()=>{const m=model196,d=m.remote,h=m.remoteHandle,a=d.modelAccess();const same=a.at(0)===h&&h.id===undefined&&h.available&&!h.writable&&a.get(2)===d.get(2,{model:true})&&a.get(1)===undefined&&d.at(0,{model:true})===undefined;let denied=false;try{await h.set('customer','changed')}catch{denied=true}const noRead=m.reads===1;await d.page(2);await d.page(1);const retired=!h.available&&a.at(0)!==h;return {same,denied,noRead,retired,reads:m.reads}});assert.deepEqual(remote,{same:true,denied:true,noRead:true,retired:true,reads:3});
  const guards=await p.evaluate(async()=>{const {DataSource}=await import('/dist/index.js');const shared={name:'Shared'},ds=new DataSource({data:[shared,shared]}),batched=new DataSource({data:[{name:'No ID'}],batch:true});const denied=ds.modelAccess().at(0)===undefined&&ds.modelAccess().at(1)===undefined&&!batched.modelAccess().at(0).writable;let accessor=0,invalid=0;for(const options of [{model:true,unidentified:false},{model:false,unidentified:true},{model:true,get unidentified(){accessor++;return true}}])try{batched.at(0,options)}catch{invalid++}ds.dispose();batched.dispose();return {denied,accessor,invalid}});assert.deepEqual(guards,{denied:true,accessor:0,invalid:3});
  assert.deepEqual(errors,[]);await mkdir('artifacts',{recursive:true});await p.screenshot({path:'artifacts/alpha196-model-'+(mobile?'touch':'desktop')+'.png'});await p.close()
 }}finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('native model access collection and group page retains exact ID-less UID identity on desktop touch and real HTTP', {timeout:120000},async()=>{
 const {server,url}=await startServer();let b;try{b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
 for(const mobile of [false,true]){
  const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1200,height:800},isMobile:mobile,hasTouch:mobile});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/datasource-lookup.html');await p.waitForFunction(()=>window.lookupDemo);
  await p.evaluate(async()=>{const {DataSource}=await import('/dist/index.js');lookupDemo.grid.destroy();lookupDemo.ds.dispose();const host=document.createElement('div'),button=document.createElement('button'),output=document.createElement('output');host.id='collection226';button.textContent='Edit by opaque UID';host.append(button,output);document.querySelector('main').prepend(host);
   const ds=new DataSource({data:[{name:'First',category:'A',rank:2},{id:0,name:'Number',category:'A',rank:1},{id:'0',name:'String',category:'B',rank:3},{name:'Last',category:'B',rank:4}],pageSize:2});const access=ds.modelAccess(),first=access.at(0);button.onclick=async()=>{await access.getByUid(first.uid).set('name','Updated by UID');output.textContent=first.get('name')};
   window.collection226={ds,access,first,reads:0};
  });
  const button=p.getByRole('button',{name:'Edit by opaque UID'});await (mobile?button.tap():button.click());await p.locator('#collection226 output').getByText('Updated by UID').waitFor();
  const local=await p.evaluate(async()=>{const {ds,access,first}=collection226;const all=access.data(),firstPage=access.view(),original=ds.data();let guards=0;const same=all.length===4&&all[0]===first&&all[1]===access.get(0)&&all[2]===access.get('0')&&firstPage.length===2&&firstPage[0]===first&&access.getByUid(first.uid)===first&&access.indexOf(first)===0;
   all.pop();original[0].name='Detached';let invoked=0;const fake={get uid(){invoked++;return first.uid}};if(access.indexOf(fake)!==-1||invoked)throw Error('fake handle');
   await ds.group([{field:'category',dir:'asc'}]);await ds.sort([{field:'rank',dir:'asc'}]);const groups=access.view(),page=groups[0];const group=groups.length===1&&page.value==='A'&&page.count===2&&page.items[0]===access.get(0)&&page.items[1]===first;page.value='Changed';page.items.pop();await ds.page(2);const second=access.view()[0];const scope=second.value==='B'&&second.items.length===2&&access.data().length===4&&first.available&&access.indexOf(first)===0&&first.get('name')==='Updated by UID';
   const {DataSource}=await import('/dist/index.js'),other=new DataSource({data:[{name:'Other'}]});if(access.indexOf(other.modelAccess().at(0))===-1)guards++;other.dispose();const dup=new DataSource({data:[{id:1},{id:1}]});try{dup.modelAccess().data()}catch{guards++}dup.dispose();const row={name:'Repeated'},repeated=new DataSource({data:[row,row]});try{repeated.modelAccess().data()}catch{guards++}repeated.dispose();
   const uid=first.uid;await ds.replace([{name:'Replacement'}]);const retired=!first.available&&access.getByUid(uid)===undefined&&access.indexOf(first)===-1;return {same,group,scope,guards,retired};
  });assert.deepEqual(local,{same:true,group:true,scope:true,guards:3,retired:true});
  const remote=await p.evaluate(async()=>{const {DataSource}=await import('/dist/index.js'),m=collection226;
   const ds=new DataSource({pageSize:5,read:async(q,signal)=>{m.reads++;const r=await fetch('/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(q),signal});const result=await r.json();return q.group.length?result:{...result,data:result.data.map(({id,...row},i)=>i===0?row:{id,...row})}}});
   const access=ds.modelAccess();let unsettled=false;try{access.data()}catch{unsettled=true}await ds.read();const all=access.data(),h=all[0],uid=h.uid;const same=all.length===5&&h===access.at(0)&&h===access.view()[0]&&h===access.getByUid(uid)&&access.indexOf(h)===0&&h.id===undefined&&!h.writable&&all[1]===access.get(2);
   await ds.page(2);await ds.page(1);const retired=!h.available&&access.getByUid(uid)===undefined&&access.indexOf(h)===-1;
   await ds.group([{field:'status',dir:'asc'}]);const tree=access.data(),view=access.view(),leaves=tree.flatMap(g=>g.items);const grouped=tree.length===view.length&&leaves.length===5&&leaves.every(h=>h===access.get(h.id)&&h===access.getByUid(h.uid));ds.dispose();return {unsettled,same,retired,grouped,reads:m.reads}
  });assert.deepEqual(remote,{unsettled:true,same:true,retired:true,grouped:true,reads:4});assert.deepEqual(errors,[]);await mkdir('artifacts',{recursive:true});await p.screenshot({path:'artifacts/alpha226-collection-'+(mobile?'touch':'desktop')+'.png'});await p.close();
 }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('native model insert append remove exact ID-less occurrences and typed defaults on desktop touch with HTTP guard', {timeout:120000},async()=>{
 const {server,url}=await startServer();let b;try{b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
 for(const mobile of [false,true]){
  const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1200,height:800},isMobile:mobile,hasTouch:mobile});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/datasource-lookup.html');await p.waitForFunction(()=>window.lookupDemo);
  await p.evaluate(async()=>{const {DataSource}=await import('/dist/index.js');lookupDemo.grid.destroy();lookupDemo.ds.dispose();const host=document.createElement('div'),insert=document.createElement('button'),remove=document.createElement('button'),output=document.createElement('output');host.id='insert227';insert.textContent='Insert exact model';remove.textContent='Remove exact model';host.append(insert,remove,output);document.querySelector('main').prepend(host);
   const ds=new DataSource({data:[{name:'Duplicate value'},{id:0,name:'Number'},{name:'Duplicate value'}],pageSize:2});const access=ds.modelAccess(),first=access.at(0),last=access.at(2);let created;insert.onclick=async()=>{created=await access.insert(1,{name:'Duplicate value'});window.insert227.created=created;output.textContent='Inserted at '+access.indexOf(created)};remove.onclick=async()=>{await access.remove(created);output.textContent='Removed: '+(!created.available)};
   window.insert227={ds,access,first,last,reads:0};
  });
  const press=async l=>mobile?l.tap():l.click();await press(p.getByRole('button',{name:'Insert exact model'}));await p.locator('#insert227 output').getByText('Inserted at 1').waitFor();
  const inserted=await p.evaluate(()=>{const {ds,access,first,last,created}=insert227;return access.data().length===4&&created.id===undefined&&created!==first&&created!==last&&access.at(1)===created&&access.getByUid(created.uid)===created&&access.indexOf(last)===3&&ds.at(1).id===undefined});assert(inserted);
  await press(p.getByRole('button',{name:'Remove exact model'}));await p.locator('#insert227 output').getByText('Removed: true').waitFor();
  const local=await p.evaluate(async()=>{const {ds,access,first,last,created}=insert227;const removed=access.data().length===3&&access.at(0)===first&&access.at(2)===last&&access.indexOf(created)===-1&&access.getByUid(created.uid)===undefined;
   const appended=await access.add({name:'Appended',id:null});const same=appended===access.at(3)&&appended.id===undefined&&appended.get('name')==='Appended';await appended.set('name','Edited');const edited=appended.get('name')==='Edited';const typed=await access.insert(0,{id:'0',name:'String'});const separate=typed===access.get('0')&&typed!==access.get(0)&&access.indexOf(first)===1;
   let denied=0,invoked=0;for(const value of [()=>access.insert(-1,{name:'Bad'}),()=>access.insert(99,{name:'Bad'}),()=>access.add({get name(){invoked++;return 'Bad'}}),()=>access.add({id:0}),()=>access.remove(created),()=>access.remove({get uid(){invoked++;return first.uid}})])try{await value()}catch{denied++}
   const {DataSource}=await import('/dist/index.js');const schema=new DataSource({data:[],schema:{model:{id:'id',fields:{id:{type:'number',defaultValue:7},name:{type:'string',defaultValue:'Default'}}}}});const model=await schema.modelAccess().add({});const defaults=model===schema.modelAccess().get(7)&&model.get('name')==='Default';schema.dispose();
   const batch=new DataSource({data:[{name:'Existing'}],batch:true});try{await batch.modelAccess().add({name:'Denied'})}catch{denied++}try{await batch.modelAccess().remove(batch.modelAccess().at(0))}catch{denied++}const noBatch=batch.data().length===1&&!batch.hasChanges();batch.dispose();
   const replaced=new DataSource({data:[{name:'A'}]});let off;off=replaced.on('change',event=>{if(event.action==='mutation'){off();void replaced.replace([{name:'Replacement'}])}});const stale=await replaced.modelAccess().add({name:'Original'});const reentrant=stale===undefined&&replaced.at(0).name==='Replacement';replaced.dispose();
   return {removed,same,edited,separate,denied,invoked,defaults,noBatch,reentrant}
  });assert.deepEqual(local,{removed:true,same:true,edited:true,separate:true,denied:8,invoked:0,defaults:true,noBatch:true,reentrant:true});
  const remote=await p.evaluate(async()=>{const {DataSource}=await import('/dist/index.js'),m=insert227;const ds=new DataSource({pageSize:5,read:async(q,signal)=>{m.reads++;const result=await(await fetch('/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(q),signal})).json();return {...result,data:result.data.map(({id,...row},i)=>i===0?row:{id,...row})}}});await ds.read();const a=ds.modelAccess();let denied=0;for(const fn of [()=>a.add({name:'Denied'}),()=>a.insert(0,{name:'Denied'}),()=>a.remove(a.at(0))])try{await fn()}catch{denied++}const untouched=ds.snapshot.settled&&ds.snapshot.data.length===5&&m.reads===1;ds.dispose();return {denied,untouched}});assert.deepEqual(remote,{denied:3,untouched:true});
  assert.deepEqual(errors,[]);await mkdir('artifacts',{recursive:true});await p.screenshot({path:'artifacts/alpha227-insert-'+(mobile?'touch':'desktop')+'.png'});await p.close();
 }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});
