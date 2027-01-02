import test from 'node:test';
import assert from 'node:assert/strict';
import {DataSource,queryLocal} from '../dist/index.js';

const rows=[{id:1,city:'A',state:'X',amount:10},{id:2,city:'A',state:'X',amount:20},{id:3,city:'A',state:'Y',amount:30},{id:4,city:'B',state:'X',amount:40},{id:5,city:'C',state:'Y',amount:50}];
const sum=[{field:'amount',aggregate:'sum'}],group=[{field:'city',dir:'asc',aggregates:sum},{field:'state',dir:'asc',aggregates:sum}],A=[{field:'city',value:'A'}],X=[...A,{field:'state',value:'X'}],Y=[...A,{field:'state',value:'Y'}];
const names=ds=>ds.getGroupPage().map(e=>e.kind==='group'?e.path.map(p=>p.value).join('/'):'row'+e.data.id);
const flags={serverPaging:false,clientReadLimit:8,groupPaging:true,pageSize:2,group,aggregate:sum};
test('Bounded remote groupPaging supports full client or verified server trees, exact logical pages and aggregates',async()=>{
 for(const server of [false,true]){
  const calls=[],ds=new DataSource({...flags,serverSorting:server,serverFiltering:server,serverGrouping:server,serverAggregates:server,read:async q=>{calls.push(structuredClone(q));return {...queryLocal(rows,q),revision:'r1'}}});
  assert.throws(()=>ds.getGroupPage(),/settled/);await ds.read();
  assert.equal(calls.length,1);assert.equal(calls[0].take,9);assert.equal(calls[0].offset,0);assert.deepEqual(calls[0].group,server?group:[]);
  assert.equal(ds.snapshot.recordTotal,5);assert.equal(ds.total(),3);assert.equal(ds.snapshot.revision,'r1');assert.deepEqual(names(ds),['A','B']);assert.equal(ds.getGroupPage()[0].aggregates.amount.sum,60);assert.equal(ds.aggregates().amount.sum,150);assert.equal(ds.data().length,5);assert.equal(ds.get(5).amount,50);const uid=ds.uidFor(1);
  assert.throws(()=>ds.setGroupPagingExpanded(X,true),/parent/);assert.equal(ds.setGroupPagingExpanded(A,true),true);assert.deepEqual(names(ds),['A','A/X']);assert.equal(ds.total(),5);assert.equal(ds.setGroupPagingExpanded(X,true),true);assert.equal(ds.total(),7);assert.equal(ds.snapshot.revision,'r1');await ds.page(2);assert.deepEqual(names(ds),['row1','row2']);assert.equal(ds.uidFor(1),uid);assert.equal(calls.length,1);assert.deepEqual(ds.view().map(r=>r.id),[1,2]);const detached=ds.getGroupPage();detached[0].data.amount=999;assert.equal(ds.get(1).amount,10);
  await ds.page(3);assert.deepEqual(names(ds),['A/Y','B']);ds.setGroupPagingExpanded(Y,true);await ds.page(4);assert.deepEqual(names(ds),['B','C']);assert.equal(ds.total(),8);assert.equal(ds.totalPages(),4);ds.setGroupPagingExpanded(A,false);assert.equal(ds.total(),3);assert.equal(ds.page(),2);assert.deepEqual(names(ds),['C']);assert.equal(calls.length,1);assert.deepEqual(ds.getGroupPagingExpanded(),[]);
  const before=ds.snapshot;const independent=await ds.readQuery({...ds.query,offset:0,take:5});assert.equal(independent.total,5);assert.equal(independent.data.length,5);assert.deepEqual(ds.snapshot,before);assert.equal(calls.length,1);
  await ds.filter({field:'city',operator:'eq',value:'B'});assert.deepEqual(names(ds),['B']);assert.equal(ds.total(),1);assert.equal(ds.snapshot.recordTotal,1);assert.equal(ds.aggregates().amount.sum,40);assert.equal(calls.length,server?2:1);
  await ds.group([]);assert.equal(ds.snapshot.groupPage,undefined);assert.equal(ds.snapshot.recordTotal,undefined);assert.equal(ds.total(),1);assert.equal(ds.view()[0].id,4);assert.deepEqual(ds.getGroupPagingExpanded(),[]);assert.equal(calls.length,server?3:1);
  await ds.read();assert.equal(calls.length,server?4:2);await assert.rejects(async()=>ds.add({id:9,city:'B',state:'X',amount:1}),/read-only|remote|batch/i);ds.dispose();
 }
});
test('Bounded remote groupPaging rejects truncated and malformed complete trees and late data never replaces the current projection',async()=>{
 let mode='valid',entered,resolveOld;const ds=new DataSource({...flags,serverSorting:true,serverFiltering:true,serverGrouping:true,serverAggregates:true,read:async q=>{
  const result={...queryLocal(rows,q),revision:'r1'},kind=mode;
  if(kind==='late'){entered();return new Promise(r=>resolveOld=()=>r(result))}
  if(kind==='truncated')return {...result,total:9};
  if(kind==='duplicate')return {...result,data:[...result.data.slice(1),result.data[1]]};
  if(kind==='invalid-count'){result.groups[0].count++;return result}
  if(kind==='missing-aggregate'){delete result.aggregates.amount.sum;return result}
  if(kind==='mismatched-path'){result.groups[0].value='Wrong';return result}
  return result;
 }});
 await ds.read();ds.setGroupPagingExpanded(A,true);ds.setGroupPagingExpanded(X,true);assert.equal(ds.total(),7);
 for(const bad of ['truncated','duplicate','invalid-count','missing-aggregate','mismatched-path']){
  mode=bad;await ds.read();assert.equal(ds.snapshot.settled,false);assert.equal(ds.snapshot.total,0);assert.equal(ds.snapshot.data.length,0);assert.equal(ds.snapshot.groupPage,undefined);assert.equal(ds.snapshot.recordTotal,undefined);assert.equal(ds.snapshot.revision,undefined);assert(ds.snapshot.error);assert.throws(()=>ds.aggregates());assert.throws(()=>ds.setGroupPagingExpanded(A,true),/settled/);mode='valid';await ds.read();assert.equal(ds.snapshot.recordTotal,5);assert.equal(ds.total(),7);
 }
 mode='late';const ready=new Promise(r=>entered=r),old=ds.read();await ready;assert.equal(ds.snapshot.groupPage,undefined);assert.equal(ds.snapshot.recordTotal,undefined);mode='valid';await ds.filter({field:'city',operator:'eq',value:'B'});assert.equal(ds.total(),1);assert.equal(ds.snapshot.recordTotal,1);resolveOld();await old;assert.deepEqual(names(ds),['B']);assert.throws(()=>ds.setGroupPagingExpanded(A,true),/Unknown/);assert.equal(ds.setGroupPagingExpanded([{field:'city',value:'B'}],true),true);assert.deepEqual(names(ds),['B','B/X']);assert.equal(ds.aggregates().amount.sum,40);
 await ds.setQuery({filter:null},{read:false});assert.equal(ds.snapshot.groupPage,undefined);assert.equal(ds.snapshot.recordTotal,undefined);await ds.read();assert.deepEqual(names(ds),['A','B']);ds.dispose();
 for(const config of [{groupPaging:true},{groupPaging:true,serverPaging:true},{groupPaging:true,serverPaging:false},{...flags,clientReadLimit:10000},{...flags,batch:true}]){
  assert.throws(()=>new DataSource({...config,read:async q=>queryLocal(rows,q)}));
 }
});

