import test from 'node:test';import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';import sp from '@sparticuz/chromium';
import {mkdir} from 'node:fs/promises';
import {DataSource} from '../dist/index.js';import {startBatchServer} from '../demo/batch-server.mjs';
const post=async(url,body,signal)=>{const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),signal});if(!r.ok)throw Error('HTTP '+r.status);return r.json()};
const create=(url)=>{let fault='';const ds=new DataSource({read:(q,s)=>post(url+'/api/batch/rows',q,s),batch:true,commitBatch:(r,s)=>post(url+'/api/batch/commit'+fault,r,s),pageSize:5,aggregate:[{field:'amount',aggregate:'sum'}]});return {ds,fault:s=>fault=s}};
test('remote HTTP atomic batch: stages across pages, immutable receipts, retry uncertain, conflicts, rejected all or nothing',async()=>{
 const {server,url,diagnostics}=await startBatchServer();
 try{
 const a=create(url),b=create(url);await a.ds.read();await b.ds.read();assert.equal(a.ds.snapshot.revision,'1');assert.equal(a.ds.total(),60);
 const total=a.ds.total(),sum=a.ds.snapshot.aggregates.amount.sum;
 assert.throws(()=>a.ds.applyBatch([{kind:'update',id:1,patch:{name:'No partial'}},{kind:'update',id:55,patch:{name:'Unloaded'}}]),/not loaded/);assert.equal(a.ds.pendingCount(),0);
 await a.ds.update(1,{name:'Sửa trang 1'});await a.ds.page(2);assert.equal(a.ds.snapshot.data[0].id,6);await a.ds.update(6,{amount:999});await a.ds.insert({id:99,name:'Đơn mới',city:'Hà Nội',amount:22});
 assert.equal(a.ds.getDraft(1).row.name,'Sửa trang 1');assert.equal(a.ds.getDraft(6).row.amount,999);assert.equal(a.ds.get(6).amount,600);assert.equal(a.ds.total(),total);assert.equal(a.ds.snapshot.aggregates.amount.sum,sum);assert.equal(diagnostics().commits,0);
 const draft=a.ds.getDraft(6);draft.row.amount=777;assert.equal(a.ds.getDraft(6).row.amount,999);
 const requestBefore=a.ds.getPendingTransaction();assert.equal(requestBefore,undefined);
 // One request while double-clicked; response disappears after committing exactly once.
 a.fault('?lose=1&delay=1');const p1=a.ds.sync(),p2=a.ds.sync();assert.equal(p1,p2);assert.throws(()=>a.ds.cancelChanges(),/unconfirmed/);assert.throws(()=>a.ds.update(6,{amount:10}),/locked/);
 await assert.rejects(p1,/uncertain/);assert.equal(a.ds.getBatchState().phase,'uncertain');assert.equal(a.ds.pendingCount(),3);assert.equal(diagnostics().commits,1);assert.equal(diagnostics().attempts,1);assert.equal(diagnostics().rows.find(r=>r.id===6).amount,999);
 const attempt=a.ds.getPendingTransaction();assert.equal(attempt.operations.length,3);attempt.operations[0].patch.name='mutated clone';assert.equal(a.ds.getPendingTransaction().operations[0].patch.name,'Sửa trang 1');
 assert.throws(()=>a.ds.cancelChanges(),/unconfirmed/);
 // Another reader sees new revision; original draft remains frozen and exact retry succeeds.
 await b.ds.read();assert.equal(b.ds.get(1).name,'Sửa trang 1');await b.ds.update(2,{name:'B sửa'});await b.ds.sync();assert.equal(diagnostics().commits,2);
 a.fault('');await a.ds.sync();assert.equal(a.ds.getBatchState().phase,'idle');assert.equal(a.ds.pendingCount(),0);assert.equal(a.ds.total(),61);assert.equal(diagnostics().commits,2);
 const reqs=diagnostics().requests;assert.deepEqual(reqs[0],reqs.at(-1));
 // Duplicate ID with different payload is a rejection and cannot replay additional writes.
 const modified={...reqs[0],operations:[{kind:'delete',id:1}]};const replay=await post(url+'/api/batch/commit',modified);assert.equal(replay.status,'rejected');assert.equal(diagnostics().commits,2);
 // Two tabs, stale revision; conflict definitively rejects, draft persists then cancel refresh.
 await a.ds.page(1);await b.ds.page(1);await a.ds.update(1,{name:'A thắng'});await b.ds.update(1,{name:'B cũ'});await a.ds.sync();await assert.rejects(b.ds.sync(),/máy chủ đã thay đổi/);assert.equal(b.ds.getBatchState().phase,'conflict');assert.equal(b.ds.getDraft(1).row.name,'B cũ');assert.throws(()=>b.ds.sync(),/definitively rejected/);assert.throws(()=>b.ds.update(1,{name:'No'}),/locked/);
 await b.ds.cancelChanges();assert.equal(b.ds.get(1).name,'A thắng');assert.equal(b.ds.pendingCount(),0);
 // Server validation rejects the entire transaction after a valid first operation.
 await a.ds.read();await a.ds.update(1,{name:'Không được ghi'});await a.ds.update(2,{amount:-2});const rev=diagnostics().revision;await assert.rejects(a.ds.sync(),/Invalid update values/);assert.equal(a.ds.getBatchState().phase,'rejected');assert.equal(diagnostics().revision,rev);assert.equal(diagnostics().rows.find(r=>r.id===1).name,'A thắng');assert.equal(a.ds.pendingCount(),2);await a.ds.cancelChanges();
 // Invalid receipt after actual commit: retain exact attempt, retry succeeds via receipt.
 await b.ds.read();await b.ds.remove(2);b.fault('?badreceipt=1');await assert.rejects(b.ds.sync(),/uncertain/);assert.equal(b.ds.getDraft(2).kind,'delete');assert.equal(diagnostics().rows.some(r=>r.id===2),false);b.fault('');await b.ds.sync();assert.equal(b.ds.total(),60);assert.equal(b.ds.pendingCount(),0);assert.equal(diagnostics().commits,4);
 // Durable caller-managed recovery after destroying the original source. No automatic network write.
 await b.ds.update(1,{name:'Khôi phục'});b.fault('?lose=1');await assert.rejects(b.ds.sync(),/uncertain/);
 const persisted=JSON.parse(JSON.stringify(b.ds.getPendingTransaction()));b.ds.dispose();const c=create(url);await c.ds.read();
 const committedCount=diagnostics().commits,attemptCount=diagnostics().attempts;
 assert.throws(()=>c.ds.recoverRemoteTransaction({...persisted,requestId:'bad'}),/Invalid pending/);
 c.ds.recoverRemoteTransaction(persisted);assert.equal(c.ds.getBatchState().phase,'uncertain');assert.equal(diagnostics().attempts,attemptCount);assert.deepEqual(c.ds.getPendingTransaction(),persisted);
 assert.throws(()=>c.ds.cancelChanges(),/unconfirmed/);await c.ds.sync();assert.equal(diagnostics().commits,committedCount);assert.equal(c.ds.get(1).name,'Khôi phục');assert.equal(c.ds.pendingCount(),0);
 a.ds.dispose();c.ds.dispose();
 }finally{await new Promise(r=>server.close(r))}
});
test('remote batch rejects missing or duplicate identity and unconfirmed revision; cancellation is explicit',async()=>{
 assert.throws(()=>new DataSource({read:async()=>({data:[],total:0}),batch:true}),/commitBatch/);
 const mk=read=>new DataSource({read,batch:true,commitBatch:async()=>{throw Error('unexpected')}});
 for(const bad of [{data:[{id:1}],total:1},{data:[{id:1},{id:1}],total:2,revision:'1'},{data:[{name:'No id'}],total:1,revision:'1'}]){const ds=mk(async()=>bad);await ds.read();assert.equal(ds.snapshot.settled,false);assert.throws(()=>ds.insert({id:2}),/verified server page/);ds.dispose()}
 let revision='1';const ds=mk(async()=>({data:[{id:1}],total:1,revision}));await ds.read();await ds.update(1,{name:'draft'});revision='2';await ds.read();assert.throws(()=>ds.update(1,{name:'stale'}),/Server changed/);assert.equal(ds.pendingCount(),1);await ds.cancelChanges();assert.equal(ds.pendingCount(),0);ds.dispose();
});
test('grouped remote page stays authoritative; after removing the last page the source clamps to the new final page',async()=>{
 const {server,url,diagnostics}=await startBatchServer();
 try{
 const {ds}=create(url);await ds.read();await ds.group([{field:'city',dir:'asc'}]);const first=ds.snapshot.data[0];assert.equal(ds.snapshot.groups.flatMap(g=>g.items).length,5);
 await ds.update(first.id,{name:'Draft only'});const total=ds.total();assert.equal(total,60);await ds.filter({field:'name',operator:'eq',value:'Draft only'});assert.equal(ds.total(),0);assert.equal(ds.pendingCount(),1);await ds.cancelChanges();
 await ds.filter(null);await ds.group([]);await ds.page(12);const ids=ds.snapshot.data.map(r=>r.id);assert.equal(ids.length,5);await ds.applyBatch(ids.map(id=>({kind:'delete',id})));assert.equal(ds.total(),60);await ds.sync();assert.equal(diagnostics().rows.length,55);assert.equal(ds.total(),55);assert.equal(ds.page(),11);assert.equal(ds.snapshot.data.length,5);ds.dispose();
 const malformed=new DataSource({batch:true,commitBatch:async()=>{throw Error('not used')},group:[{field:'city',dir:'asc'}],read:async()=>({data:[{id:1,city:'A'}],total:1,revision:'1',groups:[{field:'city',value:'A',count:1,hasSubgroups:false,items:[{id:2,city:'A'}]}]})});await malformed.read();assert.equal(malformed.snapshot.settled,false);assert.match(malformed.snapshot.error.message,/Group rows/);
 }finally{await new Promise(r=>server.close(r))}
});
test('real Chromium remote batch Grid: stage multi-page edits, lost-reply retry, create/delete, safe conflict and mobile', {timeout:120000},async()=>{
 const {server,url,diagnostics}=await startBatchServer();let browser;
 try{
 browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);await page.waitForSelector('tbody tr[data-row-id="1"]');
 const edit=async(p,id,name)=>{await p.locator(`tbody tr[data-row-id="${id}"] td[data-field=name]`).dblclick();const input=p.locator('tbody .xv-inline-edit').getByRole('textbox',{name:'Tên đơn',exact:true});await input.fill(name);await input.press('Enter');await p.waitForFunction(({id,name})=>batchDemo.ds.getDraft(id)?.row?.name===name&&!batchDemo.grid.getEditingState().active,{id,name});await p.waitForFunction(id=>document.querySelector(`tbody tr[data-row-id="${id}"][data-xv-dirty=true]`),id)};
 await edit(page,1,'Trang một');await page.getByRole('button',{name:'Trang sau',exact:true}).click();await page.waitForSelector('tbody tr[data-row-id="6"]');await edit(page,6,'Trang hai');assert.equal(diagnostics().commits,0);assert.equal(await page.evaluate(()=>batchDemo.ds.total()),60);assert.equal(await page.evaluate(()=>batchDemo.ds.pendingCount()),2);assert(await page.getByRole('button',{name:'CSV',exact:true}).isDisabled());
 await page.getByRole('button',{name:'Trang đầu',exact:true}).click();await page.waitForSelector('tbody tr[data-row-id="1"]');assert.equal(await page.locator('tbody tr[data-row-id="1"] td[data-field=name]').innerText(),'Trang một');
 const initialSum=await page.evaluate(()=>batchDemo.ds.snapshot.aggregates.amount.sum);
 await page.locator('tbody tr[data-row-id="2"]').getByRole('button',{name:'Xóa bản ghi'}).click();await page.getByRole('button',{name:'Xóa',exact:true}).click();await page.waitForSelector('tbody tr[data-row-id="2"][data-xv-pending-delete=true]');assert.equal(await page.evaluate(()=>batchDemo.ds.snapshot.aggregates.amount.sum),initialSum);assert.equal(await page.evaluate(()=>batchDemo.ds.total()),60);
 await page.getByRole('button',{name:'Thêm bản ghi',exact:true}).click();const editor=page.locator('tbody .xv-inline-edit');await editor.getByRole('textbox',{name:'Tên đơn',exact:true}).fill('Mới chờ lưu');await editor.getByRole('button',{name:'Lưu bản ghi'}).click();await page.waitForFunction(()=>batchDemo.ds.pendingCount()===4&&!batchDemo.grid.getEditingState().active);
 assert.equal(diagnostics().rows.length,60);assert.equal(await page.evaluate(()=>batchDemo.ds.total()),60);await page.locator('.xv-batch-tray summary').click();assert.match(await page.locator('.xv-batch-tray').innerText(),/Thêm · 10001/);
 await mkdir('artifacts',{recursive:true});await page.screenshot({path:'artifacts/alpha4-remote-batch-drafts.png',fullPage:true});
 await page.getByRole('button',{name:'Mô phỏng lỗi sau commit'}).click();await page.getByRole('button',{name:'Lưu thay đổi',exact:true}).click();await page.waitForFunction(()=>batchDemo.ds.getBatchState().phase==='uncertain');await page.getByRole('button',{name:'Thử lưu lại',exact:true}).waitFor();assert(await page.getByRole('button',{name:'Hủy thay đổi',exact:true}).isDisabled());assert(await page.getByRole('button',{name:'Thêm bản ghi',exact:true}).isDisabled());assert.equal(diagnostics().commits,1);await page.screenshot({path:'artifacts/alpha4-remote-batch-uncertain.png',fullPage:true});
 await page.getByRole('button',{name:'Phản hồi bình thường'}).click();await page.getByRole('button',{name:'Thử lưu lại',exact:true}).click();await page.waitForFunction(()=>batchDemo.ds.getBatchState().phase==='idle'&&batchDemo.ds.snapshot.settled);assert.equal(diagnostics().commits,1);assert.equal(diagnostics().rows.find(r=>r.id===1).name,'Trang một');assert.equal(diagnostics().rows.find(r=>r.id===6).name,'Trang hai');assert.equal(diagnostics().rows.some(r=>r.id===2),false);assert.equal(diagnostics().rows.find(r=>r.id===10001).name,'Mới chờ lưu');
 // Conflict between independent browser pages.
 await page.reload();await page.waitForSelector('tbody tr[data-row-id="1"]');const other=await browser.newPage();other.on('pageerror',e=>errors.push(e.message));await other.goto(url);await other.waitForSelector('tbody tr[data-row-id="1"]');
 await edit(page,1,'Tab cũ');await edit(other,1,'Tab mới');await other.getByRole('button',{name:'Lưu thay đổi',exact:true}).click();await other.waitForFunction(()=>batchDemo.ds.getBatchState().phase==='idle'&&batchDemo.ds.snapshot.settled);await page.getByRole('button',{name:'Lưu thay đổi',exact:true}).click();await page.waitForFunction(()=>batchDemo.ds.getBatchState().phase==='conflict');assert.equal(await page.evaluate(()=>batchDemo.ds.getDraft(1).row.name),'Tab cũ');await page.getByRole('button',{name:'Hủy thay đổi',exact:true}).click();await page.waitForFunction(()=>batchDemo.ds.snapshot.settled&&batchDemo.ds.get(1)?.name==='Tab mới');await page.waitForFunction(()=>!document.querySelector('tbody tr[data-xv-dirty=true]'));
 const popup=await browser.newPage();popup.on('pageerror',e=>errors.push(e.message));await popup.goto(url+'/?mode=popup');await popup.waitForSelector('tbody tr[data-row-id="1"]');
 await popup.locator('tbody tr[data-row-id="1"]').getByRole('button',{name:'Sửa bản ghi'}).click();await popup.locator('dialog[open]').getByRole('textbox',{name:'Tên đơn',exact:true}).fill('Popup nháp');
 await popup.locator('dialog[open]').getByRole('button',{name:'Lưu',exact:true}).click();await popup.waitForFunction(()=>batchDemo.ds.getDraft(1)?.row?.name==='Popup nháp'&&!batchDemo.grid.getEditingState().active);
 await popup.evaluate(()=>batchDemo.grid.cancelChanges());await popup.waitForFunction(()=>batchDemo.ds.snapshot.settled&&batchDemo.ds.get(1)?.name==='Tab mới');
 // Remote virtual mode fails closed; it cannot stage rows from an unversioned window.
 assert(await popup.evaluate(async()=>{const {createGrid}=await import('/dist/index.js');const host=document.createElement('div');document.body.append(host);let denied=false;try{createGrid(host,{dataSource:batchDemo.ds,columns:['id','name'],virtual:true})}catch(e){denied=String(e.message).includes('paged nonvirtual')}host.remove();return denied}));
 const inline=await browser.newPage();inline.on('pageerror',e=>errors.push(e.message));await inline.goto(url+'/?mode=inline');await inline.waitForSelector('tbody tr[data-row-id="1"]');await inline.locator('tbody tr[data-row-id="1"]').getByRole('button',{name:'Sửa bản ghi'}).click();await inline.locator('tbody .xv-inline-edit').getByRole('textbox',{name:'Tên đơn',exact:true}).fill('Inline nháp');await inline.locator('tbody .xv-inline-edit').getByRole('button',{name:'Lưu bản ghi'}).click();await inline.waitForFunction(()=>batchDemo.ds.getDraft(1)?.row?.name==='Inline nháp'&&!batchDemo.grid.getEditingState().active);
 await inline.evaluate(()=>batchDemo.grid.saveChanges());await inline.waitForFunction(()=>batchDemo.ds.snapshot.settled&&batchDemo.ds.get(1)?.name==='Inline nháp');
 const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});await mobile.goto(url);await mobile.waitForSelector('tbody tr[data-row-id="1"]');assert(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));await mobile.getByRole('button',{name:'Trang sau',exact:true}).tap();await mobile.waitForFunction(()=>batchDemo.ds.page()===2&&batchDemo.ds.snapshot.settled);await mobile.screenshot({path:'artifacts/alpha4-remote-batch-mobile.png',fullPage:true});
 assert.deepEqual(errors,[]);
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
