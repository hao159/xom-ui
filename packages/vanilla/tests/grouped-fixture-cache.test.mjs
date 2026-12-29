import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {startServer} from '../demo/server.mjs';
import {orders} from '../demo/fixture.mjs';
import {queryLocal} from '../dist/index.js';

test('HTTP fixture grouped revision cache keeps exact bounded windows/aggregates, request count, LRU and mutation invalidation',async()=>{
 const {server,url,diagnostics}=await startServer();const rows=orders(100000),sum=[{field:'amount',aggregate:'sum'}];
 const query={offset:0,take:4,filter:{field:'id',operator:'lte',value:24},sort:[{field:'id',dir:'desc'}],group:[{field:'city',dir:'asc',aggregates:sum},{field:'status',dir:'asc',aggregates:sum}],aggregate:sum,includeFooters:true,expandedGroups:[],requestId:'fixture-1'};
 const post=async(path,body)=>{const r=await fetch(url+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});assert.equal(r.status,200);return r.json()};
 const oracle=q=>{const result=queryLocal(rows,q),entries=[];const pathKey=p=>JSON.stringify(p.map(x=>[x.field,x.value])),expanded=new Set(q.expandedGroups.map(pathKey));const visit=(groups,parent=[])=>{for(const g of groups){const path=[...parent,{field:g.field,value:g.value}],head={path,count:g.count,aggregates:g.aggregates??{}};entries.push({kind:'group',...head});if(!expanded.has(pathKey(path)))continue;if(g.hasSubgroups)visit(g.items,path);else for(const data of g.items)entries.push({kind:'record',path,data});if(q.includeFooters)entries.push({kind:'footer',...head})}};visit(result.groups);return JSON.parse(JSON.stringify({total:entries.length,recordTotal:result.total,aggregates:result.aggregates??{},rows:entries.slice(q.offset,q.offset+q.take)}))};
 let reads=0,seq=0;
 const check=async(q)=>{const request={...q,requestId:'fixture-'+(++seq)},r=await post('/api/orders/grouped',request);reads++;assert.equal(r.requestId,request.requestId);assert.equal(r.offset,q.offset);assert.equal(r.take,q.take);assert.deepEqual({total:r.total,recordTotal:r.recordTotal,aggregates:r.aggregates,rows:r.rows},oracle(q));assert.equal(diagnostics().groupReads,reads);return r};
 try{
  const initial=await check(query),root=initial.rows[0].path;assert.equal(diagnostics().groupComputations,1);assert.equal(diagnostics().groupCacheEntries,1);
  const expanded=await check({...query,expandedGroups:[root],revision:initial.revision});assert.equal(expanded.revision,initial.revision);const leaf=expanded.rows.find(x=>x.kind==='group'&&x.path.length===2).path;
  const leafPage=await check({...query,offset:2,take:5,expandedGroups:[root,leaf],revision:initial.revision});assert.equal(leafPage.revision,initial.revision);assert(leafPage.rows.some(x=>x.kind==='record'));assert.equal(diagnostics().groupComputations,1);
  await check({...query,offset:0,take:8,includeFooters:false,expandedGroups:[root,leaf]});assert.equal(diagnostics().groupComputations,1);
  await check({...query,filter:{field:'id',operator:'lte',value:18}});assert.equal(diagnostics().groupCacheEntries,2);assert.equal(diagnostics().groupComputations,2);
  await check({...query,filter:{field:'id',operator:'lte',value:12}});assert.equal(diagnostics().groupCacheEntries,2);assert.equal(diagnostics().groupComputations,3);
  await check(query);assert.equal(diagnostics().groupComputations,4);assert.equal(diagnostics().groupCacheEntries,2);
  const previous=rows[0],row={...previous,amount:previous.amount+123};const mutation=await post('/api/orders/mutate',{requestId:randomUUID(),kind:'update',row,previous});assert.equal(mutation.ok,true);rows[0]=row;assert.equal(diagnostics().groupCacheEntries,0);
  const after=await check({...query,revision:initial.revision});assert.notEqual(after.revision,initial.revision);assert.equal(after.aggregates.amount.sum,initial.aggregates.amount.sum+123);assert.equal(diagnostics().groupComputations,5);
  const tooManyGroups={...query,filter:{field:'id',operator:'lte',value:11001},group:[{field:'id',dir:'asc'}]};await check(tooManyGroups);await check(tooManyGroups);assert.equal(diagnostics().groupComputations,7);assert.equal(diagnostics().groupCacheEntries,1,'high-cardinality trees are not retained');
 }finally{await new Promise(r=>server.close(r))}
});
