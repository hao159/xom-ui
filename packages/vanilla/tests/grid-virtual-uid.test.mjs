import test from 'node:test';import assert from 'node:assert/strict';import {chromium} from 'playwright-core';import sp from '@sparticuz/chromium';import {startServer} from '../demo/server.mjs';
const launch=async()=>chromium.launch({executablePath:process.env.XOM_TEST_CHROMIUM||await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
test('Remote virtual UID resolves actual scoped rendered records across shared Grid leases without fetching', {timeout:120000},async()=>{
 const {server,url}=await startServer();let b;
 try{b=await launch();
  for(const mobile of [false,true]){
   const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:860},isMobile:mobile,hasTouch:mobile}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/grid-uid.html');await p.waitForFunction(()=>window.uidDemo);
   await p.evaluate(async()=>{
    const {Grid,DataSource}=await import('/dist/index.js');uidDemo.grid.destroy();uidDemo.ds.dispose();document.body.replaceChildren();const hosts=['a108a','a108b'].map(id=>{const host=document.createElement('main');host.id=id;host.style.cssText='max-width:680px;margin:8px auto';document.body.append(host);return host});
    const state=window.a108={requests:[],held:[],hold:false,mode:'flat',pause:false,selected:[],clicks:[]};
    const sum=[{field:'amount',aggregate:'sum'}],group=[{field:'city',dir:'asc',aggregates:sum},{field:'status',dir:'asc',aggregates:sum}];
    const post=async(path,q,s)=>{
     const call={path,offset:q.offset,take:q.take,aborted:false,returned:false};state.requests.push(call);s.addEventListener('abort',()=>call.aborted=true,{once:true});
     const hold=state.hold&&q.offset>=99000;let release,gate;if(hold){gate=new Promise(r=>release=r);state.held.push({call,release})}
     const r=await fetch(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(q),signal:hold?undefined:s});if(!r.ok)throw Error('HTTP '+r.status);const result=await r.json();if(gate)await gate;call.returned=true;if(path.endsWith('/grouped'))call.groups=result.rows.filter(e=>e.kind==='group').map(e=>({path:e.path,count:e.count}));return result;
    };
    state.mount=(mode='flat')=>{
     state.grids?.forEach(g=>g.destroy());state.ds?.dispose();state.other?.dispose();state.requests=[];state.held=[];state.hold=false;state.pause=false;state.mode=mode;state.clicks=[];state.ds=new DataSource({read:(q,s)=>post('/api/orders',q,s),sort:[{field:'id',dir:'asc'}],...(mode==='group'?{group,aggregate:sum}:{})});
     state.other=new DataSource({data:[{id:1,customer:'Other'}]});
     state.grids=hosts.map((host,i)=>{const g=new Grid(host,{dataSource:state.ds,columns:[{field:'id',width:80},{field:'customer',width:190},{field:'city',width:130},{field:'amount',width:100}],height:245,rowHeight:36,virtual:{pageSize:40,maxPages:3,overscan:3,...(mode==='group'?{groupedRead:(q,s)=>post('/api/orders/grouped',q,s)}:{})},selectable:'multiple',onDataBinding:e=>!(state.pause&&i===0),onSelectionChange:ids=>state.selected.push(ids)});g.element.addEventListener('click',event=>{const row=event.target.closest('tr[data-uid]');if(row)state.clicks.push({i,uid:row.dataset.uid,id:state.ds.getByUid(row.dataset.uid)?.id})});return g})
    };
    state.rows=i=>state.grids[i].items().map(r=>({uid:r.dataset.uid,id:state.grids[i].dataItem(r).id,index:Number(r.dataset.index)}));
    state.check=i=>state.rows(i).every(r=>r.uid&&state.ds.getByUid(r.uid)?.id===r.id&&state.other.getByUid(r.uid)===undefined);
    state.mount()
   });
   const ready=async(i,index=0)=>p.waitForFunction(({i,index})=>a108.grids[i].virtualState().recordTotal===100000&&!a108.grids[i].virtualState().loading&&a108.rows(i).some(r=>r.index===index&&r.uid)&&a108.check(i),{i,index});
   await ready(0);await ready(1);
   const initial=await p.evaluate(()=>({a:a108.rows(0)[0],b:a108.rows(1)[0],calls:a108.requests.length,rows:a108.rows(0).length}));assert.equal(initial.a.id,1);assert.equal(initial.b.id,1);assert.notEqual(initial.a.uid,initial.b.uid);assert(initial.rows<=20);
   const clicked=p.locator('#a108a tr[data-row-id="1"] td[data-field=id]');await (mobile?clicked.tap():clicked.click());assert.deepEqual(await p.evaluate(()=>a108.clicks.at(-1)),{i:0,uid:initial.a.uid,id:1});
   const check=await p.evaluate(({a,b})=>{const item=a108.ds.getByUid(a.uid);item.customer='mutated';const before=a108.ds.getByUid(a.uid).customer;a108.oldNode=a108.grids[0].items()[0];a108.grids[0].content.style.height='250px';return {before,other:a108.ds.getByUid(b.uid).id,forged:a108.ds.getByUid('xvv-forged'),record:a108.ds.record(a.id),ordinary:a108.ds.uidFor(a.id)}},initial);assert.notEqual(check.before,'mutated');assert.equal(check.other,1);assert.equal(check.forged,undefined);assert.equal(check.record,undefined);assert.equal(check.ordinary,undefined);
   await p.waitForFunction(uid=>!a108.oldNode.isConnected&&a108.rows(0)[0]?.uid===uid,initial.a.uid);assert.equal(await p.evaluate(()=>a108.requests.length),initial.calls);
   const tamper=await p.evaluate(uid=>{const row=a108.grids[0].items()[0],key=row.dataset.rowKey;row.dataset.rowKey='["string","spoof"]';const rejected=a108.ds.getByUid(uid);row.dataset.rowKey=key;return {rejected,restored:a108.ds.getByUid(uid)?.id}},initial.a.uid);assert.deepEqual(tamper,{rejected:undefined,restored:1});
   // Scrolling one independently cached Grid retires only that lease's old row.
   await p.evaluate(()=>a108.grids[0].scrollToIndex(99999));await ready(0,99999);
   const far=await p.evaluate(({a,b})=>({retired:a108.ds.getByUid(a.uid),still:a108.ds.getByUid(b.uid)?.id,far:a108.rows(0).at(-1),cache:a108.grids[0].virtualState().cachedPages}),initial);
   assert.equal(far.retired,undefined);assert.equal(far.still,1);assert.equal(far.far.id,100000);assert(far.cache<=3);assert.equal(await p.evaluate(uid=>a108.ds.getByUid(uid)?.id,far.far.uid),100000);
   await p.evaluate(()=>a108.grids[0].scrollToIndex(0));await ready(0);const next=await p.evaluate(()=>a108.rows(0)[0]);assert.notEqual(next.uid,initial.a.uid);assert.equal(await p.evaluate(uid=>a108.ds.getByUid(uid),far.far.uid),undefined);
   // No stale UID on binding veto, source replacement or destroy; other lease alive.
   await p.evaluate(()=>{a108.pause=true;a108.grids[0].scrollToIndex(99999)});await p.waitForFunction(()=>a108.grids[0].isBindingPaused());assert.equal(await p.evaluate(uid=>a108.ds.getByUid(uid),next.uid),undefined);assert.equal(await p.evaluate(uid=>a108.ds.getByUid(uid)?.id,initial.b.uid),1);
   await p.evaluate(async()=>{await a108.grids[0].setDataSource(a108.other);});assert.equal(await p.evaluate(uid=>a108.ds.getByUid(uid),next.uid),undefined);assert.equal(await p.evaluate(uid=>a108.other.getByUid(uid),initial.b.uid),undefined);assert.equal(await p.evaluate(uid=>a108.ds.getByUid(uid)?.id,initial.b.uid),1);
   await p.evaluate(()=>a108.grids[1].destroy());assert.equal(await p.evaluate(uid=>a108.ds.getByUid(uid),initial.b.uid),undefined);
   // Superseded far real HTTP read ignores abort but can never publish a UID.
   await p.evaluate(()=>a108.mount());await ready(0);await ready(1);const stale=await p.evaluate(()=>a108.rows(0)[0]);await p.evaluate(()=>{a108.hold=true;a108.grids[0].scrollToIndex(99999)});await p.waitForFunction(()=>a108.held.length>0);
   await p.evaluate(async()=>{a108.hold=false;await a108.ds.setQuery({filter:{field:'id',operator:'lte',value:100}},{read:false});for(const h of a108.held)h.release()});await p.waitForFunction(()=>a108.held.every(h=>h.call.returned&&h.call.aborted)&&a108.grids.every(g=>g.virtualState().recordTotal===100&&!g.virtualState().loading)&&a108.rows(0).length&&a108.check(0)&&a108.check(1));
   assert.equal(await p.evaluate(uid=>a108.ds.getByUid(uid),stale.uid),undefined);assert(await p.evaluate(()=>a108.rows(0).every(r=>r.id<=100)&&a108.rows(1).every(r=>r.id<=100)));
   // Real grouped logical provider: only verified record rows get a UID.
   await p.evaluate(()=>a108.mount('group'));await p.waitForFunction(()=>a108.grids.every(g=>g.virtualState().recordTotal===100000&&!g.virtualState().loading)&&document.querySelector('#a108a .xv-group-toggle'));
   assert.equal(await p.locator('tr.xv-group-row[data-uid],tr.xv-group-footer[data-uid],tr.xv-placeholder[data-uid]').count(),0);
   const press=locator=>mobile?locator.tap():locator.click();await press(p.locator('#a108a .xv-group-toggle').first());await p.waitForFunction(()=>document.querySelector('#a108a tr[data-index="1"] .xv-group-toggle'));await press(p.locator('#a108a tr[data-index="1"] .xv-group-toggle'));await p.waitForFunction(()=>a108.rows(0).length>0&&a108.check(0));
   const grouped=await p.evaluate(()=>a108.rows(0)[0]);assert(grouped.uid);assert.equal(await p.evaluate(uid=>a108.ds.getByUid(uid)?.id,grouped.uid),grouped.id);assert.equal(await p.locator('tr.xv-group-row[data-uid],tr.xv-group-footer[data-uid],tr.xv-placeholder[data-uid]').count(),0);
   const foot=await p.evaluate(()=>2+a108.requests.flatMap(q=>q.groups??[]).find(g=>g.path.length===2).count);await p.evaluate(i=>a108.grids[0].scrollToIndex(i-1),foot);await p.waitForFunction(i=>document.querySelector('#a108a tr[data-index="'+i+'"].xv-group-footer'),foot);assert.equal(await p.locator('#a108a tr.xv-group-footer[data-uid]').count(),0);assert.equal(await p.evaluate(uid=>a108.ds.getByUid(uid),grouped.uid),undefined);
   await p.evaluate(()=>a108.grids[0].scrollToIndex(0));await p.waitForFunction(()=>document.querySelector('#a108a tr[data-index="1"] .xv-group-toggle')&&a108.rows(0).length);
   const backUid=await p.evaluate(()=>a108.rows(0)[0].uid);assert(backUid&&backUid!==grouped.uid);
   await press(p.locator('#a108a tr[data-index="1"] .xv-group-toggle'));await p.waitForFunction(()=>a108.rows(0).length===0&&!a108.grids[0].virtualState().loading);assert.equal(await p.evaluate(uid=>a108.ds.getByUid(uid),backUid),undefined);
   assert(await p.evaluate(()=>a108.requests.every(q=>q.take===40)&&a108.requests.every(q=>q.path==='/api/orders/grouped')));
   assert.deepEqual(errors,[]);await p.close()
  }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});
