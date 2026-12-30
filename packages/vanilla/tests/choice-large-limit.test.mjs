import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';
import {mkdir} from 'node:fs/promises';
const launch=()=>sp.executablePath().then(executablePath=>chromium.launch({executablePath,args:[...sp.args,'--no-sandbox'],headless:true}));
const expected=Array.from({length:1200},(_,i)=>i%2?String((i>>1)+1):(i>>1)+1);
const name=(i)=>'Nhân sự '+String((i>>1)+1).padStart(4,'0')+' · '+(i%2?'Chữ':'Số');
const post=(url,body)=>fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
const waitValue=(p,n)=>p.waitForFunction(n=>selectionDemo.widget.value().length===n&&document.querySelector('#selected').textContent===String(n),n);
const waitPage=(p,offset)=>p.waitForFunction(offset=>{const s=selectionDemo.widget.getPageState(),list=selectionDemo.widget.items();return s.settled&&s.offset===offset&&list.length===100&&selectionDemo.widget.dataItem(0)?.value===selectionDemo.ids[offset]},offset);
const open=async(p,act)=>{await act(p.locator('#multi .xv-control>button').last());await waitPage(p,0)};
const pagination=(p)=>p.locator('#multi .xv-popup');
const next=async(p,act,offset)=>{await act(pagination(p).getByRole('button',{name:'Trang sau',exact:true}));await waitPage(p,offset)};
const bulk=(p)=>pagination(p).locator('.xv-choice-bulk button');
const choice=(p,index)=>pagination(p).getByRole('option',{name:name(index),exact:true});
const selected=(p)=>p.evaluate(()=>selectionDemo.widget.value());
const mode=async(p,act,value)=>{await act(p.locator('#'+value));await p.waitForFunction(value=>selectionDemo.mode===value&&selectionDemo.widget.value().length===0,value)};
const hitDisabled=async(p,target,mobile)=>{await target.scrollIntoViewIfNeeded();const r=await target.boundingBox();assert(r);if(mobile)await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);else await p.mouse.click(r.x+r.width/2,r.y+r.height/2)};

test('typed real HTTP selection fixture validates per-request bounds and independent page oracle',async()=>{
 const {server,url}=await startServer();try{
  const q={term:'',offset:200,take:100,filter:'contains',ignoreCase:true};const r=await post(url+'/api/selection-limit/page',q);assert.equal(r.status,200);const result=await r.json();assert.equal(result.total,1200);assert.deepEqual(result.items.map(x=>x.value),expected.slice(200,300));assert.deepEqual(result.items.map(x=>x.label),Array.from({length:100},(_,i)=>name(200+i)));
  const request=[1,'1',600,'600',98765];const resolved=await post(url+'/api/selection-limit/resolve',request);assert.equal(resolved.status,200);assert.deepEqual((await resolved.json()).map(r=>r.value),request.slice(0,4));
  for(const invalid of [expected.slice(0,201),[1,1],[{}]])assert.equal((await post(url+'/api/selection-limit/resolve',invalid)).status,400);
  assert.equal((await post(url+'/api/selection-limit/page',{...q,take:201})).status,400)
 }finally{await new Promise(r=>server.close(r))}
});

