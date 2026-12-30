import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {mkdir} from 'node:fs/promises';
import {startServer} from '../demo/server.mjs';
const setup=async fn=>{const {server,url}=await startServer();let browser;try{browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});await fn(browser,url)}finally{await browser?.close();await new Promise(r=>server.close(r))}};
const sourceIds=[1,'1',2,3],targetIds=[101,102,103,104,105,106],key=id=>JSON.stringify([typeof id,id]);
const row=(p,grid,id)=>p.locator('#'+grid+' tbody tr[data-row-key='+JSON.stringify(key(id))+']');
const handle=(p,grid,id)=>row(p,grid,id).locator('.xv-row-drag');
const readiness=async(p)=>p.waitForFunction(()=>window.rowTransfer?.sourceDs.snapshot.settled&&rowTransfer.targetDs.snapshot.settled&&rowTransfer.source.items().length===rowTransfer.sourceDs.snapshot.data.length&&rowTransfer.target.items().length===rowTransfer.targetDs.snapshot.data.length&&rowTransfer.source.items().every((r,i)=>r.dataset.rowKey===JSON.stringify([typeof rowTransfer.sourceDs.snapshot.data[i].id,rowTransfer.sourceDs.snapshot.data[i].id]))&&rowTransfer.target.items().every((r,i)=>r.dataset.rowKey===JSON.stringify([typeof rowTransfer.targetDs.snapshot.data[i].id,rowTransfer.targetDs.snapshot.data[i].id]))&&!!rowTransfer.source.items()[0]?.querySelector('button.xv-row-drag:not([disabled])'));
const mount=async(p,options={})=>{await p.evaluate(o=>rowTransfer.mount(o),options);await readiness(p)};
const read=async(p)=>p.evaluate(()=>({source:rowTransfer.sourceDs.rows.map(r=>[r.id,r.name,r.amount]),target:rowTransfer.targetDs.rows.map(r=>[r.id,r.name,r.amount]),sourceSum:rowTransfer.sourceDs.aggregates().amount.sum,targetSum:rowTransfer.targetDs.aggregates().amount.sum,events:rowTransfer.state.events,pushes:rowTransfer.state.pushes,errors:rowTransfer.state.errors,invalid:rowTransfer.state.invalid,nested:rowTransfer.state.nested,armed:document.querySelectorAll('[data-xv-row-move-armed]').length,markers:document.querySelectorAll('[data-xv-drop]').length}));
const ids=rows=>rows.map(r=>r[0]);
const untouched=state=>{assert.deepEqual(ids(state.source),sourceIds);assert.deepEqual(ids(state.target),targetIds);assert.equal(state.source[0][1],'Bánh xèo');assert.equal(state.sourceSum,158);assert.equal(state.targetSum,184);assert.deepEqual(state.pushes,[]);assert.deepEqual(state.invalid,[]);assert.equal(state.armed,0);assert.equal(state.markers,0)};
const setMode=(p,mode)=>p.evaluate(m=>rowTransfer.state.mode=m,mode);
async function points(p,originGrid,from,targetGrid,to,after=true){
 // Scroll each table row into view, then read both real owned hit-targets in one
 // browser task; never use a stale or covered rectangle.
 // Both demo second-row slots fit the initial desktop/mobile viewport. Reset only
 // the outer page scroll; the oracle below waits for current attached DOM.
 await p.evaluate(()=>window.scrollTo(0,0));
 const h=await p.waitForFunction(({originGrid,from,targetGrid,to,after})=>{const a=rowTransfer[originGrid].items().find(r=>r.dataset.rowKey===from),b=rowTransfer[targetGrid].items().find(r=>r.dataset.rowKey===to),handle=a?.querySelector('.xv-row-drag');if(!handle||handle.disabled||!a.isConnected||!b?.isConnected)return false;const x=handle.getBoundingClientRect(),y=b.getBoundingClientRect(),sx=x.x+x.width/2,sy=x.y+x.height/2,ex=Math.min(y.x+y.width/2,innerWidth-15),ey=y.y+(after?y.height-5:5);if(!handle.contains(document.elementFromPoint(sx,sy))||!b.contains(document.elementFromPoint(ex,ey)))return false;return {sx,sy,ex,ey}},{originGrid,from:key(from),targetGrid,to:key(to),after});
 const pt=await h.jsonValue();await h.dispose();return pt
}
async function startDrag(p,mobile,originGrid,from,targetGrid,to,after=true){
 const {sx,sy,ex,ey}=await points(p,originGrid,from,targetGrid,to,after);let session;
 if(mobile){session=await p.context().newCDPSession(p);await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:sx,y:sy}]});for(let i=1;i<=10;i++)await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:sx+(ex-sx)*i/10,y:sy+(ey-sy)*i/10}]})}
 else{await p.mouse.move(sx,sy);await p.mouse.down();await p.mouse.move(ex,ey,{steps:10})}
 return async(cancel=false)=>{if(mobile){await session.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]});await session.detach()}else{if(cancel)await p.keyboard.press('Escape');await p.mouse.up()}}
}
async function drag(p,mobile,originGrid,from,targetGrid,to,after=true,{cancel=false,marker=true}={}){
 const release=await startDrag(p,mobile,originGrid,from,targetGrid,to,after);
 if(marker)await p.waitForFunction(({targetGrid,k,side})=>rowTransfer[targetGrid].items().some(r=>r.dataset.rowKey===k&&r.dataset.xvDrop===side),{targetGrid,k:key(to),side:after?'bottom':'top'});
 else assert.equal(await row(p,targetGrid,to).getAttribute('data-xv-drop'),null);
 await release(cancel);await p.waitForFunction(()=>document.querySelectorAll('[data-xv-drop]').length===0)
}
function expectedExternal({sender='target',target=102,after=true,newIndex=2,insertIndex=newIndex,source='pointer',row='1',ids=[1,'1'],oldSourceIndex=1,prevented=false}={}){return {sender,external:true,ids,oldIndex:-1,newIndex,oldSourceIndex,newSourceIndex:insertIndex,insertIndex,position:after?'after':'before',source,row,target,records:ids.map(id=>({id,name:id===1?'Bánh xèo':id==='1'?'Bún bò':id===102?'Phở bò':'Gỏi cuốn'})),prevented}}
const exerciseExternal=mobile=>setup(async(browser,url)=>{
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});const api=[],pageErrors=[];p.on('request',r=>{if(r.url().includes('/api/'))api.push(r.url())});p.on('pageerror',e=>pageErrors.push(e.message));await p.goto(url+'/demo/grid-row-transfer.html');await readiness(p);
 await p.evaluate(()=>{rowTransfer.state.sourceConfig.dropGroup='mutated';rowTransfer.state.targetConfig.dropGroup='different'});await drag(p,mobile,'source','1','target',102);let s=await read(p);untouched(s);assert.deepEqual(s.events,[expectedExternal()]);assert.deepEqual(s.errors,[]);assert.deepEqual(api,[]);
 await mkdir('artifacts',{recursive:true});await p.screenshot({path:'artifacts/alpha135-row-transfer-'+(mobile?'mobile':'desktop')+'.png',fullPage:true});
 // A selected single row in the opposite direction is also a target-owned
 // external event; the group is symmetric, not hard-coded to one sender.
 await mount(p);await drag(p,mobile,'target',102,'source',2,false);s=await read(p);untouched(s);assert.deepEqual(s.events,[expectedExternal({sender:'source',row:102,ids:[102],target:2,after:false,newIndex:2,oldSourceIndex:1})]);
 // External event is destination-owned. Returning false, veto and throwing
 // cannot initiate source/target mutation; callback metadata still honest.
 for(const mode of ['veto','false','throw','nested']){await mount(p);await setMode(p,mode);await drag(p,mobile,'source','1','target',102);s=await read(p);untouched(s);assert.deepEqual(s.events,[expectedExternal({prevented:mode==='veto'})]);if(mode==='throw')assert.deepEqual(s.errors,['Fixture từ chối']);else assert.deepEqual(s.errors,[]);if(mode==='nested'){await p.waitForFunction(()=>rowTransfer.state.nested.length===1);assert.deepEqual((await read(p)).nested,[false])}}
 await mount(p);await drag(p,mobile,'source','1','target',102,true,{cancel:true});s=await read(p);untouched(s);assert.deepEqual(s.events,[]);
 // Explicit group isolation: release on the actual unrelated Grid row, no event.
 await mount(p,{targetGroup:'other'});await drag(p,mobile,'source','1','target',102,true,{marker:false});s=await read(p);untouched(s);assert.deepEqual(s.events,[]);
 // Target changes page (real source commit and DOM repaint) while dragging.
 // Releasing over the same screen coordinate cannot retarget a different row.
 await mount(p);let release=await startDrag(p,mobile,'source','1','target',102);await p.waitForFunction(()=>document.querySelector('#target tr[data-xv-drop]'));await p.evaluate(()=>rowTransfer.target.pager.page(2));await p.waitForFunction(()=>rowTransfer.targetDs.snapshot.settled&&rowTransfer.target.items()[0]?.dataset.rowId==='104');await release();s=await read(p);untouched(s);assert.deepEqual(s.events,[]);
 // Page-relative and full-source insertion positions remain separate.
 await drag(p,mobile,'source','1','target',105,false);s=await read(p);untouched(s);assert.deepEqual(s.events,[expectedExternal({target:105,after:false,newIndex:1,insertIndex:4})]);
 // Destroying the target after preview releases marker ownership and cancels.
 await mount(p);release=await startDrag(p,mobile,'source','1','target',102);await p.waitForFunction(()=>document.querySelector('#target tr[data-xv-drop]'));await p.evaluate(()=>rowTransfer.target.destroy());await release();s=await read(p);untouched(s);assert.deepEqual(s.events,[]);
 await mount(p);release=await startDrag(p,mobile,'source','1','target',102);await p.waitForFunction(()=>document.querySelector('#target tr[data-xv-drop]'));await p.evaluate(()=>rowTransfer.source.destroy());await release();s=await read(p);untouched(s);assert.deepEqual(s.events,[]);assert.deepEqual(api,[]);assert.deepEqual(pageErrors,[]);await p.close()
});
test('authorized external rowReorder: real mouse, typed selected block, target callback and zero automatic writes',{timeout:120000},()=>exerciseExternal(false));
test('authorized external rowReorder: real touch, typed selected block, target callback and zero automatic writes',{timeout:120000},()=>exerciseExternal(true));
test('click-move-click and keyboard alternative use actual Grid handles, current slots and same-grid transaction', {timeout:90000},async()=>setup(async(browser,url)=>{
 for(const mobile of [false,true]){
  const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});await p.goto(url+'/demo/grid-row-transfer.html');await readiness(p);const activate=l=>mobile?l.tap():l.click();const first=handle(p,'source','1');
  await p.evaluate(()=>rowTransfer.target.setSelection([101]));await p.waitForFunction(()=>rowTransfer.target.items().find(r=>r.dataset.rowId==='101')?.getAttribute('aria-selected')==='true');
  await activate(first);await p.waitForFunction(()=>document.querySelector('#source tr[data-xv-row-move-armed]'));assert.equal(await first.getAttribute('aria-pressed'),'true');
  const dest=row(p,'target',102).locator('[data-field=amount]'),box=await dest.boundingBox();assert(box);if(mobile)await dest.tap({position:{x:Math.floor(box.width/2),y:Math.floor(box.height/2+4)}});else await dest.click({position:{x:Math.floor(box.width/2),y:Math.floor(box.height/2+4)}});
  let s=await read(p);untouched(s);assert.deepEqual(s.events,[expectedExternal()]);assert.deepEqual(await p.evaluate(()=>rowTransfer.target.getSelection()),[101]);
  await mount(p);await activate(first);await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.querySelector('[data-xv-row-move-armed]'));assert.deepEqual((await read(p)).events,[]);
  await activate(first);await p.evaluate(()=>window.dispatchEvent(new Event('blur')));await p.waitForFunction(()=>!document.querySelector('[data-xv-row-move-armed]'));
  await activate(first);await p.evaluate(()=>rowTransfer.source.setSelection([2]));await p.waitForFunction(()=>!document.querySelector('[data-xv-row-move-armed]'));assert.deepEqual((await read(p)).events,[]);
  await mount(p);await first.focus();await first.press('Enter');await p.waitForFunction(()=>document.querySelector('#source tr[data-xv-row-move-armed]'));const target=handle(p,'target',102);await target.focus();await target.press('Enter');s=await read(p);untouched(s);assert.deepEqual(s.events,[expectedExternal({after:false,newIndex:1,source:'keyboard'})]);
  // Same-grid still moves via one validated DataSource transaction, not a clone.
  await mount(p);await activate(first);const to=row(p,'source',3).locator('[data-field=amount]');await to.scrollIntoViewIfNeeded();const size=await to.boundingBox();if(mobile)await to.tap({position:{x:Math.floor(size.width/2),y:size.height-5}});else await to.click({position:{x:Math.floor(size.width/2),y:size.height-5}});await p.waitForFunction(()=>rowTransfer.sourceDs.rows.at(-1).id==='1'&&rowTransfer.source.items().at(-1)?.dataset.rowKey==='["string","1"]');s=await read(p);assert.deepEqual(ids(s.source),[2,3,1,'1']);assert.deepEqual(ids(s.target),targetIds);assert.equal(s.events.length,1);assert.equal(s.events[0].external,false);assert.equal(s.events[0].oldIndex,1);assert.equal(s.events[0].newIndex,3);assert.deepEqual(s.pushes.map(x=>x.kind),['move','post']);assert.equal(s.armed,0);
  await mount(p,{clickMoveClick:false});await activate(first);assert.equal(await first.getAttribute('aria-pressed'),null);assert.equal((await read(p)).armed,0);await drag(p,mobile,'source','1','target',102);s=await read(p);untouched(s);assert.deepEqual(s.events,[expectedExternal()]);
  await p.close()
 }
}));
// Observe the Grid's actual viewport-width CSS update (from ResizeObserver),
// then both render frames. Merely changing viewport or waiting for DataSource
// settled is not evidence that the resize/render cycle completed.
async function resizeView(p,viewport){
 const old=await p.evaluate(()=>['source','target'].map(key=>({width:rowTransfer[key].element.querySelector('.xv-grid-scroll').clientWidth,style:rowTransfer[key].element.style.getPropertyValue('--xv-grid-empty-width')})));
 await p.setViewportSize(viewport);
 await p.waitForFunction(previous=>['source','target'].every((key,i)=>{const grid=rowTransfer[key].element,width=grid.querySelector('.xv-grid-scroll').clientWidth;return width!==previous[i].width&&grid.style.getPropertyValue('--xv-grid-empty-width')===Math.max(1,width-24)+'px'}),old);
 await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
}
test('actual viewport resize and orientation preserve keyboard/click ownership but cancel stale pointer slots', {timeout:120000},async()=>setup(async(browser,url)=>{
 for(const mobile of [false,true]){
  const start=mobile?{width:390,height:844}:{width:1280,height:900},small=mobile?{width:844,height:390}:{width:940,height:900},p=await browser.newPage({viewport:start,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),api=[],pageErrors=[];p.on('request',r=>{if(r.url().includes('/api/'))api.push(r.url())});p.on('pageerror',e=>pageErrors.push(e.message));await p.goto(url+'/demo/grid-row-transfer.html');await readiness(p);
  const cdp=await p.context().newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  const first=handle(p,'source','1'),second=handle(p,'target',102),activate=l=>mobile?l.tap():l.click();
  for(const keyPress of ['Enter','Space']){
   // Immediately after a freshly mounted rendered row: no arbitrary sleep
   // to let the initial Grid ResizeObserver run before focusing the handle.
   await mount(p);await first.focus();await first.press(keyPress);await p.waitForFunction(()=>document.querySelector('#source tr[data-xv-row-move-armed]'));
   await p.evaluate(()=>{window.resizeProof={row:rowTransfer.source.items()[1],handle:document.activeElement,snapshot:rowTransfer.sourceDs.snapshot.revision,width:rowTransfer.source.items()[1].getBoundingClientRect().width}});
   await resizeView(p,small);
   assert.deepEqual(await p.evaluate(()=>({same:resizeProof.row===rowTransfer.source.items()[1],connected:resizeProof.handle.isConnected,focus:resizeProof.handle===document.activeElement,armed:resizeProof.row.dataset.xvRowMoveArmed,revision:resizeProof.snapshot===rowTransfer.sourceDs.snapshot.revision,layoutChanged:Math.abs(resizeProof.row.getBoundingClientRect().width-resizeProof.width)>1,pressed:resizeProof.handle.getAttribute('aria-pressed')})),{same:true,connected:true,focus:true,armed:'true',revision:true,layoutChanged:true,pressed:'true'});
   await second.focus();await second.press(keyPress);let s=await read(p);untouched(s);assert.deepEqual(s.events,[expectedExternal({after:false,newIndex:1,source:'keyboard'})]);
   await resizeView(p,start);
  }
  // The same source grip survives real orientation/width changes with mouse
  // or touch; a deliberate fresh target click selects the current drop slot.
  await mount(p);await activate(first);await p.waitForFunction(()=>document.querySelector('#source tr[data-xv-row-move-armed]'));await resizeView(p,small);
  assert.equal(await first.getAttribute('aria-pressed'),'true');const cell=row(p,'target',102).locator('[data-field=amount]');const rect=await cell.boundingBox();assert(rect);const position={x:Math.floor(rect.width/2),y:Math.floor(rect.height/2+4)};if(mobile)await cell.tap({position});else await cell.click({position});let s=await read(p);untouched(s);assert.deepEqual(s.events,[expectedExternal()]);await resizeView(p,start);
  // Escape after resize and an actual source revision change still cancel.
  await mount(p);await first.focus();await first.press('Enter');await p.waitForFunction(()=>document.querySelector('#source tr[data-xv-row-move-armed]'));await resizeView(p,small);await p.keyboard.press('Escape');s=await read(p);untouched(s);assert.deepEqual(s.events,[]);await resizeView(p,start);
  await mount(p);await first.focus();await first.press('Enter');await p.waitForFunction(()=>document.querySelector('#source tr[data-xv-row-move-armed]'));await p.evaluate(()=>rowTransfer.sourceDs.sort([{field:'amount',dir:'asc'}]));await p.waitForFunction(()=>rowTransfer.sourceDs.snapshot.settled&&rowTransfer.source.items()[0]?.dataset.rowKey==='["number",2]'&&!document.querySelector('[data-xv-row-move-armed]'));s=await read(p);untouched(s);assert.deepEqual(s.events,[]);
  // Active pointer slot geometry is intentionally conservative: do not
  // commit at pre-resize coordinates after the original row has changed.
  await mount(p);const release=await startDrag(p,mobile,'source','1','target',102);await p.waitForFunction(()=>document.querySelector('#target tr[data-xv-drop]'));await resizeView(p,small);await release();s=await read(p);untouched(s);assert.deepEqual(s.events,[]);await resizeView(p,start);
  // Resize just the destination's own container. The original source rows
  // cannot be used to authorize a stale target even without a source resize.
  await mount(p);const releaseTarget=await startDrag(p,mobile,'source','1','target',102);await p.waitForFunction(()=>document.querySelector('#target tr[data-xv-drop]'));
  const old=await p.evaluate(()=>{const dest=rowTransfer.target.element;const width=dest.querySelector('.xv-grid-scroll').clientWidth;dest.style.width=(width-40)+'px';return width});
  await p.waitForFunction(previous=>{const dest=rowTransfer.target.element,width=dest.querySelector('.xv-grid-scroll').clientWidth;return width!==previous&&dest.style.getPropertyValue('--xv-grid-empty-width')===Math.max(1,width-24)+'px'},old);
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  // The browser may deliver pointer movement during layout and clear the
  // guard before ResizeObserver runs. Require the user-visible cancellation,
  // not destruction of a row node as a side effect of that cancellation.
  assert.equal(await p.evaluate(()=>document.querySelectorAll('[data-xv-drop]').length),0);
  await releaseTarget();s=await read(p);untouched(s);assert.deepEqual(s.events,[]);await mount(p);
  await drag(p,mobile,'source','1','target',102);s=await read(p);untouched(s);assert.deepEqual(s.events,[expectedExternal()]);assert.deepEqual(pageErrors,[]);assert.deepEqual(api,[]);await cdp.detach();await p.close();
 }
}));
test('row move config is validated before DOM, exact group is detached, empty and stale targets do not emit', {timeout:60000},async()=>setup(async(browser,url)=>{
 const p=await browser.newPage({viewport:{width:1280,height:900}});await p.goto(url+'/demo/grid-row-transfer.html');await readiness(p);
 const result=await p.evaluate(async()=>{const x=await import('/dist/index.js'),host=document.createElement('section');document.body.append(host);let getters=0;const accessor={get dropGroup(){getters++;return 'orders'}};const invalid=[{rows:{dropGroup:'*'}},{rows:{dropGroup:'x'.repeat(65)}},{rows:{clickMoveClick:'yes'}},{rows:accessor},{rows:{unknown:true}},{columns:'true'},{rows:null}].map(reorderable=>{try{x.createGrid(host,{dataSource:[{id:1}],columns:['id'],reorderable});return false}catch{return host.childElementCount===0}});host.remove();return {invalid,getters}});assert(result.invalid.every(Boolean));assert.equal(result.getters,0);
 await mount(p,{targetRows:[]});const first=handle(p,'source','1');await first.click();await p.waitForFunction(()=>document.querySelector('#source tr[data-xv-row-move-armed]'));await p.locator('#target .xv-empty').click();assert.equal((await read(p)).armed,0);assert.deepEqual((await read(p)).events,[]);assert.deepEqual(ids((await read(p)).source),sourceIds);await p.close()
}));
