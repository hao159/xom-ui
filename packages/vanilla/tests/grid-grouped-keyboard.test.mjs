import test from 'node:test';import assert from 'node:assert/strict';import {chromium} from 'playwright-core';import sp from '@sparticuz/chromium';import {startServer} from '../demo/server.mjs';
const launch=async()=>chromium.launch({executablePath:process.env.XOM_TEST_CHROMIUM||await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
test('Grouped virtual keyboard follows verified logical headers records and footers without selecting synthetic rows', {timeout:120000},async()=>{
 const {server,url}=await startServer();let b;try{
  b=await launch();for(const mobile of [false,true]){
   const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:850},isMobile:mobile,hasTouch:mobile}),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url+'/demo/grid-events.html');await p.waitForFunction(()=>window.navDemo);
   await p.evaluate(async()=>{
    const {Grid,DataSource}=await import('/dist/index.js');navDemo.grid.destroy();document.body.replaceChildren();const host=document.createElement('main'),outside=document.createElement('button');host.style.cssText='max-width:650px;margin:10px auto';outside.id='outside107';outside.textContent='Ngoài bảng';document.body.append(outside,host);
    const state=window.a107={requests:[],ordinary:[],entries:new Map(),events:[],selects:[],groupEvents:[],hold:false,held:[],veto:false};
    const sum=[{field:'amount',aggregate:'sum'}],group=[{field:'city',dir:'asc',aggregates:sum},{field:'status',dir:'asc',aggregates:sum}];
    state.mount=remote=>{
     state.g?.destroy();state.ds?.dispose();state.requests=[];state.ordinary=[];state.entries=new Map();state.events=[];state.selects=[];state.groupEvents=[];state.held=[];state.hold=false;state.veto=false;
     const provider=async(q,signal)=>{
      const call={offset:q.offset,take:q.take,expanded:structuredClone(q.expandedGroups),aborted:false,returned:false};state.requests.push(call);signal.addEventListener('abort',()=>call.aborted=true,{once:true});const hold=state.hold&&q.offset>100;let release,gate;if(hold){gate=new Promise(r=>release=r);state.held.push({call,release})}
      const r=await fetch('/api/orders/grouped',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(q),signal:hold?undefined:signal});if(!r.ok)throw Error('HTTP '+r.status);const result=await r.json();if(gate)await gate;call.returned=true;
      if(!signal.aborted)result.rows.forEach((e,i)=>state.entries.set(q.offset+i,structuredClone(e)));return result
     };
     state.ds=new DataSource(remote?{group,aggregate:sum,read:async(q,s)=>{state.ordinary.push(q);const r=await fetch('/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(q),signal:s});return r.json()}}:{group,aggregate:sum,data:[{id:1,city:'A',status:'X',amount:10},{id:2,city:'A',status:'Y',amount:20},{id:3,city:'B',status:'X',amount:30}]});
     state.g=new Grid(host,{dataSource:state.ds,columns:[{field:'id',width:70},{field:'city',width:130},{field:'status',width:120},{field:'amount',width:120}],height:260,rowHeight:36,virtual:{pageSize:40,maxPages:3,overscan:3,...(remote?{groupedRead:provider}:{})},selectable:'multiple',onKeyDown:e=>!(state.veto&&e.key==='End'&&e.ctrlKey),onNavigate:e=>state.events.push({id:e.id,index:e.index,source:e.source}),onSelectionChange:v=>state.selects.push(v),onGroupExpand:path=>state.groupEvents.push({expanded:true,path}),onGroupCollapse:path=>state.groupEvents.push({expanded:false,path})});
    };
    state.focus=()=>{const active=document.activeElement,row=active?.closest('tr[data-index]'),body=state.g.element.querySelector('tbody');return {index:row?Number(row.dataset.index):null,kind:row?.classList.contains('xv-group-row')?'group':row?.classList.contains('xv-group-footer')?'footer':row?.dataset.rowKey?'record':null,path:row?.dataset.groupPath??null,id:row?.dataset.rowKey?JSON.parse(row.dataset.rowKey)[1]:null,owned:!!row&&row.parentElement===body,pending:state.g.element.querySelector('.xv-grid-scroll').dataset.xvKeyboardPending==='true',expanded:row?.querySelector('.xv-group-toggle')?.getAttribute('aria-expanded'),active:active?.id||active?.className}};
    state.mount(true)
   });
   const ready=()=>p.waitForFunction(()=>a107.g.virtualState().recordTotal===100000&&!a107.g.virtualState().loading&&document.querySelector('.xv-group-toggle'));
   const focus=async(index,kind,expanded)=>{await p.waitForFunction(({index,kind,expanded})=>{const f=a107.focus();return f.owned&&f.index===index&&f.kind===kind&&!f.pending&&(expanded===undefined||f.expanded===expanded)},{index,kind,expanded});return p.evaluate(()=>a107.focus())};
   const expected=async(index,kind,expanded)=>{const f=await focus(index,kind,expanded),e=await p.evaluate(i=>a107.entries.get(i),index);assert.equal(e.kind,kind);if(kind==='record')assert.equal(f.id,e.data.id);else assert.equal(f.path,JSON.stringify(e.path.map(part=>[part.field,part.value])));return f};
   await ready();const first=p.locator('.xv-group-toggle').first();await first.focus();await expected(0,'group','false');
   await p.keyboard.press('ArrowDown');await expected(1,'group','false');await p.keyboard.press('Control+Home');await expected(0,'group','false');
   await p.keyboard.press('Enter');await expected(0,'group','true');await p.keyboard.press('ArrowDown');await expected(1,'group','false');
   await p.keyboard.press('Space');await expected(1,'group','true');await p.keyboard.press('ArrowDown');await expected(2,'record');
   const step=await p.evaluate(()=>{const sc=a107.g.element.querySelector('.xv-grid-scroll');return Math.max(1,Math.floor((sc.clientHeight-sc.querySelector('thead').getBoundingClientRect().height-sc.querySelector('tfoot').getBoundingClientRect().height)/a107.g.virtualState().rowHeight))});await p.keyboard.press('PageDown');await expected(2+step,'record');await p.keyboard.press('PageUp');await expected(2,'record');
   const group=await p.evaluate(()=>a107.entries.get(1)),foot=2+group.count,events=await p.evaluate(()=>a107.events.length);
   // Jump close to the real subtotal then cross the logical record/footer boundary.
   await p.evaluate(i=>a107.g.scrollToIndex(i-2),foot);await p.waitForFunction(i=>document.querySelector('tr[data-index="'+(i-1)+'"][data-row-key]'),foot);
   await p.locator('tr[data-index="'+(foot-1)+'"]').focus();await p.keyboard.press('ArrowDown');await expected(foot,'footer');assert.equal(await p.evaluate(()=>a107.events.length),events);
   await p.keyboard.press('ArrowDown');await expected(foot+1,'group','false');await p.keyboard.press('ArrowUp');await expected(foot,'footer');await p.keyboard.press('ArrowUp');await expected(foot-1,'record');
   await p.keyboard.press('Control+Home');await expected(0,'group','true');await p.evaluate(()=>a107.veto=true);const calls=await p.evaluate(()=>a107.requests.length);await p.keyboard.press('Control+End');await expected(0,'group','true');assert.equal(await p.evaluate(()=>a107.requests.length),calls);await p.evaluate(()=>a107.veto=false);
   await p.waitForFunction(()=>!a107.g.virtualState().loading);const last=await p.evaluate(()=>a107.g.virtualState().total-1),beforeFar=await p.evaluate(()=>a107.requests.length);await p.keyboard.press('Control+End');const lastGroup=await expected(last,'group','false');assert(await p.evaluate(n=>a107.requests.length-n<=3,beforeFar));
   await p.keyboard.press('Enter');await expected(last,'group','true');const footerEnd=await p.evaluate(()=>a107.g.virtualState().total-1);await p.keyboard.press('Control+End');assert.equal((await expected(footerEnd,'footer')).path,lastGroup.path);await p.keyboard.press('ArrowUp');await expected(footerEnd-1,'group','false');
   // Re-focus and collapse the last root group without changing selection.
   await p.evaluate(i=>a107.g.scrollToIndex(i),last);await p.waitForFunction(i=>document.querySelector('tr[data-index="'+i+'"].xv-group-row'),last);await p.locator('tr[data-index="'+last+'"] .xv-group-toggle').focus();await p.keyboard.press('Enter');await expected(last,'group','false');
   assert.equal(await p.evaluate(()=>a107.ordinary.length),0);assert(await p.evaluate(()=>a107.requests.every(q=>q.take===40)&&a107.g.virtualState().cachedPages<=3));
   await p.keyboard.press('Control+Home');await expected(0,'group','true');await p.keyboard.press('Enter');await expected(0,'group','false');assert.equal(await p.evaluate(()=>a107.g.getExpandedGroups().length),0);
   // Re-expand the first leaf and hold the far read. Focus departure and
   // filtering invalidate the intent even if real HTTP response later arrives.
   await p.keyboard.press('Enter');await expected(0,'group','true');await p.keyboard.press('ArrowDown');await expected(1,'group','false');await p.keyboard.press('Enter');await expected(1,'group','true');await p.evaluate(()=>a107.hold=true);
   await p.keyboard.press('Control+End');await p.waitForFunction(()=>a107.held.length&&a107.focus().pending);
   await (mobile?p.locator('#outside107').tap():p.locator('#outside107').click());await p.evaluate(()=>{a107.hold=false;for(const h of a107.held)h.release()});await p.waitForFunction(()=>a107.held.every(h=>h.call.returned)&&!a107.g.virtualState().loading);assert.equal(await p.evaluate(()=>document.activeElement.id),'outside107');assert.equal(await p.evaluate(()=>a107.focus().pending),false);
   assert.deepEqual(await p.evaluate(()=>a107.g.getSelection()),[]);assert.deepEqual(await p.evaluate(()=>a107.selects),[]);
   await p.evaluate(()=>a107.mount(true));await ready();await p.locator('.xv-group-toggle').first().focus();await p.keyboard.press('Enter');await expected(0,'group','true');await p.keyboard.press('ArrowDown');await expected(1,'group','false');await p.keyboard.press('Enter');await expected(1,'group','true');await p.evaluate(()=>a107.hold=true);await p.keyboard.press('Control+End');await p.waitForFunction(()=>a107.held.length&&a107.focus().pending);
   await p.evaluate(async()=>{a107.hold=false;await a107.ds.setQuery({filter:{field:'id',operator:'lte',value:100}},{read:false});for(const h of a107.held)h.release()});
   await p.waitForFunction(()=>a107.g.virtualState().recordTotal===100&&!a107.g.virtualState().loading&&a107.held.every(h=>h.call.returned&&h.call.aborted));
   assert.equal(await p.evaluate(()=>a107.focus().pending),false);assert.equal(await p.evaluate(()=>a107.events.length),0);assert.deepEqual(await p.evaluate(()=>a107.g.getSelection()),[]);
   await p.evaluate(()=>a107.mount(false));await p.waitForFunction(()=>a107.g.virtualState().total===8&&document.querySelector('.xv-group-toggle'));await p.locator('.xv-group-toggle').first().focus();await focus(0,'group','true');await p.keyboard.press('ArrowDown');await focus(1,'group','true');await p.keyboard.press('ArrowDown');assert.equal((await focus(2,'record')).id,1);await p.keyboard.press('Control+End');assert.equal((await focus(7,'record')).id,3);await p.keyboard.press('Control+Home');await focus(0,'group','true');await p.keyboard.press('Enter');await focus(0,'group','false');assert.equal(await p.evaluate(()=>a107.requests.length),0);assert.deepEqual(await p.evaluate(()=>a107.g.getSelection()),[]);
   assert.deepEqual(errors,[]);await p.close();
  }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});
