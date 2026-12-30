import test from 'node:test';import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';import sp from '@sparticuz/chromium';import {startServer} from '../demo/server.mjs';import {mkdir} from 'node:fs/promises';
const launch=async()=>chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
const data=async(locator)=>locator.evaluate(input=>{const root=input.closest('.xv-widget')??input,control=input.closest('.xv-control')??input,style=getComputedStyle(control);return {size:root.dataset.xvSize,rounded:root.dataset.xvRounded,fill:root.dataset.xvFill,mode:input.inputMode,radius:style.borderRadius,background:style.backgroundColor,height:control.getBoundingClientRect().height}});
const appearance=(actual,rounded='medium',mode='text')=>{assert.deepEqual([actual.size,actual.rounded,actual.fill,actual.mode,actual.radius],['large',rounded,'outline',mode,rounded==='full'?'999px':'8px']);assert(actual.height>=40,JSON.stringify(actual))};
const settled=p=>p.waitForFunction(()=>{const s=sharedDemo.ds.snapshot,ids=[...document.querySelectorAll('#grid tbody tr[data-row-id]')].map(e=>Number(e.dataset.rowId));return s.settled&&!s.loading&&ids.length===s.data.length&&ids.every((x,i)=>x===s.data[i].id)});
test('Shared input appearance and lifecycle compose actual standalone widgets and Grid filter/editor DOM, desktop and touch', {timeout:120000},async()=>{
 const {server,url}=await startServer();let b;
 try{b=await launch();await mkdir('artifacts',{recursive:true});
  for(const mobile of [false,true]){
   const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/shared-input.html');await p.waitForFunction(()=>window.sharedDemo);await settled(p);
   const press=l=>mobile?l.tap():l.click();
   for(const id of ['date','datetime','numeric','choice','multi','auto','combo'])appearance(await data(p.locator('#'+id+' input')));
   await press(p.locator('#disable'));assert(await p.evaluate(()=>Object.values(sharedDemo.handles).every(w=>w.input.disabled)));
   await press(p.locator('#enable'));assert(await p.evaluate(()=>Object.values(sharedDemo.handles).every(w=>!w.input.disabled)));
   await press(p.locator('#readonly'));assert(await p.evaluate(()=>Object.values(sharedDemo.handles).every(w=>w.input.readOnly)));
   await press(p.locator('#write'));assert(await p.evaluate(()=>Object.values(sharedDemo.handles).every(w=>!w.input.readOnly)));
   const money=p.locator('#numeric input');await money.fill('15,25');await money.press('Enter');assert.equal(await p.evaluate(()=>sharedDemo.handles.numeric.value()),15.25);
   const day=p.locator('#date input');await day.fill('02/01/2026');await day.press('Tab');assert.equal(await p.evaluate(()=>sharedDemo.handles.date.value().getDate()),2);
   await press(p.locator('#choice button[aria-label="Mở danh sách"]'));await press(p.getByRole('option',{name:'Xong',exact:true}));assert.equal(await p.evaluate(()=>sharedDemo.handles.choice.value()),2);
   const log=await p.evaluate(()=>sharedDemo.log);assert(log.some(e=>e.name==='numeric'&&e.value===15.25&&e.source==='input'&&e.sender==='Tiền'));assert(log.some(e=>e.name==='date'&&e.source==='input'));assert(log.some(e=>e.name==='choice'&&e.value===2&&e.source==='selection'));
   const g=p.locator('#grid');for(const field of ['id','created','scheduled','amount','status','active','note'])appearance(await data(g.locator('.xv-filter-cell[data-field="'+field+'"] input')),field==='status'?'full':'medium');
   // The preset and per-column override are detached when Grid binds. No arbitrary options or accessors.
   const safety=await p.evaluate(async()=>{const x=await import('/dist/index.js'),d=sharedDemo;d.appearance.rounded='none';d.columnAppearance.rounded='none';const fromGrid=d.grid.getColumns().find(c=>c.field==='status');fromGrid.inputAppearance.rounded='none';let getter=0;const accessor=Object.defineProperty({},'size',{get(){getter++;return 'small'}});const rejected=[{size:'huge'},{value:1},{dataSource:d.ds},accessor].every(inputAppearance=>{const host=document.createElement('div');try{x.createGrid(host,{dataSource:[{id:1}],columns:['id'],inputAppearance});return false}catch{return !host.children.length}});const columnHost=document.createElement('div');let invalidColumn=false;try{x.createGrid(columnHost,{dataSource:[{id:1}],columns:[{field:'id',inputAppearance:{readonly:true}}]})}catch{invalidColumn=!columnHost.children.length}return {getter,rejected,invalidColumn,column:d.grid.getColumns().find(c=>c.field==='status').inputAppearance.rounded}});
   assert.deepEqual(safety,{getter:0,rejected:true,invalidColumn:true,column:'full'});
   // Actual Grid menu value uses the shared preset; operator stays density/default.
   const menuButton=g.getByRole('button',{name:'Menu Số tiền',exact:true});await menuButton.scrollIntoViewIfNeeded();await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await press(menuButton);await press(p.getByText('Bộ lọc ›',{exact:true}));const menu=p.locator('.xv-menu-filter:visible'),filter=menu.getByLabel('Giá trị lọc',{exact:true});await filter.waitFor();appearance(await data(filter));assert.equal(await menu.locator('.xv-condition-operator .xv-widget').getAttribute('data-xv-size'),null);await filter.fill('20');await press(menu.getByRole('button',{name:'Áp dụng',exact:true}));await settled(p);assert.equal(await p.evaluate(()=>sharedDemo.ds.get(2).amount),20);assert.equal(await p.evaluate(()=>sharedDemo.ds.snapshot.total),1);await p.evaluate(()=>sharedDemo.grid.setColumnFilter('amount',null));await settled(p);
   // Real popup and field value, unchanged raw number types. Caller preset mutation did not change existing Grid.
   await press(p.locator('#edit'));const dialog=p.getByRole('dialog',{name:'Sửa bản ghi'});await dialog.waitFor();const amount=dialog.getByRole('spinbutton',{name:'Số tiền'});appearance(await data(amount),'medium','decimal');appearance(await data(dialog.getByRole('combobox',{name:'Trạng thái'})),'full');appearance(await data(dialog.getByLabel('Ngày',{exact:true})));appearance(await data(dialog.getByLabel('Ngày giờ',{exact:true})));appearance(await data(dialog.getByLabel('Ghi chú',{exact:true})));
   await amount.focus();await amount.press('Control+A');await amount.pressSequentially('55,25');assert.equal(await amount.inputValue(),'55,25');await press(dialog.getByRole('button',{name:'Lưu',exact:true}));await dialog.waitFor({state:'detached'});await settled(p);assert.equal(await p.evaluate(()=>sharedDemo.ds.get(1).amount),55.25);
   await p.evaluate(()=>{sharedDemo.appearance.rounded='medium';sharedDemo.columnAppearance.rounded='full'});
   for(const [mode,value] of [['inline','31,25'],['incell','44,50']]){
    await press(p.locator('#'+mode));await settled(p);await press(p.locator('#edit'));
    const row=g.locator('tr.xv-inline-edit'),number=row.getByRole('spinbutton',{name:'Số tiền'});await number.waitFor();appearance(await data(number),'medium','decimal');
    if(mode==='inline'){
      appearance(await data(row.getByRole('combobox',{name:'Trạng thái'})),'full');
      if(mobile){const calendar=p.getByRole('dialog',{name:'Ngày',exact:true});await calendar.waitFor();assert.equal(await row.getByRole('textbox',{name:'Ngày',exact:true}).getAttribute('aria-expanded'),'true');await press(calendar.getByRole('button',{name:'Đóng',exact:true}));await calendar.waitFor({state:'hidden'})}
    }
    await number.scrollIntoViewIfNeeded();await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await press(number);assert(await number.evaluate(e=>document.activeElement===e));await number.press('Control+A');await number.pressSequentially(value);assert.equal(await number.inputValue(),value);await press(row.locator('.xv-inline-save'));await row.waitFor({state:'detached'});await settled(p);assert.equal(await p.evaluate(()=>sharedDemo.ds.get(1).amount),Number(value.replace(',','.')));
   }
   await p.screenshot({path:'artifacts/shared-input-'+(mobile?'mobile':'desktop')+'.png'});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));assert.deepEqual(errors,[]);await p.close();
  }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});
