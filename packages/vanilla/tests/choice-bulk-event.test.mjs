import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';

test('MultiSelect selectAllChange is an atomic cancellable loaded-scope header event on desktop and touch',{timeout:180000},async()=>{
 const {server,url}=await startServer();let browser;
 try{
 browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
 for(const mobile of [false,true]){
  const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/choices.html');
  await p.evaluate(async()=>{
   const x=await import('/dist/index.js'),root=document.querySelector('main');root.replaceChildren();const host=document.createElement('section');host.id='bulkcase';host.style.maxWidth='420px';root.append(host);window.bulkcase={x,host,log:[],queries:[],bad:[],mode:'accept'};
   window.mountBulk=({remote,cap=4,values=[99,1],checkboxes=true}={})=>{
    const c=bulkcase;c.w?.destroy();c.log=[];c.queries=[];c.mode='accept';
    const items=[{value:1,label:'Number'},{value:'1',label:'String'},{value:2,label:'Disabled',disabled:true},{value:3,label:'Three'}];
    const source=remote?{paged:{pageSize:20,...(remote==='range'?{scroll:{itemHeight:44,maxHeight:176,maxPages:4}}:{}),read:async(q,signal)=>{c.queries.push(q);const r=await fetch('/api/choices?'+new URLSearchParams({term:q.term,offset:q.offset,take:q.take,filter:q.filter,ignoreCase:q.ignoreCase}),{signal});return r.json()}}}:{items};
    c.w=x.createMultiSelect(host,{...source,value:values,checkboxes,selectAll:true,maxSelected:cap,selectAllChange:function(e){
     c.log.push(['pre',e.checked,e.loadedCount,e.selectedCount,e.defaultAvailable,this.value()]);
     if(this!==c.w||e.sender!==this||e.scope!=='loaded'||!Object.isFrozen(e)||e.defaultPrevented)c.bad.push('event');
     if(c.mode==='veto'){e.preventDefault();if(!e.defaultPrevented)c.bad.push('veto')}
     if(c.mode==='false')return false;
     if(c.mode==='custom'){e.preventDefault();this.setValue([99,3])}
     if(c.mode==='replace'){this.setItems([{value:7,label:'New'}])}
     if(c.mode==='commit')this.setValue([777]);
     if(c.mode==='nested'&&this.selectAllLoaded())c.bad.push('nested');
     if(c.mode==='close')this.close();
     if(c.mode==='throw')throw new Error('expected bulk veto');
    },onSelect:i=>{c.log.push(['select',i.value]);return c.mode!=='upstream'||i.value!==3},onDeselect:i=>{c.log.push(['remove',i.value]);return c.mode!=='downstream'||i.value!=='1'},onChange:(v,e)=>c.log.push(['change',v,e.source]),onSelectAllChange:e=>{c.log.push(['post',e.selected,[...e.ids],e.loadedCount]);e.ids.push(999)},onError:e=>c.log.push(['error',String(e)])});
   }
  });
  const h=p.locator('#bulkcase'),input=h.locator('input.xv-input'),header=h.locator('.xv-choice-bulk button'),select=h.getByRole('button',{name:'Mở danh sách'}),action=l=>mobile?l.tap():l.click(),value=()=>p.evaluate(()=>bulkcase.w.value()),log=()=>p.evaluate(()=>bulkcase.log.splice(0)),mode=m=>p.evaluate(m=>bulkcase.mode=m,m);
  const mount=async opts=>{await p.evaluate(o=>mountBulk(o),opts);await action(select);await header.waitFor({state:'visible'});if(opts?.remote==='range')await p.waitForFunction(()=>bulkcase.w.getRangeState()?.settled);else if(opts?.remote)await p.waitForFunction(()=>bulkcase.w.getPageState().settled)};
  await mount({});assert.equal(await header.getAttribute('aria-checked'),'mixed');assert.match(await header.innerText(),/3/);assert.match(await header.getAttribute('aria-description'),/Chỉ mục đã tải/);
  const shape=await header.evaluate(e=>({role:e.role,mark:e.querySelector('.xv-choice-bulk-check').getBoundingClientRect().width,height:e.getBoundingClientRect().height,mixed:!!e.querySelector('.xv-bulk-mixed-mark')}));assert.equal(shape.role,'checkbox');assert.equal(shape.mark,18);assert(shape.height>=(mobile?44:36));assert(shape.mixed);
  await mode('veto');await action(header);assert.deepEqual(await log(),[['pre',true,3,1,true,[99,1]]]);assert.deepEqual(await value(),[99,1]);
  await mode('false');await action(header);assert.deepEqual(await log(),[['pre',true,3,1,true,[99,1]]]);
  await mode('upstream');await action(header);assert.deepEqual(await log(),[['pre',true,3,1,true,[99,1]],['select','1'],['select',3]]);assert.deepEqual(await value(),[99,1]);
  await mode('accept');await input.focus();await input.press('Tab');assert(await header.evaluate(e=>document.activeElement===e));await header.press('Space');assert.deepEqual(await value(),[99,1,'1',3]);assert.deepEqual(await log(),[['pre',true,3,1,true,[99,1]],['select','1'],['select',3],['change',[99,1,'1',3],'bulk'],['post',true,['1',3],3]]);assert.equal(await header.getAttribute('aria-checked'),'true');assert(await header.evaluate(e=>document.activeElement===e));
  await mode('downstream');await header.press('Enter');assert.deepEqual(await log(),[['pre',false,3,3,true,[99,1,'1',3]],['remove',1],['remove','1']]);assert.deepEqual(await value(),[99,1,'1',3]);
  await mode('accept');await header.press('Enter');assert.deepEqual(await value(),[99]);assert.deepEqual(await log(),[['pre',false,3,3,true,[99,1,'1',3]],['remove',1],['remove','1'],['remove',3],['change',[99],'bulk'],['post',false,[1,'1',3],3]]);assert.equal(await header.getAttribute('aria-checked'),'false');await header.press('Shift+Tab');assert(await input.evaluate(e=>document.activeElement===e));
  assert(await p.evaluate(()=>bulkcase.w.selectAllLoaded()));assert(!(await log()).some(e=>e[0]==='pre'));assert.deepEqual(await value(),[99,1,'1',3]);
  await mount({cap:2});assert(!await header.isDisabled());assert.equal(await header.getAttribute('data-xv-bulk-default'),'false');await action(header);assert.deepEqual(await log(),[['pre',true,3,1,false,[99,1]]]);assert.deepEqual(await value(),[99,1]);await mode('custom');await action(header);assert.deepEqual(await value(),[99,3]);assert.deepEqual(await log(),[['pre',true,3,1,false,[99,1]]]);
  for(const m of ['commit','replace','close','throw','nested']){
   await mount({});await mode(m);await action(header);const out=await log();assert.equal(out[0][0],'pre');
   if(m==='nested'){assert.deepEqual(await value(),[99,1,'1',3]);assert.equal(out.filter(e=>e[0]==='pre').length,1);assert.equal(out.filter(e=>e[0]==='post').length,1)}
   else {assert.deepEqual(await value(),m==='commit'?[777]:[99,1]);assert(!out.some(e=>e[0]==='post'))}
  }
  await mount({remote:'page',cap:20,values:[99999]});await mode('veto');await action(header);assert.deepEqual(await value(),[99999]);assert.equal(await p.evaluate(()=>bulkcase.queries.length),1);await log();await mode('accept');await action(header);const first=await value();assert.equal(first.length,20);assert(first.includes(1)&&first.includes('1')&&first.includes(99999)&&!first.includes(5));assert.equal(await p.evaluate(()=>bulkcase.queries.length),1);await log();await action(h.getByRole('button',{name:'Trang sau'}));await p.waitForFunction(()=>bulkcase.w.getPageState().settled&&bulkcase.w.getPageState().offset===20);await action(header);assert.deepEqual(await value(),first);assert.equal((await log())[0][4],false);assert.equal(await p.evaluate(()=>bulkcase.queries.length),2);
  await mount({remote:'range',cap:200,values:[99999],checkboxes:false});assert.equal(await header.getAttribute('role'),null);await p.evaluate(()=>bulkcase.w.scrollToIndex(80000));await p.waitForFunction(()=>bulkcase.w.getRangeState()?.settled&&bulkcase.w.dataItem(80000)?.value===80001);await header.waitFor({state:'visible'});
  const scope=await p.evaluate(()=>bulkcase.w.items().map(e=>bulkcase.w.dataItem(e)).filter(i=>i&&!i.disabled).map(i=>i.value));assert(scope.includes(80001));assert(scope.length<120);await action(header);assert.deepEqual(new Set(await value()),new Set([99999,...scope]));assert.equal((await log())[0][2],scope.length);assert(await p.evaluate(()=>bulkcase.queries.length<=8&&bulkcase.queries.every(q=>q.take===20)));assert.deepEqual(await p.evaluate(()=>bulkcase.bad),[]);assert.deepEqual(errors,[]);await p.close();
 }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});

test('MultiSelect complete local source scope selects filtered-out typed IDs atomically on desktop and touch',{timeout:120000},async()=>{
 const {server,url}=await startServer();let browser;
 try{browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
 for(const mobile of [false,true]){
  const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile});await p.goto(url+'/demo/choices.html');
  await p.evaluate(async()=>{const x=await import('/dist/index.js'),host=document.createElement('div');document.querySelector('main').replaceChildren(host);host.id='complete';host.style.maxWidth='400px';window.c={events:[],veto:false};c.w=x.createMultiSelect(host,{items:[{value:1,label:'Apples'},{value:'1',label:'Oranges'},{value:3,label:'Disabled',disabled:true},{value:4,label:'Banana'}],value:[1],checkboxes:true,selectAll:true,selectAllScope:'source',debounceMs:20,selectAllChange:e=>{c.events.push([e.scope,e.loadedCount,e.selectedCount,e.defaultAvailable]);if(c.veto)e.preventDefault()}})});
  const h=p.locator('#complete'),input=h.locator('input.xv-input'),header=h.locator('.xv-choice-bulk button'),act=l=>mobile?l.tap():l.click();
  await act(h.getByRole('button',{name:'Mở danh sách'}));await header.waitFor();await input.fill('Orange');await h.getByRole('option',{name:'Oranges',exact:true}).waitFor();
  assert.equal(await h.getByRole('option',{name:'Apples',exact:true}).count(),0);assert.equal(await header.getAttribute('aria-checked'),'mixed');
  await p.evaluate(()=>c.veto=true);await act(header);assert.deepEqual(await p.evaluate(()=>c.w.value()),[1]);await p.evaluate(()=>c.veto=false);await act(header);assert.deepEqual(await p.evaluate(()=>c.w.value()),[1,'1',4]);assert.equal(await header.getAttribute('aria-checked'),'true');
  await p.screenshot({path:'artifacts/alpha199-source-'+(mobile?'touch':'desktop')+'.png'});await act(header);assert.deepEqual(await p.evaluate(()=>c.w.value()),[]);assert.deepEqual(await p.evaluate(()=>c.events),[['source',3,1,true],['source',3,1,true],['source',3,3,true]]);
  assert(await p.evaluate(()=>c.w.selectAllLoaded(true)));assert.deepEqual(await p.evaluate(()=>c.w.value()),['1']);assert(await p.evaluate(()=>c.w.selectAllSource(true)));assert.deepEqual(await p.evaluate(()=>c.w.value()),['1',1,4]);await p.close()
 }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});

