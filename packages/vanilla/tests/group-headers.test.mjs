import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';
import {orders} from '../demo/fixture.mjs';
const rows=orders(60),descriptors=[{field:'id',aggregate:'count'},{field:'amount',aggregate:'sum'},{field:'amount',aggregate:'average'}];
const launch=async()=>chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
const format=n=>new Intl.NumberFormat('vi-VN').format(n)+' ₫';
const activate=(l,mobile)=>mobile?l.tap():l.click();
const setup=async(mobile,fn)=>{const {server,url}=await startServer();let browser;try{
 browser=await launch();const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile});
 const requests=[],errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url().endsWith('/api/orders'))requests.push(r.postDataJSON())});
 await p.goto(url+'/demo/group-totals.html?headers=1');await p.waitForFunction(()=>window.groupTotals?.ds.snapshot.settled);
 await fn(p,requests);assert.deepEqual(errors,[])
 }finally{await browser?.close();await new Promise(r=>server.close(r))}};
const pane=p=>p.getByRole('group',{name:'Vùng nhóm cột'});
async function group(p,label,mobile=false){const panel=pane(p);await activate(panel.getByText('Nhóm mới',{exact:true}),mobile);await activate(panel.getByRole('button',{name:label,exact:true}),mobile)}
async function oracle(p,expected=rows,{groupFields=['city','status'],columns=undefined}={}){
 // The source may settle before its next animation-frame render. Verify the
 // exact current topology, leaf order and authoritative metadata, not a
 // previous page that happens to have the same first group.
 const handle=await p.waitForFunction(({total,groupFields,columns})=>{
  const s=groupTotals.ds.snapshot;if(!s.settled||s.loading||s.error||s.total!==total||JSON.stringify(s.query.group.map(g=>g.field))!==JSON.stringify(groupFields))return false;
  const byKey=path=>JSON.stringify(path.map(({field,value})=>[field,typeof value,value])),collapsed=new Set((groupTotals.grid.getState().collapsedGroups??[]).map(byKey)),paths=new Set(),ids=[];
  for(const record of s.data){const path=[];let hidden=false;for(const {field} of s.query.group){path.push({field,value:record[field]});const k=byKey(path);paths.add(k);if(collapsed.has(k)){hidden=true;break}}if(!hidden)ids.push(String(record.id))}
  const headers=[...document.querySelectorAll('#grid tbody tr.xv-group-row')],records=groupTotals.grid.items().map(r=>r.dataset.rowId),fields=[...document.querySelectorAll('#grid thead th.xv-th[data-field]')].map(c=>c.dataset.field);
  if(columns&&JSON.stringify(fields)!==JSON.stringify(columns))return false;
  if(JSON.stringify(records)!==JSON.stringify(ids)||headers.length!==paths.size||headers.some(tr=>!paths.has(tr.dataset.groupPath)||tr.dataset.xvGroupHeader!=='verified'||tr.dataset.xvGroupAligned!=='true'||JSON.stringify([...tr.cells].map(c=>c.dataset.field))!==JSON.stringify(fields)))return false;
  const eq=(a,b)=>Math.abs(a-b)<=1.1;
  return {fields,rows:headers.map(tr=>({path:JSON.parse(tr.dataset.groupPath),count:+tr.dataset.xvGroupCount,first:tr.querySelector('.xv-group-header-label')?.textContent??'',toggle:tr.querySelector('button').getAttribute('aria-label'),expanded:tr.querySelector('button').getAttribute('aria-expanded'),amount:tr.querySelector('td[data-field=amount]')?.textContent??'',alignment:[...tr.cells].every(c=>{const th=[...document.querySelectorAll('#grid thead th.xv-th')].find(h=>h.dataset.field===c.dataset.field),a=c.getBoundingClientRect(),b=th.getBoundingClientRect();return eq(a.left,b.left)&&eq(a.width,b.width)})})),allContexts:groupTotals.state.headerContexts,records:s.data.length,ids,reads:groupTotals.state.calls,total:s.total}
 },{total:expected.length,groupFields,columns});
 const result=await handle.jsonValue();await handle.dispose();assert(result.rows.length);
 for(const row of result.rows){
  const matching=expected.filter(r=>row.path.every(([field,type,value])=>r[field]===value)),leaf=row.path.at(-1);
  assert.equal(row.count,matching.length);assert.equal(row.alignment,true);assert.match(row.toggle,new RegExp('\\('+matching.length+'\\)'));
  if(leaf[0]==='city')assert.equal(row.first,'Khu vực '+leaf[2]+' · '+matching.length+' đơn');
  else if(result.fields[0]==='id')assert.equal(row.first,'Số đơn: '+matching.length);
  else if(result.fields[0]==='amount')assert.equal(row.first,format(matching.reduce((sum,r)=>sum+r.amount,0)));
  else if(result.fields[0]==='status')assert.equal(row.first,String(leaf[2]));
  if(result.fields.includes('amount')&&result.fields[0]!=='amount')assert.equal(row.amount,format(matching.reduce((sum,r)=>sum+r.amount,0)));
  const matchingContexts=result.allContexts.filter(c=>JSON.stringify(c.path.map(g=>[g.field,typeof g.value,g.value]))===JSON.stringify(row.path));assert(matchingContexts.length);
  // Latest per-template context for this current group, values are independent
  // of the four loaded rows, even when the actual group spans many pages.
  const newest=matchingContexts.at(-1);assert.equal(newest.count,matching.length);assert.equal(newest.aggregates.amount.sum,matching.reduce((sum,r)=>sum+r.amount,0));assert.equal(newest.aggregates.id.count,matching.length);assert.equal(newest.depth,row.path.length-1);
 }
 assert.equal(result.records,Math.min(4,expected.length));return result
}
test('aligned group header templates: local whole-query nested totals, hidden grouped field precedence, real cells, pinned/reordered columns, keyboard and untouched export', {timeout:90000},async()=>setup(false,async(p,requests)=>{
 await group(p,'Tỉnh/TP');let result=await oracle(p,rows,{groupFields:['city']});assert(result.rows.some(r=>r.count>4));
 await group(p,'Trạng thái');result=await oracle(p);assert(result.rows.some(r=>r.path.length===2));assert.equal(result.reads,0);
 const groupRow=p.locator('#grid tbody tr.xv-group-row').first(),toggle=groupRow.locator('button.xv-group-toggle');await toggle.click();await p.waitForFunction(()=>document.querySelector('#grid .xv-group-toggle')?.getAttribute('aria-expanded')==='false'&&document.activeElement?.classList.contains('xv-group-toggle'));result=await oracle(p);assert(result.rows.every(r=>r.path.length===1));
 await p.locator('#grid tbody tr.xv-group-row').first().locator('button').press('Enter');await p.waitForFunction(()=>document.querySelectorAll('#grid tr.xv-group-row').length>1&&document.querySelector('#grid .xv-group-toggle')?.getAttribute('aria-expanded')==='true');await oracle(p);
 await p.evaluate(()=>groupTotals.grid.hideColumn('city'));await oracle(p,rows,{columns:['id','status','amount']});
 // Pinning a custom summary column changes the first visible leaf; the group
 // template still wins there even though the grouped column itself is hidden.
 await p.evaluate(()=>groupTotals.grid.pinColumn('amount','left'));result=await oracle(p,rows,{columns:['amount','id','status']});assert(result.rows.some(r=>r.path.length===2&&r.first.endsWith(' ₫')));
 await p.evaluate(()=>{const root=document.querySelector('#grid');root.style.width='480px';groupTotals.grid.resizeColumn('status',360)});await p.waitForFunction(()=>document.querySelector('#grid .xv-grid-scroll').scrollWidth>document.querySelector('#grid .xv-grid-scroll').clientWidth);
 await p.locator('#grid .xv-grid-scroll').evaluate(node=>node.scrollLeft=170);await p.waitForFunction(()=>document.querySelector('#grid th[data-field=amount]')?.getAttribute('data-xv-pin')==='left');
 result=await oracle(p,rows,{columns:['amount','id','status']});assert(await p.evaluate(()=>{const sc=document.querySelector('#grid .xv-grid-scroll'),cell=document.querySelector('#grid tr.xv-group-row td[data-field=amount]');return Math.abs(cell.getBoundingClientRect().left-sc.getBoundingClientRect().left-sc.clientLeft)<2}));
 await p.evaluate(()=>{groupTotals.grid.pinColumn('amount','right');document.querySelector('#grid .xv-grid-scroll').scrollLeft=0});await p.waitForFunction(()=>document.querySelector('#grid th[data-field=amount]')?.getAttribute('data-xv-pin')==='right');
 result=await oracle(p,rows,{columns:['id','status','amount']});assert(await p.evaluate(()=>{const sc=document.querySelector('#grid .xv-grid-scroll'),cell=document.querySelector('#grid tr.xv-group-row td[data-field=amount]');return Math.abs(cell.getBoundingClientRect().right-(sc.getBoundingClientRect().left+sc.clientLeft+sc.clientWidth))<2}));
 await p.evaluate(()=>{groupTotals.grid.pinColumn('amount',false);groupTotals.grid.reorderColumn('status',0);document.querySelector('#grid').style.width='';groupTotals.grid.resizeColumn('status',150);document.querySelector('#grid .xv-grid-scroll').scrollLeft=0});
 await oracle(p,rows,{columns:['status','id','amount']});
 await p.evaluate(()=>groupTotals.grid.showColumn('city'));await p.waitForFunction(()=>document.querySelector('#grid th[data-field=city]'));await p.evaluate(()=>groupTotals.grid.reorderColumn('id',0));await oracle(p);
 await p.evaluate(()=>groupTotals.grid.pager.page(2));await p.waitForFunction(()=>groupTotals.ds.query.offset===4);await oracle(p);
 assert.equal(await p.evaluate(async()=> (await groupTotals.grid.getExportData({scope:'page'})).rows.length),4);assert.equal(await p.evaluate(()=>groupTotals.grid.items().length),4);assert.equal(requests.length,0);
 await mkdir('artifacts',{recursive:true});await p.screenshot({path:'artifacts/a148-group-headers-desktop.png',fullPage:true})
}));
test('real HTTP groups and touch: one query per group/page/filter, no reads on collapse, missing authoritative aggregate fails closed', {timeout:90000},async()=>setup(true,async(p,requests)=>{
 await p.locator('#remote').tap();await p.waitForFunction(()=>groupTotals.ds.remote&&groupTotals.ds.snapshot.settled);assert.equal(requests.length,1);
 await group(p,'Tỉnh/TP',true);await oracle(p,rows,{groupFields:['city']});assert.equal(requests.length,2);assert.deepEqual(requests.at(-1).group,[{field:'city',dir:'desc',aggregates:descriptors}]);
 await group(p,'Trạng thái',true);let result=await oracle(p);assert(result.rows.some(r=>r.path.length===2));assert.equal(requests.length,3);
 await mkdir('artifacts',{recursive:true});await p.screenshot({path:'artifacts/a148-group-headers-touch-expanded.png',fullPage:true});
 const root=p.locator('#grid'),parent=root.locator('tbody tr.xv-group-row').first(),t=parent.locator('button');assert((await t.boundingBox()).height>=44);
 await t.tap();await p.waitForFunction(()=>document.querySelector('#grid .xv-group-toggle')?.getAttribute('aria-expanded')==='false');await oracle(p);assert.equal(requests.length,3);await mkdir('artifacts',{recursive:true});await p.screenshot({path:'artifacts/a148-group-headers-touch.png',fullPage:true});
 await root.locator('tbody tr.xv-group-row').first().locator('button').tap();await p.waitForFunction(()=>document.querySelector('#grid .xv-group-toggle')?.getAttribute('aria-expanded')==='true');await oracle(p);
 await p.evaluate(()=>groupTotals.grid.pager.page(2));await p.waitForFunction(()=>groupTotals.ds.query.offset===4&&groupTotals.ds.snapshot.settled);await oracle(p);assert.equal(requests.length,4);
 await p.evaluate(()=>groupTotals.grid.setColumnFilter('id',{field:'id',operator:'lte',value:20}));await p.waitForFunction(()=>groupTotals.ds.snapshot.settled&&groupTotals.ds.snapshot.total===20);await oracle(p,rows.filter(r=>r.id<=20));assert.equal(requests.length,5);
 await p.evaluate(()=>{groupTotals.state.fault='missing';return groupTotals.grid.refresh()});await p.waitForFunction(()=>!!groupTotals.ds.snapshot.error&&!document.querySelector('#grid tr[data-xv-group-header]'));assert.match(await p.evaluate(()=>groupTotals.ds.snapshot.error.message),/Missing requested server aggregate/);
 await p.evaluate(()=>groupTotals.grid.refresh());await p.waitForFunction(()=>groupTotals.ds.snapshot.settled&&!groupTotals.ds.snapshot.error);await oracle(p,rows.filter(r=>r.id<=20));assert.equal(requests.length,7);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
}));
test('group label templates use independent literal/Node snapshots, logical pages and virtual group metadata; unsupported combinations reject before mounting', {timeout:90000},async()=>setup(false,async(p)=>{
 await p.evaluate(async()=>{
  const x=await import('/dist/index.js'),fixture=[{id:1,bucket:'A',amount:10},{id:2,bucket:'A',amount:20},{id:3,bucket:'A',amount:30},{id:4,bucket:'B',amount:40}],spec=[{field:'bucket',dir:'asc',aggregates:[{field:'amount',aggregate:'sum'}]}],gridHost=id=>{const h=document.createElement('div');h.id=id;document.querySelector('main').append(h);return h};
  const ds=new x.DataSource({data:fixture,group:spec,pageSize:1}),errors=[],contexts=[];window.headerFixtures={ds,errors,contexts};
  const column=[{field:'bucket',width:150,groupHeaderTemplate:ctx=>{contexts.push(structuredClone(ctx));ctx.path[0].value='tampered';ctx.aggregates.amount.sum=999;const n=document.createElement('strong');n.className='custom-label';n.textContent='Group '+ctx.value+' / '+ctx.count;return n}},{field:'amount',width:180,groupHeaderColumnTemplate:ctx=>{const n=document.createElement('span');n.className='custom-summary';n.textContent=String(ctx.values.sum);return n}}];
  headerFixtures.grid=x.createGrid(gridHost('safe-group'),{dataSource:ds,columns:column,onError:e=>errors.push(e.message)});
  const bad=x.createGrid(gridHost('bad-group'),{dataSource:ds,columns:[{field:'bucket',groupHeaderTemplate:()=>{const n=document.createElement('script');n.textContent='window.badHeader=1';return n}},{field:'amount',groupHeaderColumnTemplate:'<img src="/external">'}],onError:e=>errors.push(e.message)});
  const reentrantDs=new x.DataSource({data:fixture,group:spec,pageSize:1});let armed=false;
  const reentrantGrid=x.createGrid(gridHost('reentrant-group'),{dataSource:reentrantDs,columns:[{field:'bucket',groupHeaderTemplate:ctx=>{if(armed&&ctx.value==='A'){armed=false;void reentrantDs.filter({field:'bucket',operator:'eq',value:'B'});return 'STALE'}return 'Current '+ctx.value+' / '+ctx.aggregates.amount.sum}},'amount']});
  headerFixtures.arm=()=>{armed=true;return reentrantDs.read()};headerFixtures.reentrantDs=reentrantDs;headerFixtures.reentrantGrid=reentrantGrid;

  const logicalDs=new x.DataSource({data:fixture,group:spec,pageSize:2,groupPaging:true});
  const logicalGrid=x.createGrid(gridHost('logical-group'),{dataSource:logicalDs,columns:column,pageable:true});
  const virtualDs=new x.DataSource({data:Array.from({length:10000},(_,i)=>({id:i,bucket:i<5000?'A':'B',amount:2})),group:spec,pageSize:4});
  const virtualGrid=x.createGrid(gridHost('virtual-group'),{dataSource:virtualDs,columns:[{field:'bucket',groupHeaderTemplate:ctx=>{const n=document.createElement('span');n.style.fontSize='80px';n.textContent='Group '+ctx.value+' '+ctx.count+' / '+ctx.aggregates.amount.sum;return n}},'amount'],virtual:{rowHeight:38},height:260});
  const stickyGrid=x.createGrid(gridHost('sticky-template'),{dataSource:{data:Array.from({length:50},(_,i)=>({id:i,bucket:i<40?'A':'B',amount:i})),group:spec,pageSize:50},columns:[{field:'bucket',groupHeaderTemplate:ctx=>'Sticky '+ctx.value+' / '+ctx.count},'amount'],groupable:{stickyHeaders:true},height:200});
  const footerSticky=x.createGrid(gridHost('sticky-footer-aligned'),{dataSource:{data:Array.from({length:50},(_,i)=>({id:i,bucket:i<40?'A':'B',amount:i})),group:spec,pageSize:50},columns:column,groupable:{footer:true,stickyFooters:true},height:200});

  const badOptions=[{columns:[{field:'bucket',groupHeaderTemplate:42}]},{columns:[{field:'bucket',groupHeaderColumnTemplate:'x'.repeat(2001)}]},{columns:column,virtual:true},{columns:column,dataLayoutMode:'stacked'},{columns:column,groupable:{stickyHeaders:true}}],rejected=[];
  for(const opts of badOptions){const h=gridHost('invalid'+rejected.length);try{x.createGrid(h,{dataSource:fixture,...opts});rejected.push(false)}catch{rejected.push(h.children.length===0)}h.remove()}
  let switchRejected=false;try{headerFixtures.grid.setDataLayoutMode('stacked')}catch{switchRejected=true}
  Object.assign(headerFixtures,{logicalDs,logicalGrid,virtualDs,virtualGrid,stickyGrid,footerSticky,bad,rejected,switchRejected});
 });
 await p.waitForFunction(()=>['safe-group','bad-group','logical-group','virtual-group','sticky-template','reentrant-group','sticky-footer-aligned'].every(id=>document.querySelector('#'+id+' tr[data-xv-group-header=verified]')));
 const data=await p.evaluate(()=>({summary:document.querySelector('#safe-group .custom-summary').textContent,text:document.querySelector('#safe-group .custom-label').textContent,actual:headerFixtures.ds.snapshot.groups[0].aggregates.amount.sum,bad:document.querySelector('#bad-group td[data-field=amount]').textContent,executed:window.badHeader??0,unsafe:document.querySelectorAll('#bad-group script,#bad-group img').length,error:headerFixtures.errors,rejected:headerFixtures.rejected,switchRejected:headerFixtures.switchRejected,logical:[...document.querySelectorAll('#logical-group .custom-summary')].map(n=>n.textContent),virtual:document.querySelector('#virtual-group .xv-group-toggle').textContent,virtualHeight:document.querySelector('#virtual-group .xv-group-row').getBoundingClientRect().height}));
 assert.equal(data.summary,'60');assert.equal(data.text,'Group A / 3');assert.equal(data.actual,60);assert.equal(data.bad,'<img src="/external">');assert.equal(data.executed,0);assert.equal(data.unsafe,0);assert(data.error.some(s=>s.includes('inert formatting')));assert.deepEqual(data.rejected,Array(5).fill(true));assert(data.switchRejected);assert.deepEqual(data.logical,['60','40']);assert.match(data.virtual,/5000 \/ 10000/);assert(data.virtualHeight<=39);
 await p.evaluate(()=>headerFixtures.arm());await p.waitForFunction(()=>headerFixtures.reentrantDs.snapshot.settled&&headerFixtures.reentrantDs.snapshot.total===1&&document.querySelector('#reentrant-group .xv-group-header-label')?.textContent==='Current B / 40');assert.equal(await p.locator('#reentrant-group').getByText('STALE',{exact:true}).count(),0);
 // Logical paging uses the existing authoritative entry; expansion changes
 // visible logical rows, the first group's metadata is still whole.
 await p.locator('#logical-group .xv-group-toggle').first().click();await p.waitForFunction(()=>document.querySelector('#logical-group .xv-group-toggle')?.getAttribute('aria-expanded')==='true');assert.equal(await p.locator('#logical-group .custom-summary').first().textContent(),'60');
 await p.locator('#sticky-template .xv-grid-scroll').evaluate(el=>el.scrollTop=130);await p.waitForFunction(()=>document.querySelector('#sticky-template tr[data-xv-group-sticky=header] .xv-group-toggle')?.textContent.includes('Sticky A / 40'));
 await p.locator('#sticky-template tr[data-xv-group-sticky=header] .xv-group-toggle').click();await p.waitForFunction(()=>[...document.querySelectorAll('#sticky-template .xv-group-toggle')].some(b=>b.textContent.includes('Sticky A / 40')&&b.getAttribute('aria-expanded')==='false'));
 await p.locator('#sticky-footer-aligned .xv-grid-scroll').evaluate(el=>el.scrollTop=130);await p.waitForFunction(()=>document.querySelector('#sticky-footer-aligned tr[data-xv-group-sticky=footer][data-xv-group-footer=verified]')?.querySelector('td[data-field=amount]')?.textContent.includes('780'));assert.equal(await p.locator('#sticky-footer-aligned .custom-summary').first().textContent(),'780');
 await p.evaluate(()=>{for(const k of ['grid','logicalGrid','virtualGrid','stickyGrid','footerSticky','bad','reentrantGrid'])headerFixtures[k].destroy();for(const k of ['ds','logicalDs','virtualDs','reentrantDs'])headerFixtures[k].dispose()});
}));
test('actual server logical paging and grouped virtual headers use bounded authoritative metadata, never an ordinary page subtotal or stale provider response', {timeout:90000},async()=>setup(false,async(p)=>{
 await p.evaluate(async()=>{
  const x=await import('/dist/index.js'),host=id=>{const h=document.createElement('div');h.id=id;document.querySelector('main').append(h);return h};
  const state={ordinary:[],reads:[],contexts:[],held:[],hold:false};window.HeaderRemote=state;
  const spec=[{field:'city',dir:'asc',aggregates:[{field:'amount',aggregate:'sum'}]},{field:'status',dir:'asc',aggregates:[{field:'amount',aggregate:'sum'}]}];
  const post=async(path,q,signal)=>{const r=await fetch(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(q),signal});if(!r.ok)throw Error('HTTP '+r.status);return r.json()};
  const ordinary=(q,s)=>{state.ordinary.push(structuredClone(q));return post('/api/orders',q,s)};
  const logical=(q,s)=>{state.reads.push({mode:'logical',q:structuredClone(q)});return post('/api/orders/grouped',q,s)};
  const grouped=async(q,s)=>{const call={mode:'virtual',q:structuredClone(q),aborted:false,returned:false},hold=state.hold;state.reads.push(call);const body=await post('/api/orders/grouped',q,s);if(hold)await new Promise(r=>state.held.push({release:r,call}));call.aborted=s.aborted;call.returned=true;return body};
  const header=ctx=>{state.contexts.push(structuredClone(ctx));return String(ctx.value)+' / '+ctx.count+' / '+ctx.aggregates.amount.sum};
  const columns=[{field:'city',width:210,groupHeaderTemplate:header},{field:'status',width:190,groupHeaderTemplate:header},{field:'amount',width:150,groupHeaderColumnTemplate:ctx=>String(ctx.values.sum)}];
  const filter={field:'id',operator:'lte',value:60};
  state.logicalDs=new x.DataSource({read:ordinary,groupPaging:true,groupedPageRead:logical,group:spec,filter,pageSize:2});
  state.logical=x.createGrid(host('header-logical-http'),{dataSource:state.logicalDs,columns,height:260});
  state.virtualDs=new x.DataSource({read:ordinary,group:spec,filter,pageSize:10});
  state.virtual=x.createGrid(host('header-virtual-http'),{dataSource:state.virtualDs,columns:columns.map(({groupHeaderColumnTemplate,...rest})=>rest),height:260,virtual:{groupedRead:grouped,pageSize:40,maxPages:3}});
 });
 const logical=p.locator('#header-logical-http'),virtual=p.locator('#header-virtual-http');
 const oracle=async(root,mode,expected)=>{
  await p.waitForFunction(({mode,expectedTotal})=>{const s=HeaderRemote[mode+'Ds'].snapshot,g=HeaderRemote[mode],n=document.querySelector('#header-'+mode+'-http tr[data-xv-group-header=verified]');return !!n&&(mode==='virtual'?g.virtualState().recordTotal===expectedTotal&&!g.virtualState().loading:s.settled&&s.recordTotal===expectedTotal)},{mode,expectedTotal:expected.length});
  const actual=await root.locator('tr[data-xv-group-header=verified]').evaluateAll((nodes,mode)=>nodes.map(n=>({path:JSON.parse(n.dataset.groupPath).map(part=>mode==='virtual'?[part[0],part[1]]:[part[0],part[2]]),count:+n.dataset.xvGroupCount,label:n.querySelector('.xv-group-header-label')?.textContent,sum:mode==='logical'?n.querySelector('td[data-field=amount]')?.textContent:null})),mode);
  assert(actual.length);for(const a of actual){const match=expected.filter(r=>a.path.every(([f,v])=>r[f]===v));assert.equal(a.count,match.length);const sum=match.reduce((n,r)=>n+r.amount,0);assert.equal(a.label,String(a.path.at(-1)[1])+' / '+match.length+' / '+sum);if(mode==='logical')assert.equal(a.sum,String(sum))}
 };
 await oracle(logical,'logical',rows);await oracle(virtual,'virtual',rows);
 const before=await p.evaluate(()=>HeaderRemote.reads.length);
 await logical.locator('.xv-group-toggle').first().click();await p.waitForFunction(()=>document.querySelector('#header-logical-http .xv-group-toggle')?.getAttribute('aria-expanded')==='true'&&HeaderRemote.logicalDs.snapshot.settled);await oracle(logical,'logical',rows);
 await virtual.locator('.xv-group-toggle').first().click();await p.waitForFunction(()=>document.querySelector('#header-virtual-http .xv-group-toggle')?.getAttribute('aria-expanded')==='true'&&!HeaderRemote.virtual.virtualState().loading);await oracle(virtual,'virtual',rows);
 const now=await p.evaluate(()=>({count:HeaderRemote.reads.length,ordinary:HeaderRemote.ordinary.length,reads:HeaderRemote.reads.map(r=>({mode:r.mode,take:r.q.take,includeFooters:r.q.includeFooters}))}));assert(now.count>before);assert.equal(now.ordinary,0);assert(now.reads.every(r=>r.mode==='logical'?r.take===2&&!r.includeFooters:r.take===40&&r.includeFooters));
 // Hold a real old grouped window response, then supersede the filter while
 // the callback ignores abort. Its aggregate must not repaint the new group.
 await p.evaluate(()=>{HeaderRemote.hold=true;void HeaderRemote.virtualDs.setQuery({filter:{field:'id',operator:'lte',value:40}},{read:false})});await p.waitForFunction(()=>HeaderRemote.held.length>0);
 await p.evaluate(()=>{HeaderRemote.hold=false;void HeaderRemote.virtualDs.setQuery({filter:{field:'id',operator:'lte',value:20}},{read:false});for(const h of HeaderRemote.held)h.release()});
 await p.waitForFunction(()=>HeaderRemote.held.every(h=>h.call.returned&&h.call.aborted)&&HeaderRemote.virtual.virtualState().recordTotal===20&&!HeaderRemote.virtual.virtualState().loading);
 await oracle(virtual,'virtual',rows.filter(r=>r.id<=20));
 await p.evaluate(()=>{HeaderRemote.logical.destroy();HeaderRemote.virtual.destroy();HeaderRemote.logicalDs.dispose();HeaderRemote.virtualDs.dispose()});
}));
