import test from 'node:test';
import assert from 'node:assert/strict';
import {DataSource} from '../dist/index.js';
import {startBatchServer} from '../demo/batch-server.mjs';
import {startServer} from '../demo/server.mjs';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
test('typed native record handle validates mutations, detaches values, observes batch state and retires stale UIDs',async()=>{
 const ds=new DataSource({data:[{id:1,n:3,name:'old',meta:{x:1}},{id:'1',n:7,name:'string'}],batch:true,schema:{model:{id:'id',fields:{n:{type:'number',required:true,validate:v=>v>=0},name:{type:'string',readOnly:true}}}}});
 const h=ds.record(1),other=ds.record('1'),events=[];assert(h&&other&&h.uid!==other.uid);assert.equal(h.get('meta.x'),1);const copy=h.toJSON();copy.meta.x=99;assert.equal(h.get('meta.x'),1);
 const off=h.subscribe((s,a)=>{events.push([a,s.dirty,s.row?.n]);if(s.row)s.row.n=999});assert.deepEqual(events[0],['initial',false,3]);assert.throws(()=>h.set('id',2),/identity/);assert.throws(()=>h.set('meta.x',2),/top-level/);assert.throws(()=>h.set('__proto__',{}),/Unsafe/);assert.throws(()=>h.set('name','bad'),/Read-only/);assert.throws(()=>h.set('n',-1),/Validation/);
 await h.set('n','8');assert.equal(h.get('n'),8);assert(h.dirty);assert.deepEqual(h.touchedFields,['n']);assert.equal(other.get('n'),7);assert(events.some(e=>e[1]&&e[2]===8));await h.cancel();assert.equal(h.get('n'),3);assert(!h.dirty);off();const count=events.length;await h.set('n',5);assert.equal(events.length,count);await ds.sync();assert(!h.dirty);
 await ds.add({id:2,n:1,name:'new'});const added=ds.record(2);assert(added.isNew());await added.cancel();assert(!added.available);assert.throws(()=>added.set('n',4),/unavailable/);await ds.remove(1);await ds.add({id:1,n:9,name:'recreated'});assert(!h.available);assert.throws(()=>h.patch({n:0}),/unavailable/);assert.notEqual(ds.record(1).uid,h.uid);
 await ds.cancelChanges();assert.equal(ds.record(1).get('n'),5);ds.dispose()
});
test('remote handle reads a staged draft without changing committed page and cannot operate off-page',async()=>{
 const {server,url,diagnostics}=await startBatchServer();try{
 const post=async(path,body,signal)=>{const r=await fetch(url+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),signal});if(!r.ok)throw Error('HTTP '+r.status);return r.json()};
 const ds=new DataSource({read:(q,s)=>post('/api/batch/rows',q,s),commitBatch:(r,s)=>post('/api/batch/commit',r,s),batch:true,pageSize:5});await ds.read();const h=ds.record(1);await h.set('name','draft');assert.equal(h.get('name'),'draft');assert.notEqual(ds.get(1).name,'draft');assert.equal(diagnostics().attempts,0);await ds.page(2);assert(!h.available);assert.throws(()=>h.set('name','bad'),/unavailable/);await ds.page(1);const fresh=ds.record(1);assert.notEqual(fresh.uid,h.uid);assert.equal(fresh.get('name'),'draft');await fresh.cancel();assert(!fresh.dirty);assert.equal(diagnostics().attempts,0);ds.dispose()
 }finally{await new Promise(r=>server.close(r))}
});
test('Chromium desktop/mobile external numeric editor shares handle with native Grid and validates rollback',async()=>{
 const {server,url}=await startServer();let b;try{b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
 for(const mobile of [false,true]){const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/record-handle.html');const cell=p.locator('tbody tr[data-row-id="1"] td[data-field=quantity]'),input=p.getByRole('spinbutton',{name:'Số lượng ID 1'});await cell.waitFor();await input.fill('12');await input.press('Tab');await p.getByRole('button',{name:'Cập nhật bản nháp'}).click();await p.waitForFunction(()=>document.querySelector('tbody tr[data-row-id="1"] td[data-field=quantity]')?.innerText==='12');assert.match(await p.locator('#status').innerText(),/Bản nháp/);await p.getByRole('button',{name:'Hủy bản nháp ID 1'}).click();await p.waitForFunction(()=>document.querySelector('tbody tr[data-row-id="1"] td[data-field=quantity]')?.innerText==='4');assert.equal(await p.locator('#status').innerText(),'Đã lưu');
 await input.fill('0');await input.press('Tab');await p.getByRole('button',{name:'Cập nhật bản nháp'}).click();await p.locator('#error').getByText('Số lượng phải từ 1',{exact:false}).waitFor();assert.equal(await cell.innerText(),'4');assert.deepEqual(errors,[]);await p.close()
 }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});
test('ordinary HTTP handle relies on verified receipt, retires stale handle after uncertain write',async()=>{
 const {server,url}=await startServer();try{
 const root=url+'/api/native-crud/',ds=new DataSource({transport:{read:{url:root+'read',method:'POST'},update:{url:root+'mutation',method:'PATCH'}},pageSize:5});
 await ds.read();const h=ds.record(1);await assert.rejects(h.set('name','lost receipt'),/uncertain/);assert(!h.available);assert.throws(()=>h.set('name','second write'),/unavailable/);
 const request=ds.getMutationState().requestId;await ds.retryMutation();assert.equal(ds.getLastMutationReceipt().requestId,request);assert.equal(ds.record(1).get('name'),'lost receipt');assert.notEqual(ds.record(1).uid,h.uid);ds.dispose()
 }finally{await new Promise(r=>server.close(r))}
});

test('one native model handle across DataSource collection, grouped view, indexes, UID and insert/add with strict stale identity',async()=>{
 const rows=[{id:1,bucket:'A',n:4},{id:'1',bucket:'A',n:7},{id:3,bucket:'B',n:2}];
 const ds=new DataSource({data:rows,batch:true,pageSize:2,group:[{field:'bucket',aggregates:[{field:'n',aggregate:'sum'}]}],schema:{model:{id:'id',fields:{n:{type:'number',required:true,validate:v=>v>=0}}}}});await ds.read();
 const m={model:true},all=ds.data(m);assert.deepEqual(all.map(h=>h.id),[1,'1',3]);assert.notEqual(all[0],all[1]);assert.equal(all[0],ds.at(0,m));assert.equal(all[0],ds.get(1,m));assert.equal(all[0],ds.getByUid(all[0].uid,m));
 const groups=ds.view(m);assert.equal(groups[0].field,'bucket');assert.equal(groups[0].count,2);assert.equal(groups[0].aggregates.n.sum,11);assert.equal(groups[0].items[0],all[0]);groups[0].aggregates.n.sum=999;groups[0].items.reverse();assert.equal(ds.view(m)[0].aggregates.n.sum,11);assert.equal(ds.view(m)[0].items[0],all[0]);
 await groups[0].items[1].set('n','8');assert.equal(ds.get(1).n,8);assert.equal(ds.view(m)[0].aggregates.n.sum,15);assert.equal(ds.get('1').n,7);await ds.cancelChanges();
 const old=ds.data();old.reverse();old[0].n=99;assert.deepEqual(ds.data().map(r=>r.n),[4,7,2]);
 const appended=await ds.add({id:4,bucket:'B',n:'10'},m);assert.equal(appended,ds.record(4));assert.equal(appended.get('n'),10);assert(appended.isNew());
 const inserted=await ds.insert(1,{id:5,bucket:'A',n:6},m);assert.equal(ds.at(1,m),inserted);assert.equal(ds.getByUid(inserted.uid,m),inserted);
 const appended2=await ds.insert({id:6,bucket:'A',n:9},m);assert.equal(ds.at(5,m),appended2);
 await ds.cancelChanges();assert(!appended.available&&!inserted.available&&!appended2.available);assert.equal(ds.getByUid(inserted.uid,m),undefined);
 for(const options of [{model:false},{get model(){throw Error('getter')}},{model:true,unknown:true},Object.create({model:true})]){assert.throws(()=>ds.data(options));assert.throws(()=>ds.view(options));assert.throws(()=>ds.getByUid(all[0].uid,options))}
 const invalid=new DataSource({data:[{id:1},{id:1}]});assert.throws(()=>invalid.data(m),/Duplicate/);invalid.dispose();
 const missing=new DataSource({data:[{name:'missing'}]});assert.throws(()=>missing.data(m),/identit/);missing.dispose();
 // Reentrant deletion/re-creation with the same ID must never return a live
 // handle for the replacement. The first insertion's UID was already captured.
 let armed=true;const off=ds.on('change',()=>{if(armed&&ds.get(9)){armed=false;void ds.remove(9);void ds.add({id:9,bucket:'C',n:99})}});const retired=await ds.add({id:9,bucket:'C',n:1},m);off();assert.equal(retired,undefined);assert.equal(ds.get(9).n,99);ds.dispose()
});

test('verified model collections across real HTTP, typed Grid DOM, selected rows and stale source fences on desktop and touch', {timeout:180000},async()=>{
 const {server,url}=await startServer();let browser;try{
  browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
  for(const mobile of [false,true]){
   const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/record-handle.html');
   await p.evaluate(async()=>{
    const x=await import('/dist/index.js');document.body.replaceChildren();const host=document.createElement('div');document.body.append(host);
    const ds=new x.DataSource({data:[{id:1,n:3,name:'One'},{id:'1',n:5,name:'Typed string'},{id:3,n:7,name:'Three'}],batch:true,pageSize:3});
    const grid=x.createGrid(host,{dataSource:ds,selectable:'multiple',columns:[{field:'id',width:90},{field:'n',type:'number',width:120},{field:'name',width:160}]});
    window.sharedModels={x,ds,grid,host,reads:[]};grid.setSelection([1,'1']);
   });
   await p.waitForFunction(()=>sharedModels.grid.items().length===3);
   assert.deepEqual(await p.evaluate(()=>{const {grid,ds}=sharedModels,m={model:true},row=grid.items()[0],model=grid.dataItem(row,m);return [model===ds.get(1,m),model===ds.getByUid(row.dataset.uid,m),grid.dataItem(1,m)===model,...grid.selectedDataItems(m).map(x=>x.id),grid.selectedDataItems().map(x=>x.id)]}),[true,true,true,1,'1',[1,'1']]);
   await p.evaluate(()=>sharedModels.grid.dataItem(1,{model:true}).set('n',42));await p.waitForFunction(()=>sharedModels.grid.items()[0]?.querySelector('[data-field=n]')?.textContent==='42');await p.evaluate(()=>sharedModels.ds.cancelChanges());await p.waitForFunction(()=>sharedModels.grid.items()[0]?.querySelector('[data-field=n]')?.textContent==='3');
   await p.evaluate(async()=>{const {grid,ds}=sharedModels;sharedModels.old=grid.items()[0];sharedModels.oldHandle=grid.dataItem(sharedModels.old,{model:true});await ds.remove(1);await ds.add({id:1,n:14,name:'Replacement'})});
   assert.equal(await p.evaluate(()=>sharedModels.grid.dataItem(sharedModels.old,{model:true})===undefined&&!sharedModels.oldHandle.available),true);
   await p.evaluate(async()=>{const {grid,x,reads,ds}=sharedModels;await ds.sync();const remote=new x.DataSource({pageSize:5,read:async(q,signal)=>{reads.push(q);const res=await fetch('/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(q),signal});return res.json()}});sharedModels.remote=remote;await grid.setDataSource(remote);grid.setSelection([1,2,6])});
   await p.waitForFunction(()=>sharedModels.remote.snapshot.settled&&sharedModels.grid.items().length===5);
   assert.deepEqual(await p.evaluate(()=>{const {grid,remote,reads}=sharedModels,m={model:true},before=reads.length,handles=remote.data(m);return [handles.map(h=>h.id),remote.view(m)[0]===handles[0],grid.selectedDataItems(m).map(h=>h.id),grid.dataItem(grid.items()[0],m)===handles[0],reads.length===before]}),[[1,2,3,4,5],true,[1,2],true,true]);
   await p.evaluate(async()=>{const {remote}=sharedModels;sharedModels.remoteOld=remote.get(1,{model:true});await remote.page(2)});
   assert.deepEqual(await p.evaluate(()=>{const {remote,grid,reads,remoteOld}=sharedModels,m={model:true},before=reads.length;let denied=false;try{remote.add({id:99},m)}catch{denied=true}return [remoteOld.available,remote.getByUid(remoteOld.uid,m),grid.dataItem(1,m),grid.selectedDataItems(m).map(h=>h.id),reads.length===before,denied]}),[false,undefined,undefined,[6],true,true]);
   await p.evaluate(async()=>{const {remote}=sharedModels;const result=await remote.setQuery({group:[{field:'city',dir:'asc',aggregates:[{field:'amount',aggregate:'sum'}]}],offset:0});if(!result.settled)throw Error('Grouped result: '+result.error?.message)});
   assert.equal(await p.evaluate(()=>{const {remote,reads}=sharedModels,before=reads.length,m={model:true},groups=remote.view(m),raw=remote.view();const a=groups.flatMap(g=>g.items);return groups.length===raw.length&&groups.every((g,i)=>g.field===raw[i].field&&g.count===raw[i].count&&g.aggregates.amount.sum===raw[i].aggregates.amount.sum)&&a.every(h=>h===remote.get(h.id,m))&&a.length===remote.snapshot.data.length&&reads.length===before}),true);
   await p.evaluate(async()=>{const {grid,x,reads,remote}=sharedModels;grid.destroy();remote.dispose();const host=document.createElement('div');document.body.append(host);const virtual=x.createGrid(host,{dataSource:{read:async(q,signal)=>{reads.push(q);return (await fetch('/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(q),signal})).json()},pageSize:20},virtual:true,columns:[{field:'id',width:90},{field:'customer',width:180}]});sharedModels.virtual=virtual});
   await p.waitForFunction(()=>sharedModels.virtual.items().some(row=>row.dataset.uid?.startsWith('xvv-')));
   assert.deepEqual(await p.evaluate(()=>{const {virtual,reads}=sharedModels,row=virtual.items().find(r=>r.dataset.uid?.startsWith('xvv-')),before=reads.length;return [!!virtual.dataItem(row),virtual.dataItem(row,{model:true}),!!virtual.dataSource.getByUid(row.dataset.uid),virtual.dataSource.getByUid(row.dataset.uid,{model:true}),reads.length===before]}),[true,undefined,true,undefined,true]);
   assert.deepEqual(errors,[]);await p.close();
  }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
