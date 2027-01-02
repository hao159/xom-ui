import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';
const ready=page=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
const bands=page=>page.locator('.xv-column-band').evaluateAll(cells=>cells.map(c=>[c.textContent,c.colSpan,c.dataset.xvPin??null]));
test('nested header rows and real leaf alignment, grouping/filter/sort, resize, hide, reorder and pin',async()=>{
 const {server,url}=await startServer();let browser;try{
 browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
 const p=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(url+'/demo/column-bands.html');await p.waitForSelector('tbody tr[data-row-id]');await ready(p);
 assert.deepEqual(await bands(p),[['Khách hàng',3,null],['Thanh toán',2,null],['Địa chỉ & tình trạng',2,null]]);
 const leaf=f=>p.locator('thead th.xv-th[data-field="'+f+'"]');
 assert.equal(await leaf('id').getAttribute('rowspan'),'3');assert.equal(await leaf('customer').getAttribute('rowspan'),'2');assert.equal(await leaf('city').getAttribute('rowspan'),'1');
 const checkAlignment=()=>p.evaluate(()=>[...document.querySelectorAll('thead th.xv-th[data-field]')].every(h=>{const body=document.querySelector('tbody tr[data-row-id] td[data-field="'+h.dataset.field+'"]');const a=h.getBoundingClientRect(),b=body?.getBoundingClientRect();return b&&Math.abs(a.x-b.x)<1&&Math.abs(a.width-b.width)<1&&body.headers.split(' ').every(id=>document.getElementById(id))}));
 assert.equal(await checkAlignment(),true);
 assert.equal((await p.locator('tbody tr[data-row-id]').first().locator('td[data-field="city"]').getAttribute('headers')).split(' ').length,3);
 // Real leaf sort and resize; the title must not become a group sort.
 await leaf('city').getByRole('button',{name:'Thành phố',exact:true}).click();
 await p.waitForFunction(()=>bandDemo.ds.query.sort[0]?.field==='city');
 const resize=leaf('city').getByRole('separator');await resize.press('ArrowRight');
 assert.equal(await resize.getAttribute('aria-valuenow'),'200');await ready(p);assert.equal(await checkAlignment(),true);
 // Group operation retains leaf field; filter menu still anchored to actual leaf.
 await leaf('city').locator('.xv-column-label').dragTo(p.getByRole('group',{name:'Vùng nhóm cột'}));
 await p.waitForFunction(()=>bandDemo.ds.query.group[0]?.field==='city');
 await p.evaluate(()=>bandDemo.ds.group([]));await ready(p);
 await leaf('status').getByRole('button',{name:'Menu Trạng thái'}).click();await p.getByText('Bộ lọc ›',{exact:true}).first().waitFor();await p.keyboard.press('Escape');
 // Changing visibility/order splits or merges the band, but never duplicates a field.
 await p.evaluate(()=>bandDemo.grid.hideColumn('city'));await ready(p);assert.deepEqual(await bands(p),[['Khách hàng',2,null],['Thanh toán',2,null],['Địa chỉ & tình trạng',1,null]]);
 await p.evaluate(()=>{bandDemo.grid.showColumn('city');bandDemo.grid.reorderColumn('id',2)});await ready(p);assert.equal((await bands(p)).filter(x=>x[0]==='Khách hàng').length,2);assert.equal(await checkAlignment(),true);
 await p.evaluate(()=>{bandDemo.grid.pinColumn('customer','left');bandDemo.grid.pinColumn('city','left')});await ready(p);
 assert((await bands(p)).some(x=>x[0]==='Khách hàng'&&x[1]===2&&x[2]==='left'));assert.equal(await checkAlignment(),true);
 await p.evaluate(()=>{const el=bandDemo.grid.content;el.scrollLeft=300;el.scrollTop=90});await ready(p);
 assert.equal(await checkAlignment(),true);
 const left=await leaf('customer').boundingBox(),scroll=await p.locator('.xv-grid-scroll').boundingBox();assert(left&&scroll&&Math.abs(left.x-scroll.x)<2);
 // Effective pins may collapse on narrow view: no band may pin over unpinned leaf.
 await p.setViewportSize({width:390,height:844});await ready(p);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 assert.equal(await leaf('customer').getAttribute('data-xv-pin'),'left');assert.equal(await leaf('city').getAttribute('data-xv-pin'),null);assert((await bands(p)).some(x=>x[0]==='Khách hàng'&&x[1]===2&&x[2]===null));
 await p.getByRole('button',{name:'Chuyển bố cục'}).click();await ready(p);assert.equal(await p.locator('.xv-column-band').count(),0);
 assert.equal(await leaf('city').locator('.xv-stacked-band').textContent(),'Khách hàng / Địa chỉ & tình trạng');assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await p.getByRole('button',{name:'Chuyển bố cục'}).click();await ready(p);assert.equal(await checkAlignment(),true);
 assert.deepEqual(errors,[]);
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
test('nested input guards reject cycles, empty, ambiguous and duplicate leaves',async()=>{
 const {server,url}=await startServer();let b;try{b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});const p=await b.newPage();await p.goto(url+'/demo/column-bands.html');await p.waitForSelector('tbody tr[data-row-id]');
 const results=await p.evaluate(()=>{const cyclic=[];cyclic.push({title:'Loop',columns:cyclic});const inputs=[cyclic,[{title:'Empty',columns:[]}],[{title:'Mixed',field:'id',columns:['id']}],[{title:'A',columns:['id']},{title:'B',columns:['id']}],[{title:' ',columns:['id']}]];return inputs.map(columns=>{const host=document.createElement('div');try{bandDemo.createGrid(host,{dataSource:[{id:1}],columns});return false}catch{return true}})});assert.deepEqual(results,[true,true,true,true,true]);
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});
test('real HTTP 100k remote virtual nested header preserves distant rows, bounded cache and final leaf alignment',async()=>{
 const {server,url}=await startServer();let b;try{b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});const requests=[];p.on('request',r=>{if(r.url().endsWith('/api/orders'))requests.push(JSON.parse(r.postData()))});
 await p.goto(url+'/demo/column-bands.html');await p.waitForSelector('tbody tr[data-row-id]');
 await p.evaluate(async()=>{const {DataSource,createGrid}=await import('/dist/index.js');bandDemo.grid.destroy();const ds=new DataSource({read:async(q,signal)=>{const r=await fetch('/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(q),signal});if(!r.ok)throw Error('HTTP '+r.status);return r.json()},pageSize:100});window.virtualBands=createGrid('#grid',{dataSource:ds,columns:[{title:'Đơn hàng',columns:[{field:'id',pinned:'left',width:90},{title:'Khách',columns:[{field:'customer',width:175},{field:'city',width:175}]}]},'status','amount'],virtual:{pageSize:100,maxPages:4},height:230})});
 await p.waitForFunction(()=>virtualBands.virtualState().total===100000);
 await p.evaluate(()=>virtualBands.scrollToIndex(99999));await p.waitForSelector('tbody tr[data-row-id="100000"]');await ready(p);
 assert((await p.evaluate(()=>virtualBands.virtualState().cachedPages))<=4);assert(requests.some(q=>q.offset>=99900));assert((await p.locator('tbody tr[data-row-id]').count())<80);
 assert.equal(await p.evaluate(()=>{const row=document.querySelector('tbody tr[data-row-id="100000"]');return [...document.querySelectorAll('thead th.xv-th[data-field]')].every(h=>{const d=row.querySelector('td[data-field="'+h.dataset.field+'"]');return d&&Math.abs(d.getBoundingClientRect().x-h.getBoundingClientRect().x)<1&&d.headers.split(' ').every(id=>document.getElementById(id))})}),true);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});
