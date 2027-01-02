import test from 'node:test';
import assert from 'node:assert/strict';
import {DataSource} from '../dist/index.js';
import {startBatchServer} from '../demo/batch-server.mjs';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
const post=async(url,body,signal)=>{const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),signal});if(!r.ok)throw Error('HTTP '+r.status);return r.json()};
test('Local batch single-ID rollback restores values, deleted baseline order and preserves other indexed insertions',async()=>{
 const ds=new DataSource({data:[{id:1,name:'one'},{id:2,name:'two'},{id:'2',name:'text two'},{id:3,name:'three'}],batch:true,pageSize:2});
 await ds.update(1,{name:'one edit'});await ds.update(2,{name:'two edit'});await ds.remove(2);await ds.insert(1,{id:4,name:'four'});await ds.update('2',{name:'text edit'});
 assert.equal(ds.pendingCount(2),2);assert.equal(ds.pendingCount('2'),1);await ds.cancelChanges(2);assert.equal(ds.get(2).name,'two');assert.equal(ds.get('2').name,'text edit');assert.deepEqual(ds.data().map(r=>r.id),[1,4,2,'2',3]);assert(!ds.hasChanges(2));assert(ds.hasChanges('2'));assert.equal(ds.pendingCount(),3);
 await ds.cancelChanges(4);assert.equal(ds.get(4),undefined);await ds.cancelChanges(99);assert.equal(ds.pendingCount(),2);
 await ds.cancelChanges(1);assert.equal(ds.get(1).name,'one');await ds.sync();assert.equal(ds.get('2').name,'text edit');assert.equal(ds.pendingCount(),0);
 await ds.remove(2);await ds.add({id:2,name:'recreated'});await ds.cancelChanges(2);assert.equal(ds.get(2).name,'two');assert.deepEqual(ds.data().map(r=>r.id),[1,2,'2',3]);ds.dispose()
});
test('Remote draft cancellation across pages retains exact other operations and refuses partial cancellation after send',async()=>{
 const {server,url,diagnostics}=await startBatchServer();try{
 let fault='';const ds=new DataSource({read:(q,s)=>post(url+'/api/batch/rows',q,s),batch:true,commitBatch:(r,s)=>post(url+'/api/batch/commit'+fault,r,s),pageSize:5});
 await ds.read();await ds.update(1,{name:'discard'});await ds.page(2);await ds.update(6,{name:'keep'});await ds.remove(7);await ds.cancelChanges(1);assert(!ds.hasChanges(1));assert.equal(ds.getDraft(6).row.name,'keep');assert.equal(ds.getDraft(1),undefined);
 await ds.cancelChanges(7);assert.deepEqual(ds.getChanges(),[{kind:'update',id:6,patch:{name:'keep'}}]);assert.equal(diagnostics().attempts,0);fault='?lose=1';await assert.rejects(ds.sync(),/uncertain/);assert.throws(()=>ds.cancelChanges(6),/submitted|unconfirmed/);const saved=ds.getPendingTransaction();fault='';await ds.sync();assert.deepEqual(diagnostics().requests.at(-1),saved);assert.equal(diagnostics().rows.find(r=>r.id===6).name,'keep');assert.equal(diagnostics().commits,1);ds.dispose()
 }finally{await new Promise(r=>server.close(r))}
});
test('Offline selective cancellation persists only remaining operation across reload',async()=>{
 const {server,url,diagnostics}=await startBatchServer();try{
 let cache=null,journal=null;const storage={getItem:()=>cache,setItem:v=>{cache=v}},durable={getItem:()=>journal,setItem:v=>{journal=v},removeItem:()=>{journal=null}};
 const make=()=>new DataSource({read:(q,s)=>post(url+'/api/batch/rows',q,s),batch:true,commitBatch:(r,s)=>post(url+'/api/batch/commit',r,s),pageSize:5,offlineStorage:storage,offlineEdits:true,offlineJournal:durable});
 let ds=make();await ds.read();ds.online(false);await ds.update(1,{name:'drop'});await ds.update(2,{name:'keep'});await ds.cancelChanges(1);assert.equal(ds.pendingCount(),1);ds.dispose();ds=make();assert.equal(ds.getDraft(1),undefined);assert.equal(ds.getDraft(2).row.name,'keep');assert.equal(diagnostics().attempts,0);await ds.cancelChanges(2);assert.equal(journal,null);assert.equal(ds.pendingCount(),0);ds.dispose()
 }finally{await new Promise(r=>server.close(r))}
});
test('Chromium desktop/mobile draft tray cancels one row then commits only remaining row',async()=>{
 const {server,url,diagnostics}=await startBatchServer();let b;try{
 b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
 for(const mobile of [false,true]){const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/?mode=popup');await p.waitForFunction(()=>window.batchDemo?.ds.snapshot.settled);
 const original=await p.evaluate(()=>batchDemo.ds.get(1).name);
 for(const [id,name] of [[1,'discard-'+mobile],[2,'keep-'+mobile]]){await p.locator('tbody tr[data-row-id="'+id+'"]').getByRole('button',{name:'Sửa bản ghi'}).click();await p.locator('dialog[open]').getByRole('textbox',{name:'Tên đơn',exact:true}).fill(name);await p.locator('dialog[open]').getByRole('button',{name:'Lưu',exact:true}).click();await p.waitForFunction(id=>batchDemo.ds.hasChanges(id)&&!batchDemo.grid.getEditingState().active,id)}
 await p.locator('.xv-batch-tray summary').click();await p.getByRole('button',{name:'Hủy bản ghi 1',exact:true}).click();await p.waitForFunction(()=>!batchDemo.ds.hasChanges(1)&&batchDemo.ds.hasChanges(2));await p.waitForFunction(name=>document.querySelector('tbody tr[data-row-id="1"] td[data-field=name]')?.innerText===name,original);assert.equal(await p.locator('tbody tr[data-row-id="1"] td[data-field=name]').innerText(),original);
 const expected=await p.evaluate(()=>batchDemo.ds.getChanges());assert.equal(expected.length,1);assert.equal(expected[0].id,2);assert.equal(expected[0].patch.name,'keep-'+mobile);await p.getByRole('button',{name:'Lưu thay đổi',exact:true}).click();await p.waitForFunction(()=>batchDemo.ds.snapshot.settled&&!batchDemo.ds.hasChanges());assert.deepEqual(diagnostics().requests.at(-1).operations,expected);assert.deepEqual(errors,[]);await p.close()
 }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});
