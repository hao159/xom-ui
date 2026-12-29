import test from 'node:test';
import assert from 'node:assert/strict';
import {DataSource} from '../dist/index.js';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';

const amountSort=[{field:'amount',dir:'asc'}],dateSort=[{field:'date',dir:'asc'}];
const rawOrders=()=>[
 {id:'01',amount:'VND 2.9',date:'31/12/2024',group:'A'},
 {id:'02',amount:'VND 2.10',date:'01/01/2025',group:'B'},
 {id:'03',amount:'VND 10.00',date:'30/12/2024',group:'A'},
 {id:'04',amount:'VND 2.1',date:'31/12/2024',group:'B'}
];
const schema=counter=>({model:{id:'id',fields:{id:{type:'number',required:true},amount:{type:'number',required:true,parse:v=>{counter.amount++;return typeof v==='string'?v.replace(/^VND /,''):v}},date:{type:'date',required:true,parse:v=>{counter.date++;if(typeof v!=='string'||!v.includes('/'))return v;const [d,m,y]=v.split('/');return y+'-'+m+'-'+d}},group:{type:'string'}}}});

test('schema-aware inPlaceSort preserves raw references and typed array order without parser reruns or detached CRUD writeback',async()=>{
 const original=rawOrders(),refs=[...original],rawSnapshot=structuredClone(original),counter={amount:0,date:0},ds=new DataSource({data:original,schema:schema(counter),inPlaceSort:true,pageSize:2,sort:amountSort,aggregate:[{field:'amount',aggregate:'sum'}]});
 assert.deepEqual(original,[refs[1],refs[3],refs[0],refs[2]]);assert.equal(original[0],refs[1]);assert.equal(original[1],refs[3]);assert.deepEqual(counter,{amount:4,date:4});assert.deepEqual(ds.rows.map(r=>r.id),[2,4,1,3]);assert.equal(ds.rows[0].amount,2.1);assert(ds.rows[0].date instanceof Date);
 await ds.filter({field:'group',operator:'eq',value:'A'});await ds.sort(dateSort);assert.deepEqual(original,[refs[2],refs[3],refs[0],refs[1]]);assert.deepEqual(ds.snapshot.data.map(r=>r.id),[3,1]);assert.equal(ds.total(),2);assert.equal(ds.aggregates().amount.sum,12.9);
 await ds.pageSize(1);await ds.page(2);assert.equal(ds.snapshot.data[0].id,1);assert.deepEqual(original,[refs[2],refs[3],refs[0],refs[1]]);
 await ds.setQuery({sort:amountSort},{read:false});assert.deepEqual(original,[refs[2],refs[3],refs[0],refs[1]]);const independent=await ds.readQuery({...ds.query,filter:null,offset:0,take:10});assert.deepEqual(independent.data.map(r=>r.id),[4,2,1,3]);assert.deepEqual(original,[refs[2],refs[3],refs[0],refs[1]]);await ds.read();assert.deepEqual(original,[refs[3],refs[1],refs[0],refs[2]]);
 await ds.group([{field:'group',dir:'asc'}]);assert.deepEqual(original,[refs[0],refs[2],refs[3],refs[1]]);await ds.group([]);await ds.filter(null);assert.deepEqual(original,[refs[3],refs[1],refs[0],refs[2]]);assert.deepEqual(counter,{amount:4,date:4});
 // Grid/local CRUD mutates only native records, not the original array or its raw fields.
 await ds.update(1,{amount:'VND 1.00'});assert.equal(ds.get(1).amount,1);assert.equal(refs[0].amount,'VND 2.9');await ds.sort(amountSort);assert.equal(ds.rows[0].id,1);assert.deepEqual(original,[refs[3],refs[1],refs[0],refs[2]]);assert.equal(counter.amount,5);assert.equal(counter.date,4);for(let i=0;i<refs.length;i++)assert.deepEqual(refs[i],rawSnapshot[i]);
 // Reordering existing caller references is safe; membership changes fail closed before committed query changes.
 original.reverse();await ds.sort([{field:'amount',dir:'desc'}]);assert.deepEqual(original,[refs[2],refs[0],refs[1],refs[3]]);const state=ds.snapshot;
 const foreign={...refs[0],id:'05'};original.push(foreign);const targetBefore=[...original];await assert.rejects(ds.sort(dateSort),/membership changed/);assert.deepEqual(original,targetBefore);assert.deepEqual(ds.snapshot,state);assert.equal(counter.amount,5);original.pop();
 // Same length replacement of an object is also rejected, not guessed.
 original[0]=foreign;await assert.rejects(ds.sort(dateSort),/membership changed/);assert.equal(original[0],foreign);assert.deepEqual(ds.snapshot,state);original[0]=refs[2];
 // Non-writable slots reject without changing model state or target order.
 Object.defineProperty(original,'1',{writable:false});await assert.rejects(ds.sort(dateSort),/mutable/);assert.deepEqual(ds.snapshot,state);Object.defineProperty(original,'1',{writable:true});
 // Rebind explicitly: raw schema fields normalize once, target references preserved, old target untouched.
 const replacement=rawOrders().slice(0,2),r0=replacement[0],r1=replacement[1];const oldOrder=[...original];await ds.replace(replacement);assert.equal(replacement[0],r0);assert.equal(replacement[1],r1);assert.deepEqual(original,oldOrder);assert.equal(counter.amount,7);assert.equal(counter.date,6);await ds.sort(amountSort);assert.equal(replacement[0],r1);assert.equal(replacement[1],r0);assert.equal(counter.amount,7);
 const bad=[{...r0,date:'30/02/2025'},r1],before=ds.snapshot;assert.throws(()=>ds.replace(bad),/Field date/);assert.equal(bad[1],r1);assert.deepEqual(ds.snapshot,before);ds.dispose();
});