import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';
import {mkdir} from 'node:fs/promises';
test('Actual Chromium Grid bounded remote group paging through HTTP, nested expansion, exact pager and fail-closed refresh',async()=>{
 const {server,url}=await startServer();let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.XOM_TEST_CHROMIUM||await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
  for(const mobile of [false,true]){
   const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:860},isMobile:mobile,hasTouch:mobile}),requests=[],errors=[];
   p.on('request',r=>{if(r.url().includes('/api/server-operations'))requests.push(r.postDataJSON())});p.on('pageerror',e=>errors.push(e.message));
   const press=l=>mobile?l.tap():l.click(),grid=p.locator('#grid .xv-grid');
   const settled=()=>p.waitForFunction(()=>{const s=serverOpsDemo.ds.snapshot,r=[...document.querySelectorAll('#grid tbody tr[data-row-id]')];return s.settled&&r.length===s.data.length&&r.every((x,i)=>x.dataset.rowId===String(s.data[i]?.id))});
   await p.goto(url+'/demo/server-operations.html');await settled();
   for(const mode of ['logical-client','logical-server']){
    await press(p.locator('#'+mode));await settled();const count=requests.length;
    assert.equal(requests.at(-1).take,81);assert.equal(requests.at(-1).group.length,mode==='logical-server'?2:0);
    const state=()=>p.evaluate(()=>{const d=serverOpsDemo.ds;return {recordTotal:d.snapshot.recordTotal,total:d.total(),sum:d.aggregates().amount.sum,page:d.page(),logical:d.getGroupPage().length,data:d.snapshot.data.map(x=>x.id),expected:d.data().reduce((n,x)=>n+x.amount,0)}});
    let current=await state();assert.equal(current.recordTotal,60);assert.equal(current.total,4);assert.equal(current.sum,current.expected);assert.equal(current.data.length,0);
    await press(grid.locator('.xv-group-toggle').first());await settled();current=await state();assert(current.total>4);assert.equal(current.logical,5);
    await press(grid.locator('.xv-group-toggle').nth(1));await settled();current=await state();assert(current.data.length>0);assert.equal(current.recordTotal,60);assert.equal(current.sum,current.expected);assert.equal(requests.length,count);
    await press(grid.getByRole('button',{name:'Trang sau',exact:true}));await settled();assert.equal((await state()).page,2);assert.equal(requests.length,count);
    await press(grid.getByRole('button',{name:'Trang đầu',exact:true}));await settled();await press(grid.locator('.xv-group-toggle').first());await settled();assert.equal((await state()).total,4);assert.equal(requests.length,count);
    await p.evaluate(()=>serverOpsDemo.ds.filter({field:'customer',operator:'eq',value:'Trần Mai'}));await settled();current=await state();assert.equal(current.recordTotal,5);assert.equal(current.sum,await p.evaluate(()=>serverOpsDemo.ds.data().filter(x=>x.customer==='Trần Mai').reduce((n,x)=>n+x.amount,0)));assert.equal(requests.length,count+(mode==='logical-server'?1:0));
    await p.evaluate(()=>serverOpsDemo.ds.group([]));await settled();assert.equal(await p.evaluate(()=>serverOpsDemo.ds.snapshot.recordTotal),undefined);assert.equal(await p.evaluate(()=>serverOpsDemo.ds.total()),5);
    await p.evaluate(()=>{serverOpsDemo.mode('truncated');return serverOpsDemo.ds.read()});await p.waitForFunction(()=>!!serverOpsDemo.ds.snapshot.error);assert.equal(await p.evaluate(()=>serverOpsDemo.ds.snapshot.settled),false);assert.equal(await p.evaluate(()=>serverOpsDemo.ds.snapshot.groupPage),undefined);
   }
   await press(p.locator('#logical-server'));await settled();
   await mkdir('artifacts',{recursive:true});await p.screenshot({path:'artifacts/remote-group-paging-'+(mobile?'mobile':'desktop')+'.png'});
   assert.deepEqual(errors,[]);await p.close();
  }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
