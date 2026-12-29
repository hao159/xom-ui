import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';

test('persistent local row pins across query and state with exact typed identities, policy and real desktop/touch geometry',{timeout:180000},async()=>{
 const {server,url}=await startServer();let b;try{
  b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
  for(const mobile of [false,true]){
   const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:850},isMobile:mobile,hasTouch:mobile});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/layout.html');
   await p.evaluate(async()=>{
    const x=await import('/dist/index.js'),host=document.createElement('main');host.id='persistent-grid';document.body.replaceChildren(host);const rows=Array.from({length:60},(_,i)=>({id:i+1,name:'Hàng '+(i+1),amount:i+1,eligible:(i+1)!==2}));rows.push({id:'1',name:'ID chữ',amount:100,eligible:true});
    const ds=new x.DataSource({data:rows,pageSize:10,aggregate:[{field:'amount',aggregate:'sum'}]});
    const log=[],denied=new Set(),grid=new x.Grid(host,{dataSource:ds,columns:[{field:'id',width:90},{field:'name',width:180},{field:'amount',type:'number',width:110}],height:520,selectable:'multiple',editable:{mode:'popup'},persistSelection:true,pinnable:{top:[51,'1'],bottom:[60],isRowPinnable({dataItem}){const allowed=dataItem.eligible&&!denied.has(dataItem.id);dataItem.name='callback mutation';return allowed}},onRowPin:e=>log.push(['pin',e.ids,e.side]),onRowUnpin:e=>log.push(['unpin',e.ids]),onError:e=>log.push(['error',e.message])});
    window.pinCase={x,grid,ds,rows,log,denied};window.pinCase.proof=async()=>({rendered:grid.items().map(tr=>({id:grid.dataItem(tr).id,extra:tr.dataset.xvPinnedExtra==='true',name:grid.dataItem(tr).name})),pins:grid.getPinnedRows(),total:ds.total(),sum:ds.snapshot.aggregates.amount.sum,exportPage:(await grid.getExportData()).rows.map(r=>r.id),page:ds.snapshot.data.map(r=>r.id)});
   });
   const ready=async ids=>p.waitForFunction(ids=>{const {grid}=pinCase;const actual=grid.items().map(tr=>grid.dataItem(tr)?.id);return JSON.stringify(actual)===JSON.stringify(ids)&&grid.getPinnedRows().every(p=>p.effective===p.side)},ids);
   const proof=()=>p.evaluate(()=>pinCase.proof());
   await ready([51,'1',1,2,3,4,5,6,7,8,9,10,60]);
   let state=await proof();assert.equal(state.total,61);assert.equal(state.sum,1930);assert.deepEqual(state.exportPage,state.page);assert.deepEqual(state.rendered.filter(r=>r.extra).map(r=>r.id),[51,'1',60]);assert(state.rendered.every(r=>r.name!=='callback mutation'));
   // A deferred layout repaint may detach Locator.evaluateAll's already-resolved row handles.
   // Obtain live owned rows and measure their actual pseudo-elements in the same browser task.
   const markers=await p.evaluate(async()=>{
    const selector='#persistent-grid [data-xv-pinned-extra=true] .xv-row-pin-button',nodes=()=>[...document.querySelectorAll(selector)],measure=()=>nodes().map(b=>{const s=getComputedStyle(b,'::after'),rect=b.getBoundingClientRect();return [pinCase.grid.dataItem(b.closest('tr'))?.id,b.getAttribute('aria-description'),b.isConnected,s.width,s.height,s.content==='""'&&s.backgroundColor!=='rgba(0, 0, 0, 0)'&&s.backgroundColor!=='',rect.width>0&&rect.height>0]});
    const old=nodes(),before=measure();await pinCase.ds.read();
    for(let i=0;i<60&&old.some(b=>b.isConnected);i++)await new Promise(requestAnimationFrame);
    return {before,stale:old.map(b=>[b.getAttribute('aria-description'),b.isConnected,getComputedStyle(b,'::after').width,b.getBoundingClientRect().width]),fresh:measure()};
   });
   const expectedMarkers=[51,'1',60].map(id=>[id,'Ngoài trang hiện tại',true,'6px','6px',true,true]);assert.deepEqual(markers.before,expectedMarkers);assert.deepEqual(markers.stale,Array.from({length:3},()=>['Ngoài trang hiện tại',false,'',0]));assert.deepEqual(markers.fresh,expectedMarkers);
   const byName=name=>p.locator('#persistent-grid tbody tr').filter({has:p.locator('.xv-cell-content',{hasText:new RegExp('^'+name+'$')})});
   const blocked=byName('Hàng 2');assert.equal(await blocked.locator('.xv-row-pin-button').count(),0);
   const invalid=await p.evaluate(()=>{const {grid}=pinCase;const before=grid.getPinnedRows().map(r=>r.id);let refused=0;for(const ids of [[2],[999],[3,2],[1,1],Array.from({length:21},(_,i)=>i+3)])try{grid.pinRows(ids)}catch{refused++}return {before,after:grid.getPinnedRows().map(r=>r.id),refused}});
   assert.equal(invalid.refused,5);assert.deepEqual(invalid.after,invalid.before);
   const selected=byName('Hàng 51');if(mobile)await selected.locator('td[data-field=name]').tap();else await selected.locator('td[data-field=name]').click();assert.deepEqual(await p.evaluate(()=>pinCase.grid.getSelection()),[51]);
   const next=p.getByRole('button',{name:'Trang sau',exact:true});if(mobile)await next.tap();else await next.click();
   await ready([51,'1',11,12,13,14,15,16,17,18,19,20,60]);state=await proof();assert.deepEqual(state.exportPage,[11,12,13,14,15,16,17,18,19,20]);assert.equal(state.total,61);assert.equal(state.sum,1930);
   const geometry=await p.evaluate(()=>{const scroll=document.querySelector('#persistent-grid .xv-grid-scroll');scroll.scrollTop=300;const h=scroll.querySelector('thead').getBoundingClientRect(),f=scroll.querySelector('tfoot').getBoundingClientRect(),r=[...scroll.querySelectorAll('tr[data-xv-row-pin]')].map(tr=>({side:tr.dataset.xvRowPin,rect:tr.getBoundingClientRect().toJSON()}));return {head:h.bottom,foot:f.top,r}});
   assert.equal(geometry.r.length,3);assert(Math.abs(geometry.r[0].rect.top-geometry.head)<4);assert(Math.abs(geometry.r[2].rect.bottom-geometry.foot)<4);
   await p.evaluate(()=>pinCase.ds.sort([{field:'amount',dir:'desc'}]));await p.waitForFunction(()=>pinCase.grid.items()[0]&&pinCase.grid.dataItem(pinCase.grid.items()[0]).id===51&&pinCase.ds.snapshot.query.sort.length===1&&pinCase.grid.items().some(tr=>pinCase.grid.dataItem(tr).id===59));
   state=await proof();assert.equal(state.rendered[0].id,51);assert.equal(state.rendered[1].id,'1');assert.equal(state.rendered.at(-1).id,60);assert.equal(new Set(state.rendered.map(r=>r.id)).size,state.rendered.length);assert.deepEqual(state.exportPage,state.page);
   await p.evaluate(()=>pinCase.ds.filter({field:'id',operator:'eq',value:3}));await ready([51,'1',3,60]);state=await proof();assert.equal(state.total,1);assert.equal(state.sum,3);assert.deepEqual(state.exportPage,[3]);assert.deepEqual(await p.evaluate(()=>pinCase.grid.getSelection()),[51]);
   await p.evaluate(()=>pinCase.ds.filter({field:'id',operator:'eq',value:9999}));await ready([51,'1',60]);state=await proof();assert.equal(state.total,0);assert.equal(state.sum,0);assert.deepEqual(state.exportPage,[]);assert.match(await p.locator('#persistent-grid .xv-grid-status').innerText(),/Không có bản ghi khớp/);
   // Actual editor can change verified off-page record. The filtered query remains zero.
   const edit=byName('Hàng 51').getByRole('button',{name:'Sửa bản ghi'});if(mobile)await edit.tap();else await edit.click();const dialog=p.locator('dialog[open]');await dialog.waitFor();const name=dialog.getByRole('textbox',{name:'name',exact:true});await name.fill('Đã sửa 51');await dialog.getByRole('button',{name:'Lưu',exact:true}).click();await p.waitForFunction(()=>pinCase.ds.get(51)?.name==='Đã sửa 51'&&pinCase.grid.items().some(r=>pinCase.grid.dataItem(r)?.name==='Đã sửa 51'));
   const persisted=await p.evaluate(()=>pinCase.grid.getState());assert.deepEqual(persisted.rowPins.map(r=>r.id),[51,'1',60]);await p.evaluate(()=>pinCase.grid.unpinRows([51,'1',60]));await p.waitForFunction(()=>pinCase.grid.getPinnedRows().length===0);const restored=await p.evaluate(s=>pinCase.grid.restoreState(s,{allowSharedQuery:true}),persisted);assert.equal(restored.queryApplied,true);assert.deepEqual(restored.skippedPins,[]);await ready([51,'1',60]);
   // Revocation and deletion prune the pins; no unrelated row becomes pin.
   await p.evaluate(()=>{pinCase.denied.add(51);return pinCase.ds.read()});await ready(['1',60]);await p.evaluate(()=>pinCase.ds.remove(60));await ready(['1']);const deniedRestore=await p.evaluate(s=>pinCase.grid.restoreState(s,{allowSharedQuery:true}),persisted);assert.deepEqual(deniedRestore.skippedPins,[51,60]);await ready(['1']);
   await p.evaluate(()=>pinCase.grid.setDataSource([{id:'1',name:'New scope',amount:10,eligible:true}]));await ready(['1']);assert.equal(await p.evaluate(()=>pinCase.grid.getPinnedRows().length),0);assert.equal(await p.locator('#persistent-grid [data-xv-pinned-extra]').count(),0);
   assert.deepEqual(errors,[]);await p.close();
  }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('pin location toggles, validation and legacy current-page behavior',{timeout:90000},async()=>{
 const {server,url}=await startServer();let b;try{
  b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
  const p=await b.newPage({viewport:{width:1280,height:850}});await p.goto(url+'/demo/layout.html');
  await p.evaluate(async()=>{const x=await import('/dist/index.js'),host=document.createElement('main');document.body.replaceChildren(host);const rows=[{id:1,name:'One'},{id:2,name:'Two'},{id:3,name:'Three'}],ds=new x.DataSource({data:rows,pageSize:2});const grid=new x.Grid(host,{dataSource:ds,columns:['id','name'],pinnable:{pinRowLocation:'bottom',bottom:[3]},height:400});window.pinEdge={x,grid,ds,host,rows}});
  const toggle=p.getByRole('button',{name:'Ghim hàng 1',exact:true});await toggle.click();await p.waitForFunction(()=>pinEdge.grid.getPinnedRows().some(p=>p.id===1&&p.side==='bottom'));const unpin=p.getByRole('button',{name:'Bỏ ghim 1',exact:true});await unpin.click();await p.waitForFunction(()=>!pinEdge.grid.getPinnedRows().some(p=>p.id===1));
  const out=await p.evaluate(async()=>{const {x,grid,ds,host,rows}=pinEdge;let count=0;const before=grid.getPinnedRows().map(r=>r.id);try{grid.pinRows(Array.from({length:21},(_,i)=>i+1),'bottom')}catch{count++};if(JSON.stringify(before)!==JSON.stringify(grid.getPinnedRows().map(r=>r.id)))throw Error('Rejected operation mutated pins');for(const config of [{top:[1],bottom:[1]},{top:[1],pinRowLocation:'bottom'},{pinRowLocation:'bad'},{isRowPinnable:4}])try{new x.Grid(document.createElement('div'),{dataSource:rows,columns:['id'],pinnable:config})}catch{count++}try{grid.pinRows([1],'top')}catch{count++}try{await grid.setDataSource({read:async()=>({data:[],total:0})})}catch{count++};try{new x.Grid(document.createElement('div'),{dataSource:rows,columns:['id'],pinnable:{},cellSelection:'multiple'})}catch{count++}
   grid.destroy();ds.dispose();const ds2=new x.DataSource({data:rows,pageSize:2}),legacy=new x.Grid(host,{dataSource:ds2,columns:['id'],pinnable:true});legacy.pinRows([1]);await ds2.page(2);const legacyCleared=legacy.getPinnedRows().length===0;legacy.destroy();ds2.dispose();const h=document.createElement('div');host.append(h);const failed=[];const invalid=new x.Grid(h,{dataSource:rows,columns:['id'],pinnable:{top:[1,99]},onError:e=>failed.push(e.message)});const initialRejected=invalid.getPinnedRows().length===0&&failed.length===1;invalid.destroy();const ds3=new x.DataSource({data:rows,pageSize:2}),grouped=new x.Grid(h,{dataSource:ds3,columns:['id'],pinnable:{top:[3]}});await ds3.group([{field:'name',dir:'asc'}]);const groupCleared=grouped.getPinnedRows().length===0;grouped.destroy();ds3.dispose();return {count,legacyCleared,initialRejected,groupCleared}});
  assert.equal(out.count,8);assert.equal(out.legacyCleared,true);assert.equal(out.initialRejected,true);assert.equal(out.groupCleared,true);
  await p.evaluate(async()=>{const {x,host}=pinEdge;let calls=0;const ds=new x.DataSource({read:async(q,signal)=>{calls++;const r=await fetch('/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(q),signal});if(!r.ok)throw Error('HTTP');return r.json()},pageSize:5});const grid=new x.Grid(host,{dataSource:ds,columns:['id'],pinnable:{persist:false,top:[1]},height:360});window.remotePins={ds,grid,calls:()=>calls}});
  await p.waitForFunction(()=>remotePins.ds.snapshot.settled&&remotePins.grid.getPinnedRows().some(r=>r.id===1&&r.effective==='top'));
  const before=await p.evaluate(()=>remotePins.calls());assert.equal(before,1);const denied=await p.evaluate(()=>{try{remotePins.grid.pinRows([100000]);return false}catch{return true}});assert.equal(denied,true);assert.equal(await p.evaluate(()=>remotePins.calls()),before);
  await p.evaluate(()=>remotePins.ds.page(2));await p.waitForFunction(()=>remotePins.ds.snapshot.settled&&remotePins.ds.page()===2&&remotePins.grid.getPinnedRows().length===0&&remotePins.grid.items().some(tr=>remotePins.grid.dataItem(tr)?.id===6));assert.equal(await p.evaluate(()=>remotePins.calls()),before+1);await p.evaluate(()=>{remotePins.grid.destroy();remotePins.ds.dispose()});await p.close();
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});
