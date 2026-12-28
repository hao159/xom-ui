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
