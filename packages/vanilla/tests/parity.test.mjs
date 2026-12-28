import test from 'node:test';import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';import sp from '@sparticuz/chromium';
import {mkdir} from 'node:fs/promises';import {DataSource,queryLocal} from '../dist/index.js';import {startServer} from '../demo/server.mjs';
test('DataSource accessors and local batch rollback/commit are atomic and isolated',async()=>{
 const initial=[{id:1,name:'An',amount:10},{id:2,name:'Bình',amount:20},{id:3,name:'Chi',amount:30}];
 const ds=new DataSource({data:initial,batch:true,pageSize:2,aggregate:[{field:'amount',aggregate:'sum'}]});
 assert.equal(ds.page(),1);assert.equal(ds.pageSize(),2);assert.equal(ds.total(),3);assert.equal(ds.totalPages(),2);assert.deepEqual(ds.view(),initial.slice(0,2));assert.deepEqual(ds.get(2),initial[1]);assert.equal(ds.indexOf(3),2);
 const got=ds.get(1);got.name='mutate';assert.equal(ds.at(0).name,'An');
 let emits=0;ds.subscribe(()=>emits++);
 await ds.applyBatch([{kind:'update',id:1,patch:{amount:11}},{kind:'delete',id:2},{kind:'create',row:{id:4,name:'Dũng',amount:40}}]);assert.equal(emits,2);
 assert.deepEqual(ds.getDirtyIds(),[1,2,4]);assert(ds.hasChanges());assert.equal(ds.getChanges().length,3);assert.equal(ds.snapshot.aggregates.amount.sum,81);
 assert.throws(()=>ds.applyBatch([{kind:'update',id:1,patch:{amount:999}},{kind:'create',row:{id:3,name:'duplicate',amount:0}}]),/Duplicate/);assert.equal(ds.get(1).amount,11);assert.equal(ds.getChanges().length,3);assert.equal(emits,2);
 assert.throws(()=>ds.applyBatch([{kind:'update',id:1,patch:{id:9}}]),/identity/);assert.throws(()=>ds.replace(initial),/Sync or cancel/);
 await ds.sort([{field:'amount',dir:'desc'}]);assert.deepEqual(ds.sort(),[{field:'amount',dir:'desc'}]);await ds.page(2);assert.equal(ds.page(),2);
 await ds.cancelChanges();assert.deepEqual(ds.rows,initial);assert(!ds.hasChanges());assert.equal(ds.snapshot.aggregates.amount.sum,60);await ds.update(1,{amount:14});await ds.sync();assert(!ds.hasChanges());assert.equal(ds.get(1).amount,14);await ds.cancelChanges();assert.equal(ds.get(1).amount,14);
 await ds.filter({field:'name',operator:'contains',value:'Chi'});assert.equal(ds.filter().value,'Chi');assert.equal(ds.total(),1);await ds.filter(null);assert.equal(ds.total(),3);
 const duplicate=new DataSource({data:[{id:1},{id:1}]});assert.throws(()=>duplicate.get(1),/Duplicate/);assert.throws(()=>duplicate.update(1,{}),/Duplicate/);
 assert.throws(()=>new DataSource({batch:true,read:async()=>({data:[],total:0})}),/commitBatch provider/);
 const remote=new DataSource({read:async q=>queryLocal(initial,q),pageSize:1});assert.throws(()=>remote.total(),/not settled/);assert.equal(remote.get(1),undefined);await remote.read();assert.equal(remote.total(),3);assert.equal(remote.get(2),undefined);await remote.page(2);assert.equal(remote.get(2).name,'Bình');assert.equal(remote.at(0).id,2);assert.throws(()=>remote.sync(),/local-only/);
 ds.dispose();remote.dispose();
});
test('Chromium actual UI: page controls, multi-sort, search, saved layout, batch edit and widget lifecycle', {timeout:120000},async()=>{
 const {server,url}=await startServer();let browser;
 try{
  browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
  const p=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url+'/demo/parity.html');await p.waitForSelector('tbody tr[data-row-id="1"]');
  assert.equal(await p.locator('tbody tr[data-row-id]').count(),10);
  // A normal grid must retain live DOM handles during horizontal scrolling.
  assert(await p.evaluate(async()=>{const row=document.querySelector('tbody tr[data-row-id="1"]'),scroller=document.querySelector('.xv-grid-scroll');scroller.dispatchEvent(new Event('scroll'));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return row===document.querySelector('tbody tr[data-row-id="1"]')}));
  assert(await p.evaluate(()=>{parity.grid.setSelection([1,2]);return parity.grid.getSelection().length===2&&parity.grid.dataItem(1).id===1&&parity.grid.items().length===10}));
  await p.evaluate(()=>parity.grid.clearSelection());
  // Numeric pager + direct jump + first/last boundaries + page size.
  await p.getByRole('button',{name:'Trang cuối',exact:true}).click();await p.waitForSelector('tbody tr[data-row-id="51"]');assert(await p.getByRole('button',{name:'Trang sau',exact:true}).isDisabled());
  await p.getByRole('spinbutton',{name:'Đến trang'}).fill('3');await p.getByRole('spinbutton',{name:'Đến trang'}).press('Enter');await p.waitForSelector('tbody tr[data-row-id="21"]');
  await p.locator('.xv-page-size button').click();await p.getByRole('option',{name:'20 / trang',exact:true}).click();await p.waitForFunction(()=>parity.ds.pageSize()===20);await p.waitForSelector('tbody tr[data-row-id="20"]');assert.equal(await p.locator('tbody tr[data-row-id]').count(),20);
  await p.getByRole('button',{name:'Trang cuối',exact:true}).click();await p.waitForSelector('tbody tr[data-row-id="41"]');
  await p.getByRole('button',{name:'Trang đầu',exact:true}).click();await p.waitForSelector('tbody tr[data-row-id="1"]');
  // Debounced global search, AND with column filter, external filter resets search state.
  const input=p.getByRole('searchbox',{name:'Tìm kiếm bảng'});await input.fill('Hà Nội');await p.waitForFunction(()=>parity.ds.total()===20);assert.equal(await p.evaluate(()=>document.activeElement?.getAttribute('aria-label')),'Tìm kiếm bảng');
  await p.evaluate(()=>parity.grid.setColumnFilter('amount',{field:'amount',operator:'gte',value:300000}));await p.waitForFunction(()=>parity.ds.snapshot.total>0&&parity.ds.snapshot.total<20);assert((await p.locator('tbody tr[data-row-id] td[data-field=city]').allTextContents()).every(v=>v==='Hà Nội'));
  await p.evaluate(()=>parity.ds.filter({field:'city',operator:'eq',value:'Đà Nẵng'}));await p.waitForFunction(()=>parity.ds.total()===20);assert.equal(await input.inputValue(),'');
  await p.getByRole('searchbox',{name:'Tìm kiếm bảng'}).fill('Bình');await p.waitForFunction(()=>parity.ds.total()===10);await p.getByRole('button',{name:'Xóa lọc',exact:true}).click();await p.waitForFunction(()=>parity.ds.total()===60);
  // Multi sort with menu and header. Keep both descriptors, cycle off.
  await p.locator('[data-sort-field=city]').click();await p.locator('[data-sort-field=customer]').click();assert.deepEqual(await p.evaluate(()=>parity.ds.sort().map(s=>s.field)),['city','customer']);
  await p.locator('[data-sort-field=city]').click();assert.deepEqual(await p.evaluate(()=>parity.ds.sort()),[{field:'city',dir:'desc'},{field:'customer',dir:'asc'}]);await p.locator('[data-sort-field=city]').click();assert.deepEqual(await p.evaluate(()=>parity.ds.sort().map(s=>s.field)),['customer']);await p.evaluate(()=>parity.ds.sort([]));await p.waitForSelector('tbody tr[data-row-id="1"]');
  // Layout: actual hide/show, resize by pointer, storage and reload. Invalid input is atomic.
  await p.getByRole('button',{name:'Ẩn thành phố'}).click();assert.equal(await p.locator('thead tr:first-child th[data-field=city]').count(),0);
  const handle=p.locator('thead th[data-field=customer] .xv-resizer');await handle.waitFor({state:'visible'});await handle.scrollIntoViewIfNeeded();await p.waitForFunction(()=>{const e=document.querySelector('thead th[data-field=customer] .xv-resizer'),r=e.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e});const originWidth=await p.evaluate(()=>parity.grid.getLayout().columns.find(c=>c.field==='customer').width);const box=await handle.boundingBox();assert(box);await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.mouse.down();await p.mouse.move(box.x+box.width/2+35,box.y+box.height/2,{steps:8});await p.mouse.up();
  const width=await p.evaluate(()=>parity.grid.getLayout().columns.find(c=>c.field==='customer').width);assert(Math.abs(width-originWidth-35)<=1,`drag expected +35 px: ${originWidth}→${width}`);
  await p.evaluate(()=>parity.grid.lockColumn('customer'));await p.getByRole('button',{name:'Lưu bố cục'}).click();
  await p.reload();await p.waitForSelector('tbody tr[data-row-id="1"]');await p.getByRole('button',{name:'Tải bố cục'}).click();
  assert.equal(await p.locator('thead tr:first-child th[data-field=city]').count(),0);assert.equal(await p.evaluate(()=>parity.grid.getLayout().columns.find(c=>c.field==='customer').width),width);
  assert(await p.evaluate(()=>{let before=JSON.stringify(parity.grid.getLayout());try{parity.grid.restoreLayout({version:1,columns:[{field:'id',width:100,hidden:false,pinned:false},{field:'id',width:100,hidden:true,pinned:false}]})}catch{}return JSON.stringify(parity.grid.getLayout())===before}));
  await p.getByRole('button',{name:'Mặc định'}).click();await p.waitForSelector('thead th[data-field=city]');
  // Batch via incell UI, cancel and save. Values actually restored, dirty flag set.
  const edit=async(id,value)=>{await p.locator(`tbody tr[data-row-id="${id}"] td[data-field=customer]`).dblclick();const editor=p.locator('tbody .xv-inline-edit').getByRole('textbox',{name:'Khách hàng',exact:true});await editor.fill(value);await editor.press('Enter');await p.waitForFunction(value=>parity.ds.rows.some(r=>r.customer===value)&&!parity.grid.getEditingState().active,value);};
  await edit(1,'Bản nháp 1');await edit(2,'Bản nháp 2');await p.waitForSelector('tbody tr[data-row-id="1"][data-xv-dirty=true]');assert.equal(await p.evaluate(()=>parity.ds.getChanges().length),2);await p.waitForFunction(()=>document.querySelectorAll('tbody tr[data-xv-dirty=true]').length===2);
  await p.getByRole('button',{name:'Hủy thay đổi',exact:true}).click();await p.waitForFunction(()=>!parity.ds.hasChanges()&&parity.ds.get(1).customer==='An 1');await p.waitForFunction(()=>document.querySelectorAll('tbody tr[data-xv-dirty=true]').length===0);
  await edit(1,'Đã lưu');await p.getByRole('button',{name:'Lưu thay đổi',exact:true}).click();await p.waitForFunction(()=>!parity.ds.hasChanges()&&parity.ds.get(1).customer==='Đã lưu');
  // Widget APIs through clicks and programmatic calls.
  await p.getByRole('button',{name:'Chọn ngày',exact:true}).scrollIntoViewIfNeeded();await p.waitForTimeout(150);await p.getByRole('button',{name:'Chọn ngày',exact:true}).click();await p.waitForFunction(()=>parity.date.isOpen());await p.getByRole('button',{name:'Chọn ngày',exact:true}).click();await p.waitForFunction(()=>!parity.date.isOpen());assert(await p.evaluate(()=>parity.events.includes('date:open')&&parity.events.includes('date:close')));
  assert(await p.evaluate(()=>{const v=parity.date.value();let denied=false;try{parity.date.min(new Date(2027,0,1))}catch{denied=true}return denied&&parity.date.value().getTime()===v.getTime()&&parity.date.min().getFullYear()===2026}));
  await p.locator('#status button').scrollIntoViewIfNeeded();await p.waitForTimeout(150);await p.locator('#status button').click();await p.getByRole('option',{name:'Đang xử lý',exact:true}).click();assert.equal(await p.evaluate(()=>parity.status.value()),'new');
  await p.getByRole('option',{name:'Hoàn tất',exact:true}).click();assert.equal(await p.evaluate(()=>parity.status.text()),'Hoàn tất');assert.equal(await p.evaluate(()=>parity.status.dataItem().value),'done');
  assert(await p.evaluate(()=>{parity.status.select(0);return parity.status.value()==='new'&&!parity.events.includes('choice:change:new')}));
  await p.getByRole('button',{name:'Khóa nhập'}).click();assert(await p.locator('#date input').evaluate(e=>e.readOnly));assert(await p.locator('#status input').evaluate(e=>e.readOnly));assert(await p.locator('#multi [aria-label="Bỏ Mới"]').isDisabled());assert(await p.evaluate(()=>{parity.status.open();return !parity.status.isOpen()}));
  await p.getByRole('button',{name:'Mở nhập'}).click();await p.evaluate(()=>parity.status.search('Hoàn'));await p.getByRole('option',{name:'Hoàn tất',exact:true}).waitFor();assert.equal(await p.evaluate(()=>parity.status.getItems().length),1);await p.evaluate(()=>parity.status.close());
  assert.deepEqual(errors,[]);await mkdir('artifacts',{recursive:true});await p.screenshot({path:'artifacts/alpha3-grid-desktop.png',fullPage:true});await p.getByRole('button',{name:'Đổi sáng tối'}).click();await p.waitForFunction(()=>document.querySelector('#app').dataset.xvMode==='dark');assert(await p.evaluate(()=>{const b=document.querySelector('.xv-page-button[aria-current=page]'),s=getComputedStyle(b);const rgb=v=>v.match(/[\d.]+/g).slice(0,3).map(n=>Number(n)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);const lum=v=>rgb(v).reduce((a,n,i)=>a+n*[.2126,.7152,.0722][i],0);const a=lum(s.color),z=lum(s.backgroundColor);return (Math.max(a,z)+.05)/(Math.min(a,z)+.05)>=4.5}));await p.screenshot({path:'artifacts/alpha3-grid-dark.png',fullPage:true});
  const mobile=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});await mobile.goto(url+'/demo/parity.html');await mobile.waitForSelector('tbody tr[data-row-id="1"]');assert(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));await mobile.getByRole('button',{name:'Trang sau',exact:true}).tap();await mobile.waitForSelector('tbody tr[data-row-id="11"]');await mobile.screenshot({path:'artifacts/alpha3-grid-mobile.png',fullPage:true});
  // Remote pager/search use actual HTTP, not fake client paging. 
  await p.evaluate(async()=>{
   const {DataSource,createGrid}=await import('/dist/index.js');const host=document.createElement('div');host.id='remote-test';document.body.prepend(host);
   const remote=new DataSource({pageSize:10,read:async(q,signal)=>{const r=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(q),signal});if(!r.ok)throw Error('Remote read failed');return r.json()}});
   const grid=createGrid(host,{dataSource:remote,columns:['id','customer','city'],height:260,pageable:{buttonCount:3,input:true,pageSizes:[10,25]},search:{fields:['customer','city'],debounceMs:50}});window.remote4={remote,grid};
  });
  await p.waitForFunction(()=>remote4.remote.snapshot.settled&&remote4.remote.total()===100000);
  await p.locator('#remote-test').getByRole('spinbutton',{name:'Đến trang'}).fill('5000');await p.locator('#remote-test').getByRole('spinbutton',{name:'Đến trang'}).press('Enter');await p.waitForFunction(()=>remote4.remote.snapshot.settled&&remote4.remote.page()===5000);
  assert.equal(await p.evaluate(()=>remote4.remote.snapshot.data[0].id),49991);
  await p.locator('#remote-test').getByRole('searchbox',{name:'Tìm kiếm bảng'}).fill('Mai');await p.waitForFunction(()=>remote4.remote.snapshot.settled&&remote4.remote.total()>0&&remote4.remote.total()<100000);assert.equal(await p.evaluate(()=>remote4.remote.page()),1);
  assert.deepEqual(errors,[]);
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
