import test from 'node:test';
import assert from 'node:assert/strict';
import {DataSource,RecordSchema} from '../dist/index.js';
import {createServer} from 'node:http';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';
import {mkdir} from 'node:fs/promises';
const fields={id:{from:'record_id',required:true},customer:{from:'profile.name',type:'string',required:true},category:{from:'category_code',type:'string',required:true},amount:{from:'total_amount',type:'number',required:true},stamp:{from:'ordered_at',type:'date',required:true}};
const schema={model:{id:'id',fields}};
const raw=[{record_id:0,profile:{name:'An',region:'Đông'},category_code:'A',total_amount:'125.50',ordered_at:'2028-02-29T10:30:45.789Z'},{record_id:'0',profile:{name:'Bình',region:'Tây'},category_code:'A',total_amount:'200.00',ordered_at:'2028-03-01T16:05:06.000Z'}];
const query={offset:0,take:2,sort:[{field:'customer',dir:'asc'}],filter:{logic:'and',filters:[{field:'customer',operator:'contains',value:'A',ignoreCase:true},{logic:'or',filters:[{field:'id',operator:'eq',value:0,strictType:true},{field:'stamp',operator:'gte',value:new Date('2028-01-01Z')}]}]},group:[{field:'category',dir:'asc',aggregates:[{field:'amount',aggregate:'sum'}]}],aggregate:[{field:'amount',aggregate:'sum'}]};
test('schema field from aliases preserve typed identity, own paths, untouched record fields and exact explicit wire DTO/query',async()=>{
 const r=new RecordSchema(schema),before=structuredClone(raw),model=r.load(raw[0]);assert.deepEqual(model,{profile:{region:'Đông'},id:0,customer:'An',category:'A',amount:125.5,stamp:new Date('2028-02-29T10:30:45.789Z')});assert.deepEqual(raw,before);
 assert.deepEqual(r.load({...raw[0],id:0,customer:'An'}),model);assert.throws(()=>r.load({...raw[0],id:'0'}),/Conflicting model and wire field/);assert.throws(()=>r.load({...raw[0],customer:'Other'}),/Conflicting/);
 assert.throws(()=>r.load({...raw[0],profile:[]}),/plain own object/);assert.throws(()=>r.createDraft({...raw[0]}),/Generated identity/);
 const dto=r.toWireRecord({customer:'Tên mới'});assert.deepEqual(dto,{profile:{name:'Tên mới'}});dto.profile.name='mutated';assert.equal(model.customer,'An');assert.deepEqual(r.toWireRecord({id:'0',customer:'Bình',amount:200}),{record_id:'0',profile:{name:'Bình'},total_amount:200});assert.deepEqual(r.toWireRecord({customer:'New',profile:{region:'Only input'}}),{profile:{region:'Only input',name:'New'}});assert.throws(()=>r.toWireRecord({customer:'New',profile:{name:'Old'}}),/Conflicting outbound/);assert.throws(()=>r.toWireRecord({record_id:0}),/canonical model/);
 const wire=r.toWireQuery(query);assert.deepEqual(wire,{offset:0,take:2,sort:[{field:'profile.name',dir:'asc'}],filter:{logic:'and',filters:[{field:'profile.name',operator:'contains',value:'A',ignoreCase:true},{logic:'or',filters:[{field:'record_id',operator:'eq',value:0,strictType:true},{field:'ordered_at',operator:'gte',value:new Date('2028-01-01Z')}]}]},group:[{field:'category_code',dir:'asc',aggregates:[{field:'total_amount',aggregate:'sum'}]}],aggregate:[{field:'total_amount',aggregate:'sum'}]});wire.filter.filters[1].filters[1].value.setUTCFullYear(1999);assert.equal(query.filter.filters[1].filters[1].value.getUTCFullYear(),2028);
 assert.throws(()=>r.toWireQuery({...query,sort:[{field:'record_id',dir:'asc'}]}),/canonical model field/);
 const ds=new DataSource({data:raw,schema,batch:true});assert.equal(ds.get(0).customer,'An');assert.equal(ds.get('0').customer,'Bình');await ds.update(0,{profile:{name:'An mới'}});assert.deepEqual(ds.get(0).profile,{region:'Đông'});assert.equal(ds.get(0).customer,'An mới');assert.equal(ds.get('0').customer,'Bình');assert.deepEqual(ds.getChanges()[0].patch,{customer:'An mới'});assert.throws(()=>ds.update(0,{record_id:'0'}),/Row identity cannot change/);await ds.cancelChanges();assert.equal(ds.get(0).customer,'An');assert.deepEqual(ds.toWireRecord({customer:'Patch'}),{profile:{name:'Patch'}});ds.dispose();
 const grouped={...query,filter:null};const response={data:raw,total:2,groups:[{field:'category_code',value:'A',count:2,hasSubgroups:false,items:raw,aggregates:{total_amount:{sum:'325.50'}}}],aggregates:{total_amount:{sum:'325.50'}}};
 const projected=r.response(response,grouped);assert.equal(projected.groups[0].field,'category');assert.deepEqual({...projected.aggregates.amount},{sum:325.5});assert.deepEqual({...projected.groups[0].aggregates.amount},{sum:325.5});assert.equal(projected.groups[0].items[0],projected.data[0]);assert.throws(()=>r.response({...response,aggregates:{total_amount:{sum:325.5},amount:{sum:325.5}}},grouped),/Conflicting aggregate/);assert.throws(()=>r.response({...response,groups:[{...response.groups[0],field:'unknown'}]},grouped),/Invalid schema group/);
 assert.deepEqual(raw,before)
});
test('alias configurations fail closed before data, no getters/prototype/cycles and exact own JSON paths only',()=>{
 const bad=[{id:{from:'__proto__.x'}},{id:{from:'constructor.x'}},{id:{from:'profile..id'}},{id:{from:'a.b.c.d.e.f.g.h.i'}},{id:{from:'meta.id'},other:{from:'meta.id'}},{id:{from:'meta'},other:{from:'meta.id'}},{id:{from:'other'},other:{}},{id:{from:'id.nested'}},{id:{from:5}}];
 for(const f of bad)assert.throws(()=>new RecordSchema({model:{id:'id',fields:f}}));
 let calls=0;const config={};Object.defineProperty(config,'from',{enumerable:true,get(){calls++;return 'row_id'}});assert.throws(()=>new RecordSchema({model:{id:'id',fields:{id:config}}}));assert.equal(calls,0);
 const r=new RecordSchema(schema),holder={...raw[0],profile:{region:'X'}};Object.defineProperty(holder.profile,'name',{enumerable:true,get(){calls++;return 'Getter'}});
 assert.throws(()=>r.load(holder),/own data/);assert.throws(()=>r.toWireRecord({customer:'New',profile:holder.profile}),/own data/);const unrelated={...raw[0],extra:{}};Object.defineProperty(unrelated.extra,'secret',{enumerable:true,get(){calls++;return 'Getter'}});assert.throws(()=>r.load(unrelated),/own data/);
 const unsafe={field:'customer',operator:'eq',value:'An'};Object.defineProperty(unsafe,'field',{enumerable:true,get(){calls++;return 'customer'}});assert.throws(()=>r.toWireQuery({...query,filter:unsafe}),/own data/);
 const cyclic={...raw[0]};cyclic.extra=cyclic;assert.throws(()=>r.load(cyclic),/Cyclic/);assert.throws(()=>r.toWireRecord({profile:JSON.parse('{"__proto__":{}}')}),/safe enumerable/);
 assert.equal(calls,0);
 const defaults={model:{id:'id',fields:{id:{from:'record_id'},label:{from:'server_label',type:'string',defaultValue:'Default',required:true}}}};const d=new RecordSchema(defaults);assert.deepEqual(d.create({id:1}),{id:1,label:'Default'});assert.deepEqual(d.toWireRecord({id:1}),{record_id:1});
});
/** Independent HTTP authority: only explicit wire names and the exact touched
 * profile.name field are accepted; full old record or metadata writes fail. */