test('Shared remote DataSource ownership: simultaneous independent choices, bounded HTTP, stale/destroy isolation and Grid snapshot', {timeout:120000},async()=>{
 const {server,url}=await startServer();let b;
 try{b=await launch();const p=await b.newPage({viewport:{width:1280,height:900}}),requests=[],errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url().includes('/api/choice-adapter'))requests.push(r.postDataJSON())});await p.goto(url+'/demo/choice-adapter.html');await p.locator('#remote').click();await p.waitForFunction(()=>adapterDemo.ds.snapshot.settled&&!adapterDemo.ds.snapshot.loading);
 const before=await p.evaluate(()=>adapterDemo.ds.snapshot);
 await p.evaluate(async()=>{const x=await import('/dist/index.js');const make=id=>{const e=document.createElement('div');e.id=id;document.querySelector('main').append(e);return e};const shared={size:'large',rounded:'medium',fillMode:'outline',inputMode:'search'},opts={...shared,dataSource:adapterDemo.ds,dataTextField:'label',dataValueField:'id',dataSourcePaging:{pageSize:10},autoBind:false};window.sharedRemote={x,a:x.createDropDownList(make('shared-a'),opts),b:x.createAutoComplete(make('shared-b'),opts)}});
 // Simultaneous independent reads through actual HTTP; each term has own result.
 await p.evaluate(()=>Promise.all([sharedRemote.a.search('099999'),sharedRemote.b.search('050001')]));
 await p.waitForFunction(()=>sharedRemote.a.getPageState().settled&&sharedRemote.b.getPageState().settled);
 assert.deepEqual(await p.evaluate(()=>[sharedRemote.a.getItems().map(x=>x.value),sharedRemote.b.getItems().map(x=>x.value)]),[[99999],[50001]]);
 assert.deepEqual(await p.evaluate(()=>adapterDemo.ds.snapshot),before);appearance(await data(p.locator('#shared-a input')),'medium','search');
 // Provider cancellation is checked against a real in-flight request, not a fake shared query.
 const requestStarted=p.waitForRequest(r=>r.url().includes('/api/choice-adapter')&&JSON.stringify(r.postDataJSON()).includes('"value":"0000"'));
 await p.route('**/api/choice-adapter',async route=>{if(JSON.stringify(route.request().postDataJSON()).includes('"value":"0000"'))await new Promise(r=>setTimeout(r,250));await route.continue().catch(()=>{})});
 await p.evaluate(()=>{window.pendingSharedRead=sharedRemote.a.search('0000')});await requestStarted;
 await p.evaluate(async()=>{sharedRemote.a.destroy();await pendingSharedRead;await sharedRemote.b.search('099999')});await p.waitForFunction(()=>sharedRemote.b.getPageState().settled);assert.deepEqual(await p.evaluate(()=>sharedRemote.b.getItems().map(x=>x.value)),[99999]);assert.deepEqual(await p.evaluate(()=>adapterDemo.ds.snapshot),before);assert(await p.evaluate(()=>adapterDemo.events.some(e=>e.kind==='window'&&e.outcome==='aborted')));assert.equal(await p.locator('#shared-a .xv-widget').count(),0);
 await p.evaluate(()=>sharedRemote.b.destroy());await p.evaluate(()=>adapterDemo.ds.page(2));await p.waitForFunction(()=>adapterDemo.ds.snapshot.settled&&adapterDemo.ds.query.offset>0);assert.equal(await p.evaluate(()=>adapterDemo.ds.snapshot.total),90000);
 assert(requests.length>3);assert(requests.every(q=>q.take<=20));assert.deepEqual(errors,[]);
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});
