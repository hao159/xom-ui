import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';
test('actual Chromium drag column, reorder group chips, direction, mobile add and veto; remote HTTP grouped paging',async()=>{
 const {server,url}=await startServer();let b;try{b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
 for(const mobile of [false,true]){const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile});const errors=[];p.on('pageerror',e=>errors.push(e.message));const requests=[];p.on('request',r=>{if(r.url().endsWith('/api/orders'))requests.push(JSON.parse(r.postData()))});await p.goto(url+'/demo/group-panel.html'+(mobile?'?remote=1':''));await p.waitForFunction(()=>window.groupDemo?.ds.snapshot.settled);
 const panel=p.getByRole('group',{name:'Vùng nhóm cột'});const group=async field=>{if(!mobile){await p.locator('thead .xv-column-label[data-sort-field="'+field+'"]').dragTo(panel)}else{await panel.getByText('Thêm nhóm',{exact:true}).click();await panel.getByRole('button',{name:field==='city'?'Thành phố':'Trạng thái',exact:true}).click()}};
 await group('city');await p.waitForFunction(()=>groupDemo.ds.snapshot.settled&&groupDemo.ds.query.group.map(g=>g.field).join(',')==='city');await panel.locator('[data-group-field="city"]').waitFor();
 await group('status');await p.waitForFunction(()=>groupDemo.ds.snapshot.settled&&groupDemo.ds.query.group.map(g=>g.field).join(',')==='city,status');assert.equal(await p.evaluate(()=>groupDemo.ds.snapshot.groups[0].hasSubgroups),true);
 if(mobile)await panel.getByRole('button',{name:'Đưa nhóm Trạng thái lên trước'}).click();else await panel.locator('[data-group-field="status"]').dragTo(panel.locator('[data-group-field="city"]'));await p.waitForFunction(()=>groupDemo.ds.snapshot.settled&&groupDemo.ds.query.group.map(g=>g.field).join(',')==='status,city');await panel.getByRole('button',{name:'Đổi thứ tự nhóm Trạng thái (tăng)',exact:true}).click();await p.waitForFunction(()=>groupDemo.ds.snapshot.settled&&groupDemo.ds.query.group[0].dir==='desc');
 await p.evaluate(()=>groupDemo.setVeto(true));await panel.getByRole('button',{name:'Bỏ nhóm Thành phố',exact:true}).click();assert.equal(await p.evaluate(()=>groupDemo.ds.query.group.length),2);await p.evaluate(()=>groupDemo.setVeto(false));await panel.getByRole('button',{name:'Bỏ nhóm Thành phố',exact:true}).click();await p.waitForFunction(()=>groupDemo.ds.snapshot.settled&&groupDemo.ds.query.group.length===1);
 if(mobile){assert(requests.some(q=>q.group.map(g=>g.field).join(',')==='status,city'));assert(requests.some(q=>q.group[0]?.dir==='desc'));assert.equal(await p.evaluate(()=>groupDemo.ds.total()),100000)}else{assert.equal(await p.evaluate(()=>groupDemo.ds.total()),50);assert.equal(await p.locator('thead .xv-column-label[data-sort-field="id"]').getAttribute('draggable'),null)}
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(errors,[]);await p.close();
 }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});