async function authority(){
 let rows=structuredClone(raw),mode='normal';const reads=[],writes=[],errors=[],commits=new Map();
 const server=createServer(async(req,res)=>{
  res.setHeader('access-control-allow-origin','*');res.setHeader('access-control-allow-methods','POST,PATCH,OPTIONS');res.setHeader('access-control-allow-headers','content-type,idempotency-key');res.setHeader('content-type','application/json');if(req.method==='OPTIONS'){res.writeHead(204).end();return}
  try{
   let body='';for await(const chunk of req)body+=chunk;if(body.length>10000)throw Error('oversize');const q=JSON.parse(body);
   if(req.url==='/read'&&req.method==='POST'){
    reads.push(q);const allowed=new Set(['record_id','profile.name','category_code','total_amount','ordered_at']);
    const get=(r,f)=>{if(!allowed.has(f))throw Error('Unexpected field '+f);return f==='profile.name'?r.profile.name:r[f]};
    const match=(r,f)=>!f||('filters'in f?(f.logic==='and'?f.filters.every(c=>match(r,c)):f.filters.some(c=>match(r,c))):f.operator==='contains'?String(get(r,f.field)).toLowerCase().includes(String(f.value).toLowerCase()):f.operator==='eq'&&get(r,f.field)===f.value);
    let list=rows.filter(r=>match(r,q.filter));for(const d of [...q.sort].reverse())list=[...list].sort((a,b)=>String(get(a,d.field)).localeCompare(String(get(b,d.field)))*(d.dir==='asc'?1:-1));
    const summary=(arr,descriptors)=>{const out={};for(const d of descriptors??[]){if(d.field!=='total_amount'||d.aggregate!=='sum')throw Error('unexpected aggregate');out.total_amount={sum:arr.reduce((n,r)=>n+Number(r.total_amount),0)}}return out};
    const page=list.slice(q.offset,q.offset+q.take),result={data:page,total:list.length,aggregates:summary(list,q.aggregate)};
    if(q.group.length){if(q.group.length!==1||q.group[0].field!=='category_code')throw Error('unexpected group');result.groups=[{field:'category_code',value:'A',count:list.length,items:page,hasSubgroups:false,aggregates:summary(list,q.group[0].aggregates)}]}
    if(mode==='conflict-read')result.data=result.data.map(r=>({...r,id:'WRONG'}));
    res.end(JSON.stringify(result));return
   }
   if(req.url==='/update'&&req.method==='PATCH'){
    const key=req.headers['idempotency-key'];if(q.requestId!==key||q.kind!=='update'||typeof key!=='string')throw Error('Invalid receipt scope');
    writes.push({request:q,body,key});
    const idx=rows.findIndex(r=>r.record_id===q.id);if(idx<0)throw Error('Unknown typed identity');
    const receipt={requestId:key,id:q.id,status:'committed'};
    if(commits.has(key)){if(commits.get(key)!==body)throw Error('Retry body changed');res.end(JSON.stringify(receipt));return}
    const exact=Object.keys(q.row).length===1&&Object.keys(q.row.profile??{}).join(',')==='name'&&Object.keys(q.previous).length===1&&Object.keys(q.previous.profile??{}).join(',')==='name';
    if(!exact||q.previous.profile.name!==rows[idx].profile.name||typeof q.row.profile.name!=='string'||!q.row.profile.name)throw Error('Unrequested field write');
    rows[idx]={...rows[idx],profile:{...rows[idx].profile,name:q.row.profile.name}};commits.set(key,body);
    res.end(JSON.stringify(mode==='wrong-receipt'?{...receipt,id:typeof q.id==='number'?String(q.id):Number(q.id)}:receipt));return
   }throw Error('Unknown route')
  }catch(e){errors.push(e.message);res.writeHead(400).end(JSON.stringify({error:e.message}))}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));return{server,url:'http://127.0.0.1:'+server.address().port,reads,writes,errors,commits,mode:m=>mode=m,rows:()=>structuredClone(rows),reset(){rows=structuredClone(raw);reads.length=writes.length=errors.length=0;commits.clear();mode='normal'}};
}
test('actual desktop and mobile Grid alias filter/edit, exact loopback query/group/aggregate and verified typed mutation receipt', {timeout:120000},async()=>{
 const {server,url}=await startServer(),api=await authority();let b;try{
 b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});await mkdir('artifacts',{recursive:true});
 for(const mobile of [false,true]){
  api.reset();const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile,timezoneId:'UTC'}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/schema.html?alias=1');await p.waitForFunction(()=>window.aliasDemo?.ds.snapshot.settled&&aliasDemo.grid.items().length===2);
  assert.equal(await p.evaluate(()=>aliasDemo.ds.get(0).customer),'Trà sen');assert.equal(await p.evaluate(()=>aliasDemo.ds.get('0').customer),'Cà phê');await p.screenshot({path:'artifacts/a152-schema-alias-'+(mobile?'mobile':'desktop')+'.png'});
  await p.evaluate(async({endpoint,schema})=>{const x=await import('/dist/index.js');aliasDemo.grid.destroy();aliasDemo.ds.dispose();const host=document.createElement('main');host.style.cssText='width:100%;padding:8px;box-sizing:border-box';document.body.replaceChildren(host);let ds;
   ds=new x.DataSource({schema,pageSize:8,aggregate:[{field:'amount',aggregate:'sum'}],transport:{read:{url:endpoint+'/read',method:'POST',parameterMap:q=>ds.toWireQuery(q)},update:{url:endpoint+'/update',method:'PATCH',parameterMap:req=>({requestId:req.requestId,kind:req.kind,id:req.id,row:ds.toWireRecord({customer:req.row.customer}),previous:ds.toWireRecord({customer:req.previous.customer})})}}});
   const grid=x.createGrid(host,{dataSource:ds,columns:[{field:'customer',title:'Khách hàng',required:true,width:160},{field:'amount',title:'Số tiền',type:'number',width:125,editable:false,aggregates:['sum']}],height:360,filterable:{mode:'row'},editable:{mode:'popup'},adaptiveMode:'auto'});window.aliasAuthority={ds,grid}
  },{endpoint:api.url,schema});
  await p.waitForFunction(()=>aliasAuthority.ds.snapshot.settled&&aliasAuthority.grid.items().length===2);assert.equal(api.reads.length,1);assert.deepEqual(api.reads[0].aggregate,[{field:'total_amount',aggregate:'sum'}]);assert.equal(await p.evaluate(()=>aliasAuthority.ds.snapshot.aggregates.amount.sum),325.5);
  const row=p.getByRole('textbox',{name:'Lọc Khách hàng',exact:true});await row.fill('An');await row.press('Enter');await p.waitForFunction(()=>aliasAuthority.ds.snapshot.settled&&aliasAuthority.ds.total()===1&&aliasAuthority.grid.items().length===1);assert.equal(api.reads.at(-1).filter.filters[0].field,'profile.name');assert.equal(api.reads.at(-1).filter.filters[0].value,'An');assert.equal(await p.evaluate(()=>aliasAuthority.ds.query.filter.filters[0].field),'customer');
  const tap=l=>mobile?l.tap():l.click();await tap(p.getByRole('button',{name:'Sửa bản ghi',exact:true}).first());const dialog=p.locator('dialog[open]');await dialog.waitFor();await dialog.getByRole('textbox',{name:'Khách hàng',exact:true}).fill('An mới');await tap(dialog.getByRole('button',{name:'Lưu',exact:true}));await p.waitForFunction(()=>!aliasAuthority.grid.getEditingState().active&&aliasAuthority.ds.snapshot.settled&&aliasAuthority.ds.get(0)?.customer==='An mới');
  assert.equal(api.writes.length,1);assert.deepEqual(api.writes[0].request.row,{profile:{name:'An mới'}});assert.deepEqual(api.writes[0].request.previous,{profile:{name:'An'}});assert.equal(api.writes[0].request.id,0);assert.equal(api.rows()[0].profile.region,'Đông');assert.equal(api.rows()[1].profile.name,'Bình');assert.equal(await p.evaluate(()=>aliasAuthority.ds.getLastMutationReceipt().id),0);
  await p.evaluate(async()=>{await aliasAuthority.ds.queryData({group:{field:'category',dir:'asc',aggregates:[{field:'amount',aggregate:'sum'}]},aggregate:{field:'amount',aggregate:'sum'}})});await p.waitForFunction(()=>aliasAuthority.ds.snapshot.settled&&aliasAuthority.ds.snapshot.groups?.length===1);assert.equal(api.reads.at(-1).group[0].field,'category_code');assert.equal(api.reads.at(-1).group[0].aggregates[0].field,'total_amount');assert.deepEqual(await p.evaluate(()=>({field:aliasAuthority.ds.snapshot.groups[0].field,total:aliasAuthority.ds.snapshot.groups[0].aggregates.amount.sum})),{field:'category',total:325.5});
  await p.evaluate(async()=>{await aliasAuthority.ds.queryData({aggregate:{field:'amount',aggregate:'sum'}})});await p.waitForFunction(()=>aliasAuthority.ds.snapshot.settled&&aliasAuthority.ds.total()===2);api.mode('wrong-receipt');
  const uncertain=await p.evaluate(async()=>{try{await aliasAuthority.ds.update(0,{customer:'An cuối'});return false}catch{return aliasAuthority.ds.getMutationState().phase==='uncertain'}});assert(uncertain);const first=api.writes.at(-1);assert.equal(first.request.id,0);assert.equal(api.commits.size,2);api.mode('normal');await p.evaluate(()=>aliasAuthority.ds.retryMutation());await p.waitForFunction(()=>aliasAuthority.ds.snapshot.settled&&aliasAuthority.ds.get(0)?.customer==='An cuối');assert.equal(api.writes.at(-1).key,first.key);assert.equal(api.writes.at(-1).body,first.body);assert.equal(api.commits.size,2);assert.equal(api.rows()[0].profile.region,'Đông');assert.equal(api.rows()[1].profile.name,'Bình');
  api.mode('conflict-read');await p.evaluate(()=>aliasAuthority.ds.read());assert.equal(await p.evaluate(()=>aliasAuthority.ds.snapshot.settled),false);assert.match(await p.evaluate(()=>aliasAuthority.ds.snapshot.error?.message),/Conflicting model and wire field/);api.mode('normal');await p.evaluate(()=>aliasAuthority.ds.read());assert(await p.evaluate(()=>aliasAuthority.ds.snapshot.settled));assert.deepEqual(api.errors,[]);assert.deepEqual(errors,[]);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await p.close();
 }
 }finally{await b?.close();await new Promise(r=>server.close(r));await new Promise(r=>api.server.close(r))}
});
