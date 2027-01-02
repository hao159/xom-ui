import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';
import {DataSource,boundedGroupEventItems,queryLocal,groupPathKey,groupScalar} from '../dist/index.js';
const sum=[{field:'amount',aggregate:'sum'}],group=[{field:'city',dir:'asc',aggregates:sum},{field:'status',dir:'asc',aggregates:sum}],A=[{field:'city',value:'A'}];
const small=[{id:1,city:'A',status:'X',amount:10},{id:2,city:'A',status:'Y',amount:20},{id:3,city:'B',status:'X',amount:30}];
function logical(q){
 const full=queryLocal(small,{...q,offset:0,take:1}),entries=[],expanded=new Set(q.expandedGroups.map(groupPathKey));
 const walk=(gs,parent=[])=>{for(const g of gs){const path=[...parent,{field:g.field,value:groupScalar(g.value)}];entries.push({kind:'group',path,count:g.count,aggregates:g.aggregates??{}});if(expanded.has(groupPathKey(path))){if(g.hasSubgroups)walk(g.items,path);else for(const data of g.items)entries.push({kind:'record',path,data})}}};walk(full.groups);
 return {offset:q.offset,take:q.take,requestId:q.requestId,revision:'fixture-r1',recordTotal:full.total,total:entries.length,aggregates:full.aggregates,rows:entries.slice(q.offset,q.offset+q.take)}
}
test('Bounded group event items and exact groupPaging commit callback on approved response only',async()=>{
 const rows=Array.from({length:257},(_,i)=>({id:i,city:'A'})),sample={field:'city',value:'A',count:257,hasSubgroups:false,items:rows};
 assert.deepEqual(boundedGroupEventItems(sample),{itemsComplete:false});const subset={...sample,items:rows.slice(0,2)},projected=boundedGroupEventItems(subset);assert.equal(projected.itemsComplete,false);assert.equal(projected.items.length,2);projected.items[0].city='changed';assert.equal(rows[0].city,'A');assert.equal(boundedGroupEventItems({...subset,count:2}).itemsComplete,true);
 let mode='valid',veto=false,started,release,commits=0,calls=0,requests=[];
 const ds=new DataSource({groupPaging:true,group,aggregate:sum,pageSize:2,read:async q=>queryLocal(small,q),events:{requestStart:e=>{if(veto)e.preventDefault()},requestEnd:e=>requests.push(e.outcome)},groupedPageRead:async q=>{calls++;const r=logical(q);if(mode==='hold'){started();return new Promise(resolve=>release=()=>resolve(r))}if(mode==='bad')r.requestId='invalid';return r}});
 const committed=()=>commits++;
 await ds.read();const initial=calls;veto=true;assert(ds.setGroupPagingExpanded(A,true,committed));await ds.fetch();assert.equal(calls,initial);assert.equal(commits,0);assert.deepEqual(ds.getGroupPagingExpanded(),[]);assert(requests.includes('canceled'));veto=false;
 mode='bad';assert(ds.setGroupPagingExpanded(A,true,committed));await ds.fetch();assert(!ds.snapshot.settled);assert(ds.snapshot.error);assert.equal(commits,0);
 mode='valid';await ds.read();mode='hold';const began=new Promise(r=>started=r);assert(ds.setGroupPagingExpanded(A,true,committed));await began;assert.equal(commits,0);assert.deepEqual(ds.getGroupPagingExpanded(),[]);mode='valid';await ds.filter({field:'id',operator:'gte',value:1});release();await new Promise(r=>setTimeout(r,0));assert.equal(commits,0);assert.deepEqual(ds.getGroupPagingExpanded(),[]);assert(requests.includes('aborted'));
 assert(ds.setGroupPagingExpanded(A,true,committed));await ds.fetch();assert.equal(commits,1);assert.deepEqual(ds.getGroupPagingExpanded(),[A]);assert.equal(ds.setGroupPagingExpanded(A,true,committed),false);assert.equal(commits,1);
 assert(ds.setGroupPagingExpanded(A,false,committed));await ds.fetch();assert.equal(commits,2);assert.deepEqual(ds.getGroupPagingExpanded(),[]);
 mode='hold';const again=new Promise(r=>started=r);assert(ds.setGroupPagingExpanded(A,true,committed));await again;ds.dispose();release();await new Promise(r=>setTimeout(r,0));assert.equal(commits,2)
});
test('Native cancellable group row event sender, row, associated typed group and verified ordinary server post on desktop/touch',async()=>{
 const {server,url}=await startServer();let browser;
 try{browser=await chromium.launch({executablePath:process.env.XOM_TEST_CHROMIUM||await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});const viewport=process.env.XOM_TEST_GROUP_VIEWPORT;assert([undefined,'desktop','mobile'].includes(viewport));
 for(const mobile of viewport==='desktop'?[false]:viewport==='mobile'?[true]:[false,true]){
  const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:860},isMobile:mobile,hasTouch:mobile}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url+'/demo/detail.html');await p.waitForFunction(()=>window.detail);
  await p.evaluate(async()=>{
   const {DataSource,Grid}=await import('/dist/index.js');detail.grid.destroy();document.body.replaceChildren();const host=document.createElement('main');host.style.maxWidth='880px';host.style.margin='12px auto';document.body.append(host);
   const state={events:[],posts:[],requests:[],aborts:[],errors:[],policy:'allow',requestVeto:false,mode:'valid',release:null,holdStarted:false};
   const sum=[{field:'amount',aggregate:'sum'}],group=[{field:'city',dir:'asc',aggregates:sum},{field:'status',dir:'asc',aggregates:sum}],sample=[{id:1,city:'A',status:'X',amount:10},{id:2,city:'A',status:'Y',amount:20},{id:3,city:'B',status:'X',amount:30}];
   const post=async(path,q,s)=>{state.requests.push({path,q:structuredClone(q)});s?.addEventListener('abort',()=>state.aborts.push(q.requestId??'flat'),{once:true});const r=await fetch(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(q),signal:s});if(!r.ok)throw Error('HTTP '+r.status);return r.json()};
   const grouped=async(q,s)=>{const mode=state.mode;const result=await post('/api/orders/grouped',q,s);if(mode==='bad')result.requestId='wrong';if(mode==='hold'){state.holdStarted=true;await new Promise(r=>state.release=r)}return result};
   state.mount=(kind)=>{state.g?.destroy();state.ds?.dispose();state.events=[];state.posts=[];state.requests=[];state.aborts=[];state.errors=[];state.policy='allow';state.requestVeto=false;state.mode='valid';state.holdStarted=false;state.release=null;
    const options={group,aggregate:sum,pageSize:2,events:{requestStart:e=>{if(state.requestVeto)e.preventDefault()}}};
    if(kind==='local'||kind==='localPaging')Object.assign(options,{data:sample,pageSize:10,groupPaging:kind==='localPaging'});
    else if(kind==='bounded')Object.assign(options,{read:(q,s)=>post('/api/orders',q,s),filter:{field:'id',operator:'lte',value:60},serverPaging:false,clientReadLimit:100,serverFiltering:true,serverSorting:true,serverGrouping:true,serverAggregates:true,groupPaging:true});
    else Object.assign(options,{read:(q,s)=>post('/api/orders',q,s),...(kind==='ordinary'?{groupPaging:true,groupedPageRead:grouped}:{})});
    state.ds=new DataSource(options);
    const before=function(e){const actual=e.element;const info={sender:e.sender===state.g,context:this===state.g,attached:!!actual&&actual.isConnected&&host.contains(actual)&&actual.classList.contains('xv-group-row'),path:structuredClone(e.path),expanded:e.expanded,source:e.source,mode:e.mode,defaultBefore:e.defaultPrevented,group:e.group&&structuredClone(e.group)};
     if(e.group){e.group.value='MUTATED';e.group.path[0].value='MUTATED';e.group.count=999;if(e.group.items?.length){const first=e.group.items[0];if(first.items?.length)first.items[0].amount=-99;else first.amount=-99}}
     e.path[0].value='MUTATED';if(state.policy==='veto')e.preventDefault();if(state.policy==='returnFalse'){state.events.push({...info,defaultAfter:e.defaultPrevented});state.retained=e;return false}
     if(state.policy==='reenter'&&e.expanded){try{state.g.expandGroup(info.path)}catch(err){state.errors.push(err.message)}void state.ds.filter({field:'id',operator:'lte',value:60})}
     state.events.push({...info,defaultAfter:e.defaultPrevented})
    };
    const committed=(expanded,path)=>state.posts.push({expanded,path:structuredClone(path),settled:state.ds.snapshot.settled,expandedPaths:state.ds.getGroupPagingExpanded()});
    state.g=new Grid(host,{dataSource:state.ds,columns:[{field:'city',width:145},{field:'status',width:120},{field:'id',width:85},{field:'amount',width:100}],height:310,...(kind==='virtual'?{virtual:{pageSize:100,maxPages:3,groupedRead:grouped}}:{pageable:true}),onBeforeGroupExpand:before,onBeforeGroupCollapse:before,onGroupExpand:path=>committed(true,path),onGroupCollapse:path=>committed(false,path),onError:e=>state.errors.push(e.message)})
   };window.groupEvents=state;
  });
  const press=l=>mobile?l.tap():l.click(),toggle=()=>p.locator('tr.xv-group-row .xv-group-toggle').first(),settled=()=>p.waitForFunction(()=>groupEvents.ds.snapshot.settled&&!groupEvents.ds.snapshot.loading&&document.querySelector('tr.xv-group-row .xv-group-toggle')),virtualSettled=async()=>{try{await p.waitForFunction(()=>groupEvents.g.virtualState().recordTotal===100000&&!groupEvents.g.virtualState().loading&&document.querySelector('tr.xv-group-row .xv-group-toggle'))}catch(error){console.log('virtual state',await p.evaluate(()=>({state:groupEvents.g.virtualState(),requests:groupEvents.requests,errors:groupEvents.errors,status:document.querySelector('.xv-status')?.textContent,body:document.querySelector('tbody')?.innerText?.slice(0,300)})));throw error}},waitExpanded=value=>p.waitForFunction(v=>document.querySelector('tr.xv-group-row .xv-group-toggle')?.getAttribute('aria-expanded')===String(v),value);
  for(const kind of ['local','localPaging','bounded','conventional','virtual','ordinary']){
   await p.evaluate(kind=>groupEvents.mount(kind),kind);await (kind==='virtual'?virtualSettled():settled());
   const expanded=kind==='local'||kind==='conventional';await waitExpanded(expanded);const initial=await p.evaluate(()=>groupEvents.requests.length);
   await p.evaluate(()=>groupEvents.policy='veto');await press(toggle());await waitExpanded(expanded);
   const denied=await p.evaluate(()=>({event:groupEvents.events.at(-1),requests:groupEvents.requests.length,posts:groupEvents.posts.length}));
   assert.equal(denied.requests,initial);assert.equal(denied.posts,0);assert(denied.event.sender&&denied.event.context&&denied.event.attached);assert.equal(denied.event.defaultBefore,false);assert.equal(denied.event.defaultAfter,true);assert.equal(denied.event.expanded,!expanded);assert.equal(denied.event.source,'pointer');assert.equal(denied.event.group.field,'city');assert.deepEqual(denied.event.group.path,denied.event.path);assert.equal(denied.event.group.value,denied.event.path[0].value);assert(denied.event.group.count>0);assert(denied.event.group.hasSubgroups);
   if(kind==='local'||kind==='localPaging'){assert.equal(denied.event.group.itemsComplete,true);assert.equal(denied.event.group.count,2);assert.equal(denied.event.group.aggregates.amount.sum,30);assert.equal(denied.event.group.items[0].items[0].amount,10)}
   if(kind==='bounded')assert.equal(denied.event.group.itemsComplete,true);
   if(kind==='ordinary'||kind==='virtual'){assert.equal(denied.event.group.itemsComplete,false);assert.equal(denied.event.group.items,undefined)}
   await p.evaluate(()=>groupEvents.policy='returnFalse');await press(toggle());assert.equal(await p.evaluate(()=>groupEvents.retained.defaultPrevented),true);assert.equal(await p.evaluate(()=>groupEvents.posts.length),0);
   await p.evaluate(()=>groupEvents.policy='allow');
   if(kind==='ordinary'){
    await p.evaluate(()=>groupEvents.requestVeto=true);await press(toggle());assert.equal(await p.evaluate(()=>groupEvents.requests.length),initial);assert.equal(await p.evaluate(()=>groupEvents.posts.length),0);await waitExpanded(false);
    await p.evaluate(()=>{groupEvents.requestVeto=false;groupEvents.mode='bad'});await press(toggle());await p.waitForFunction(()=>groupEvents.ds.snapshot.error);assert.equal(await p.evaluate(()=>groupEvents.posts.length),0);
    await p.evaluate(async()=>{groupEvents.mode='valid';await groupEvents.ds.read()});await settled();
    await p.evaluate(()=>{groupEvents.mode='hold';groupEvents.holdStarted=false});await press(toggle());await p.waitForFunction(()=>groupEvents.holdStarted);assert.equal(await p.evaluate(()=>groupEvents.posts.length),0);assert.equal(await p.evaluate(()=>groupEvents.ds.snapshot.settled),false);
    await p.evaluate(()=>{groupEvents.mode='valid';groupEvents.release()});await settled()
   }else{await press(toggle());await (kind==='virtual'?virtualSettled():settled())}
   await p.waitForFunction(()=>groupEvents.posts.length===1);await waitExpanded(!expanded);const changed=await p.evaluate(()=>({post:groupEvents.posts[0],event:groupEvents.events.at(-1)}));assert.deepEqual(changed.post.path,denied.event.path);assert.equal(changed.post.expanded,!expanded);assert.equal(changed.event.group.count,denied.event.group.count);assert.equal(changed.event.group.aggregates.amount.sum,denied.event.group.aggregates.amount.sum);
   if(kind==='ordinary'){assert(changed.post.settled);assert.deepEqual(changed.post.expandedPaths,[denied.event.path]);assert((await p.evaluate(()=>groupEvents.requests)).every(r=>r.path==='/api/orders/grouped'&&r.q.take===2))}
   let expectedPosts=1;
   if(kind==='localPaging'||kind==='ordinary'){
    const child=p.locator('tr.xv-group-row .xv-group-toggle').nth(1);
    await child.waitFor();assert.equal(await child.getAttribute('aria-expanded'),'false');await press(child);await settled();await p.waitForFunction(()=>groupEvents.posts.length===2);
    const nested=await p.evaluate(()=>groupEvents.events.at(-1));assert(nested.sender&&nested.context&&nested.attached);assert.equal(nested.path.length,2);assert.equal(nested.group.field,'status');assert.equal(nested.group.value,nested.path[1].value);assert.equal(nested.group.hasSubgroups,false);assert.deepEqual(nested.group.path,nested.path);
    await p.waitForFunction(()=>document.querySelectorAll('tr.xv-group-row .xv-group-toggle')[1]?.getAttribute('aria-expanded')==='true');await press(child);await settled();await p.waitForFunction(()=>groupEvents.posts.length===3);assert.equal(await p.evaluate(()=>groupEvents.posts.at(-1).expanded),false);expectedPosts=3
   }
   await press(toggle());await (kind==='virtual'?virtualSettled():settled());await p.waitForFunction(n=>groupEvents.posts.length===n,expectedPosts+1);await waitExpanded(expanded);assert.equal(await p.evaluate(()=>groupEvents.posts.at(-1).expanded),expanded)
  }
  await p.evaluate(()=>groupEvents.mount('ordinary'));await settled();await p.evaluate(()=>{groupEvents.mode='hold';groupEvents.holdStarted=false});await press(toggle());await p.waitForFunction(()=>groupEvents.holdStarted);
  await p.evaluate(async()=>{groupEvents.mode='valid';await groupEvents.ds.filter({field:'id',operator:'lte',value:60});groupEvents.release()});await settled();assert.equal(await p.evaluate(()=>groupEvents.posts.length),0);assert.deepEqual(await p.evaluate(()=>groupEvents.ds.getGroupPagingExpanded()),[]);assert(await p.evaluate(()=>groupEvents.aborts.length>0));
  await p.evaluate(()=>groupEvents.policy='reenter');await press(toggle());await settled();assert.equal(await p.evaluate(()=>groupEvents.posts.length),0);assert(await p.evaluate(()=>groupEvents.errors.some(x=>x.includes('active Grid operation'))));
  await p.evaluate(()=>{groupEvents.policy='allow';groupEvents.mode='hold';groupEvents.holdStarted=false});await press(toggle());await p.waitForFunction(()=>groupEvents.holdStarted);await p.evaluate(async()=>{groupEvents.g.destroy();groupEvents.mode='valid';groupEvents.release();await groupEvents.ds.fetch()});assert.equal(await p.evaluate(()=>groupEvents.posts.length),0);
  assert.deepEqual(errors,[]);await p.close()
 }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