test('MultiSelect source scope verifies complete bounded HTTP page and refuses changed or unknown remote scope on desktop and touch',{timeout:120000},async()=>{
 const {server,url}=await startServer();let browser;
 try{browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
 for(const mobile of [false,true]){
  const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile});await p.goto(url+'/demo/choices.html');
  await p.evaluate(async()=>{const x=await import('/dist/index.js'),host=document.createElement('div');document.querySelector('main').replaceChildren(host);host.id='complete-remote';host.style.maxWidth='400px';const c=window.c={events:[],reads:[],fault:'',custom:false};c.mount=fixture=>{c.w?.destroy();c.events=[];c.reads=[];c.w=x.createMultiSelect(host,{paged:{pageSize:20,read:async(q,signal)=>{c.reads.push({...q});const r=await fetch('/api/choices?'+new URLSearchParams({...q,fixture,fault:c.fault}),{signal});return r.json()}},checkboxes:true,selectAll:true,selectAllScope:'source',debounceMs:20,selectAllChange(e){c.events.push([e.scope,e.loadedCount,e.selectedCount,e.defaultAvailable]);if(c.custom){e.preventDefault();this.setValue([99999])}}})};c.mount('bulk')});
  const h=p.locator('#complete-remote'),input=h.locator('input.xv-input'),header=h.locator('.xv-choice-bulk button'),act=l=>mobile?l.tap():l.click(),open=()=>act(h.getByRole('button',{name:'Mở danh sách'}));
  await open();await header.waitFor();await p.waitForFunction(()=>c.w.getPageState().settled);assert.equal(await header.getAttribute('data-xv-bulk-default'),'true');
  await input.fill('000002');await h.getByRole('option',{name:'Mặt hàng 000002',exact:true}).waitFor();await act(header);
  assert.deepEqual(await p.evaluate(()=>c.w.value()),[1,'1',3,4,6,7,8]);assert.equal(await header.getAttribute('aria-checked'),'true');assert.equal(await p.evaluate(()=>c.reads.length),2);
  await p.screenshot({path:'artifacts/alpha200-source-'+(mobile?'touch':'desktop')+'.png'});
  await p.evaluate(()=>c.fault='revision');await input.fill('000003');await h.getByRole('option',{name:'Mặt hàng 000003',exact:true}).waitFor();assert.equal(await header.getAttribute('data-xv-bulk-default'),'false');await act(header);assert.deepEqual(await p.evaluate(()=>c.w.value()),[1,'1',3,4,6,7,8]);assert.deepEqual(await p.evaluate(()=>c.events.at(-1)),['source',0,0,false]);
  await p.evaluate(()=>{c.fault='';c.mount('')});await open();await header.waitFor();await p.waitForFunction(()=>c.w.getPageState().settled);assert.equal(await header.getAttribute('data-xv-bulk-default'),'false');
  await act(header);assert.deepEqual(await p.evaluate(()=>c.w.value()),[]);await p.evaluate(()=>c.custom=true);await act(header);assert.deepEqual(await p.evaluate(()=>c.w.value()),[99999]);assert.equal(await p.evaluate(()=>c.reads.length),1);
  assert(await p.evaluate(()=>c.reads.every(r=>r.take===20&&r.offset===0)));await p.close()
 }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});