test('schema sort projection validates mutable membership, duplicate occurrences, bindings and deferred failure',async()=>{
 const a={id:1,amount:3},b={id:2,amount:1},refs=[a,b,a];const ds=new DataSource({data:refs,schema:{},inPlaceSort:true});await ds.sort(amountSort);assert.equal(refs[0],b);assert.equal(refs[1],a);assert.equal(refs[2],a);assert.deepEqual(ds.rows.map(r=>r.amount),[1,3,3]);
 refs[0]=a;await ds.setQuery({sort:[{field:'amount',dir:'desc'}]},{read:false});await assert.rejects(ds.read(),/membership changed/);assert.equal(ds.snapshot.settled,false);assert.equal(ds.snapshot.total,0);assert.deepEqual(refs,[a,a,a]);refs[0]=b;await ds.read();assert.deepEqual(refs,[a,a,b]);assert.equal(ds.snapshot.settled,true);ds.dispose();
 // Reject accessor slots before invoking them, both initial binding and replacement.
 let accessorCalls=0;const accessor=[];Object.defineProperty(accessor,'0',{configurable:true,get(){accessorCalls++;return {id:2,amount:1}}});assert.throws(()=>new DataSource({data:accessor,inPlaceSort:true,schema:{}}),/mutable/);const safeSource=new DataSource({data:[{id:1,amount:3}],inPlaceSort:true,schema:{}}),safeBefore=safeSource.snapshot;assert.throws(()=>safeSource.replace(accessor),/mutable/);assert.equal(accessorCalls,0);assert.deepEqual(safeSource.snapshot,safeBefore);safeSource.dispose();
 const raw=rawOrders(),counter={amount:0,date:0};Object.freeze(raw);assert.throws(()=>new DataSource({data:raw,schema:schema(counter),inPlaceSort:true}),/mutable/);assert.equal(counter.amount,0);assert.equal(counter.date,0);
 let mutated=false;const changed=[{id:1,amount:'3'},{id:2,amount:'1'}];assert.throws(()=>new DataSource({data:changed,inPlaceSort:true,schema:{model:{id:'id',fields:{amount:{type:'number',parse(v){if(!mutated){mutated=true;changed.reverse()}return v}}}}}}),/array changed during schema binding/);
 // A caller getter may perform an independent explicit mutation during a raw clone.
 // The older outer sort must not overwrite that source revision or any caller slots.
 let triggered=false,plain,arm=false;const getterRow={id:1,get amount(){if(arm&&!triggered){triggered=true;void plain.add({id:3,amount:9})}return 3}},otherRow={id:2,amount:1},target=[getterRow,otherRow];plain=new DataSource({data:target,inPlaceSort:true});arm=true;await assert.rejects(plain.sort(amountSort),/DataSource changed during inPlaceSort/);assert.equal(target[0],getterRow);assert.equal(target[1],otherRow);assert.equal(plain.get(3).amount,9);assert.deepEqual(plain.query.sort,[]);plain.dispose();
 // Explicit caller changes to raw fields do not reparse or rewrite the source without replace().
 const values=[{id:1,amount:'3'},{id:2,amount:'1'}],c={n:0},source=new DataSource({data:values,inPlaceSort:true,schema:{model:{id:'id',fields:{amount:{type:'number',parse:v=>{c.n++;return v}}}}}});values[0].amount='0';await source.sort(amountSort);assert.deepEqual(values.map(r=>r.id),[2,1]);assert.equal(source.get(1).amount,3);assert.equal(c.n,2);await source.replace(values);assert.deepEqual(values.map(r=>r.id),[1,2]);assert.equal(source.get(1).amount,0);assert.equal(c.n,4);source.dispose()
});