test('explicit null and numeric limit above 200: actual paged bulk, individual cap, keyboard and bounded chips desktop and touch',async()=>{
 const {server,url}=await startServer();let b;try{b=await launch();
 for(const mobile of [false,true]){
  const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile}),act=l=>mobile?l.tap():l.click(),errors=[],requests=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url().includes('/api/selection-limit/'))requests.push({path:r.url().split('/').at(-1),body:r.postDataJSON()})});await p.goto(url+'/demo/selection-limit.html');await p.waitForFunction(()=>window.selectionDemo?.widget);
  await mode(p,act,'cap');await open(p,act);await act(bulk(p));await waitValue(p,100);await next(p,act,100);await act(bulk(p));await waitValue(p,200);await next(p,act,200);
  assert(await bulk(p).isDisabled(),'205 cap does not partially apply oversized page bulk');
  for(let i=200;i<205;i++){await act(choice(p,i));await waitValue(p,i+1)}
  assert.deepEqual(await selected(p),expected.slice(0,205));const denied=choice(p,205);assert.equal(await denied.getAttribute('aria-disabled'),'true');assert.match(await denied.getAttribute('aria-description'),/205/);
  const priorEvents=await p.evaluate(()=>selectionDemo.events.length),priorRequests=requests.length;await hitDisabled(p,denied,mobile);assert.equal((await selected(p)).length,205);assert.equal(await p.evaluate(()=>selectionDemo.events.length),priorEvents);assert.equal(requests.length,priorRequests);
  // Keyboard navigates an already-selected accessible option at the cap.
  const input=p.locator('#multi input.xv-input').first();await input.press('ArrowDown');const activeId=await input.getAttribute('aria-activedescendant');assert(activeId);assert.equal(await p.locator('#'+activeId).getAttribute('aria-selected'),'true');await input.press('Enter');await waitValue(p,204);assert.equal(await denied.getAttribute('aria-disabled'),'false');await act(denied);await waitValue(p,205);
  assert.equal(requests.filter(x=>x.path==='page').length,3);assert.equal(requests.filter(x=>x.path==='resolve').length,0);
  await input.press('Escape');await p.waitForFunction(()=>!selectionDemo.widget.isOpen());
  const summary=p.locator('#multi .xv-choice-summary').first();await act(summary);const nav=p.locator('#multi .xv-selection-nav');await nav.getByText('1–40 / 205',{exact:true}).waitFor();assert.equal(await p.locator('#multi span.xv-chip').count(),40);
  const forward=nav.getByRole('button',{name:'Trang mục đã chọn sau',exact:true});if(mobile){const rect=await forward.boundingBox();assert(rect&&rect.width>=44&&rect.height>=44)}
  await act(forward);await nav.getByText('41–80 / 205',{exact:true}).waitFor();assert.equal(await p.locator('#multi span.xv-chip').count(),40);
  await act(nav.getByRole('button',{name:'Trang mục đã chọn trước',exact:true}));await nav.getByText('1–40 / 205',{exact:true}).waitFor();
  await act(p.locator('#multi').getByRole('button',{name:'Bỏ '+name(0),exact:true}));await waitValue(p,204);assert(!(await selected(p)).includes(1));assert((await selected(p)).includes('1'));assert.equal(requests.length,priorRequests);
  await act(p.locator('#multi .xv-choice-summary').first());assert.equal(await p.locator('#multi span.xv-chip').count(),0);

  requests.length=0;await mode(p,act,'unlimited');await open(p,act);
  for(let page=0;page<3;page++){await act(bulk(p));await waitValue(p,(page+1)*100);if(page<2)await next(p,act,(page+1)*100)}
  assert.deepEqual(await selected(p),expected.slice(0,300));assert.equal(requests.filter(x=>x.path==='page').length,3);assert.equal(requests.filter(x=>x.path==='resolve').length,0);await input.press('Escape');await p.waitForFunction(()=>!selectionDemo.widget.isOpen());
  if(process.env.XOM_LARGE_LIMIT_SHOTS){await mkdir(process.env.XOM_LARGE_LIMIT_SHOTS,{recursive:true});await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:process.env.XOM_LARGE_LIMIT_SHOTS+(mobile?'/selection-touch.png':'/selection-desktop.png'),fullPage:true})}

  await mode(p,act,'legacy');await open(p,act);await act(bulk(p));await waitValue(p,100);await next(p,act,100);await act(bulk(p));await waitValue(p,200);await next(p,act,200);assert(await bulk(p).isDisabled());assert.equal(await choice(p,200).getAttribute('aria-disabled'),'true');await hitDisabled(p,choice(p,200),mobile);assert.equal((await selected(p)).length,200);
  await input.press('Escape');await p.waitForFunction(()=>!selectionDemo.widget.isOpen());await mode(p,act,'zero');await open(p,act);assert.equal(await choice(p,0).getAttribute('aria-disabled'),'true');await hitDisabled(p,choice(p,0),mobile);assert.deepEqual(await selected(p),[]);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));assert.deepEqual(errors,[]);await p.close()
 }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('explicit large selection resolves 1200 typed IDs in bounded sequential actual HTTP batches, manual continuation and no page reads',async()=>{
 const {server,url}=await startServer();let b;try{b=await launch();
 for(const mobile of [false,true]){
  const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile}),act=l=>mobile?l.tap():l.click(),requests=[],errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url().includes('/api/selection-limit/'))requests.push({path:r.url().split('/').at(-1),body:r.postDataJSON()})});await p.goto(url+'/demo/selection-limit.html');await p.waitForFunction(()=>window.selectionDemo?.widget);
  await act(p.locator('#preset1200'));await waitValue(p,1200);await p.waitForFunction(()=>selectionDemo.widget.dataItems().length===800&&document.querySelector('#resolved').textContent==='800');
  assert.deepEqual(requests.map(x=>[x.path,x.body.length]),Array(4).fill(['resolve',200]));assert.deepEqual(requests.flatMap(x=>x.body),expected.slice(0,800));
  const more=p.locator('#multi [data-xv-resolve-labels]');await more.waitFor({state:'visible'});assert.equal(await more.innerText(),'Tải tên 400 mục');if(mobile){const r=await more.boundingBox();assert(r&&r.height>=44)}await act(more);
  await p.waitForFunction(()=>selectionDemo.widget.dataItems().length===1200&&document.querySelector('#resolved').textContent==='1200');assert.deepEqual(requests.map(x=>x.body.length),[200,200,200,200,200,200]);assert.deepEqual(requests.flatMap(x=>x.body),expected);
  assert.deepEqual(await p.evaluate(()=>selectionDemo.widget.dataItems().map(x=>x.value)),expected);assert.deepEqual(await p.evaluate(()=>selectionDemo.widget.dataItems().slice(0,2).map(x=>x.label)),[name(0),name(1)]);assert.equal(await p.locator('#reads').textContent(),'0');assert.equal(await more.count(),0);assert.deepEqual(await p.evaluate(()=>selectionDemo.events),[]);assert.deepEqual(errors,[]);
  if(process.env.XOM_LARGE_LIMIT_SHOTS){await mkdir(process.env.XOM_LARGE_LIMIT_SHOTS,{recursive:true});await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:process.env.XOM_LARGE_LIMIT_SHOTS+(mobile?'/selection-1200-touch.png':'/selection-1200-desktop.png'),fullPage:true});await act(p.locator('#multi .xv-choice-summary').first());await p.locator('#multi .xv-selection-nav').getByText('1–40 / 1200',{exact:true}).waitFor();assert.equal(await p.locator('#multi span.xv-chip').count(),40);await p.screenshot({path:process.env.XOM_LARGE_LIMIT_SHOTS+(mobile?'/selection-expanded-touch.png':'/selection-expanded-desktop.png'),fullPage:true})}
  await p.close()
 }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('physical single-flight resolver fences stale batches, validation is atomic, rotate unresolved IDs, rebind and destroy on actual HTTP',async()=>{
 const {server,url}=await startServer();let b;try{b=await launch();const p=await b.newPage();await p.goto(url+'/demo/selection-limit.html');await p.waitForFunction(()=>window.selectionDemo?.widget);
 const out=await p.evaluate(async()=>{
  const {createMultiSelect}=await import('/dist/index.js'),ids=selectionDemo.ids,host=()=>{const h=document.createElement('div');document.body.append(h);return h},delay=ms=>new Promise(r=>setTimeout(r,ms)),until=async(fn)=>{for(let i=0;i<400&&!fn();i++)await delay(5);if(!fn())throw Error('condition timeout')},rpc=async(values,signal)=>{const r=await fetch('/api/selection-limit/resolve',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(values),signal});if(!r.ok)throw Error('HTTP '+r.status);return r.json()},read=async()=>({items:[],total:0});
  let calls=[],errors=[],fail=true,inFlight=0,maxActive=0,meta=0;let node=host();
  let w=createMultiSelect(node,{maxSelectedItems:null,value:ids.slice(0,450),tagMode:'single',paged:{read,resolveValues:async(v,s)=>{calls.push([...v]);inFlight++;maxActive=Math.max(maxActive,inFlight);try{const rows=await rpc(v,s);if(fail&&calls.length===2){const oversized=[...rows,{value:'unauthorized',label:'Unexpected'}];Object.defineProperty(oversized,'0',{get(){throw Error('Oversized packet was inspected')}});return oversized}return rows}finally{inFlight--}}},onError:e=>errors.push(e.message)});
  w.subscribeValue(()=>meta++);await until(()=>errors.length===1);const atomic={known:w.dataItems().length,errors:[...errors],requests:calls.map(x=>x.length),value:w.value().length,meta};fail=false;await w.resolveSelection();const recovered={known:w.dataItems().length,requestLengths:calls.map(x=>x.length),maxActive,meta};w.destroy();node.remove();

  // Initial provider ignores AbortSignal after actual network response. More
  // recent changes and rebind remain queued until that physical call settles.
  calls=[];errors=[];let release,heldSignal,active=0,peak=0,oldArrived=false;node=host();
  w=createMultiSelect(node,{maxSelectedItems:null,value:ids.slice(0,450),tagMode:'single',paged:{read,resolveValues:async(v,s)=>{calls.push(['old',v.length]);heldSignal=s;active++;peak=Math.max(peak,active);const rows=await rpc(v);oldArrived=true;await new Promise(r=>release=r);active--;return rows.map(x=>({...x,label:'OLD '+x.label}))}},onError:e=>errors.push(e.message)});
  meta=0;w.subscribeValue(()=>meta++);await until(()=>oldArrived&&!!release);w.setValue(ids.slice(100,550));w.setValue(ids.slice(200,650));w.setDataSource({paged:{read,resolveValues:async(v,s)=>{calls.push(['new',v.length]);active++;peak=Math.max(peak,active);try{return (await rpc(v,s)).map(x=>({...x,label:'NEW '+x.label}))}finally{active--}}}});const pending=w.resolveSelection();await delay(50);const before={calls:[...calls],aborted:heldSignal.aborted,known:w.dataItems().length,meta};release();await pending;
  const after={calls:[...calls],peak,known:w.dataItems().length,values:w.value(),labels:w.dataItems().map(x=>x.label.startsWith('NEW ')),errors:[...errors],meta};w.destroy();node.remove();

  // Missing labels from the first 800-ID window do not starve later labels.
  calls=[];node=host();w=createMultiSelect(node,{maxSelectedItems:null,value:ids,tagMode:'single',paged:{read,resolveValues:async(v,s)=>{calls.push([...v]);const rows=await rpc(v,s);return calls.length<=4?rows.slice(1):rows}}});
  await until(()=>w.dataItems().length===796);await w.resolveSelection();const rotate={known:w.dataItems().length,firstLater:calls[4][0],lengths:calls.map(x=>x.length)};let getter=0;const invalid=[];for(const options of [{maxBatches:0},{maxBatches:21},{maxBatches:Infinity},{get maxBatches(){getter++;return 1}},{extra:1}]){try{await w.resolveSelection(options);invalid.push(false)}catch{invalid.push(true)}};w.destroy();node.remove();

  // Destroy while a later chunk has returned but not yet been accepted.
  node=host();calls=[];errors=[];let die,secondSignal;w=createMultiSelect(node,{maxSelectedItems:null,value:ids.slice(0,450),tagMode:'single',paged:{read,resolveValues:async(v,s)=>{calls.push(v.length);const rows=await rpc(v);if(calls.length===2){secondSignal=s;await new Promise(r=>die=r)}return rows}},onError:e=>errors.push(e.message)});const dying=w.resolveSelection();await until(()=>!!die);const staged=w.dataItems().length;w.destroy();die();await dying;const destroyed={calls:[...calls],staged,aborted:secondSignal.aborted,children:node.childElementCount,errors:[...errors]};node.remove();

  // Legacy source switches continue to enforce their existing remote cap.
  const local=ids.slice(0,201).map(value=>({value,label:String(value)}));node=host();const legacy=createMultiSelect(node,{items:local,value:local.map(x=>x.value),tagMode:'single'});let legacyRejected=false;try{legacy.setDataSource({paged:{read}})}catch{legacyRejected=true}const preserved=legacy.value().length;legacy.destroy();node.remove();
  node=host();const explicit=createMultiSelect(node,{items:local,value:local.map(x=>x.value),maxSelectedItems:null,tagMode:'single'});explicit.setDataSource({paged:{read}});const explicitPreserved=explicit.value().length;explicit.destroy();node.remove();
  return{atomic,recovered,before,after,rotate,invalid,getter,destroyed,legacyRejected,preserved,explicitPreserved}
 });
 assert.deepEqual(out.atomic,{known:0,errors:['Invalid choice resolution'],requests:[200,200],value:450,meta:0});assert.deepEqual(out.recovered,{known:450,requestLengths:[200,200,200,200,50],maxActive:1,meta:1});
 assert.deepEqual(out.before,{calls:[['old',200]],aborted:true,known:0,meta:3});assert.equal(out.after.meta,out.before.meta+1);assert.deepEqual(out.after.calls,[['old',200],['new',200],['new',200],['new',50]]);assert.equal(out.after.peak,1);assert.equal(out.after.known,450);assert.deepEqual(out.after.values,expected.slice(200,650));assert(out.after.labels.every(Boolean));assert.deepEqual(out.after.errors,[]);
 assert.deepEqual(out.rotate,{known:1200,firstLater:expected[800],lengths:[200,200,200,200,200,200,4]});assert.deepEqual(out.invalid,Array(5).fill(true));assert.equal(out.getter,0);assert.deepEqual(out.destroyed,{calls:[200,200],staged:0,aborted:true,children:0,errors:[]});assert(out.legacyRejected);assert.equal(out.preserved,201);assert.equal(out.explicitPreserved,201);await p.close()
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('10000 typed selected values keep bounded actual chip DOM, no hidden reads and mobile navigation/removal',async()=>{
 const {server,url}=await startServer();let b;try{b=await launch();const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await p.goto(url+'/demo/selection-limit.html');const m=await p.evaluate(async()=>{const {createMultiSelect}=await import('/dist/index.js'),h=document.createElement('div');h.id='huge-limit';document.querySelector('main').prepend(h);const ids=Array.from({length:10000},(_,i)=>i%2?String(i>>1):i>>1);let reads=0;const t=performance.now(),w=createMultiSelect(h,{maxSelectedItems:null,value:ids,tagMode:'single',paged:{read:async()=>{reads++;throw Error('Unexpected read')}}});window.hugeLimit={w,ids,get reads(){return reads}};return{ms:performance.now()-t,count:w.value().length,initialChips:h.querySelectorAll('span.xv-chip').length}});
 console.log('Touch 10k initial selection:',m);assert.equal(m.count,10000);assert.equal(m.initialChips,0);await p.locator('#huge-limit .xv-choice-summary').tap();const nav=p.locator('#huge-limit .xv-selection-nav');await nav.getByText('1–40 / 10000',{exact:true}).waitFor();assert.equal(await p.locator('#huge-limit span.xv-chip').count(),40);await nav.getByRole('button',{name:'Trang mục đã chọn sau'}).tap();await nav.getByText('41–80 / 10000',{exact:true}).waitFor();assert.equal(await p.locator('#huge-limit span.xv-chip').count(),40);
 const remove=p.locator('#huge-limit').getByRole('button',{name:'Bỏ 20',exact:true}).first(),removeBox=await remove.boundingBox();assert(removeBox&&removeBox.width>=44&&removeBox.height>=44);assert(await nav.getByRole('button',{name:'Thu gọn lựa chọn'}).isVisible());await remove.tap();const result=await p.evaluate(()=>({count:hugeLimit.w.value().length,number:hugeLimit.w.value().includes(20),string:hugeLimit.w.value().includes('20'),reads:hugeLimit.reads,width:document.documentElement.scrollWidth,view:innerWidth}));assert.deepEqual([result.count,result.number,result.string,result.reads],[9999,false,true,0]);assert(result.width<=result.view+2);await p.close()
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('explicit large cap in remote virtual range and shared DataSource adapter keeps bounded queries and committed Grid scope', {timeout:120000},async()=>{
 const {server,url}=await startServer();let b;try{b=await launch();const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const requests=[];p.on('request',r=>{if(r.url().includes('/api/selection-limit/')||r.url().includes('/api/choice-adapter'))requests.push({path:r.url().split('/').at(-1),body:r.postDataJSON()})});await p.goto(url+'/demo/selection-limit.html');await p.waitForFunction(()=>window.selectionDemo?.widget);
 await p.evaluate(async()=>{const {createMultiSelect}=await import('/dist/index.js'),h=document.createElement('div');h.id='range-limit';document.querySelector('main').prepend(h);const http=async(path,body,signal)=>{const r=await fetch('/api/selection-limit/'+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),signal});if(!r.ok)throw Error('HTTP '+r.status);return r.json()};window.rangeLimit=createMultiSelect(h,{maxSelectedItems:211,value:selectionDemo.ids.slice(0,210),tagMode:'single',paged:{pageSize:100,scroll:{itemHeight:40,maxPages:4},read:(q,s)=>http('page',q,s),resolveValues:(ids,s)=>http('resolve',ids,s)}})});
 await p.waitForFunction(()=>rangeLimit.dataItems().length===210);await p.locator('#range-limit .xv-control>button').last().tap();await p.waitForFunction(()=>rangeLimit.getRangeState().settled);await p.evaluate(()=>rangeLimit.scrollToIndex(900));await p.waitForFunction(()=>rangeLimit.getRangeState().settled&&rangeLimit.dataItem(900)?.value===451);
 const popup=p.locator('#range-limit .xv-popup'),far=popup.getByRole('option',{name:name(900),exact:true});await far.tap();await p.waitForFunction(()=>rangeLimit.value().length===211);assert.equal(await popup.getByRole('option',{name:name(901),exact:true}).getAttribute('aria-disabled'),'true');assert.deepEqual(await p.evaluate(()=>rangeLimit.value()),[...expected.slice(0,210),expected[900]]);assert(requests.filter(r=>r.path==='page').every(r=>r.body.take<=100));assert.deepEqual(requests.filter(r=>r.path==='resolve').map(r=>r.body.length),[200,10]);
 await p.evaluate(()=>rangeLimit.destroy());requests.length=0;
 const result=await p.evaluate(async()=>{const {DataSource,createMultiSelect}=await import('/dist/index.js'),h=document.createElement('div');document.body.append(h);const ds=new DataSource({transport:{read:{url:'/api/choice-adapter',method:'POST'}},filter:{field:'active',operator:'eq',value:true},sort:[{field:'label',dir:'asc'}],pageSize:5});await ds.read();const before=ds.snapshot,ids=Array.from({length:300},(_,i)=>i).filter(i=>i%10!==9).slice(0,240).map(i=>i===1?'1':i+1);const errors=[];const widget=createMultiSelect(h,{maxSelectedItems:null,value:ids,tagMode:'single',dataSource:ds,dataTextField:'label',dataValueField:'id',dataSourcePaging:{pageSize:40},onError:e=>errors.push(e.message)});await widget.resolveSelection();const after=ds.snapshot,rows=widget.dataItems().map(x=>x.value);const out={before,after,ids,rows,errors};widget.destroy();ds.dispose();h.remove();return out});
 assert.deepEqual(result.rows,result.ids);assert.deepEqual(result.after,result.before);assert.deepEqual(result.errors,[]);const adapter=requests.filter(r=>r.path==='choice-adapter');assert.deepEqual(adapter.map(r=>r.body.take),[5,200,40]);const flatten=f=>f?.filters?f.filters.flatMap(flatten):f?[f]:[];assert.equal(adapter.slice(1).flatMap(r=>flatten(r.body.filter).filter(f=>f.field==='id')).length,240);assert(adapter.slice(1).every(r=>flatten(r.body.filter).some(f=>f.field==='active'&&f.value===true)));assert(adapter.slice(1).flatMap(r=>flatten(r.body.filter).filter(f=>f.field==='id')).every(f=>f.strictType===true));await p.close()
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});
