import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';
const launch=async()=>chromium.launch({executablePath:process.env.XOM_TEST_CHROMIUM||await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
test('Persist logical group paging expanded state, typed paths, bounded HTTP proof and fail closed', {timeout:120000},async()=>{
 const {server,url}=await startServer();let b;
 try{
  b=await launch();
  for(const mobile of [false,true]){
   const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:860},isMobile:mobile,hasTouch:mobile}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/server-operations.html');await p.waitForFunction(()=>window.serverOpsDemo?.ds.snapshot.settled);
   await p.evaluate(async()=>{
    const {Grid,DataSource}=await import('/dist/index.js');serverOpsDemo.grid.destroy();serverOpsDemo.ds.dispose();document.body.replaceChildren();
    const host=document.createElement('main');host.style.cssText='max-width:850px;margin:10px auto';document.body.append(host);
    const sum=[{field:'amount',aggregate:'sum'}],group=[{field:'city',dir:'asc',aggregates:sum},{field:'status',dir:'asc',aggregates:sum}];
    const state=window.a105={mode:'paged',reads:[],ordinary:[],events:[],fault:null};
    const post=async(path,q,s)=>{const r=await fetch(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(q),signal:s});if(!r.ok)throw Error('HTTP '+r.status);return r.json()};
    state.make=async(mode='paged',data)=>{
      if(state.grid){state.grid.destroy();state.ds.dispose()}
      state.mode=mode;state.reads=[];state.ordinary=[];state.events=[];
      let config={groupPaging:true,pageSize:2,group,aggregate:sum};
      if(mode==='local')config={...config,data};
      else if(mode==='bounded')config={...config,serverPaging:false,clientReadLimit:100,serverFiltering:true,serverSorting:true,serverGrouping:true,serverAggregates:true,filter:{field:'id',operator:'lte',value:50},read:async(q,s)=>{state.ordinary.push(structuredClone(q));return post('/api/orders',q,s)}};
      else config={...config,read:(q,s)=>{state.ordinary.push(structuredClone(q));return post('/api/orders',q,s)},groupedPageRead:async(q,s)=>{state.reads.push(structuredClone(q));const r=await post('/api/orders/grouped',q,s);if(q.verifyExpandedGroups&&state.fault==='missing')delete r.verifiedExpandedGroups;if(q.verifyExpandedGroups&&state.fault==='wrong-path')r.verifiedExpandedGroups[0].path[0].value='Wrong';if(q.verifyExpandedGroups&&state.fault==='count')r.verifiedExpandedGroups[0].count=r.recordTotal+1;if(q.verifyExpandedGroups&&state.delayProof)await new Promise(resolve=>state.releaseProof=resolve);return r}};
      state.ds=new DataSource(config);state.grid=new Grid(host,{dataSource:state.ds,columns:[{field:'city',title:'Khu vực',width:150},{field:'status',title:'Trạng thái',width:120},{field:'id',title:'Mã',width:80},{field:'amount',title:'Tiền',type:'number',width:100}],pageable:true,height:300,groupable:true,onGroupExpand:()=>state.events.push('expand'),onGroupCollapse:()=>state.events.push('collapse')});await state.ds.fetch();
    };
    state.summary=()=>({total:state.ds.snapshot.total,recordTotal:state.ds.snapshot.recordTotal,sum:state.ds.snapshot.aggregates.amount.sum,page:state.ds.page(),entries:state.ds.getGroupPage().map(e=>e.kind==='group'?{kind:e.kind,path:e.path,count:e.count,expanded:e.expanded}:{kind:e.kind,id:e.data.id}),expanded:state.ds.getGroupPagingExpanded()});
    await state.make();
   });
   // Snapshot commit precedes Grid's animation-frame paint. Equal mixed-row counts
   // can accept the old collapsed headers while restored records are still pending.
   const press=l=>mobile?l.tap():l.click(),settled=()=>p.waitForFunction(()=>{
    const d=a105.ds.snapshot,body=document.querySelector('.xv-grid tbody');
    if(!d.settled||d.loading||!d.groupPage||!body)return false;
    const rows=[...body.querySelectorAll(':scope > tr.xv-group-row,:scope > tr[data-row-id]')];
    return rows.length===d.groupPage.length&&d.groupPage.every((entry,i)=>{
     const row=rows[i];
     if(entry.kind==='record'){const id=a105.ds.id(entry.data);return row.dataset.rowKey===JSON.stringify([typeof id,id])}
     const key=JSON.stringify(entry.path.map(g=>[g.field,g.value instanceof Date?'date':g.value===null?'null':typeof g.value,g.value??null]));
     return row.classList.contains('xv-group-row')&&row.dataset.groupPath===key&&row.querySelector('.xv-group-toggle')?.getAttribute('aria-expanded')===String(entry.expanded);
    });
   });
   await settled();await press(p.locator('.xv-group-toggle').first());await settled();await press(p.locator('.xv-group-toggle').nth(1));await settled();await p.evaluate(()=>a105.ds.page(2));await settled();
   const capture=await p.evaluate(()=>{const state=a105.grid.getOptions();a105.grid.saveState('restore-groups');return {state,summary:a105.summary()}});
   assert.equal(capture.summary.recordTotal,100000);assert.equal(capture.state.expandedGroups.length,2);assert.equal(capture.state.expandedGroups[1].length,2);assert.equal(capture.summary.entries.length,2);assert(capture.summary.entries.every(e=>e.kind==='record'));
   await p.evaluate(()=>a105.make());await settled();
   const restored=await p.evaluate(async()=>{const n=a105.reads.length,r=await a105.grid.loadState('restore-groups',localStorage,{allowSharedQuery:true});return {applied:r.queryApplied,skipped:r.skippedGroups,summary:a105.summary(),reads:a105.reads.slice(n),ordinary:a105.ordinary,events:a105.events}});
   assert(restored.applied);assert.deepEqual(restored.skipped,[]);assert.deepEqual(restored.summary,capture.summary);assert.equal(restored.reads.length,1);assert.equal(restored.reads[0].take,2);assert.equal(restored.reads[0].offset,2);assert.equal(restored.reads[0].verifyExpandedGroups,true);assert.deepEqual(restored.reads[0].expandedGroups,capture.state.expandedGroups);assert.deepEqual(restored.ordinary,[]);assert.deepEqual(restored.events,[]);
   await settled();const rendered=await p.locator('tbody tr[data-row-id]').evaluateAll(rows=>rows.map(row=>JSON.parse(row.dataset.rowKey)[1]));assert.equal(rendered.length,2);assert.deepEqual(rendered,capture.summary.entries.map(e=>e.id));
   // Reject invalid structures before changing query or issuing any request.
   const invalid=await p.evaluate(async()=>{const before=a105.grid.getState(),n=a105.reads.length,mutators=[s=>s.expandedGroups.reverse(),s=>s.expandedGroups.push(s.expandedGroups[0]),s=>s.expandedGroups[0][0].field='status',s=>s.expandedGroups[0][0].value={date:'bad'},s=>s.expandedGroups.push(...Array(257).fill(s.expandedGroups[0]))],result=[];for(const mutate of mutators){const bad=structuredClone(before);mutate(bad);try{await a105.grid.restoreState(bad,{allowSharedQuery:true});result.push(false)}catch{result.push(true)}}return {result,noRead:a105.reads.length===n,same:JSON.stringify(before)===JSON.stringify(a105.grid.getState())}});
   assert.deepEqual(invalid,{result:[true,true,true,true,true],noRead:true,same:true});
   // A same-query request veto must not look like successful restore.
   const veto=await p.evaluate(async()=>{const before=a105.grid.getState(),n=a105.reads.length,stop=a105.ds.on('requestStart',e=>e.preventDefault());const changed=structuredClone(before);changed.expandedGroups=[];const r=await a105.grid.restoreState(changed,{allowSharedQuery:true});stop();return {applied:r.queryApplied,noRead:a105.reads.length===n,expanded:a105.ds.getGroupPagingExpanded(),before:before.expandedGroups}});
   assert.equal(veto.applied,false);assert(veto.noRead);assert.deepEqual(veto.expanded,veto.before);
   // A superseded proof, even if a provider ignores abort after returning HTTP,
   // cannot restore an older logical expansion over the new query.
   await p.evaluate(()=>a105.make());await settled();
   const stale=await p.evaluate(async()=>{const saved=JSON.parse(localStorage.getItem('restore-groups'));a105.delayProof=true;const old=a105.grid.restoreState(saved,{allowSharedQuery:true});for(let i=0;i<100&&!a105.releaseProof;i++)await new Promise(r=>setTimeout(r,10));if(!a105.releaseProof)throw Error('Proof did not start');a105.delayProof=false;await a105.ds.page(1);a105.releaseProof();a105.releaseProof=null;const r=await old;return {applied:r.queryApplied,expanded:a105.ds.getGroupPagingExpanded(),page:a105.ds.page(),total:a105.ds.total()}});
   assert.deepEqual(stale,{applied:false,expanded:[],page:1,total:6});
   const clamped=await p.evaluate(async()=>{const saved=JSON.parse(localStorage.getItem('restore-groups'));saved.query.offset=1000000;const n=a105.reads.length,r=await a105.grid.restoreState(saved,{allowSharedQuery:true});return {applied:r.queryApplied,total:a105.ds.total(),offset:a105.ds.query.offset,reads:a105.reads.slice(n),revision:a105.ds.snapshot.revision}});
   assert(clamped.applied);assert.equal(clamped.offset,Math.floor((clamped.total-1)/2)*2);assert.equal(clamped.reads.length,2);assert.equal(clamped.reads[0].offset,1000000);assert.equal(clamped.reads[1].offset,clamped.offset);assert.equal(clamped.reads[1].revision,clamped.revision);assert(clamped.reads.every(q=>q.take===2&&q.verifyExpandedGroups===true));


   // Provider proof is required even when all requested expansions are off-page.
   for(const fault of ['missing','wrong-path','count']){
    await p.evaluate(()=>a105.make());await settled();
    const failed=await p.evaluate(async fault=>{a105.fault=fault;const state=JSON.parse(localStorage.getItem('restore-groups')),n=a105.reads.length,r=await a105.grid.restoreState(state,{allowSharedQuery:true});a105.fault=null;return {applied:r.queryApplied,settled:r.snapshot.settled,error:r.snapshot.error?.message,rows:r.snapshot.data.length,skipped:r.skippedGroups,reads:a105.reads.slice(n)}},fault);
    assert.equal(failed.applied,false,fault);assert.equal(failed.settled,false);assert.equal(failed.rows,0);assert.match(failed.error,/restore proof/);assert.deepEqual(failed.skipped,capture.state.expandedGroups);assert.equal(failed.reads.length,1);
   }
   // Legacy v1 state without expandedGroups intentionally collapses.
   await p.evaluate(()=>a105.make());await settled();
   const old=await p.evaluate(async()=>{const state=JSON.parse(localStorage.getItem('restore-groups'));delete state.expandedGroups;state.query.offset=0;const r=await a105.grid.restoreState(state,{allowSharedQuery:true});return {applied:r.queryApplied,total:a105.ds.total(),expanded:a105.ds.getGroupPagingExpanded(),q:a105.reads.at(-1)}});
   assert(old.applied);assert.equal(old.total,6);assert.deepEqual(old.expanded,[]);assert.equal(old.q.verifyExpandedGroups,undefined);
   // Local typed paths and missing child prune. Dates remain real Date values after JSON storage.
   const local=await p.evaluate(async()=>{
    const day=new Date('2026-12-01T00:00:00Z'),rows=[{id:1,city:0,status:day,amount:10},{id:2,city:'0',status:day,amount:20},{id:3,city:null,status:null,amount:30}];
    await a105.make('local',rows);const ds=a105.ds;
    const root=[{field:'city',value:0}],nested=[...root,{field:'status',value:day}];ds.setGroupPagingExpanded(root,true);ds.setGroupPagingExpanded(nested,true);ds.setGroupPagingExpanded([{field:'city',value:'0'}],true);ds.setGroupPagingExpanded([{field:'city',value:null}],true);
    await ds.page(2);const state=a105.grid.getState(),before=a105.summary();a105.grid.saveState('typed-group');
    await a105.make('local',rows);const r=await a105.grid.loadState('typed-group',localStorage,{allowSharedQuery:true});const after=a105.summary();
    await a105.make('local',rows.filter(x=>x.id!==1));const missing=await a105.grid.restoreState(state,{allowSharedQuery:true});
    return {before,after,state,applied:r.queryApplied,skipped:r.skippedGroups,missing:{applied:missing.queryApplied,skipped:missing.skippedGroups,sum:a105.ds.aggregates().amount.sum,expanded:a105.ds.getGroupPagingExpanded()}};
   });
   assert(local.applied);assert.deepEqual(local.skipped,[]);assert.deepEqual(local.before,local.after);assert.equal(local.state.expandedGroups[1][1].value.date,'2026-12-01T00:00:00.000Z');assert.equal(local.before.sum,60);assert(local.missing.applied);assert.equal(local.missing.sum,50);assert.deepEqual(local.missing.skipped,local.state.expandedGroups.slice(0,2));assert.equal(local.missing.expanded.length,2);
   // Bounded complete server tree projects local logical expansion from one verified collection read.
   const bounded=await p.evaluate(async()=>{
    await a105.make('bounded');const root=a105.ds.getGroupPage()[0].path;a105.ds.setGroupPagingExpanded(root,true);const child=a105.ds.getGroupPage()[1].path;a105.ds.setGroupPagingExpanded(child,true);await a105.ds.page(2);const state=a105.grid.getState(),before=a105.summary();
    await a105.make('bounded');const n=a105.ordinary.length,r=await a105.grid.restoreState(state,{allowSharedQuery:true});return {applied:r.queryApplied,skipped:r.skippedGroups,before,after:a105.summary(),reads:a105.ordinary.slice(n),initial:a105.ordinary[0],paged:a105.reads}
   });
   assert(bounded.applied);assert.deepEqual(bounded.skipped,[]);assert.deepEqual(bounded.before,bounded.after);assert.equal(bounded.after.recordTotal,50);assert(bounded.reads.length<=1);assert.equal(bounded.initial.take,101);assert(bounded.reads.every(q=>q.take===101&&q.offset===0));assert.deepEqual(bounded.paged,[]);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));assert.deepEqual(errors,[]);await p.close();
  }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});
