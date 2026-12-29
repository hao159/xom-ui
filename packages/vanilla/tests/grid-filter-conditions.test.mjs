import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';
import {mkdir} from 'node:fs/promises';

test('Grid typed two-condition menu AND/OR, operator labels, unary no-value, veto and exact real HTTP query on desktop and touch',async()=>{
 const {server,url}=await startServer();let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.XOM_TEST_CHROMIUM||await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
  for(const mobile of [false,true]){
   const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:860},isMobile:mobile,hasTouch:mobile}),errors=[],requests=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().includes('/api/server-operations'))requests.push(r.postDataJSON())});
   await page.goto(url+'/demo/server-operations.html');await page.waitForFunction(()=>window.serverOpsDemo?.ds.snapshot.settled);
   await page.evaluate(async()=>{
    const {DataSource,Grid}=await import('/dist/index.js');const {orders}=await import('/demo/fixture.mjs');serverOpsDemo.grid.destroy();serverOpsDemo.ds.dispose();
    document.body.replaceChildren();const host=document.createElement('main');host.id='filter-grid';host.style.maxWidth='900px';host.style.margin='10px auto';document.body.append(host);
    const state={grid:null,ds:null,veto:false,events:[]};const base={field:'id',operator:'gt',value:1};
    state.mount=(remote,extra=true)=>{state.grid?.destroy();state.ds?.dispose();const read=async(q,signal)=>{const r=await fetch('/api/server-operations',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(q),signal});if(!r.ok)throw Error('HTTP '+r.status);return r.json()};
     state.ds=new DataSource({...(remote?{read}:{data:orders(60)}),pageSize:2,filter:base});state.grid=new Grid(host,{dataSource:state.ds,columns:[{field:'amount',title:'Tiền',type:'number',width:120},{field:'id',title:'Mã',type:'number',width:80},{field:'status',title:'Trạng thái',width:150}],height:300,pageable:true,adaptiveMode:'auto',...(extra?{filterable:{mode:'menu',extra:true,operators:{number:{gte:'Tối thiểu',lte:'Tối đa',eq:'Chính xác',isnull:'Không có giá trị'}}}}:{}),onFilter:e=>{state.events.push(e);if(state.veto)return false}})};
    window.conditionDemo=state;
   });
   const grid=page.locator('#filter-grid .xv-grid'),press=l=>mobile?l.tap():l.click(),settled=()=>page.waitForFunction(()=>{const s=conditionDemo.ds.snapshot,ids=[...document.querySelectorAll('#filter-grid tbody tr[data-row-id]')].map(r=>Number(r.dataset.rowId));return s.settled&&!s.loading&&ids.length===s.data.length&&ids.every((x,i)=>x===s.data[i].id)});
   for(const remote of [false,true]){
    await page.evaluate(remote=>conditionDemo.mount(remote),remote);await settled();
    await page.evaluate(()=>conditionDemo.grid.setColumnFilter('status',{field:'status',operator:'eq',value:'Mới'}));await settled();await page.evaluate(()=>conditionDemo.ds.page(2));await settled();const start=requests.length;
    const open=async()=>{await press(grid.getByRole('button',{name:'Menu Tiền',exact:true}));await press(page.getByText('Bộ lọc ›',{exact:true}));await page.getByLabel('Giá trị lọc',{exact:true}).waitFor();assert(await menu.evaluate(n=>{const p=n.closest('.xv-column-menu');return p.scrollWidth<=p.clientWidth+1&&p.scrollLeft===0}), 'compact filter menu must fit without horizontal overflow')};
    const select=async(host,label)=>{await press(host.getByRole('button',{name:'Mở danh sách',exact:true}));await press(page.getByRole('option',{name:label,exact:true}))};
    const menu=page.locator('.xv-menu-filter:visible'),op=i=>menu.locator('.xv-condition-operator').nth(i),apply=()=>press(menu.getByRole('button',{name:'Áp dụng',exact:true}));
    await open();await press(op(0).getByRole('button',{name:'Mở danh sách',exact:true}));await page.getByRole('option',{name:'Tối thiểu',exact:true}).waitFor();const optionNames=await page.getByRole('option').allTextContents();assert.deepEqual(optionNames,['Tối thiểu','Tối đa','Chính xác','Không có giá trị']);await press(page.getByRole('option',{name:'Tối thiểu',exact:true}));
    await page.getByLabel('Giá trị lọc',{exact:true}).fill('24000');await menu.getByLabel('Thêm điều kiện').check();assert(await menu.evaluate(n=>{const p=n.closest('.xv-column-menu');return p.scrollWidth<=p.clientWidth+1&&p.scrollLeft===0}), 'second condition must fit without horizontal overflow');await select(op(1),'Tối đa');await page.getByLabel('Giá trị thứ hai',{exact:true}).fill('abc');await apply();assert.equal(await menu.getByRole('alert').textContent(),'Giá trị chưa hợp lệ');assert.equal(requests.length,start);assert.equal(await page.evaluate(()=>conditionDemo.ds.page()),2);
    await page.getByLabel('Giá trị thứ hai',{exact:true}).fill('60000');await page.evaluate(()=>conditionDemo.veto=true);await apply();assert.equal(requests.length,start);assert.equal(await page.evaluate(()=>conditionDemo.ds.page()),2);assert(await menu.isVisible());
    await page.evaluate(()=>conditionDemo.veto=false);await apply();await settled();assert.equal(requests.length,start+(remote?1:0));const andQuery=await page.evaluate(()=>conditionDemo.ds.query);assert.equal(andQuery.offset,0);assert.deepEqual(andQuery.filter,{logic:'and',filters:[{field:'id',operator:'gt',value:1},{field:'status',operator:'eq',value:'Mới'},{logic:'and',filters:[{field:'amount',operator:'gte',value:24000},{field:'amount',operator:'lte',value:60000}]}]});assert.equal(await page.evaluate(()=>conditionDemo.ds.total()),4);assert.deepEqual(await page.evaluate(()=>conditionDemo.ds.snapshot.data.map(x=>x.id)),[2,3]);if(remote)assert.deepEqual(requests.at(-1).filter,andQuery.filter);
    await open();assert(await menu.getByLabel('Thêm điều kiện').isChecked());assert.equal(await page.getByLabel('Giá trị lọc',{exact:true}).inputValue(),'24000');assert.equal(await page.getByLabel('Giá trị thứ hai',{exact:true}).inputValue(),'60000');await select(menu.locator('.xv-condition-logic'),'Hoặc');await select(op(0),'Chính xác');await select(op(1),'Chính xác');
    if(remote){await mkdir('artifacts',{recursive:true});await page.screenshot({path:'artifacts/grid-filter-conditions-'+(mobile?'mobile':'desktop')+'.png'})}
    await apply();await settled();assert.equal(await page.evaluate(()=>conditionDemo.ds.total()),2);assert.deepEqual(await page.evaluate(()=>conditionDemo.ds.snapshot.data.map(x=>x.id)),[2,5]);assert.equal(requests.length,start+(remote?2:0));const orQuery=await page.evaluate(()=>conditionDemo.ds.query);assert.deepEqual(orQuery.filter.filters[2],{logic:'or',filters:[{field:'amount',operator:'eq',value:24000},{field:'amount',operator:'eq',value:60000}]});
    await open();await menu.getByLabel('Thêm điều kiện').uncheck();await select(op(0),'Không có giá trị');assert.equal(await page.getByLabel('Giá trị lọc',{exact:true}).isVisible(),false);await apply();await settled();assert.equal(await page.evaluate(()=>conditionDemo.ds.total()),0);assert.deepEqual(await page.evaluate(()=>conditionDemo.ds.query.filter.filters[2]),{field:'amount',operator:'isnull'});assert.equal(requests.length,start+(remote?3:0));
    await press(grid.getByRole('button',{name:'Menu Tiền',exact:true}));await press(page.getByText('Bộ lọc ›',{exact:true}));await press(menu.getByRole('button',{name:'Xóa lọc',exact:true}));await settled();assert.equal(requests.length,start+(remote?4:0));assert.deepEqual(await page.evaluate(()=>conditionDemo.ds.query.filter),{logic:'and',filters:[{field:'id',operator:'gt',value:1},{field:'status',operator:'eq',value:'Mới'}]});
   }
   await page.evaluate(()=>conditionDemo.mount(false,false));await settled();await press(grid.getByRole('button',{name:'Menu Tiền',exact:true}));await press(page.getByText('Bộ lọc ›',{exact:true}));assert.equal(await page.getByLabel('Thêm điều kiện').count(),0);
   assert(await page.evaluate(async()=>{const {Grid}=await import('/dist/index.js');const cases=[{filterable:{extra:'yes'}},{filterable:{operators:{number:{contains:'Invalid'}}}},{filterable:{operators:{number:{eq:''}}}},{filterable:{operators:{number:{}}}},{filterMode:'row',filterable:{mode:'menu'}},{filterable:{mode:'row',operators:{number:{isnull:'Null only'}}}}];return cases.every(options=>{const host=document.createElement('div');try{new Grid(host,{dataSource:[{id:1}],columns:[{field:'id',type:'number'}],...options});return false}catch{return !host.children.length}})}));
   assert.deepEqual(errors,[]);await page.close();
  }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});

