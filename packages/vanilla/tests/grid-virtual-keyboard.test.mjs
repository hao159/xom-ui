import test from 'node:test';import assert from 'node:assert/strict';import {chromium} from 'playwright-core';import sp from '@sparticuz/chromium';import {startServer} from '../demo/server.mjs';
const launch=async()=>chromium.launch({executablePath:process.env.XOM_TEST_CHROMIUM||await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
test('Flat virtual Grid keyboard navigation crosses verified HTTP windows, preserves selection and cancels stale focus', {timeout:120000},async()=>{
 const {server,url}=await startServer();let b;try{
  b=await launch();
  for(const mobile of [false,true]){
   const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:850},isMobile:mobile,hasTouch:mobile}),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url+'/demo/grid-events.html');await p.waitForFunction(()=>window.navDemo);
   await p.evaluate(async()=>{
    const {Grid,DataSource}=await import('/dist/index.js');navDemo.grid.destroy();document.body.replaceChildren();const host=document.createElement('main');host.id='grid106';host.style.cssText='max-width:650px;margin:10px auto';const outside=document.createElement('button');outside.id='outside106';outside.textContent='Ngoài bảng';document.body.append(outside,host);
    const state=window.a106={requests:[],events:[],selects:[],held:[],veto:false,hold:false};
    state.make=async(remote=true)=>{
     state.g?.destroy();state.ds?.dispose();state.requests=[];state.events=[];state.selects=[];state.held=[];state.hold=false;state.veto=false;
     const read=async(q,signal)=>{
      const call={offset:q.offset,take:q.take,filter:q.filter,aborted:false};state.requests.push(call);signal.addEventListener('abort',()=>call.aborted=true,{once:true});
      const hold=state.hold&&q.offset>=99000;const promise=fetch('/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(q),signal:hold?undefined:signal});
      if(hold){let release;const gate=new Promise(r=>release=r);state.held.push({call,release});const r=await promise;const result=await r.json();await gate;call.returned=true;return result}
      const r=await promise;if(!r.ok)throw Error('HTTP '+r.status);return r.json()
     };
     state.ds=new DataSource(remote?{read,sort:[{field:'id',dir:'asc'}]}:{data:Array.from({length:1000},(_,i)=>({id:i+1,customer:'Khách '+(i+1),city:'Hà Nội'}))});
     state.g=new Grid(host,{dataSource:state.ds,columns:[{field:'id',width:100},{field:'customer',width:250},{field:'city',width:200}],height:260,rowHeight:36,virtual:{pageSize:40,maxPages:3,overscan:4},selectable:'multiple',onKeyDown:e=>!(state.veto&&e.key==='End'&&e.ctrlKey),onNavigate:e=>state.events.push({id:e.id,field:e.field,index:e.index,source:e.source}),onSelectionChange:v=>state.selects.push(v)});
    };
    state.focus=()=>{const c=state.g.current(),active=document.activeElement,row=active?.closest('tr[data-row-key]');return {index:row?Number(row.dataset.index):null,key:row?.dataset.rowKey??null,field:c?.dataset.field??null,owned:!!row&&row.parentElement===state.g.element.querySelector('tbody'),pending:state.g.element.querySelector('.xv-grid-scroll').dataset.xvKeyboardPending==='true',active:active?.id||active?.className}};
    state.step=()=>{const scroll=state.g.element.querySelector('.xv-grid-scroll');return Math.max(1,Math.floor((scroll.clientHeight-scroll.querySelector('thead').getBoundingClientRect().height-scroll.querySelector('tfoot').getBoundingClientRect().height)/state.g.virtualState().rowHeight))};
    await state.make();
   });
   const ready=total=>p.waitForFunction(n=>a106.g.virtualState().total===n&&!a106.g.virtualState().loading&&a106.g.items().length>0,total);
   const focus=async(index,field)=>{await p.waitForFunction(({index,field})=>{const f=a106.focus();return f.owned&&f.index===index&&f.field===field&&!f.pending},{index,field});return p.evaluate(()=>a106.focus())};
   await ready(100000);await p.evaluate(()=>a106.g.current({id:1,field:'customer'}));assert.equal((await focus(0,'customer')).key,'["number",1]');
   const before=await p.evaluate(()=>a106.requests.length);await p.evaluate(()=>a106.veto=true);await p.keyboard.press('Control+End');assert.equal((await focus(0,'customer')).key,'["number",1]');assert.equal(await p.evaluate(()=>a106.requests.length),before);await p.evaluate(()=>a106.veto=false);
   await p.keyboard.press('Control+End');assert.equal((await focus(99999,'city')).key,'["number",100000]');
   const end=await p.evaluate(n=>({requests:a106.requests.slice(n),events:a106.events,selection:a106.g.getSelection(),selects:a106.selects,cached:a106.g.virtualState().cachedPages}),before);
   assert(end.requests.length>0&&end.requests.length<=3);assert(end.requests.every(q=>q.take===40&&q.offset>=99880));assert(end.cached<=3);assert.deepEqual(end.selection,[]);assert.deepEqual(end.selects,[]);assert.deepEqual(end.events.at(-1),{id:100000,field:'city',index:99999,source:'keyboard'});
   const step=await p.evaluate(()=>a106.step());await p.keyboard.press('PageUp');await focus(99999-step,'city');await p.keyboard.press('PageDown');await focus(99999,'city');await p.keyboard.press('Control+Home');await focus(0,'id');await p.keyboard.press('ArrowDown');await focus(1,'id');await p.keyboard.press('End');await focus(1,'city');await p.keyboard.press('Home');await focus(1,'id');
   assert(await p.evaluate(()=>a106.requests.every(q=>q.take===40)));
   // A real keyboard arrow traverses the 40-record server window boundary.
   await p.evaluate(()=>a106.g.scrollToIndex(37));await p.waitForFunction(()=>a106.g.items().some(r=>a106.g.dataItem(r)?.id===40));await p.evaluate(()=>a106.g.current({id:40,field:'customer'}));await p.keyboard.press('ArrowDown');assert.equal((await focus(40,'customer')).key,'["number",41]');await p.keyboard.press('ArrowUp');await focus(39,'customer');assert(await p.evaluate(()=>a106.requests.some(q=>q.offset===40&&q.take===40)));

   // Repeated keys while an uncached target is loading use a stable focus anchor,
   // never select a placeholder or fake ID; latest logical index wins.
   await p.evaluate(()=>a106.make());await ready(100000);await p.evaluate(()=>{a106.g.current({id:1,field:'customer'});a106.hold=true});
   await p.keyboard.press('Control+End');await p.waitForFunction(()=>a106.held.length>0&&a106.focus().pending&&document.activeElement===a106.g.element.querySelector('.xv-grid-scroll'));
   const step2=await p.evaluate(()=>a106.step());await p.keyboard.press('PageUp');await p.keyboard.press('PageUp');await p.evaluate(()=>{a106.hold=false;for(const h of a106.held)h.release()});
   await focus(99999-step2*2,'city');assert.equal(await p.evaluate(()=>a106.events.length),1);assert.deepEqual(await p.evaluate(()=>a106.g.getSelection()),[]);
   // Manual focus/scroll departure cancels restoration, even if the held
   // actual HTTP response returns and the virtual window accepts it.
   await p.evaluate(()=>a106.make());await ready(100000);await p.evaluate(()=>{a106.g.current({id:1,field:'customer'});a106.hold=true});
   await p.keyboard.press('Control+End');await p.waitForFunction(()=>a106.held.length>0&&a106.focus().pending);
   await (mobile?p.locator('#outside106').tap():p.locator('#outside106').click());await p.evaluate(()=>{a106.hold=false;for(const h of a106.held)h.release()});await p.waitForFunction(()=>a106.held.every(h=>h.call.returned)&&!a106.g.virtualState().loading);
   assert.equal(await p.evaluate(()=>document.activeElement.id),'outside106');assert.equal(await p.evaluate(()=>a106.g.current()),undefined);assert.equal(await p.evaluate(()=>a106.events.length),0);
   // A distinct manual/raw scroll while loading cancels the pending focus,
   // without pretending that an ignored-abort provider response vanished.
   await p.evaluate(()=>a106.make());await ready(100000);await p.evaluate(()=>{a106.g.current({id:1,field:'customer'});a106.hold=true});
   await p.keyboard.press('Control+End');await p.waitForFunction(()=>a106.held.length>0&&a106.focus().pending);
   await p.locator('.xv-grid-scroll').evaluate(node=>{node.scrollTop=Math.max(0,node.scrollTop-400)});await p.waitForFunction(()=>!a106.focus().pending);
   await p.evaluate(()=>{a106.hold=false;for(const h of a106.held)h.release()});await p.waitForFunction(()=>a106.held.every(h=>h.call.returned)&&!a106.g.virtualState().loading);
   assert.equal(await p.evaluate(()=>a106.events.length),0);assert.equal(await p.evaluate(()=>a106.g.current()),undefined);

   // Superseding filter aborts old window request; ignored-abort response
   // arrives but must not focus or render the previous 100k-row target.
   await p.evaluate(()=>a106.make());await ready(100000);await p.evaluate(()=>{a106.g.current({id:1,field:'customer'});a106.hold=true});
   await p.keyboard.press('Control+End');await p.waitForFunction(()=>a106.held.length>0);
   await p.evaluate(async()=>{a106.hold=false;await a106.ds.setQuery({filter:{field:'id',operator:'lte',value:100}},{read:false});for(const h of a106.held)h.release()});
   await ready(100);await p.waitForFunction(()=>a106.held.every(h=>h.call.returned&&h.call.aborted));
   assert(await p.evaluate(()=>a106.g.items().every(row=>a106.g.dataItem(row).id<=100)));assert.equal(await p.evaluate(()=>a106.focus().pending),false);assert.equal(await p.evaluate(()=>a106.events.length),0);
   // Flat local rows use same exact current-cell semantics without a network.
   await p.evaluate(()=>a106.make(false));await ready(1000);await p.evaluate(()=>a106.g.current({id:1,field:'customer'}));await p.keyboard.press('Control+End');await focus(999,'city');await p.keyboard.press('Control+Home');await focus(0,'id');const step3=await p.evaluate(()=>a106.step());await p.keyboard.press('PageDown');await focus(step3,'id');await p.keyboard.press('PageUp');await focus(0,'id');
   await p.evaluate(()=>{a106.g.current(null);a106.g.items()[0].focus()});await p.keyboard.press('PageDown');await focus(step3,null);assert.deepEqual(await p.evaluate(()=>a106.g.getSelection()),[]);assert.equal(await p.evaluate(()=>a106.requests.length),0);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));assert.deepEqual(errors,[]);await p.close();
  }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});
