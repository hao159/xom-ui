import test from 'node:test';
import assert from 'node:assert/strict';
import {DataSource} from '../dist/index.js';
import {startServer} from '../demo/server.mjs';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
const schema={model:{id:'id',fields:{id:{type:'number',required:true,readOnly:true},name:{type:'string',required:true},amount:{type:'number',required:true}}}};
test('callback read clones data and result, first settlement wins, failures and timeout are bounded',async()=>{
 let signal;const ds=new DataSource({schema,transport:{parameterMap:()=>{throw Error('must not run')},read:{timeoutMs:100,handler:async c=>{signal=c.signal;c.data.take=999;const r={data:[{id:1,name:'first',amount:2}],total:1};c.success(r);r.data[0].name='dirty';c.success({data:[],total:0});c.error('late');throw Error('late rejection')}}}});
 await ds.read();assert.equal(ds.get(1).name,'first');assert(!signal.aborted);ds.dispose();
 for(const handler of [c=>c.error('custom error'),()=>{throw Error('custom error')},async()=>{throw Error('custom error')}]){
 const s=new DataSource({transport:{read:{handler,timeoutMs:50}}});await s.read().catch(()=>{});assert.match(String(s.snapshot.error),/custom error/);s.dispose()}
 let abortSignal;const t=new DataSource({transport:{read:{handler:c=>{abortSignal=c.signal},timeoutMs:20}}});
 await t.read().catch(()=>{});assert.match(String(t.snapshot.error),/timeout/);assert(abortSignal.aborted);t.dispose();
 assert.throws(()=>new DataSource({transport:{read:{handler(){},timeoutMs:0}}}));
 assert.throws(()=>new DataSource({transport:{read:{handler(){},url:'/mixed'}}}));
 assert.throws(()=>new DataSource({type:'odata-v4',transport:{read(){}}}));
});
test('HTTP-backed callback transport uses immutable idempotency request; generated ID, explicit retry and mixed mapper',async()=>{
 const {server,url}=await startServer();try{
 const root=url+'/api/native-crud/',sent=[],mapped=[];
 const mutation=method=>async({data,signal,success,error})=>{
  sent.push(structuredClone(data));const payload=JSON.stringify(data);data.row?.name&&(data.row.name='dirty');
  try{const r=await fetch(root+'mutation',{method,signal,headers:{'content-type':'application/json','idempotency-key':JSON.parse(payload).requestId},body:payload});success(await r.json())}catch(e){error(e)}
 };
 const ds=new DataSource({schema,pageSize:5,transport:{parameterMap:(data,kind)=>{mapped.push(kind);return data},read:{url:root+'read',method:'POST'},create:{handler:mutation('POST'),serverGeneratedId:true},update:mutation('PATCH'),destroy:mutation('DELETE')}});
 await ds.read();await assert.rejects(ds.add({name:'lost receipt',amount:7}),/uncertain/);const requestId=ds.getMutationState().requestId;await ds.retryMutation();assert.deepEqual(sent[0],sent[1]);assert.equal(sent[0].requestId,requestId);const id=ds.getLastMutationReceipt().id;assert(id>=1000);await ds.update(1,{name:'callback updated'});assert.equal(ds.get(1).name,'callback updated');await ds.page(3);await ds.remove(id);assert.equal(ds.total(),12);assert(mapped.every(k=>k==='read'));ds.dispose();
 }finally{await new Promise(r=>server.close(r))}
});
test('Desktop and mobile actual Chromium: callback transport Grid generated create',async()=>{
 const {server,url}=await startServer();let b;try{b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
 for(const mobile of [false,true]){
 const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/http-callback.html');const grid=p.locator('.xv-grid');await grid.locator('tbody tr[data-row-id="1"]').waitFor();const total=await p.evaluate(()=>generatedDemo.ds.total());
 await grid.getByRole('button',{name:'Thêm bản ghi',exact:true}).click();const form=p.locator('dialog[open]');await form.getByLabel('Tên đơn',{exact:true}).fill('lost receipt');await form.getByLabel('Số tiền',{exact:true}).fill('25');await form.getByRole('button',{name:'Lưu',exact:true}).click();await grid.getByRole('button',{name:'Thử lại giao dịch',exact:true}).waitFor();await grid.getByRole('button',{name:'Thử lại giao dịch',exact:true}).click();await p.waitForFunction(n=>generatedDemo.ds.snapshot.settled&&generatedDemo.ds.total()===n+1,total);const id=await p.evaluate(()=>generatedDemo.ds.getLastMutationReceipt().id);await p.evaluate(()=>generatedDemo.ds.page(Math.ceil(generatedDemo.ds.total()/5)));await grid.locator('tbody tr[data-row-id="'+id+'"]').getByText('lost receipt',{exact:true}).waitFor();assert.deepEqual(errors,[]);await p.close()
 }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});
test('superseded read aborts callback and late success cannot overwrite new snapshot',async()=>{
 const contexts=[];
 const ds=new DataSource({transport:{read:{timeoutMs:500,handler:c=>{contexts.push(c)}}}});
 const first=ds.read();assert.equal(contexts.length,1);
 const second=ds.read();assert.equal(contexts.length,2);assert(contexts[0].signal.aborted);
 contexts[1].success({data:[{id:2}],total:1});await second;contexts[0].success({data:[{id:1}],total:1});await first;assert.equal(ds.get(2).id,2);assert.equal(ds.get(1),undefined);ds.dispose();
});