test('MultiSelect source-wide local 100k and complete verified virtual HTTP range retain bounded DOM and reject incomplete scope on desktop and touch',{timeout:180000},async()=>{
 const {server,url}=await startServer();let browser;
 try{browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
 for(const mobile of [false,true]){
  const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile});await p.goto(url+'/demo/choices.html');
  await p.evaluate(async()=>{const x=await import('/dist/index.js'),host=document.createElement('div');document.querySelector('main').replaceChildren(host);host.id='scope-range';host.style.maxWidth='400px';const c=window.c={reads:[],events:[],veto:false};c.mount=(mode,fixture='bulk')=>{c.w?.destroy();c.reads=[];c.events=[];const source=mode==='local'?{items:Array.from({length:100000},(_,i)=>({value:i===1?'0':i,label:'Local '+String(i).padStart(6,'0'),disabled:i===5})),virtual:{itemHeight:44,maxHeight:176}}:{paged:{pageSize:4,scroll:{itemHeight:44,maxHeight:220,maxPages:4,overscan:2},read:async(q,signal)=>{c.reads.push({...q});const r=await fetch('/api/choices?'+new URLSearchParams({...q,fixture}),{signal});return r.json()}}};c.w=x.createMultiSelect(host,{...source,maxSelectedItems:null,checkboxes:true,selectAll:true,selectAllScope:'source',tagMode:'single',debounceMs:20,selectAllChange(e){c.events.push([e.scope,e.loadedCount,e.selectedCount,e.defaultAvailable]);if(c.veto)e.preventDefault()}})};c.mount('local')});
  const h=p.locator('#scope-range'),input=h.locator('input.xv-input'),header=h.locator('.xv-choice-bulk button'),act=l=>mobile?l.tap():l.click(),open=()=>act(h.getByRole('button',{name:'Mở danh sách'}));
  await open();await header.waitFor();await input.fill('099999');await h.getByRole('option',{name:'Local 099999',exact:true}).waitFor();await act(header);assert.deepEqual(await p.evaluate(()=>[c.w.value().length,c.w.value()[0],c.w.value()[1],c.w.value().at(-1),c.w.value().includes(5)]),[99999,0,'0',99999,false]);assert.equal(await input.inputValue(),'099999');assert(await h.locator('.xv-chip').count()<=9);await p.screenshot({path:'artifacts/alpha201-source-'+(mobile?'touch':'desktop')+'.png'});await act(header);assert.deepEqual(await p.evaluate(()=>c.w.value()),[]);
  await p.evaluate(()=>c.mount('remote'));await open();await p.waitForFunction(()=>c.w.getRangeState().settled&&c.w.getRangeState().cachedPages===2);await header.waitFor();assert.equal(await header.getAttribute('data-xv-bulk-default'),'true');
  await input.fill('000002');await p.waitForFunction(()=>c.w.getRangeState().settled&&c.w.getRangeState().term==='000002');await act(header);assert.deepEqual(await p.evaluate(()=>c.w.value()),[1,'1',3,4,6,7,8]);assert.equal(await header.getAttribute('aria-checked'),'true');assert(await p.evaluate(()=>c.reads.every(q=>q.take===4)&&c.reads.length<=4));
  await p.evaluate(()=>c.mount('remote',''));await open();await p.waitForFunction(()=>c.w.getRangeState().settled);await header.waitFor();assert.equal(await header.getAttribute('data-xv-bulk-default'),'false');const before=await p.evaluate(()=>c.reads.length);await act(header);assert.deepEqual(await p.evaluate(()=>c.w.value()),[]);assert.equal(await p.evaluate(()=>c.reads.length),before);assert.deepEqual(await p.evaluate(()=>c.events.at(-1)),['source',0,0,false]);await p.close()
 }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});

