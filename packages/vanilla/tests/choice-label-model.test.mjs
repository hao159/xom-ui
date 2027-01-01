import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';
const launch=async()=>chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
const run=async(mobile,fn)=>{const {server,url}=await startServer();let browser;try{
 browser=await launch();const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile});
 const errors=[],requests=[],other=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{const u=new URL(r.url());if(u.origin!==url)other.push(r.url());if(u.pathname.startsWith('/api/'))requests.push({path:u.pathname,query:Object.fromEntries(u.searchParams),body:r.method()==='POST'?r.postDataJSON():null})});
 await p.goto(url+'/demo/choice-adornments.html?mapped=1&wire=1');await p.waitForFunction(()=>window.mappedDemo?.gs.snapshot.settled&&mappedDemo.grid.items().length===4);
 await fn(p,requests);assert.deepEqual(errors,[]);assert.deepEqual(other,[]);
 }finally{await browser?.close();await new Promise(r=>server.close(r))}};
const activate=(l,mobile)=>mobile?l.tap():l.click();
const open=(host,mobile)=>activate(host.getByRole('button',{name:'Mở danh sách',exact:true}),mobile);
const option=(host,label)=>host.getByRole('option',{name:label,exact:true});
const visibleValue=host=>host.locator('.xv-choice-value');
const falseFilter={logic:'and',filters:[{field:'paid',operator:'eq',value:false}]};
test('mapped empty label and value template receive detached models; null, numeric zero, string zero and empty business ID stay distinct on desktop and touch',{timeout:120000},async()=>{
 await mkdir('artifacts',{recursive:true});
 for(const mobile of [false,true])await run(mobile,async(p,requests)=>{
  const mapped=p.locator('#mapped'),remote=p.locator('#remote-mapped'),literal=p.locator('#literal');
  const initial=await p.evaluate(()=>({value:mappedDemo.mapped.value(),binding:mappedDemo.mapped.bindingValue(),data:mappedDemo.mapped.dataItem(),record:mappedDemo.mapped.getRecord(),label:mappedDemo.mapped.getOptionLabel(),remoteLabel:mappedDemo.remote.getOptionLabel()}));
  assert.equal(initial.value,null);assert.equal(initial.binding,null);assert.equal(initial.data,undefined);assert.equal(initial.record,undefined);
  assert.deepEqual(initial.label,{label:'Tất cả phương thức',value:null,modelValue:'',model:{code:'',info:{title:'Tất cả phương thức',badge:'Không giới hạn'},note:'Chỉ là nhãn lọc'}});
  assert.equal(initial.remoteLabel.modelValue,0);assert.equal(initial.remoteLabel.value,null);
  assert.match(await visibleValue(mapped).textContent(),/Tất cả phương thức · Không giới hạn/);assert.equal(await mapped.getByRole('combobox').inputValue(),'');
  assert.equal(await visibleValue(literal).textContent(),'<b>Giá trị</b>');assert.equal(await literal.locator('b,strong').count(),0);
  await open(literal,mobile);assert.equal(await option(literal,'Chưa chọn').textContent(),'<strong>Chưa chọn</strong>');assert.equal(await option(literal,'Chưa chọn').locator('strong').count(),0);await activate(option(literal,'Chưa chọn'),mobile);
  await p.evaluate(()=>{mappedDemo.labelModel.code=777;mappedDemo.labelModel.info.title='Changed';const l=mappedDemo.mapped.getOptionLabel();l.model.info.badge='Modified snapshot';l.model.code='bad';mappedDemo.mapped.setValue(null)});
  assert.equal(await p.evaluate(()=>mappedDemo.mapped.getOptionLabel().model.info.title),'Tất cả phương thức');assert.match(await visibleValue(mapped).textContent(),/Không giới hạn/);
  await p.screenshot({path:mobile?'artifacts/a147-model-touch.png':'artifacts/a147-model-desktop.png'});
  const select=async(title,id)=>{
   await open(mapped,mobile);await option(mapped,title).waitFor();assert.equal(await mapped.getByRole('option').count(),4);assert.equal(await p.evaluate(()=>mappedDemo.mapped.getItems().length),3);assert.equal(await mapped.locator('.xv-choice-null').getAttribute('aria-label'),'Tất cả phương thức');await activate(option(mapped,title),mobile);assert.equal(await p.evaluate(()=>mappedDemo.mapped.value()),id)
  };
  await select('Tiền mặt',0);assert.equal(await p.evaluate(()=>mappedDemo.mapped.dataItem().value),0);assert.equal(await p.evaluate(()=>mappedDemo.mapped.getRecord().info.badge),'Mã số 0');assert.match(await visibleValue(mapped).textContent(),/Mã số 0/);
  await select('Chuyển khoản','0');assert.equal(await p.evaluate(()=>mappedDemo.mapped.getRecord().code),'0');
  await select('Mã rỗng thật','');assert.equal(await p.evaluate(()=>mappedDemo.mapped.bindingValue()),'');assert.equal(await p.evaluate(()=>mappedDemo.mapped.dataItem().value),'');assert.equal(await mapped.getByRole('combobox').inputValue(),'Mã rỗng thật');
  await open(mapped,mobile);assert.equal(await option(mapped,'Mã rỗng thật').getAttribute('aria-selected'),'true');assert.equal(await option(mapped,'Tất cả phương thức').getAttribute('aria-selected'),'false');
  await p.evaluate(()=>mappedDemo.veto=true);await activate(option(mapped,'Tất cả phương thức'),mobile);assert.equal(await p.evaluate(()=>mappedDemo.mapped.value()),'');assert.equal(await option(mapped,'Mã rỗng thật').getAttribute('aria-selected'),'true');
  await p.evaluate(()=>mappedDemo.veto=false);await activate(option(mapped,'Tất cả phương thức'),mobile);
  assert.equal(await p.evaluate(()=>mappedDemo.mapped.value()),null);assert.equal(await p.evaluate(()=>mappedDemo.mapped.dataItem()),undefined);assert.equal(await p.evaluate(()=>mappedDemo.mapped.getRecord()),undefined);
  assert.deepEqual(await p.evaluate(()=>mappedDemo.events.filter(e=>e[0]==='change').map(e=>e[1])),[0,'0','',null]);
  assert(await p.evaluate(()=>mappedDemo.calls.some(c=>c.kind==='optionLabel'&&c.value===null&&c.projected===''&&c.modelCode==='')));
  await open(remote,mobile);await p.waitForFunction(()=>mappedDemo.remote.getRangeState().settled);assert.equal(await p.evaluate(()=>mappedDemo.remote.getRangeState().total),100000);
  await p.evaluate(()=>mappedDemo.remote.scrollToIndex(99999));await p.waitForFunction(()=>mappedDemo.remote.getRangeState().settled&&mappedDemo.remote.dataItem(99999)?.value===100000);
  await remote.locator('[aria-posinset="100000"]').waitFor();await activate(remote.locator('[aria-posinset="100000"]'),mobile);assert.equal(await p.evaluate(()=>mappedDemo.remote.value()),100000);assert(await p.evaluate(()=>mappedDemo.calls.some(c=>c.kind==='item'&&c.value===100000&&c.modelCode===null)));
  await open(remote,mobile);await option(remote,'Mọi mặt hàng').waitFor();const n=requests.length;await activate(option(remote,'Mọi mặt hàng'),mobile);assert.equal(await p.evaluate(()=>mappedDemo.remote.value()),null);assert.equal(await p.evaluate(()=>mappedDemo.remote.dataItem()),undefined);
  assert(requests.length<=n+1);assert(requests.every(r=>r.path==='/api/choices'&&Number(r.query.take)<=40));assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 });
});
test('Grid reuses native mapped presentation in optional/required editors and boolean row/menu filters without confusing null with a false/empty value',{timeout:120000},async()=>{
 for(const mobile of [false,true])await run(mobile,async p=>{
  const grid=p.locator('#label-grid'),rowFilter=grid.locator('th.xv-filter-cell[data-field=paid] .xv-choice');
  await rowFilter.scrollIntoViewIfNeeded();await open(rowFilter,mobile);await option(rowFilter,'Tất cả').waitFor();assert.equal(await option(rowFilter,'Tất cả').getAttribute('aria-selected'),'true');await p.evaluate(()=>mappedDemo.vetoFilter=true);await activate(option(rowFilter,'Không'),mobile);
  assert.equal(await p.evaluate(()=>mappedDemo.gs.snapshot.total),4);assert.match(await visibleValue(rowFilter).textContent(),/Tất cả/);
  await p.evaluate(()=>mappedDemo.vetoFilter=false);await open(rowFilter,mobile);await activate(option(rowFilter,'Không'),mobile);
  await p.waitForFunction(()=>mappedDemo.gs.snapshot.settled&&mappedDemo.gs.snapshot.total===2);assert.deepEqual(await p.evaluate(()=>mappedDemo.gs.snapshot.data.map(r=>r.id)),[2,4]);assert.deepEqual(await p.evaluate(()=>mappedDemo.gs.query.filter),falseFilter);
  await open(rowFilter,mobile);await activate(option(rowFilter,'Tất cả'),mobile);await p.waitForFunction(()=>mappedDemo.gs.snapshot.settled&&mappedDemo.gs.snapshot.total===4);assert.equal(await p.evaluate(()=>mappedDemo.gs.query.filter),null);
  const header=grid.locator('th.xv-th[data-field=paid]'),menuBody=grid.locator('.xv-column-menu:visible');
  const condition=menuBody.locator('.xv-widget.xv-choice').filter({has:p.getByRole('combobox',{name:'Giá trị lọc',exact:true})});
  const menu=async()=>{await header.scrollIntoViewIfNeeded();await activate(header.getByRole('button',{name:'Menu Đã trả',exact:true}),mobile);await activate(grid.getByRole('button',{name:'Bộ lọc ›',exact:true}),mobile);await condition.waitFor()};
  await menu();await open(condition,mobile);await activate(option(condition,'Không'),mobile);await activate(menuBody.getByRole('button',{name:'Áp dụng',exact:true}),mobile);
  await p.waitForFunction(()=>mappedDemo.gs.snapshot.settled&&mappedDemo.gs.snapshot.total===2);assert.deepEqual(await p.evaluate(()=>mappedDemo.gs.query.filter),falseFilter);
  await menu();await open(condition,mobile);await activate(option(condition,'Tất cả'),mobile);await activate(menuBody.getByRole('button',{name:'Áp dụng',exact:true}),mobile);
  await p.waitForFunction(()=>mappedDemo.gs.snapshot.settled&&mappedDemo.gs.snapshot.total===4);assert.equal(await p.evaluate(()=>mappedDemo.gs.query.filter),null);
  await activate(p.locator('#edit-first'),mobile);const dialog=p.getByRole('dialog',{name:'Sửa bản ghi',exact:true});await dialog.waitFor();
  const status=dialog.locator('.xv-widget.xv-choice').filter({has:p.getByRole('combobox',{name:'Phương thức',exact:true})});
  const required=dialog.locator('.xv-widget.xv-choice').filter({has:p.getByRole('combobox',{name:'Bắt buộc',exact:true})});
  await open(status,mobile);await activate(option(status,'Chưa chọn'),mobile);assert.match(await visibleValue(status).textContent(),/Chưa chọn.*Không có giá trị/);
  await open(required,mobile);await activate(option(required,'Chưa chọn'),mobile);await activate(dialog.getByRole('button',{name:'Lưu',exact:true}),mobile);
  assert(await dialog.isVisible());assert.equal(await p.evaluate(()=>mappedDemo.gs.get(1).status),0);assert.equal(await p.evaluate(()=>mappedDemo.gs.get(1).requiredStatus),'0');
  // Validation changes the modal's content height. A min-content editor track
  // must not overflow horizontally: scrolling the clipped arrow into view
  // would queue an ancestor scroll that can dismiss the newly opened popup.
  const editorGeometry=()=>dialog.locator('.xv-edit-fields').evaluate(node=>({width:node.clientWidth,scrollWidth:node.scrollWidth,scrollLeft:node.scrollLeft}));
  const before=await editorGeometry();assert(before.scrollWidth<=before.width+1);assert.equal(before.scrollLeft,0);
  await open(required,mobile);await activate(option(required,'Mã rỗng thật'),mobile);
  const after=await editorGeometry();assert(after.scrollWidth<=after.width+1);assert.equal(after.scrollLeft,0);
  await p.screenshot({path:mobile?'artifacts/a147-editor-touch.png':'artifacts/a147-editor-desktop.png'});await activate(dialog.getByRole('button',{name:'Lưu',exact:true}),mobile);await dialog.waitFor({state:'detached'});
  assert.equal(await p.evaluate(()=>mappedDemo.gs.get(1).status),null);assert.equal(await p.evaluate(()=>mappedDemo.gs.get(1).requiredStatus),'');assert.equal(await p.evaluate(()=>mappedDemo.gs.total()),4);
 });
});
test('mapped label validation is preflight, templates remain inert and detached, and source/reentrant changes cannot repaint a stale model',{timeout:60000},async()=>run(false,async(p,requests)=>{
 const result=await p.evaluate(async()=>{
  const x=await import('/dist/index.js'),host=()=>{const h=document.createElement('div');document.body.append(h);return h},bad=[],errors=[],calls=[];let getters=0;
  const invalid=(opts)=>{const h=host();try{x.createDropDownList(h,opts);bad.push(false)}catch{bad.push(h.children.length===0)}h.remove()};
  invalid({optionLabel:{label:'A',get value(){getters++;return 0}}});invalid({optionLabel:{label:'A',value:0,extra:{get hidden(){getters++;return 5}}}});
  invalid({optionLabel:JSON.parse('{"label":"A","value":0,"__proto__":{"bad":true}}')});invalid({optionLabel:{label:'A',value:0,array:Array(129).fill(1)}});invalid({optionLabel:{label:'A',value:NaN}});
  invalid({optionLabel:{label:'A',value:0,text:'x'.repeat(5000)}});const cyclic={label:'A',value:0};cyclic.self=cyclic;invalid({optionLabel:cyclic});invalid({dataTextField:'name',dataValueField:'id',optionLabel:{name:'A',value:0}});
  const active=document.createElement('span');active.setAttribute('onclick','window.__unsafe=1');invalid({optionLabel:{label:'A',value:0},optionLabelTemplate:active});invalid({items:[],valueTemplate:document.createElement('iframe')});invalid({optionLabel:{label:'A',value:0},optionLabelTemplate:42});
  const gh=host();try{x.createGrid(gh,{dataSource:[{id:1,status:0}],columns:[{field:'status',items:[{value:0,label:'A'}],choiceEditor:{optionLabel:{label:'A',value:{forged:true}}}}]});bad.push(false)}catch{bad.push(gh.children.length===0)}gh.remove();
  const g2=host();try{x.createGrid(g2,{dataSource:[{id:1,status:0}],columns:[{field:'status',items:[{value:0,label:'A'}],choiceFilter:{optionLabel:'all'}}]});bad.push(false)}catch{bad.push(g2.children.length===0)}g2.remove();
  window.__unsafeLabel=0;const form=document.createElement('form');document.body.append(form);const h=document.createElement('div');form.append(h);
  const unsafe=x.createDropDownList(h,{items:[{value:0,label:'A'}],optionLabel:{label:'An toàn',value:0},optionLabelTemplate:()=>{const n=document.createElement('script');n.textContent='window.__unsafeLabel++';return n},valueTemplate:()=>{const n=document.createElement('input');n.name='forged';n.value='x';return n},onError:e=>errors.push(e.message)});
  unsafe.input.name='real';const unsafeValue=[unsafe.value(),h.querySelector('.xv-choice-value').textContent,h.querySelector('.xv-choice-null').textContent,[...new FormData(form).entries()],h.querySelectorAll('script,iframe,input[name=forged]').length,window.__unsafeLabel];
  const emptyRecord={meta:{name:'Nhãn gốc',hint:'H'},id:0,other:{nested:[1,2]}},raw=[{id:0,meta:{name:'Số 0',hint:'A'}},{id:'0',meta:{name:'Chuỗi 0',hint:'B'}}];let armed=false,w;const safeHost=host();
  const tag=(s)=>{const fragment=document.createDocumentFragment(),n=document.createElement('strong');n.textContent=s;fragment.append(n);return fragment};
  w=x.createDropDownList(safeHost,{dataSource:raw,dataTextField:'meta.name',dataValueField:'id',retainRecords:true,optionLabel:emptyRecord,optionLabelTemplate:ctx=>{ctx.model.meta.hint='changed';return tag(ctx.label)},valueTemplate:(item,ctx)=>{
   calls.push([ctx.kind,ctx.value,ctx.model?.meta?.hint??null]);if(ctx.model?.meta)ctx.model.meta.hint='changed';if(armed&&ctx.value===0){armed=false;w.setValue('0');return tag('STALE TEMPLATE')}return tag(item.label)
  }});
  raw[0].meta.hint='mutated original';emptyRecord.meta.name='mutated original';const snap=w.getOptionLabel();snap.model.other.nested.push(3);w.setValue(null);
  const snapshot=[w.getOptionLabel(),safeHost.querySelector('.xv-choice-value').textContent,w.value(),w.dataItem()??null];w.setValue(0);const record=w.getRecord();record.meta.hint='tampered';const verified=w.getRecord().meta.hint;
  armed=true;w.setValue(0);const reentrant=[w.value(),w.input.value,safeHost.querySelector('.xv-choice-value').textContent];w.setDataSource([{value:'0',label:'New record'}]);w.setValue('0');const rebound=[w.value(),w.getRecord()??null,safeHost.querySelector('.xv-choice-value').textContent,calls.at(-1)];
  w.destroy();unsafe.destroy();const copy=mappedDemo.grid.getColumns().find(c=>c.field==='status').choiceEditor;copy.optionLabel.badge='tampered';const gridCopy=mappedDemo.grid.getColumns().find(c=>c.field==='status').choiceEditor.optionLabel.badge;
  return {bad,getters,unsafeValue,errors,snapshot,verified,reentrant,rebound,gridCopy}
 });
 assert.deepEqual(result.bad,Array(13).fill(true));assert.equal(result.getters,0);assert.deepEqual(result.unsafeValue,[null,'An toàn','An toàn',[['real','']],0,0]);assert(result.errors.length>=2);
 assert.equal(result.snapshot[0].label,'Nhãn gốc');assert.equal(result.snapshot[0].model.meta.hint,'H');assert.deepEqual(result.snapshot[0].model.other.nested,[1,2]);assert.equal(result.snapshot[1],'Nhãn gốc');assert.equal(result.snapshot[2],null);assert.equal(result.snapshot[3],null);
 assert.equal(result.verified,'A');assert.equal(result.reentrant[0],'0');assert.equal(result.reentrant[1],'Chuỗi 0');assert(!result.reentrant[2].includes('STALE'));
 assert.deepEqual(result.rebound,['0',null,'New record',['item','0',null]]);assert.equal(result.gridCopy,'Không có giá trị');assert.equal(requests.length,0);
}));
test('shared boolean empty label sends exact real remote filter and clear requests, never the model sentinel',{timeout:60000},async()=>run(false,async(p,requests)=>{
 await p.evaluate(async()=>{
  const x=await import('/dist/index.js'),host=document.createElement('div');host.id='remote-bool-grid';document.body.append(host);
  const ds=new x.DataSource({pageSize:8,read:async(q,signal)=>{const r=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(q),signal});if(!r.ok)throw Error('HTTP '+r.status);return r.json()}});
  const grid=x.createGrid(host,{dataSource:ds,columns:[{field:'id',title:'Mã'},{field:'paid',title:'Đã trả',type:'boolean',choiceFilter:{optionLabel:{label:'Mọi trạng thái',value:'false',badge:'Xóa lọc'},valueTemplate:(item,context)=>context.value===null?'Mọi trạng thái':item.label}}],filterMode:'row',height:320});window.remoteBool={ds,grid}
 });
 await p.waitForFunction(()=>remoteBool.ds.snapshot.settled&&remoteBool.ds.snapshot.total===100000);
 const grid=p.locator('#remote-bool-grid'),widget=grid.locator('th.xv-filter-cell[data-field=paid] .xv-choice');await widget.scrollIntoViewIfNeeded();await open(widget,false);await option(widget,'Không').click();
 await p.waitForFunction(()=>remoteBool.ds.snapshot.settled&&remoteBool.ds.snapshot.total===33334);
 assert(await p.evaluate(()=>remoteBool.ds.snapshot.data.every(r=>r.paid===false)));assert.deepEqual(await p.evaluate(()=>remoteBool.ds.query.filter),falseFilter);
 await open(widget,false);await option(widget,'Mọi trạng thái').click();await p.waitForFunction(()=>remoteBool.ds.snapshot.settled&&remoteBool.ds.snapshot.total===100000);
 assert.equal(await p.evaluate(()=>remoteBool.ds.query.filter),null);const http=requests.filter(r=>r.path==='/api/orders');assert.equal(http.length,3);assert.deepEqual(http.map(r=>r.body.filter),[null,falseFilter,null]);assert(http.every(r=>r.body.take===8&&r.body.offset===0));assert.equal(requests.length,http.length)
}));