test('Nested Grid condition dropdown focus does not dismiss, actual exterior scroll does',async()=>{
 const {server,url}=await startServer();let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.XOM_TEST_CHROMIUM||await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
  const p=await browser.newPage({viewport:{width:1000,height:800}});
  await p.goto(url+'/demo/server-operations.html');await p.waitForFunction(()=>window.serverOpsDemo?.ds.snapshot.settled);
  await p.evaluate(async()=>{const {Grid}=await import('/dist/index.js');serverOpsDemo.grid.destroy();serverOpsDemo.ds.dispose();document.body.replaceChildren();document.body.style.minHeight='1800px';const h=document.createElement('div');h.id='nested-condition';h.style.width='600px';h.style.margin='20px auto';document.body.append(h);window.scrollGrid=new Grid(h,{dataSource:[{id:1,amount:10}],columns:[{field:'amount',title:'Tiền',type:'number'}],height:220,filterable:{extra:true}})});
  await p.getByRole('button',{name:'Menu Tiền',exact:true}).click();await p.getByText('Bộ lọc ›',{exact:true}).click();await p.locator('.xv-menu-filter .xv-condition-operator').first().getByRole('button',{name:'Mở danh sách',exact:true}).click();
  await p.getByRole('option',{name:'Bằng',exact:true}).waitFor();assert.equal(await p.getByLabel('Điều kiện lọc',{exact:true}).getAttribute('aria-expanded'),'true');
  await p.mouse.move(10,700);await p.mouse.wheel(0,400);await p.waitForFunction(()=>scrollY>0);await p.getByRole('option',{name:'Bằng',exact:true}).waitFor({state:'hidden'});
  assert.equal(await p.evaluate(()=>scrollGrid.dataSource.query.filter),null);
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
