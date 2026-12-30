import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {mkdir} from 'node:fs/promises';
import {startServer} from '../demo/server.mjs';
import {orders} from '../demo/fixture.mjs';
const wait=(p,fields)=>p.waitForFunction(fields=>groupTotals.ds.snapshot.settled&&!groupTotals.ds.snapshot.loading&&groupTotals.ds.query.group.map(g=>g.field).join(',')===fields.join(','),fields);
const descriptors=[{field:'id',aggregate:'count'},{field:'amount',aggregate:'sum'},{field:'amount',aggregate:'average'}];
const fixture=orders(60);
const checkTotals=async (p,expected=fixture)=>{
 // A settled DataSource may still be painting the *previous* group shape.
 // A top-level footer with the same key/total can survive this brief interval
 // even after adding a second group. Derive the complete expected rendered
 // topology from the committed record page, query and public collapse state.
 // Wait only for exact topology, then assert the independent fixture totals.
 const handle=await p.waitForFunction(total=>{
   const snap=groupTotals.ds.snapshot;if(!snap.settled||snap.total!==total||!snap.data.length||!snap.query.group.length)return false;
   const key=path=>JSON.stringify(path);
   const groupKey=path=>key(path.map(({field,value})=>[field,typeof value,value]));
   const collapsed=new Set((groupTotals.grid.getState().collapsedGroups??[]).map(groupKey));
   const expectedPaths=new Set(),expectedRecordIds=[];
   for(const record of snap.data){
     const path=[];let hidden=false;
     for(const {field} of snap.query.group){
       path.push({field,value:record[field]});const k=groupKey(path);
       expectedPaths.add(k);
       if(collapsed.has(k)){hidden=true;break}
     }
     if(!hidden)expectedRecordIds.push(String(record.id));
   }
   // All checkTotals calls after collapse use showFooter:true; showFooter:false
   // is separately asserted after the actual collapse in the second test.
   const footers=[...document.querySelectorAll('#grid tbody tr[data-xv-group-footer="verified"]')],actualPaths=footers.map(row=>row.dataset.groupPath);
   const items=groupTotals.grid.items(),actualRecordIds=items.map(row=>row.dataset.rowId);
   if(actualPaths.length!==expectedPaths.size||new Set(actualPaths).size!==expectedPaths.size||!actualPaths.every(k=>expectedPaths.has(k))||key(actualRecordIds)!==key(expectedRecordIds))return false;
   if(footers.some(row=>!row.querySelector('.sum-block')))return false;
   return {rows:footers.map(tr=>({path:JSON.parse(tr.dataset.groupPath),count:+tr.dataset.xvGroupCount,amount:+tr.querySelector('.sum-block').dataset.sum,collapsed:tr.querySelector('.sum-block').dataset.collapsed==='true',countText:tr.querySelector('td[data-field=id]').textContent,visible:tr.querySelector('td[data-field=amount]').textContent,fieldCount:tr.cells.length})),expectedPaths:[...expectedPaths],total:snap.total,records:snap.data.length,items:items.length,global:snap.aggregates.amount.sum}
 },expected.length);
 const result=await handle.jsonValue();await handle.dispose();
 assert.deepEqual(result.rows.map(row=>JSON.stringify(row.path)).sort(),result.expectedPaths.sort());
 assert(result.rows.length>0);
 for(const row of result.rows){const matching=expected.filter(r=>row.path.every(([field,type,value])=>r[field]===value));assert.equal(row.count,matching.length);assert.equal(row.amount,matching.reduce((n,r)=>n+r.amount,0));assert.match(row.countText,/Cộng nhóm/);assert.equal(row.fieldCount,4);assert.match(row.visible,/Tổng tiền/)}
 assert.equal(result.total,expected.length);assert.equal(result.global,expected.reduce((n,r)=>n+r.amount,0));assert(result.items<=result.records);
 return result;
};
async function open(p,url,remote=false){await p.goto(url+'/demo/group-totals.html');await wait(p,[]);if(remote){await p.locator('#remote').tap();await p.waitForFunction(()=>groupTotals.ds.remote&&groupTotals.ds.snapshot.settled)}}
const groupPanel=p=>p.getByRole('group',{name:'Vùng nhóm cột'});
async function choose(p,name,touch=false){const panel=groupPanel(p);const add=panel.getByText('Nhóm mới',{exact:true});if(touch)await add.tap();else await add.click();const option=panel.getByRole('button',{name,exact:true});if(touch)await option.tap();else await option.click()}
async function setup(t,fn){const {server,url}=await startServer();let b;try{b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});await fn(b,url)}finally{await b?.close();await new Promise(r=>server.close(r))}}
test('native local group footer: full filtered totals across pages, nested grouping direction, collapse, template and untouched exports', {timeout:60000},async t=>setup(t,async(b,url)=>{
 const p=await b.newPage({viewport:{width:1280,height:880}});const errors=[];p.on('pageerror',e=>errors.push(e.message));await open(p,url);const panel=groupPanel(p);
 assert.equal(await panel.getByText('Kéo cột hoặc chọn nhóm mới',{exact:true}).count(),1);assert.equal(await panel.getByText('Gom nhóm',{exact:true}).count(),1);
 await panel.getByText('Nhóm mới',{exact:true}).click();assert.equal(await panel.getByRole('button',{name:'Số tiền',exact:true}).count(),0);assert.equal(await panel.getByRole('button',{name:'Mã',exact:true}).count(),0);await panel.getByText('Nhóm mới',{exact:true}).click();
 await p.locator('thead .xv-column-label[data-sort-field="city"]').dragTo(panel);await wait(p,['city']);assert.deepEqual(await p.evaluate(()=>groupTotals.ds.query.group),[{field:'city',dir:'desc',aggregates:descriptors}]);
 let totals=await checkTotals(p);assert.equal(totals.records,4);assert(totals.rows.some(row=>row.count>4));assert.equal(totals.items,4);
 await choose(p,'Trạng thái');await wait(p,['city','status']);let query=await p.evaluate(()=>groupTotals.ds.query.group);assert.deepEqual(query,[{field:'city',dir:'desc',aggregates:descriptors},{field:'status',dir:'asc',aggregates:descriptors}]);totals=await checkTotals(p);assert(totals.rows.some(row=>row.path.length===2));assert(totals.rows.some(row=>row.path.length===1));
 // Page includes only four records. No aggregate row leaks into source/CSV.
 assert.equal(await p.evaluate(async()=> (await groupTotals.grid.getExportData({scope:'page'})).rows.length),4);assert.equal(await p.evaluate(async()=> (await groupTotals.grid.exportCsv()).split('\r\n').length),5);
 await p.evaluate(()=>groupTotals.grid.pager.page(2));await p.waitForFunction(()=>groupTotals.ds.snapshot.settled&&groupTotals.ds.query.offset===4);await checkTotals(p);
 const parent=p.locator('#grid tbody .xv-group-row').first(),toggle=parent.locator('button.xv-group-toggle'),path=await parent.getAttribute('data-group-path');await toggle.click();await p.waitForFunction(path=>[...document.querySelectorAll('.xv-group-row')].some(r=>r.dataset.groupPath===path&&r.querySelector('button').getAttribute('aria-expanded')==='false'),path);
 totals=await checkTotals(p);assert(totals.rows.some(r=>JSON.stringify(r.path)===path&&r.collapsed));assert(!totals.rows.some(r=>r.path.length>JSON.parse(path).length&&r.path[0][2]===JSON.parse(path)[0][2]));
 await p.locator('#grid tr.xv-group-row').filter({has: p.locator('button[aria-expanded=false]')}).first().locator('button').press('Enter');await p.waitForFunction(()=>document.querySelector('.xv-group-row button').getAttribute('aria-expanded')==='true');await checkTotals(p);
 // Sort and chip reorder preserve aggregate descriptors; a veto leaves both unchanged.
 await panel.getByRole('button',{name:'Đổi thứ tự nhóm Tỉnh/TP (giảm)',exact:true}).click();await p.waitForFunction(()=>groupTotals.ds.query.group[0].dir==='asc');query=await p.evaluate(()=>groupTotals.ds.query.group);assert.deepEqual(query[0].aggregates,descriptors);await p.evaluate(()=>groupTotals.state.veto=true);await panel.getByRole('button',{name:'Bỏ nhóm Trạng thái',exact:true}).click();assert.deepEqual(await p.evaluate(()=>groupTotals.ds.query.group),query);await p.evaluate(()=>groupTotals.state.veto=false);
 await panel.getByRole('button',{name:'Đưa nhóm Trạng thái lên trước',exact:true}).click();await wait(p,['status','city']);assert.deepEqual((await p.evaluate(()=>groupTotals.ds.query.group)).map(g=>g.aggregates),[descriptors,descriptors]);await checkTotals(p);
 await p.evaluate(()=>groupTotals.grid.setColumnFilter('id',{field:'id',operator:'lte',value:20}));await p.waitForFunction(()=>groupTotals.ds.snapshot.settled&&groupTotals.ds.snapshot.total===20);await checkTotals(p,fixture.filter(r=>r.id<=20));await p.evaluate(()=>groupTotals.grid.setColumnFilter('id',null));await p.waitForFunction(()=>groupTotals.ds.snapshot.settled&&groupTotals.ds.snapshot.total===60);await checkTotals(p);await mkdir('artifacts',{recursive:true});await p.screenshot({path:'artifacts/alpha132-group-totals-desktop.png',fullPage:true});
 assert.deepEqual(errors,[]);await p.close()
}));
test('actual HTTP page and touch: one request per group with full nested descriptors, verified subtotals and missing aggregate fails closed', {timeout:60000},async t=>setup(t,async(b,url)=>{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const errors=[],requests=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url().endsWith('/api/orders'))requests.push(JSON.parse(r.postData()))});await open(p,url,true);let base=requests.length;
 await choose(p,'Tỉnh/TP',true);await wait(p,['city']);assert.equal(requests.length,base+1);assert.deepEqual(requests.at(-1).group,[{field:'city',dir:'desc',aggregates:descriptors}]);let totals=await checkTotals(p);assert(totals.rows.some(r=>r.count>4));base=requests.length;
 await choose(p,'Trạng thái',true);await wait(p,['city','status']);assert.equal(requests.length,base+1);assert.deepEqual(requests.at(-1).group,[{field:'city',dir:'desc',aggregates:descriptors},{field:'status',dir:'asc',aggregates:descriptors}]);totals=await checkTotals(p);assert(totals.rows.some(r=>r.path.length===2));
 const parent=p.locator('.xv-group-row').first();base=requests.length;await parent.locator('button').tap();await p.waitForFunction(()=>document.querySelector('.xv-group-row button').getAttribute('aria-expanded')==='false');assert.equal(requests.length,base);totals=await checkTotals(p);assert(totals.rows.some(r=>r.collapsed&&r.path.length===1));assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 // Keep full-group footer and actual touch UI evidence. Re-open and page: a
 // server request validates totals instead of deriving from four records.
 await mkdir('artifacts',{recursive:true});await p.screenshot({path:'artifacts/alpha132-group-totals-mobile.png',fullPage:true});await p.locator('.xv-group-row button').first().tap();await p.evaluate(()=>groupTotals.grid.pager.page(2));await p.waitForFunction(()=>groupTotals.ds.snapshot.settled&&groupTotals.ds.query.offset===4);assert.equal(requests.length,base+1);await checkTotals(p);
 await p.evaluate(()=>{groupTotals.state.fault='missing';return groupTotals.grid.refresh()});await p.waitForFunction(()=>!!groupTotals.ds.snapshot.error);assert.match(await p.evaluate(()=>groupTotals.ds.snapshot.error.message),/Missing requested server aggregate/);await p.waitForFunction(()=>!document.querySelector('tr[data-xv-group-footer="verified"]'));assert.equal(await p.locator('tr[data-xv-group-footer="verified"]').count(),0);
 await p.evaluate(()=>groupTotals.grid.refresh());await p.waitForFunction(()=>groupTotals.ds.snapshot.settled&&!groupTotals.ds.snapshot.error);await checkTotals(p);
 // showFooter:false removes only the collapsed group's footer, not totals or
 // existing DataSource records. UI remount remains conventional.
 await p.locator('#hideFooter').tap();await p.waitForFunction(()=>groupTotals.ds.remote&&groupTotals.ds.snapshot.settled&&!groupTotals.ds.query.group.length);await choose(p,'Tỉnh/TP',true);await wait(p,['city']);await checkTotals(p);const path=await p.locator('.xv-group-row').first().getAttribute('data-group-path');base=requests.length;await p.locator('.xv-group-row button').first().tap();await p.waitForFunction(()=>document.querySelector('.xv-group-row button').getAttribute('aria-expanded')==='false');assert.equal(requests.length,base);assert.equal(await p.evaluate(path=>[...document.querySelectorAll('tr[data-xv-group-footer]')].some(r=>r.dataset.groupPath===path),path),false);
 assert.deepEqual(errors,[]);await p.close()
}));
test('group options snapshots, menu descriptor, explicit existing grouping, template ownership and unsupported logical mode', {timeout:60000},async t=>setup(t,async(b,url)=>{
 const p=await b.newPage();await open(p,url);
 const result=await p.evaluate(async()=>{
  const {DataSource,createGrid}=await import('/dist/index.js');const data=[{id:1,city:'A',amount:10},{id:2,city:'A',amount:20},{id:3,city:'B',amount:5}];
  const host=()=>{const el=document.createElement('div');document.body.append(el);return el};const waitDOM=async predicate=>{const deadline=performance.now()+7000;while(!predicate()){if(performance.now()>deadline)throw Error('Expected Grid DOM did not bind');await new Promise(requestAnimationFrame)}};const groupable={sort:{dir:'desc'},messages:{empty:'Nhóm thử'},footer:true,showFooter:true};const colOrder={sort:{dir:'asc'}};const ops=['sum'];const ds=new DataSource({data,pageSize:1});const contexts=[];const errors=[];
  const bad=document.createElement('span');document.body.append(bad);bad.textContent='outside';
  const columns=[{field:'id',title:'<literal>',groupable:false},{field:'city',groupable:colOrder,groupFooterTemplate:'<script>not HTML</script>'},{field:'amount',aggregates:ops,groupFooterTemplate:c=>{contexts.push(structuredClone(c));c.aggregates.amount.sum=9999;c.values.sum=9999;c.path[0].value='mutated';return bad}}];
  const root=host(),grid=createGrid(root,{dataSource:ds,columns,groupable,groupPanel:false,onError:e=>errors.push(e.message),onBeforeGroupCollapse:e=>{contexts.push({eventCount:e.group.count,itemsComplete:e.group.itemsComplete})}});
  groupable.sort.dir='asc';groupable.messages.empty='mutated';colOrder.sort.dir='desc';ops.push('count');const copy=grid.getColumns();copy[1].groupable.sort.dir='desc';copy[2].aggregates.push('average');
  // Actual column-menu action uses snapshotted per-column direction and aggregate set.
  root.querySelector('th[data-field=city] [data-xv-column-menu]').click();
  let menu=[...document.querySelectorAll('.xv-menu-action')].find(n=>n.textContent.includes('Nhóm theo cột'));if(!menu)throw Error('group menu missing');menu.click();
  await waitDOM(()=>ds.snapshot.settled&&ds.query.group.length===1&&!!root.querySelector('tr[data-xv-group-footer]'));const descriptor=ds.query.group;
  const before=ds.snapshot.groups[0].aggregates.amount.sum;const footer=root.querySelector('tr[data-xv-group-footer]');const literal=footer.querySelector('td[data-field=city]').textContent;const fallback=footer.querySelector('td[data-field=amount]').textContent;
  const invalidNodeStillConnected=bad.isConnected;root.querySelector('.xv-group-row button').click();await waitDOM(()=>root.querySelector('.xv-group-row button')?.getAttribute('aria-expanded')==='false'&&!!root.querySelector('tr[data-xv-group-footer]'));
  const after=ds.snapshot.groups[0].aggregates.amount.sum;const event=contexts.find(x=>x.eventCount!==undefined);
  await ds.group([{field:'city',dir:'desc',aggregates:[{field:'amount',aggregate:'max'}]}]);await waitDOM(()=>ds.snapshot.settled&&root.querySelector('tr[data-xv-group-footer]')?.dataset.groupPath===JSON.stringify([['city','string','B']]));const explicit=ds.query.group;const explicitFooter=root.querySelector('tr[data-xv-group-footer] td[data-field=amount]').textContent;
  const errorsInvalid=[];const invalids=[{groupable:{sort:{dir:'x'}}},{groupable:{sort:{compare:()=>0}}},{groupable:{messages:{empty:'\u0000'}}},{groupable:{stickyFooters:true}},{groupable:{footer:true},virtual:true},{groupable:{showFooter:true},dataSource:{data,groupPaging:true}},{columns:[{field:'id',aggregates:['sum','sum']}]},{columns:[{field:'id',groupable:{enabled:'yes'}}]}];for(const patch of invalids){const el=host();try{createGrid(el,{dataSource:data,columns:['id','city'],...patch});errorsInvalid.push('accepted')}catch(e){errorsInvalid.push(e.message)}if(el.children.length)errorsInvalid.push('mounted invalid grid');el.remove()}
  let replaceRejected=false,layoutRejected=false;try{await grid.setDataSource({data,groupPaging:true})}catch{replaceRejected=true}try{grid.setDataLayoutMode('stacked')}catch{layoutRejected=true}
  // Disabled object still renders a read-only preexisting group without group actions.
  const disabledHost=host(),disabledDs=new DataSource({data,group:[{field:'city',dir:'asc'}]});const disabled=createGrid(disabledHost,{dataSource:disabledDs,columns:['id','city'],groupable:{enabled:false}});await waitDOM(()=>!!disabledHost.querySelector('.xv-group-row')&&!!disabledHost.querySelector('.xv-chip'));const panel=!!disabledHost.querySelector('.xv-group-panel'),chipRemove=!!disabledHost.querySelector('.xv-chip button');disabled.destroy();disabledDs.dispose();disabledHost.remove();
  grid.destroy();ds.dispose();root.remove();bad.remove();
  return {descriptor,before,after,literal,fallback,invalidNodeStillConnected,event,explicit,explicitFooter,errors,errorsInvalid,replaceRejected,layoutRejected,panel,chipRemove}
 });
 assert.deepEqual(result.descriptor,[{field:'city',dir:'asc',aggregates:[{field:'amount',aggregate:'sum'}]}]);assert.equal(result.before,30);assert.equal(result.after,30);assert.equal(result.literal,'<script>not HTML</script>');assert.match(result.fallback,/Tổng: 30/);assert.equal(result.invalidNodeStillConnected,true);assert.deepEqual(result.event,{eventCount:2,itemsComplete:true});assert.deepEqual(result.explicit,[{field:'city',dir:'desc',aggregates:[{field:'amount',aggregate:'max'}]}]);assert.match(result.explicitFooter,/Max: 5/);assert(result.errors.some(e=>e.includes('groupFooterTemplate')));assert.equal(result.errorsInvalid.length,8);assert(!result.errorsInvalid.includes('accepted')&&!result.errorsInvalid.includes('mounted invalid grid'));assert(result.replaceRejected&&result.layoutRejected&&!result.panel&&!result.chipRemove);await p.close()
}));
test('bounded complete remote footer reuses verified collection, default aggregate cells and no HTTP on paging/group projection', {timeout:60000},async t=>setup(t,async(b,url)=>{
 const p=await b.newPage({viewport:{width:1100,height:850}});await open(p,url);const requests=[];p.on('request',r=>{if(r.url().includes('/api/server-operations'))requests.push(r.postDataJSON())});
 await p.evaluate(async()=>{const {DataSource,createGrid}=await import('/dist/index.js');const root=document.createElement('div');root.id='complete-grid';document.body.append(root);const ds=new DataSource({serverPaging:false,serverSorting:false,serverGrouping:false,serverFiltering:false,serverAggregates:false,clientReadLimit:80,pageSize:4,read:async(q,signal)=>{const r=await fetch('/api/server-operations',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(q),signal});return r.json()}});const grid=createGrid(root,{dataSource:ds,columns:[{field:'city',title:'Tỉnh/TP'},{field:'amount',type:'number',aggregates:['sum']}],groupable:{footer:true,showFooter:true},pageable:true});window.completeGrid={ds,grid}});
 const root=p.locator('#complete-grid');await p.waitForFunction(()=>window.completeGrid?.ds.snapshot.settled);assert.equal(requests.length,1);assert.equal(requests[0].take,81);
 const panel=root.getByRole('group',{name:'Vùng nhóm cột'});await panel.getByText('Thêm nhóm',{exact:true}).click();await panel.getByRole('button',{name:'Tỉnh/TP',exact:true}).click();await p.waitForFunction(()=>completeGrid.ds.snapshot.settled&&completeGrid.ds.query.group.length===1&&document.querySelector('#complete-grid tr[data-xv-group-footer="verified"]'));
 const check=async()=>{const rows=await root.locator('tr[data-xv-group-footer="verified"]').evaluateAll(nodes=>nodes.map(n=>({path:JSON.parse(n.dataset.groupPath),count:+n.dataset.xvGroupCount,amount:n.querySelector('td[data-field=amount]').textContent})));assert(rows.length);for(const row of rows){const match=fixture.filter(r=>r.city===row.path[0][2]);assert.equal(row.count,match.length);assert.equal(row.amount,'Tổng: '+new Intl.NumberFormat('vi-VN',{maximumSignificantDigits:21}).format(match.reduce((sum,r)=>sum+r.amount,0)))}assert.equal(requests.length,1)};
 await check();await p.evaluate(()=>completeGrid.grid.pager.page(2));await p.waitForFunction(()=>completeGrid.ds.snapshot.settled&&completeGrid.ds.query.offset===4&&document.querySelector('#complete-grid tr[data-row-id]')?.dataset.rowId===String(completeGrid.ds.snapshot.data[0].id));await check();await p.evaluate(()=>{completeGrid.grid.destroy();completeGrid.ds.dispose()});await p.close()
}));