test('data-aware option label is an available detached model only in verified nonempty views',{timeout:120000},async()=>{
 for(const mobile of [false,true])await run(mobile,async(p,requests)=>{
  await p.evaluate(async()=>{const x=await import('/dist/index.js');const host=id=>{const h=document.createElement('div');h.id=id;document.body.append(h);return h};
   const model={value:'',label:'Chưa có lựa chọn',details:{note:'Empty'}};
   const local=x.createDropDownList(host('dataAwareLocal'),{items:[],optionLabel:model,optionLabelMode:'whenData',indexMode:'dropdown',adaptiveMode:'auto'});
   const remote=x.createDropDownList(host('dataAwareRemote'),{optionLabel:model,optionLabelMode:'whenData',indexMode:'dropdown',adaptiveMode:'auto',paged:{pageSize:20,read:async(q,signal)=>(await fetch('/api/choices?'+new URLSearchParams({term:q.term,offset:q.offset,take:q.take,filter:q.filter}),{signal})).json()}});
   window.dataAware={local,remote,model}
  });
  const local=p.locator('#dataAwareLocal'),remote=p.locator('#dataAwareRemote');
  await open(local,mobile);assert.equal(await option(local,'Chưa có lựa chọn').count(),0);assert.equal(await p.evaluate(()=>dataAware.local.select()),-1);assert.equal(await p.evaluate(()=>dataAware.local.dataItem(undefined,{record:true})),undefined);await p.evaluate(()=>dataAware.local.close());
  await p.evaluate(()=>dataAware.local.setItems([{value:'',label:'Real empty ID'},{value:0,label:'Zero'}]));await open(local,mobile);await option(local,'Chưa có lựa chọn').waitFor();assert.equal(await p.evaluate(()=>dataAware.local.select()),0);
  const detached=await p.evaluate(()=>{const m=dataAware.local.dataItem(undefined,{record:true});m.details.note='mutated';return dataAware.local.dataItem(undefined,{record:true})});assert.equal(detached.details.note,'Empty');
  await activate(option(local,'Real empty ID'),mobile);assert.equal(await p.evaluate(()=>dataAware.local.value()),'');await open(local,mobile);await activate(option(local,'Chưa có lựa chọn'),mobile);assert.equal(await p.evaluate(()=>dataAware.local.value()),null);
  await open(remote,mobile);await p.waitForFunction(()=>dataAware.remote.getPageState().settled);assert.equal(await option(remote,'Chưa có lựa chọn').count(),1);
  await p.evaluate(()=>dataAware.remote.search('NoSuchChoiceXYZ'));await p.waitForFunction(()=>dataAware.remote.getPageState().settled&&dataAware.remote.getPageState().total===0);assert.equal(await option(remote,'Chưa có lựa chọn').count(),0);assert.equal(await p.evaluate(()=>dataAware.remote.select()),-1);
  await p.evaluate(()=>dataAware.remote.search('099999'));await p.waitForFunction(()=>dataAware.remote.getPageState().settled&&dataAware.remote.getPageState().total===1);await option(remote,'Chưa có lựa chọn').waitFor();assert.equal(await p.evaluate(()=>dataAware.remote.select()),0);assert.equal(await p.evaluate(()=>dataAware.remote.dataItem(undefined,{record:true}).details.note),'Empty');await activate(option(remote,'Chưa có lựa chọn'),mobile);assert.equal(await p.evaluate(()=>dataAware.remote.value()),null);
  assert(requests.every(r=>r.path==='/api/choices'&&Number(r.query.take)<=20))
 });
});