test('complete source bulk proof survives verified first-binding reuse and failed rebind without extra HTTP on desktop and touch',{timeout:150000},async()=>{
 const {server,url}=await startServer();let browser;
 try{browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
 for(const mobile of [false,true]){
  const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile});await p.goto(url+'/demo/choices.html');
  await p.evaluate(async()=>{const x=await import('/dist/index.js'),host=document.createElement('div');document.querySelector('main').replaceChildren(host);host.id='reuse-bulk';host.style.maxWidth='400px';const c=window.c={reads:[]};c.mount=range=>{c.w?.destroy();c.reads=[];c.w=x.createMultiSelect(host,{paged:{pageSize:range?4:20,...(range?{scroll:{itemHeight:44,maxHeight:220,maxPages:4,overscan:2}}:{}),read:async(q,signal)=>{c.reads.push(q);const r=await fetch('/api/choices?'+new URLSearchParams({...q,fixture:'bulk'}),{signal});return r.json()}},checkboxes:true,selectAll:true,selectAllScope:'source',openMode:'reuse',debounceMs:20})};c.mount(false)});
  const h=p.locator('#reuse-bulk'),header=h.locator('.xv-choice-bulk button'),act=l=>mobile?l.tap():l.click(),open=()=>act(h.getByRole('button',{name:'Mở danh sách'}));
  for(const range of [false,true]){
   await p.evaluate(r=>c.mount(r),range);await open();await header.waitFor();await p.waitForFunction(r=>r?c.w.getRangeState().settled&&c.w.getRangeState().cachedPages===2:c.w.getPageState().settled,range);assert.equal(await header.getAttribute('data-xv-bulk-default'),'true');const count=await p.evaluate(()=>c.reads.length);await p.evaluate(()=>c.w.close());await open();await header.waitFor();assert.equal(await header.getAttribute('data-xv-bulk-default'),'true');assert.equal(await p.evaluate(()=>c.reads.length),count);const reject=await p.evaluate(()=>{try{c.w.setDataSource({dataSource:{data:[{id:1,label:null}]}});return false}catch{return true}});assert(reject);assert.equal(await header.getAttribute('data-xv-bulk-default'),'true');await act(header);assert.deepEqual(await p.evaluate(()=>c.w.value()),[1,'1',3,4,6,7,8]);assert.equal(await p.evaluate(()=>c.reads.length),count);await p.evaluate(()=>c.w.close())
  }await p.close()
 }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
