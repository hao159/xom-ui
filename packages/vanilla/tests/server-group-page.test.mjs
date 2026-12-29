import test from 'node:test';
import assert from 'node:assert/strict';
import {DataSource,queryLocal,groupScalar,groupPathKey} from '../dist/index.js';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';

const small=[{id:1,city:'A',status:'X',amount:10},{id:2,city:'A',status:'X',amount:20},{id:3,city:'A',status:'Y',amount:30},{id:4,city:'B',status:'X',amount:40},{id:5,city:'C',status:'Y',amount:50}];
const sum=[{field:'amount',aggregate:'sum'}],group=[{field:'city',dir:'asc',aggregates:sum},{field:'status',dir:'asc',aggregates:sum}],A=[{field:'city',value:'A'}],X=[...A,{field:'status',value:'X'}];
const names=ds=>ds.getGroupPage().map(e=>e.kind==='group'?e.path.map(p=>p.value).join('/'):'row'+e.data.id);
function logical(q,revision='r1'){
 const full=queryLocal(small,{...q,offset:0,take:1}),entries=[],expanded=new Set(q.expandedGroups.map(groupPathKey));
 const walk=(gs,parent=[])=>{for(const g of gs){const path=[...parent,{field:g.field,value:groupScalar(g.value)}];entries.push({kind:'group',path,count:g.count,aggregates:g.aggregates??{}});if(expanded.has(groupPathKey(path))){if(g.hasSubgroups)walk(g.items,path);else for(const data of g.items)entries.push({kind:'record',path,data})}}};walk(full.groups);
 return {offset:q.offset,take:q.take,requestId:q.requestId,revision,recordTotal:full.total,total:entries.length,aggregates:full.aggregates,rows:entries.slice(q.offset,q.offset+q.take)}
}
const flags={groupPaging:true,group,aggregate:sum,pageSize:2,read:async q=>queryLocal(small,q)};
test('Server groupPaging bounded protocol validates revision, page overlap, expansion, cancel, stale and exact totals',async()=>{
 const calls=[],events=[];let mode='valid',rev='r1',guard,lateRelease,lateStart;
 const ds=new DataSource({...flags,groupedPageRead:async(q,signal)=>{calls.push(structuredClone(q));let r=logical(q,rev);if(mode==='late'){lateStart();return new Promise(resolve=>lateRelease=()=>resolve(r))}if(mode==='bad-revision')r.revision='wrong';if(mode==='bad-aggregate')r.aggregates.amount.sum+=1;if(mode==='bad-count')r.rows.find(e=>e.kind==='group').count++;if(mode==='duplicate')r.rows[1]=structuredClone(r.rows[0]);if(mode==='bad-path')r.rows[0].path[0].field='bad';if(mode==='bad-echo')r.requestId='other';if(mode==='truncated')r.rows.pop();return r},events:{requestStart:e=>{events.push(['start',e.query.offset]);if(guard)e.preventDefault()},requestEnd:e=>events.push(['end',e.outcome])}});
 await ds.read();assert.deepEqual(names(ds),['A','B']);assert.equal(ds.total(),3);assert.equal(ds.snapshot.recordTotal,5);assert.equal(ds.aggregates().amount.sum,150);assert.equal(ds.snapshot.revision,'r1');assert.equal(ds.getGroupPage()[0].aggregates.amount.sum,60);assert.equal(ds.data().length,0);assert.throws(()=>ds.rows,/unavailable/);
 const count=calls.length;guard=true;assert.equal(ds.setGroupPagingExpanded(A,true),true);await ds.fetch();assert.equal(calls.length,count);assert.deepEqual(ds.getGroupPagingExpanded(),[]);assert.deepEqual(names(ds),['A','B']);assert(events.some(e=>e[1]==='canceled'));guard=false;
 assert.throws(()=>ds.setGroupPagingExpanded(X,true),/visible header/);assert.equal(ds.setGroupPagingExpanded(A,true),true);await ds.fetch();assert.deepEqual(names(ds),['A','A/X']);assert.equal(ds.total(),5);assert.deepEqual(ds.getGroupPagingExpanded(),[A]);
 assert.equal(ds.setGroupPagingExpanded(X,true),true);await ds.fetch();assert.equal(ds.total(),7);assert.equal(ds.snapshot.revision,'r1');await ds.page(2);assert.deepEqual(names(ds),['row1','row2']);assert.equal(ds.getByUid(ds.uidFor(1)).id,1);assert.equal(ds.get(2).amount,20);
 await ds.page(1);assert.deepEqual(names(ds),['A','A/X']);assert.equal(ds.setGroupPagingExpanded(A,false),true);await ds.fetch();assert.equal(ds.total(),3);assert.deepEqual(ds.getGroupPagingExpanded(),[]);
 const start=calls.length;await ds.page(99);assert.equal(calls.length,start+2);assert.equal(ds.page(),2);assert.deepEqual(names(ds),['C']);assert.equal(calls.at(-1).revision,'r1');
 // Revision and per-revision totals remain fenced after errors, until explicit refresh.
 await ds.page(1);for(const kind of ['bad-revision','bad-aggregate','bad-count','duplicate','bad-path','bad-echo','truncated']){mode=kind;await ds.page(1);assert.equal(ds.snapshot.settled,false,kind);assert(ds.snapshot.error,kind);assert.throws(()=>ds.total(),/settled/);assert.equal(ds.snapshot.data.length,0);mode='valid';await ds.read();assert.deepEqual(names(ds),['A','B'])}
 rev='r2';await ds.page(2);assert.equal(ds.snapshot.settled,false);assert.match(ds.snapshot.error.message,/revision/);await ds.page(1);assert.equal(ds.snapshot.settled,false);await ds.read();assert.equal(ds.snapshot.revision,'r2');assert.deepEqual(ds.getGroupPagingExpanded(),[]);
 mode='late';const entered=new Promise(r=>lateStart=r);const old=ds.page(2);await entered;mode='valid';await ds.filter({field:'city',operator:'eq',value:'B'});assert.deepEqual(names(ds),['B']);assert.equal(ds.total(),1);assert.equal(ds.snapshot.recordTotal,1);assert.equal(ds.aggregates().amount.sum,40);lateRelease();await old;assert.deepEqual(names(ds),['B']);assert(events.some(e=>e[1]==='aborted'));
 await ds.group([]);assert.equal(ds.snapshot.groupPage,undefined);assert.equal(ds.snapshot.recordTotal,undefined);assert.equal(ds.total(),1);assert.equal(ds.view()[0].id,4);assert.throws(()=>ds.online(false),/Offline/);await assert.rejects(async()=>ds.pageSize(1001));assert(calls.every(q=>q.take<=1000&&q.includeFooters===false));ds.dispose()
});
test('Unsupported server groupPaging source combinations fail before any provider call',()=>{
 let reads=0;const read=async()=>{reads++;return {}},groupedPageRead=async()=>{reads++;return {}};
 for(const o of [{groupPaging:false},{read:undefined},{serverPaging:false},{serverFiltering:false},{serverSorting:false},{serverGrouping:false},{serverAggregates:false},{clientReadLimit:10},{offlineStorage:'test'},{batch:true},{schema:{model:{}}},{autoSync:true},{pageSize:1001},{groupedPageRead:true}])assert.throws(()=>new DataSource({groupPaging:true,read,groupedPageRead,...o}));
 assert.equal(reads,0)
});
test('Actual server logical group pages on 100k HTTP records keep global aggregates, bounded reads, veto and desktop/touch',async()=>{
 const {server,url}=await startServer();let browser;
 try{browser=await chromium.launch({executablePath:process.env.XOM_TEST_CHROMIUM||await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
 for(const mobile of [false,true]){
  const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:860},isMobile:mobile,hasTouch:mobile}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/server-operations.html');await p.waitForFunction(()=>window.serverOpsDemo?.ds.snapshot.settled);
  await p.evaluate(async()=>{
   const {Grid,DataSource}=await import('/dist/index.js');const {orders}=await import('/demo/fixture.mjs');serverOpsDemo.grid.destroy();serverOpsDemo.ds.dispose();document.body.replaceChildren();
   const host=document.createElement('main');host.style.maxWidth='850px';host.style.margin='10px auto';document.body.append(host);
   const state={reads:[],ordinary:[],veto:false};const sum=[{field:'amount',aggregate:'sum'}],group=[{field:'city',dir:'asc',aggregates:sum},{field:'status',dir:'asc',aggregates:sum}];
   const post=async(path,q,s)=>{const r=await fetch(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(q),signal:s});if(!r.ok)throw Error('HTTP '+r.status);return r.json()};
   state.ds=new DataSource({groupPaging:true,pageSize:2,group,aggregate:sum,read:(q,s)=>{state.ordinary.push(q);return post('/api/orders',q,s)},groupedPageRead:(q,s)=>{state.reads.push(structuredClone(q));return post('/api/orders/grouped',q,s)}});
   state.grid=new Grid(host,{dataSource:state.ds,columns:[{field:'city',title:'Khu vực',width:150},{field:'status',title:'Trạng thái',width:120},{field:'id',title:'Mã',type:'number',width:80},{field:'amount',title:'Tiền',type:'number',width:100}],pageable:true,height:300,groupable:true,onBeforeGroupExpand:()=>!state.veto});
   state.oracle=(path=[])=>{const rows=orders(100000).filter(r=>path.every(x=>r[x.field]===x.value));return {count:rows.length,sum:rows.reduce((n,r)=>n+r.amount,0),ids:rows.slice(0,2).map(r=>r.id)}};
   window.pagedGroup=state;
  });
  const press=l=>mobile?l.tap():l.click(),settled=()=>p.waitForFunction(()=>{const d=pagedGroup.ds.snapshot,body=document.querySelector('.xv-grid tbody');return d.settled&&!d.loading&&body.querySelectorAll('tr.xv-group-row,tr[data-row-id]').length===d.groupPage?.length}),toggle=i=>p.locator('.xv-group-toggle').nth(i);
  await settled();const init=await p.evaluate(()=>({d:pagedGroup.ds.snapshot,oracle:pagedGroup.oracle(),reads:pagedGroup.reads,ordinary:pagedGroup.ordinary}));
  assert.equal(init.d.recordTotal,100000);assert.equal(init.d.total,6);assert.equal(init.d.aggregates.amount.sum,init.oracle.sum);assert.equal(init.reads.length,1);assert.equal(init.ordinary.length,0);assert.equal(init.reads[0].take,2);assert.equal(init.d.groupPage.length,2);assert.equal(init.d.data.length,0);
  const rev=init.d.revision,root=init.d.groupPage[0].path;const groupOracle=await p.evaluate(root=>pagedGroup.oracle(root),root);assert.equal(init.d.groupPage[0].count,groupOracle.count);assert.equal(init.d.groupPage[0].aggregates.amount.sum,groupOracle.sum);
  await p.evaluate(()=>pagedGroup.veto=true);await press(toggle(0));assert.equal(await p.evaluate(()=>pagedGroup.reads.length),1);await p.evaluate(()=>pagedGroup.veto=false);await press(toggle(0));await settled();assert.equal(await p.evaluate(()=>pagedGroup.ds.total()),10);const nested=await p.evaluate(()=>pagedGroup.ds.getGroupPage()[1].path);
  await press(toggle(1));await settled();const n=await p.evaluate(nested=>pagedGroup.oracle(nested),nested);assert.equal(await p.evaluate(()=>pagedGroup.ds.total()),10+n.count);assert.equal(await p.evaluate(()=>pagedGroup.ds.snapshot.revision),rev);
  await p.evaluate(()=>pagedGroup.ds.page(2));await settled();assert.deepEqual(await p.evaluate(()=>pagedGroup.ds.snapshot.data.map(r=>r.id)),n.ids);assert.equal(await p.locator('tbody tr[data-row-id]').count(),2);assert.match(await p.locator('.xv-page-info').innerText(),/100000 bản ghi/);
  await p.evaluate(()=>pagedGroup.ds.page(1));await settled();await press(toggle(0));await settled();assert.equal(await p.evaluate(()=>pagedGroup.ds.total()),6);assert.deepEqual(await p.evaluate(()=>pagedGroup.ds.getGroupPagingExpanded()),[]);
  assert(await p.evaluate(rev=>pagedGroup.reads.every((q,i)=>q.take===2&&q.includeFooters===false&&(i===0?q.revision===undefined:q.revision===rev)),rev));assert.equal(await p.evaluate(()=>pagedGroup.ordinary.length),0);assert.equal(await p.evaluate(()=>pagedGroup.ds.aggregates().amount.sum),init.oracle.sum);assert.deepEqual(errors,[]);await p.close()
 }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