test('complete direct option label and value presentations retain exact raw typed data and shared Grid HTTP on desktop touch',{timeout:120000},async()=>{
 for(const mobile of [false,true])await run(mobile,async(p,requests)=>{
  await p.evaluate(async()=>{const x=await import('/dist/index.js'),main=document.createElement('main');main.id='direct-label-main';document.body.replaceChildren(main);main.style.padding='12px';const host=id=>{const h=document.createElement('div');h.id=id;main.append(h);return h};const records=[{id:0,name:'Numeric zero',detail:'Real numeric'},{id:'0',name:'String zero',detail:'Real string'},{id:'',name:'Empty business',detail:'Real empty'}],source=new x.DataSource({data:records}),label={id:0,name:'Choose all',detail:'Empty presentation'},logs=[],faults=[];const direct=x.createDropDownList(host('direct-label'),{dataSource:source,dataTextField:'name',dataValueField:'id',optionLabel:label,optionLabelTemplate:{record:true,html:'<em class="raw-label">#: name # / #: detail #</em>'},valueTemplate:{record:true,render(data,ctx){logs.push([ctx.kind,ctx.value,typeof data.id,data.id,data.name,ctx.data===data]);const n=document.createElement('strong');n.className='raw-value';n.textContent=data.name+' / '+data.detail;data.detail='mutated';return n}},onError:e=>faults.push(e.message)});label.name='caller mutation';
   const projected=x.createDropDownList(host('direct-projected'),{items:[{value:1,label:'<img src=x>'}],value:1,optionLabel:'None',optionLabelTemplate:ctx=>({html:'<em class="raw-label">#: data #</em>'}),valueTemplate:{html:'<strong class="raw-value">#: data.label #</strong>'}});
   const remoteSource=new x.DataSource({read:async(q,signal)=>{const r=await fetch('/api/choice-adapter',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(q),signal});return r.json()}}),remote=x.createDropDownList(host('direct-remote'),{dataSource:remoteSource,dataValueField:'id',dataTextField:'label',dataSourcePaging:{pageSize:20},value:99999,optionLabel:'Choose',optionLabelTemplate:{html:'<em class="raw-label">#: data #</em>'},valueTemplate:{record:true,html:'<strong class="raw-value">#: label # / #: category # / #: active #</strong>'},onError:e=>faults.push(e.message)});
   let getters=0;for(const opts of [{optionLabel:'x',optionLabelTemplate:{html:'<img src=x>'}},{valueTemplate:{record:true,get render(){getters++;return ()=>''}}},{valueTemplate:{record:true,html:'<b>x</b>'},retainRecords:false},{optionLabel:'x',optionLabelTemplate:{html:'<b>x</b>'},htmlTemplates:{optionLabelTemplate:'<i>x</i>'}}]){const h=host('invalid-'+main.children.length);try{x.createDropDownList(h,opts);throw Error('accepted invalid presentation')}catch(e){if(e.message==='accepted invalid presentation'||h.childElementCount)throw e}}if(getters)throw Error('accessor invoked');
   const preset={optionLabel:{label:'All rows',value:'false',badge:'No filter'},optionLabelTemplate:{record:true,html:'<em class="raw-label">#: label # / #: badge #</em>'},valueTemplate:{record:true,html:'<strong class="raw-value">#: label #</strong>'}};const ds=new x.DataSource({pageSize:8,read:async(q,signal)=>{const r=await fetch('/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(q),signal});return r.json()}});const grid=x.createGrid(host('direct-grid'),{dataSource:ds,columns:[{field:'id',title:'Mã'},{field:'paid',title:'Đã trả',type:'boolean',choiceFilter:preset}],filterMode:'row',height:300});preset.optionLabelTemplate.html='<img src=x>';window.directLabels={direct,projected,remote,remoteSource,source,logs,faults,grid,ds};
  });
  const direct=p.locator('#direct-label'),projected=p.locator('#direct-projected'),remote=p.locator('#direct-remote');assert.equal(await direct.locator('.raw-value').textContent(),'Choose all / Empty presentation');assert.equal(await p.evaluate(()=>directLabels.direct.value()),null);assert.equal(await p.evaluate(()=>directLabels.direct.getOptionLabel().model.detail),'Empty presentation');
  for(const [name,value]of [['Numeric zero',0],['String zero','0'],['Empty business','']]){await open(direct,mobile);try{assert.equal(await option(direct,'Choose all').locator('.raw-label').textContent(),'Choose all / Empty presentation')}catch(error){console.log('Direct label diagnostic',await p.evaluate(()=>({expanded:directLabels.direct.input.getAttribute('aria-expanded'),html:document.querySelector('#direct-label')?.innerHTML.slice(-3500),faults:directLabels.faults,value:directLabels.direct.value(),label:directLabels.direct.getOptionLabel()})));throw error};await activate(option(direct,name),mobile);assert.equal(await p.evaluate(()=>directLabels.direct.value()),value);assert.match(await direct.locator('.raw-value').textContent(),new RegExp(name));assert.equal(await p.evaluate(v=>directLabels.source.get(v).detail,value),value===0?'Real numeric':value==='0'?'Real string':'Real empty')}
  await open(direct,mobile);await activate(option(direct,'Choose all'),mobile);assert.equal(await p.evaluate(()=>directLabels.direct.value()),null);assert.equal(await direct.locator('.raw-value').textContent(),'Choose all / Empty presentation');assert(await p.evaluate(()=>directLabels.logs.some(e=>e[0]==='item'&&e[1]===0&&e[2]==='number'&&e[5])&&directLabels.logs.some(e=>e[0]==='item'&&e[1]==='0'&&e[2]==='string'&&e[5])));
  assert.equal(await projected.locator('.raw-value').textContent(),'<img src=x>');assert.equal(await projected.locator('img').count(),0);await open(projected,mobile);assert.equal(await option(projected,'None').locator('.raw-label').textContent(),'None');await activate(option(projected,'None'),mobile);assert.equal(await projected.locator('.xv-choice-value .raw-label').textContent(),'None');
  await p.waitForFunction(()=>document.querySelector('#direct-remote .raw-value')?.textContent==='Mặt hàng 099999 / 0 / true');assert.equal(await p.evaluate(()=>directLabels.remote.getRecord(99999).category),'0');assert.equal(await p.evaluate(()=>directLabels.remoteSource.snapshot.settled),false);
  await p.waitForFunction(()=>directLabels.ds.snapshot.settled&&directLabels.ds.snapshot.total===100000);const widget=p.locator('#direct-grid th.xv-filter-cell[data-field=paid] .xv-choice');await widget.scrollIntoViewIfNeeded();await open(widget,mobile);assert.equal(await option(widget,'All rows').locator('.raw-label').textContent(),'All rows / No filter');await activate(option(widget,'Không'),mobile);await p.waitForFunction(()=>directLabels.ds.snapshot.settled&&directLabels.ds.snapshot.total===33334);assert.equal(await widget.locator('.raw-value').textContent(),'Không');await open(widget,mobile);await activate(option(widget,'All rows'),mobile);await p.waitForFunction(()=>directLabels.ds.snapshot.settled&&directLabels.ds.snapshot.total===100000);assert.equal(await p.evaluate(()=>directLabels.ds.query.filter),null);const http=requests.filter(r=>r.path==='/api/orders');assert.equal(http.length,3);assert.deepEqual(http.map(r=>r.body.filter),[null,falseFilter,null]);assert(http.every(r=>r.body.take===8&&r.body.offset===0));assert(requests.filter(r=>r.path==='/api/choice-adapter').every(r=>r.body.take<=20));assert.deepEqual(await p.evaluate(()=>directLabels.faults),[]);
  if(process.env.DIRECT_LABEL_SHOTS)await p.screenshot({path:process.env.DIRECT_LABEL_SHOTS+'/alpha219-label-'+(mobile?'touch':'desktop')+'.png'});
 });
});