test('real Grid schema-aware original-array sort uses typed decimal/date values on desktop and touch',{timeout:120000},async()=>{
 const {server,url}=await startServer();let browser;try{
  browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
  for(const mobile of [false,true]){
   const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:850},isMobile:mobile,hasTouch:mobile});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/schema.html');
   await p.evaluate(async({records,mobile})=>{
    const {DataSource,Grid}=await import('/dist/index.js'),host=document.createElement('main');host.id='schema-sort';document.body.replaceChildren(host);const raw=records,refs=[...raw],counter={amount:0,date:0};
    const ds=new DataSource({data:raw,inPlaceSort:true,pageSize:2,aggregate:[{field:'amount',aggregate:'sum'}],schema:{model:{id:'id',fields:{id:{type:'number'},amount:{type:'number',parse:v=>{counter.amount++;return String(v).replace(/^VND /,'')}},date:{type:'date',parse:v=>{counter.date++;const [d,m,y]=String(v).split('/');return y+'-'+m+'-'+d}}}}}});
    const grid=new Grid(host,{dataSource:ds,columns:[{field:'id',width:72},{field:'amount',title:'Số tiền',type:'number',width:126},{field:'date',title:'Ngày đặt',type:'date',width:150}],height:320,filterable:true});window.typedSort={raw,refs,ds,grid,counter,proof:()=>({order:raw.map(r=>refs.indexOf(r)),ids:grid.items().map(tr=>grid.dataItem(tr).id),rawValues:raw.map(r=>r.amount),typed:ds.rows.map(r=>r.amount),counter:{...counter},total:ds.total(),aggregate:ds.aggregates().amount.sum})}
   },{records:rawOrders(),mobile});
   const amount=p.getByRole('button',{name:'Số tiền',exact:true});await amount.waitFor();if(mobile)await amount.tap();else await amount.click();await p.waitForFunction(()=>JSON.stringify(typedSort.proof().order)==='[1,3,0,2]'&&JSON.stringify(typedSort.proof().ids)==='[2,4]');
   let v=await p.evaluate(()=>typedSort.proof());assert.deepEqual(v.rawValues,['VND 2.10','VND 2.1','VND 2.9','VND 10.00']);assert.deepEqual(v.typed,[2.1,2.1,2.9,10]);assert.equal(v.total,4);assert.equal(v.aggregate,17.1);assert.deepEqual(v.counter,{amount:4,date:4});
   const next=p.getByRole('button',{name:'Trang sau',exact:true});if(mobile)await next.tap();else await next.click();await p.waitForFunction(()=>JSON.stringify(typedSort.proof().ids)==='[1,3]');assert.deepEqual((await p.evaluate(()=>typedSort.proof())).order,[1,3,0,2]);
   const date=p.getByRole('button',{name:'Ngày đặt',exact:true});if(mobile)await date.tap();else await date.click();await p.waitForFunction(()=>JSON.stringify(typedSort.proof().order)==='[2,3,0,1]'&&JSON.stringify(typedSort.proof().ids)==='[3,4]');v=await p.evaluate(()=>typedSort.proof());assert.deepEqual(v.counter,{amount:4,date:4});
   await p.evaluate(()=>typedSort.ds.filter({field:'id',operator:'eq',value:1}));await p.waitForFunction(()=>JSON.stringify(typedSort.proof().ids)==='[1]');v=await p.evaluate(()=>typedSort.proof());assert.deepEqual(v.order,[2,3,0,1]);assert.equal(v.total,1);assert.equal(v.aggregate,2.9);await p.evaluate(()=>{typedSort.grid.destroy();typedSort.ds.dispose()});assert.deepEqual(errors,[]);await p.close();
  }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
