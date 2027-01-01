import test from 'node:test';import assert from 'node:assert/strict';import {chromium} from 'playwright-core';import sp from '@sparticuz/chromium';import {startServer} from '../demo/server.mjs';import {mkdir} from 'node:fs/promises';
const launch=async()=>chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
const inp=(p,id)=>p.locator('#'+id+' input.xv-input');
const options=(p,id)=>p.locator('#'+id+' [role=option]');
const active=(p,id)=>p.locator('#'+id+' [role=option][data-active=true]');
const open=(p,id)=>p.locator('#'+id+' .xv-control>button').last().click();
const selected=(p,id)=>inp(p,id).evaluate(e=>({value:e.value,start:e.selectionStart,end:e.selectionEnd}));
test('empty-term gating, highlight, actual typing and suggestion commit, keyboard veto',async()=>{const{server,url}=await startServer();let b;try{b=await launch();await mkdir('artifacts',{recursive:true});const p=await b.newPage({viewport:{width:1280,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/choice-search.html');await p.waitForFunction(()=>window.widgets);assert.equal(await inp(p,'drop').getAttribute('title'),'Tìm món ăn');await open(p,'drop');assert.equal(await options(p,'drop').count(),4);await inp(p,'drop').fill('T');await p.waitForFunction(()=>widgets.drop.getItems().length===0);assert.equal(await options(p,'drop').count(),0);await inp(p,'drop').fill('');await p.waitForFunction(()=>widgets.drop.getItems().length===4);await inp(p,'drop').press('Escape');
await open(p,'multi');assert.equal(await options(p,'multi').count(),0);assert.match(await p.locator('#multi .xv-list-message').textContent(),/Nhập ít nhất 2 ký tự/);await inp(p,'multi').fill('Tr');await active(p,'multi').waitFor();assert.equal(await active(p,'multi').textContent(),'Trà sen');assert.deepEqual(await p.evaluate(()=>widgets.multi.value()),[]);await inp(p,'multi').press('Enter');assert.deepEqual(await p.evaluate(()=>widgets.multi.value()),[2]);await inp(p,'multi').press('Escape');
await inp(p,'auto').focus();await inp(p,'auto').pressSequentially('Tr');await p.waitForFunction(()=>widgets.auto.input.value==='Trà sen');assert.deepEqual(await selected(p,'auto'),{value:'Trà sen',start:2,end:7});assert.equal(await p.evaluate(()=>widgets.auto.value()),'');assert.equal(await active(p,'auto').getAttribute('aria-selected'),'false');assert.deepEqual(await p.evaluate(()=>widgets.events),[]);await p.screenshot({path:'artifacts/alpha24-suggest-desktop.png'});await inp(p,'auto').press('Backspace');await p.waitForFunction(()=>widgets.auto.getItems().length===3);assert.equal(await inp(p,'auto').inputValue(),'Tr');await inp(p,'auto').pressSequentially('à');await p.waitForFunction(()=>widgets.auto.input.value==='Trà sen');await inp(p,'auto').press('Enter');assert.equal(await p.evaluate(()=>widgets.auto.value()),'Trà sen');assert.deepEqual(await p.evaluate(()=>widgets.events),['Trà sen']);
await inp(p,'auto').fill('Cà');await p.waitForFunction(()=>widgets.auto.input.value==='Cà phê');await inp(p,'auto').press('Escape');assert.equal(await inp(p,'auto').inputValue(),'Trà sen');assert.deepEqual(await p.evaluate(()=>widgets.events),['Trà sen']);await inp(p,'auto').fill('Cà');await p.waitForFunction(()=>widgets.auto.input.value==='Cà phê');await inp(p,'auto').press('Tab');assert.equal(await p.evaluate(()=>widgets.auto.value()),'Cà phê');assert.deepEqual(await p.evaluate(()=>widgets.events),['Trà sen','Cà phê']);
await p.evaluate(()=>{widgets.auto.setValue('');widgets.auto.suggest('Trà gừng')});assert.deepEqual(await selected(p,'auto'),{value:'Trà gừng',start:0,end:8});assert.equal(await p.evaluate(()=>widgets.auto.value()),'');await inp(p,'auto').press('Enter');assert.equal(await p.evaluate(()=>widgets.auto.value()),'Trà gừng');await inp(p,'auto').fill('Tr');await p.waitForFunction(()=>widgets.auto.input.value==='Trà sen');await p.locator('#outside').click();assert.notEqual(await p.evaluate(()=>widgets.auto.value()),'Trà sen');await p.evaluate(()=>widgets.auto.setValue(''));
await open(p,'keys');await active(p,'keys').waitFor();assert.equal(await active(p,'keys').textContent(),'Trà sen');await inp(p,'keys').press('ArrowDown');assert.equal(await active(p,'keys').textContent(),'Trà sen');await inp(p,'keys').press('Escape');assert(await p.evaluate(()=>widgets.keys.isOpen()));await inp(p,'keys').press('ArrowUp');assert.equal(await active(p,'keys').textContent(),'Cà phê');await inp(p,'keys').press('Enter');assert.deepEqual(await p.evaluate(()=>widgets.keys.value()),[4]);await p.locator('#outside').click();assert(!await p.evaluate(()=>widgets.keys.isOpen()));assert.deepEqual(errors,[]);
}finally{await b?.close();await new Promise(r=>server.close(r))}});
test('remote 100k bounded search, stale requests, adaptive range, IME and programmatic guards',async()=>{const{server,url}=await startServer();let b;try{b=await launch();const p=await b.newPage({viewport:{width:1280,height:900}});await p.goto(url+'/demo/choice-search.html');await p.waitForFunction(()=>window.widgets);await open(p,'combo');await p.waitForFunction(()=>widgets.combo.getPageState().settled);assert.equal(await p.evaluate(()=>widgets.combo.getPageState().total),100000);assert.equal(await p.evaluate(()=>widgets.requests[0].take),30);assert.equal(await active(p,'combo').textContent(),'Mặt hàng 000002');const before=await p.evaluate(()=>widgets.requests.length);await inp(p,'combo').fill('M');await p.waitForFunction(()=>!widgets.combo.getPageState().loading&&widgets.combo.getItems().length===0);assert.equal(await p.evaluate(()=>widgets.requests.length),before);await inp(p,'combo').fill('Mặ');await p.waitForFunction(()=>widgets.requests.some(q=>q.term==='Mặ'));await inp(p,'combo').fill('Mặt hàng 09999');await p.waitForFunction(()=>widgets.combo.input.value==='Mặt hàng 099990');await p.waitForTimeout(200);assert.equal(await inp(p,'combo').inputValue(),'Mặt hàng 099990');assert.equal(await p.evaluate(()=>widgets.combo.value()),'');await inp(p,'combo').press('Enter');assert.equal(await p.evaluate(()=>widgets.combo.value()),'Mặt hàng 099990');
await inp(p,'combo').fill('Mặ');await p.waitForFunction(()=>widgets.requests.filter(q=>q.term==='Mặ').length===2);await p.evaluate(()=>widgets.combo.setValue('Giá trị thủ công'));await p.waitForTimeout(200);assert.notEqual(await inp(p,'combo').inputValue(),'Mặt hàng 000002');assert.equal(await p.evaluate(()=>widgets.combo.value()),'Giá trị thủ công');await p.evaluate(()=>widgets.combo.close());
await p.evaluate(async()=>{const {createAutoComplete}=await import('/dist/index.js');const h=document.createElement('div');h.id='ime';document.body.append(h);window.keyCalls=[];window.ime=createAutoComplete(h,{items:[{value:1,label:'Trà sen'}],suggest:true,highlightFirst:true,debounceMs:0,onKeyDown:e=>keyCalls.push(e.key)})});await inp(p,'ime').focus();await p.evaluate(()=>{const e=ime.input;e.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));e.value='Tr';e.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertCompositionText',isComposing:true}));e.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,isComposing:true}));});assert.deepEqual(await p.evaluate(()=>keyCalls),[]);assert.equal(await inp(p,'ime').inputValue(),'Tr');await p.evaluate(()=>ime.input.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true})));await active(p,'ime').waitFor();assert.equal(await inp(p,'ime').inputValue(),'Tr');await inp(p,'ime').press('Enter');assert.equal(await p.evaluate(()=>ime.value()),'Trà sen');assert.deepEqual(await p.evaluate(()=>keyCalls),['Enter']);
const m=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await m.goto(url+'/demo/choice-search.html');await inp(m,'range').tap();await m.locator('#range dialog[open]').waitFor();await m.waitForFunction(()=>widgets.range.getRangeState().settled);assert.equal(await active(m,'range').textContent(),'Mặt hàng 000002');await m.evaluate(()=>widgets.range.scrollToIndex(80000));await m.waitForFunction(()=>widgets.range.getRangeState().settled&&widgets.range.dataItem(80000)?.value===80001);assert((await m.evaluate(()=>widgets.range.getRangeState())).cachedPages<=5);assert.equal(await active(m,'range').count(),0);await inp(m,'range').fill('Mặt hàng 09999');await m.waitForFunction(()=>widgets.range.input.value==='Mặt hàng 099990');assert.equal(await m.evaluate(()=>widgets.range.value()),'');await m.screenshot({path:'artifacts/alpha24-suggest-mobile.png'});await inp(m,'range').press('Enter');await m.locator('#range dialog[open]').waitFor({state:'detached'});assert.equal(await m.evaluate(()=>widgets.range.value()),'Mặt hàng 099990');assert(await m.evaluate(()=>widgets.requests.every(q=>q.take===30)));assert.deepEqual(await p.evaluate(async()=>{const{createDropDownList,createAutoComplete}=await import('/dist/index.js');const h=document.createElement('div');document.body.append(h);return[{suggest:true},{enforceMinLength:'yes'},{highlightFirst:5},{filterTitle:{}},{onKeyDown:1}].map((opts,i)=>{try{(i===0?createDropDownList:createAutoComplete)(h,opts);return false}catch{return h.childElementCount===0}})}),[true,true,true,true,true])
}finally{await b?.close();await new Promise(r=>server.close(r))}});

test('suggestion prefix only, caret/delete, keyboard opening, far disabled virtual rows',async()=>{const{server,url}=await startServer();let b;try{b=await launch();const p=await b.newPage({viewport:{width:1280,height:900}});await p.goto(url+'/demo/choice-search.html');await p.evaluate(async()=>{const{createAutoComplete,createComboBox}=await import('/dist/index.js');const h=document.createElement('div');h.id='virt';document.querySelector('main').append(h);window.virt=createAutoComplete(h,{items:[...Array.from({length:25},(_,i)=>({value:i,label:'Kiệt '+i,disabled:true})),{value:26,label:'Kiệt cuối'},{value:27,label:'Cà Kiệt'}],filter:'contains',suggest:true,highlightFirst:true,virtual:{itemHeight:36,maxHeight:180},debounceMs:10});const h2=document.createElement('div');h2.id='prefix';document.querySelector('main').append(h2);window.prefix=createComboBox(h2,{items:[{value:1,label:'Cà phê Trà'},{value:2,label:'Trà sen'}],filter:'contains',suggest:true,highlightFirst:true,debounceMs:10})});await inp(p,'virt').focus();await inp(p,'virt').press('ArrowDown');await p.waitForFunction(()=>document.querySelector('#virt [data-active=true]')?.textContent==='Kiệt cuối');assert(await active(p,'virt').isVisible());await inp(p,'virt').fill('Ki');await p.waitForFunction(()=>virt.input.value==='Kiệt cuối');await inp(p,'virt').press('Enter');assert.equal(await p.evaluate(()=>virt.value()),'Kiệt cuối');await inp(p,'prefix').fill('Tr');await p.waitForFunction(()=>prefix.input.value==='Trà sen');assert.equal(await active(p,'prefix').textContent(),'Trà sen');await inp(p,'prefix').press('ArrowRight');assert.equal(await inp(p,'prefix').evaluate(e=>e.selectionStart),7);await inp(p,'prefix').press('Enter');assert.equal(await p.evaluate(()=>prefix.value()),'Trà sen');await inp(p,'prefix').fill('Tr');await p.waitForFunction(()=>prefix.input.value==='Trà sen');await p.evaluate(()=>prefix.setItems([{value:3,label:'Trà mới'}]));assert.equal(await inp(p,'prefix').inputValue(),'Tr');await p.evaluate(()=>prefix.setItems([{value:1,label:'Cà phê Trà'},{value:2,label:'Trà sen'}]));await inp(p,'prefix').fill('T');await p.waitForFunction(()=>prefix.input.value==='Trà sen');await inp(p,'prefix').press('Backspace');await p.waitForFunction(()=>prefix.input.value==='T'&&prefix.getItems().length===2);await inp(p,'prefix').press('Home');await inp(p,'prefix').pressSequentially('r');await p.waitForFunction(()=>prefix.getItems().length===0);assert.equal(await inp(p,'prefix').inputValue(),'rT');
}finally{await b?.close();await new Promise(r=>server.close(r))}});

test('Alpha.82 choice delay and enable aliases: exact trailing debounce, disabled input and bounded HTTP',async()=>{
 const {server,url}=await startServer();let b;
 try{
  b=await launch();
  for(const mobile of [false,true]){
   const p=await b.newPage(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:900}});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url+'/demo/choice-search.html');
   await p.evaluate(async()=>{
    const mod=await import('/dist/index.js');
    document.querySelector('main').replaceChildren();
    window.a82={calls:[],widgets:{},changes:[]};
    for(const [name,factory] of [['dropdown',mod.createDropDownList],['multi',mod.createMultiSelect],['auto',mod.createAutoComplete],['combo',mod.createComboBox]]){
     const host=document.createElement('section');host.id='a82-'+name;host.style.cssText='margin:20px 0;min-width:200px';document.querySelector('main').append(host);
     a82.widgets[name]=factory(host,{delay:500,...(name==='dropdown'?{debounceMs:500}:{}),enable:false,...(name==='multi'?{disabled:true}:{}),adaptiveMode:'auto',filter:'startswith',paged:{pageSize:20,read:async(q,signal)=>{
      a82.calls.push({name,term:q.term,take:q.take});
      const params=new URLSearchParams({term:q.term,offset:String(q.offset),take:String(q.take),filter:q.filter});
      const r=await fetch('/api/choices?'+params,{signal});if(!r.ok)throw Error('HTTP '+r.status);return r.json();
     }},onChange:value=>a82.changes.push({name,value})});
    }
   });
   await p.clock.install();
   for(const name of ['dropdown','multi','auto','combo']){
    const input=inp(p,'a82-'+name),trigger=p.locator('#a82-'+name+' .xv-control>button').last();
    assert(await input.isDisabled());assert(await trigger.isDisabled());
    await p.evaluate(()=>{a82.calls.length=0});
    await p.evaluate(async name=>{const w=a82.widgets[name];w.open();await w.search('Mặt');},name);
    assert.equal(await p.evaluate(()=>a82.calls.length),0);
    // Silent values remain writable while disabled.
    await p.evaluate(name=>{const w=a82.widgets[name];w.value(name==='dropdown'?null:name==='multi'?[]:'manual');w.enable()},name);
    assert(await input.isEnabled());assert(await trigger.isEnabled());
    if(mobile)await trigger.tap();else await trigger.click();
    await p.waitForFunction(name=>a82.widgets[name].getPageState().settled,name);
    assert.equal(await p.evaluate(name=>a82.widgets[name].getPageState().total,name),100000);
    await input.focus();
    // Pause virtual browser time only for the debounce boundary assertions; actual keyboard input and real HTTP remain in use.
    await p.clock.pauseAt(new Date((await p.evaluate(()=>Date.now()))+1000));
    await p.evaluate(()=>{a82.calls.length=0});
    await p.keyboard.press('ControlOrMeta+a');await p.keyboard.insertText('Mặt hàng 00001');
    await p.clock.runFor(300);
    await p.keyboard.press('ControlOrMeta+a');await p.keyboard.insertText('Mặt hàng 00002');
    await p.clock.runFor(499);
    assert.deepEqual(await p.evaluate(()=>a82.calls),[]);
    await p.clock.runFor(1);
    assert.deepEqual(await p.evaluate(()=>a82.calls),[{name,term:'Mặt hàng 00002',take:20}]);
    await p.clock.resume();
    await p.waitForFunction(name=>a82.widgets[name].getPageState().settled,name);
    assert.equal(await p.evaluate(name=>a82.widgets[name].getPageState().total,name),10);
    assert.equal(await p.evaluate(name=>a82.widgets[name].items().length,name),10);
    // Use actual option click/tap before the next cancellation test.
    const option=p.locator('#a82-'+name+' [role=option]').first();
    if(mobile)await option.tap();else await option.click();
    assert.equal(await p.evaluate(()=>a82.changes.at(-1)?.name),name);
    await p.evaluate(name=>{a82.widgets[name].close();a82.calls.length=0},name);
    if(mobile)await trigger.tap();else await trigger.click();
    await p.waitForFunction(name=>a82.widgets[name].getPageState().settled,name);
    await input.focus();await p.clock.pauseAt(new Date((await p.evaluate(()=>Date.now()))+1000));
    await p.evaluate(()=>{a82.calls.length=0});
    await p.keyboard.press('ControlOrMeta+a');await p.keyboard.insertText('Mặt hàng 00003');
    await p.clock.runFor(200);await p.evaluate(name=>a82.widgets[name].enable(false),name);await p.clock.runFor(1000);
    assert.deepEqual(await p.evaluate(()=>a82.calls),[]);assert(await p.evaluate(name=>!a82.widgets[name].isOpen(),name));
    await p.clock.resume();assert(await input.isDisabled());
    // Direct search intentionally skips typing delay, even with a paused browser clock.
    await p.evaluate(name=>{a82.widgets[name].enable();a82.calls.length=0},name);
    await p.clock.pauseAt(new Date((await p.evaluate(()=>Date.now()))+1000));
    await p.evaluate(name=>{void a82.widgets[name].search('Mặt hàng 00004')},name);
    assert.deepEqual(await p.evaluate(()=>a82.calls),[{name,term:'Mặt hàng 00004',take:20}]);
    await p.clock.resume();await p.waitForFunction(name=>a82.widgets[name].getPageState().settled,name);
    // Closing is also a cancellation boundary, independent of enabled state.
    await input.focus();await p.clock.pauseAt(new Date((await p.evaluate(()=>Date.now()))+1000));
    await p.evaluate(()=>{a82.calls.length=0});
    await p.keyboard.press('ControlOrMeta+a');await p.keyboard.insertText('Mặt hàng 00005');
    await p.clock.runFor(200);await p.evaluate(name=>a82.widgets[name].close(),name);await p.clock.runFor(1000);
    assert.deepEqual(await p.evaluate(()=>a82.calls),[]);
    await p.clock.resume();await p.evaluate(name=>a82.widgets[name].enable(false),name);
   }
   assert.deepEqual(errors,[]);
   const rejected=await p.evaluate(async()=>{
    const {createDropDownList}=await import('/dist/index.js');
    const host=document.createElement('div');document.body.append(host);
    return [{delay:-1},{delay:Infinity},{delay:'5'},{delay:500,debounceMs:300},{enable:'yes'},{enable:false,disabled:false},{enable:true,disabled:true}].map(o=>{try{createDropDownList(host,o);return false}catch{return host.childElementCount===0}});
   });
   assert.deepEqual(rejected,Array(7).fill(true));await p.close();
  }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('Alpha.84 cancellable native selecting event: owned DOM, detached data, silent methods and real range',async()=>{
 const {server,url}=await startServer();let b;
 try{
  b=await launch();
  for(const mobile of [false,true]){
   const p=await b.newPage(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'}:{viewport:{width:1280,height:900}});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url+'/demo/choice-search.html');
   await p.evaluate(async()=>{
    const m=await import('/dist/index.js');document.querySelector('main').replaceChildren();
    const items=[{value:1,label:'Một'},{value:2,label:'Hai'},{value:3,label:'Ba'},{value:4,label:'Bốn'},{value:5,label:'Năm'},{value:6,label:'Khóa',disabled:true}];
    window.a84={widgets:{},events:[],legacy:[],changes:[],queries:[],nullVeto:true,farVeto:true,swap:false,reenter:false};
    const factories={drop:m.createDropDownList,multi:m.createMultiSelect,auto:m.createAutoComplete,combo:m.createComboBox};
    for(const [name,factory] of Object.entries(factories)){
     const host=document.createElement('div');host.id='a84-'+name;host.style.cssText='margin:12px 0';document.querySelector('main').append(host);
     const options={items,adaptiveMode:'auto',highlightFirst:true,onSelecting:e=>{
      const value=e.dataItem?.value??null,entry={name,value,actual:e.item.isConnected&&(value===null?e.item.classList.contains('xv-choice-null'):e.sender.items().includes(e.item)),sameSender:e.sender===a84.widgets[name],label:e.dataItem?.label??null,before:e.sender.value(),preventedBefore:e.defaultPrevented};
      a84.events.push(entry);
      if(e.dataItem)e.dataItem.label='corrupt clone';
      if(a84.reenter){a84.reenter=false;e.item.click();}
      if(value===5&&a84.swap){a84.swap=false;e.sender.setItems([{value:7,label:'Mới'}]);return}
      if(value===2||value===null&&a84.nullVeto||value===80001&&a84.farVeto){e.preventDefault();entry.preventedAfter=e.defaultPrevented}
      if(value===3)return false;
     },onSelect:item=>{a84.legacy.push({name,value:item.value,label:item.label})},onChange:value=>a84.changes.push({name,value})};
     if(name==='drop'){options.optionLabel='Không chọn';options.value=1}
     if(name==='multi')options.value=[1];
     if(name==='auto')options.value='Một';
     if(name==='combo'){delete options.items;options.paged={pageSize:20,scroll:{itemHeight:44,maxHeight:180,overscan:2,maxPages:5},read:async(q,signal)=>{a84.queries.push({...q});const r=await fetch('/api/choices?'+new URLSearchParams({term:q.term,offset:String(q.offset),take:String(q.take),filter:q.filter}),{signal});if(!r.ok)throw Error('HTTP '+r.status);return r.json()}}}
     a84.widgets[name]=factory(host,options);
    }
   });
   const action=async l=>mobile?l.tap():l.click();
   for(const name of ['drop','multi','auto']){
    const host=p.locator('#a84-'+name),input=host.locator('input.xv-input'),trigger=host.locator('.xv-control>button').last();
    await p.evaluate(name=>{const w=a84.widgets[name];w.value(name==='drop'?1:name==='multi'?[1]:'Một')},name);
    assert.equal(await p.evaluate(()=>a84.events.length),0);await action(trigger);
    const initial=await p.evaluate(name=>a84.widgets[name].value(),name);
    await action(host.getByRole('option',{name:'Hai',exact:true}));assert.deepEqual(await p.evaluate(name=>a84.widgets[name].value(),name),initial);
    assert(await p.evaluate(name=>a84.widgets[name].isOpen(),name));
    if(!mobile){
     // Keyboard navigation from current active first item: locate Ba with actual ARIA state.
     for(let step=0;step<6;step++){if(await host.locator('[role=option][data-active=true]').count()===1&&await host.locator('[role=option][data-active=true]').textContent()==='Ba')break;await input.press('ArrowDown')}
     assert.equal(await host.locator('[role=option][data-active=true]').textContent(),'Ba');
     await input.press('Enter');
    }else await action(host.getByRole('option',{name:'Ba',exact:true}));
    assert.deepEqual(await p.evaluate(name=>a84.widgets[name].value(),name),initial);
    assert.equal(await p.evaluate(()=>a84.legacy.length),0);assert.equal(await p.evaluate(()=>a84.changes.length),0);
    // Reentrant click from inside callback must be blocked; detached label mutation never affects selected item.
    await p.evaluate(()=>{a84.reenter=true});await action(host.getByRole('option',{name:'Bốn',exact:true}));
    assert.deepEqual(await p.evaluate(name=>a84.widgets[name].value(),name),name==='drop'?4:name==='multi'?[1,4]:'Bốn');
    const events=await p.evaluate(()=>a84.events);assert.deepEqual(events.map(e=>e.value),[2,3,4]);
    assert(events.every(e=>e.actual&&e.sameSender&&!e.preventedBefore));assert(events[0].preventedAfter);
    assert.deepEqual(await p.evaluate(()=>a84.legacy),[{name,value:4,label:'Bốn'}]);assert.equal(await p.evaluate(()=>a84.changes.length),1);
    await p.evaluate(name=>{a84.widgets[name].close();a84.events.length=a84.legacy.length=a84.changes.length=0},name);
    await action(trigger);await p.evaluate(name=>{a84.widgets[name].select(0);a84.widgets[name].close()},name);
    assert.deepEqual(await p.evaluate(()=>[a84.events.length,a84.legacy.length,a84.changes.length]),[0,0,0]);
   }
   const drop=p.locator('#a84-drop');await action(drop.locator('.xv-control>button').last());
   await action(drop.getByRole('option',{name:'Không chọn'}));assert.equal(await p.evaluate(()=>a84.widgets.drop.value()),1);
   await p.evaluate(()=>{a84.nullVeto=false});await action(drop.getByRole('option',{name:'Không chọn'}));assert.equal(await p.evaluate(()=>a84.widgets.drop.value()),null);
   assert.deepEqual(await p.evaluate(()=>a84.events.map(e=>[e.value,e.actual,e.sameSender])),[[null,true,true],[null,true,true]]);
   await p.evaluate(()=>{a84.widgets.drop.close();a84.events.length=a84.legacy.length=a84.changes.length=0;a84.swap=true});
   await action(drop.locator('.xv-control>button').last());await action(drop.getByRole('option',{name:'Năm'}));
   assert.equal(await p.evaluate(()=>a84.widgets.drop.value()),null);assert.deepEqual(await p.evaluate(()=>a84.widgets.drop.getItems().map(x=>x.label)),['Mới']);assert.equal(await p.evaluate(()=>a84.legacy.length),0);
   await p.evaluate(()=>{a84.widgets.drop.close();a84.events.length=a84.legacy.length=a84.changes.length=0});
   const combo=p.locator('#a84-combo');await action(combo.locator('.xv-control>button').last());await p.waitForFunction(()=>a84.widgets.combo.getRangeState().settled);
   await p.evaluate(()=>a84.widgets.combo.scrollToIndex(80000));await p.waitForFunction(()=>a84.widgets.combo.getRangeState().settled&&a84.widgets.combo.dataItem(80000)?.value===80001);
   const target=combo.getByRole('option',{name:'Mặt hàng 080001',exact:true});
   await action(target);assert.equal(await p.evaluate(()=>a84.widgets.combo.value()),'');assert.equal(await p.evaluate(()=>a84.legacy.length),0);
   await p.evaluate(()=>{a84.farVeto=false});await action(target);assert.equal(await p.evaluate(()=>a84.widgets.combo.value()),'Mặt hàng 080001');
   assert.deepEqual(await p.evaluate(()=>a84.events.map(e=>[e.value,e.actual,e.sameSender])),[[80001,true,true],[80001,true,true]]);
   assert(await p.evaluate(()=>a84.queries.every(q=>q.take===20)));
   assert.deepEqual(errors,[]);
   assert(await p.evaluate(async()=>{const{createAutoComplete}=await import('/dist/index.js');const h=document.createElement('div');document.body.append(h);try{createAutoComplete(h,{onSelecting:42});return false}catch{return h.childElementCount===0}}));await p.close();
  }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('Explicit unfiltered choices and native filtering operators over bounded local and HTTP results',async()=>{
 const {server,url}=await startServer();let b;
 try{
 b=await launch();
 for(const mobile of [false,true]){
  const p=await b.newPage(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'}:{viewport:{width:1280,height:900}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/choice-search.html');
  await p.evaluate(async()=>{
   const m=await import('/dist/index.js');document.querySelector('#main').replaceChildren();
   const factory={drop:m.createDropDownList,multi:m.createMultiSelect,auto:m.createAutoComplete,combo:m.createComboBox};
   const items=[{value:1,label:'Trà xanh'},{value:2,label:'Trà đen',disabled:true},{value:3,label:'Cà phê'},{value:4,label:'Sữa trà'}];
   window.setupFilter=({name,remote,filter,hold=false})=>{window.ft?.widget.destroy();const h=document.createElement('div');h.id='ft';document.querySelector('#main').replaceChildren(h);window.ft={queries:[],filtering:[]};
    const opts={filter,ignoreCase:true,delay:0,adaptiveMode:'auto',onFiltering:q=>ft.filtering.push(q)};
    if(remote)opts.paged={pageSize:20,read:async(q,signal)=>{const state=ft;state.queries.push(q);if(hold)await new Promise(resolve=>state.release=resolve);const r=await fetch('/api/choices?'+new URLSearchParams({term:q.term,offset:String(q.offset),take:String(q.take),filter:q.filter,ignoreCase:String(q.ignoreCase)}),hold?{}:{signal});if(!r.ok)throw Error('HTTP '+r.status);const data=await r.json();state.finished=true;return data}};
    else opts.items=items;
    ft.widget=factory[name](h,opts);
   };
  });
  const act=l=>mobile?l.tap():l.click(),h=p.locator('#ft'),input=h.locator('.xv-control>input.xv-input'),list=h.locator('.xv-popup');
  const get=()=>p.evaluate(()=>({value:ft.widget.value(),items:ft.widget.getItems(),queries:ft.queries,filters:ft.filtering}));
  async function setup(name,remote,filter){await p.evaluate(opts=>setupFilter(opts),{name,remote,filter});await act(h.locator('.xv-control>button').last());await list.getByRole('option').first().waitFor();if(remote)await p.waitForFunction(()=>ft.widget.getPageState().settled)}
  for(const name of ['drop','multi','auto','combo']){
   const text=name==='auto'||name==='combo';
   for(const remote of [false,true]){
    await setup(name,remote,'none');
    assert.equal(await input.evaluate(e=>e.readOnly),!text);assert.equal(await input.getAttribute('aria-autocomplete'),'none');
    const base=await get();assert.equal(base.items.length,remote?20:4);assert.equal(base.filters.length,0);
    if(remote){assert.equal(base.queries.length,1);assert.equal(base.queries[0].term,'');assert.equal(base.queries[0].filter,'contains');assert.equal(base.queries[0].take,20)}
    if(text){await input.fill('Văn bản riêng');await input.press('Enter');assert.equal(await input.inputValue(),'Văn bản riêng');assert.equal((await get()).value,'Văn bản riêng')}
    else if(!mobile){if(remote){await input.press('M');assert.equal(await active(p,'ft').textContent(),base.items[0].label);await input.press('Enter');assert.deepEqual((await get()).value,name==='multi'?[base.items[0].value]:base.items[0].value)}else{await p.evaluate(()=>ft.widget.search('Trà đen'));assert.equal(await active(p,'ft').count(),0);await input.press('C');assert.equal(await active(p,'ft').textContent(),'Cà phê');await input.press('Enter');assert.deepEqual((await get()).value,name==='multi'?[3]:3)}}
    else {const first=list.getByRole('option').first(),value=base.items[0].value;await act(first);assert.deepEqual((await get()).value,name==='multi'?[value]:value);}
    await p.evaluate(()=>ft.widget.close());const after=await get();assert.equal(after.filters.length,0);assert.equal(after.queries.length,remote?1:0);
   }
   for(const op of ['contains','startswith','endswith'])for(const remote of [false,true]){
    await setup(name,remote,op);
    const term=remote?(op==='contains'?'0002':op==='startswith'?'Mặt hàng 0000':'00002'):'trà';
    await input.fill(term);
    if(remote)await p.waitForFunction(term=>{const st=ft.widget.getPageState();return st.settled&&st.term===term},term);
    else{const count=op==='contains'?3:op==='startswith'?2:1;await p.waitForFunction(count=>ft.widget.getItems().length===count,count)}
    const result=await get();assert(result.items.length>0);assert(result.items.every(item=>{const label=item.label.toLocaleLowerCase(),q=term.toLocaleLowerCase();return op==='contains'?label.includes(q):op==='startswith'?label.startsWith(q):label.endsWith(q)}));
    if(remote){assert.equal(result.queries.at(-1).filter,op);assert.equal(result.queries.at(-1).term,term);assert.equal(result.queries.at(-1).take,20)}
    assert.equal(result.filters.at(-1).filter,op);assert.equal(result.filters.at(-1).term,term);await p.evaluate(()=>ft.widget.close());
   }
  }
  // An unfiltered initial read may finish while a free-text draft is being edited.
  await p.evaluate(()=>setupFilter({name:'combo',remote:true,filter:'none',hold:true}));await act(h.locator('.xv-control>button').last());
  await p.waitForFunction(()=>typeof ft.release==='function');await input.fill('Không đổi danh sách');assert.equal((await get()).queries.length,1);
  await p.evaluate(()=>ft.release());await p.waitForFunction(()=>ft.widget.getPageState().settled);assert.equal(await input.inputValue(),'Không đổi danh sách');assert.equal((await get()).items.length,20);assert.equal((await get()).queries.length,1);await input.press('Enter');assert.equal((await get()).value,'Không đổi danh sách');
  // A provider ignoring abort cannot reopen or bind a closed popup.
  await p.evaluate(()=>setupFilter({name:'combo',remote:true,filter:'none',hold:true}));await act(h.locator('.xv-control>button').last());await p.waitForFunction(()=>typeof ft.release==='function');
  await p.evaluate(()=>{ft.widget.close();ft.release()});await p.waitForFunction(()=>ft.finished===true);assert(await list.isHidden());assert.equal((await get()).queries.length,1);assert.equal(await p.evaluate(()=>ft.widget.getPageState().settled),false);
  assert.deepEqual(errors,[]);await p.close();
 }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('active separator token suggestions retain subsequent tokens and restore exact caret on stale input',async()=>{
 const{server,url}=await startServer();let b;try{b=await launch();for(const mobile of [false,true]){const p=await b.newPage({viewport:{width:mobile?390:1280,height:844},isMobile:mobile,hasTouch:mobile});await p.goto(url+'/demo/choice-search.html');await p.evaluate(async()=>{const{createAutoComplete}=await import('/dist/index.js');const h=document.createElement('div');h.id='middle';document.querySelector('main').append(h);window.middle=createAutoComplete(h,{separator:';',suggest:true,adaptiveMode:'auto',filter:'startswith',debounceMs:0,items:[{value:1,label:'Trà sen'},{value:2,label:'Trà gừng'}]});middle.setValue('Cà;T;Bún')});const i=inp(p,'middle');if(mobile)await i.tap();else await i.focus();await i.evaluate(e=>e.setSelectionRange(4,4));await p.keyboard.insertText('r');await p.waitForFunction(()=>middle.input.value==='Cà;Trà sen;Bún');assert.deepEqual(await selected(p,'middle'),{value:'Cà;Trà sen;Bún',start:5,end:10});assert.equal(await p.evaluate(()=>middle.value()),'Cà;T;Bún');await p.evaluate(()=>middle.setItems([{value:2,label:'Trà gừng'}]));assert.deepEqual(await selected(p,'middle'),{value:'Cà;Tr;Bún',start:5,end:5});await p.evaluate(()=>middle.suggest('Trà gừng'));assert.deepEqual(await selected(p,'middle'),{value:'Cà;Trà gừng;Bún',start:5,end:11});await i.press('Enter');assert.equal(await p.evaluate(()=>middle.value()),'Cà;Trà gừng;Bún');await p.close()}}
 finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('committed suggestion sets text and selects all without emitting change while legacy preview remains', {timeout:120000},async()=>{
 const {server,url}=await startServer();let b;try{b=await launch();for(const touch of [false,true]){
  const p=await b.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:900},isMobile:touch,hasTouch:touch});await p.goto(url);
  await p.evaluate(async()=>{const x=await import('/dist/index.js');document.body.replaceChildren();const add=id=>{const h=document.createElement('div');h.id=id;document.body.append(h);return h};let changes=0;const items=[{value:1,label:'Táo'},{value:2,label:'Cam'}];const auto=x.createAutoComplete(add('committedAuto'),{items,onChange:()=>changes++}),combo=x.createComboBox(add('committedCombo'),{items,onChange:()=>changes++}),mapped=x.createComboBox(add('committedMapped'),{items,valueMode:'field',onChange:()=>changes++});window.committedSuggest={auto,combo,mapped,changes:()=>changes}});
  for(const [id,key] of [['committedAuto','auto'],['committedCombo','combo']]){
   const input=p.locator('#'+id+' input.xv-input');await input[touch?'tap':'click']();assert(await p.evaluate(key=>committedSuggest[key].suggest('Cam',{commit:true}),key));assert.deepEqual(await input.evaluate(n=>[n.value,n.selectionStart,n.selectionEnd]),['Cam',0,3]);assert.equal(await p.evaluate(key=>committedSuggest[key].value(),key),'Cam');assert.equal(await p.evaluate(()=>committedSuggest.changes()),0);await p.evaluate(key=>{committedSuggest[key].close();committedSuggest[key].suggest('Táo')},key);assert.equal(await p.evaluate(key=>committedSuggest[key].value(),key),'Cam');
  }
  assert(await p.evaluate(()=>committedSuggest.mapped.suggest('Táo',{commit:true})));assert.deepEqual(await p.evaluate(()=>[committedSuggest.mapped.value(),committedSuggest.mapped.text(),committedSuggest.changes()]),[1,'Táo',0]);assert(await p.evaluate(()=>committedSuggest.mapped.suggest('Khác',{commit:true})));assert.equal(await p.evaluate(()=>committedSuggest.mapped.text()),'Khác');await p.evaluate(()=>committedSuggest.mapped.enable(false));assert.equal(await p.evaluate(()=>committedSuggest.mapped.suggest('Cam',{commit:true})),false);await p.close();
 }}finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('committed suggestion cancels a deliberately pending HTTP search and cannot resurrect stale options', {timeout:120000},async()=>{
 const {server,url}=await startServer();let b;try{b=await launch();const p=await b.newPage();await p.goto(url);
 await p.evaluate(async()=>{const x=await import('/dist/index.js');document.body.replaceChildren();const h=document.createElement('div');document.body.append(h);let release,reads=0,aborts=0,hold=true;const widget=x.createAutoComplete(h,{debounceMs:0,suggest:true,paged:{pageSize:20,read:async(q,signal)=>{reads++;signal.addEventListener('abort',()=>aborts++,{once:true});const data=await(await fetch('/api/choices?'+new URLSearchParams({term:q.term,offset:q.offset,take:q.take,filter:q.filter}),{signal})).json();if(hold){hold=false;await new Promise(r=>release=r)}return data}}});window.suggestRace={widget,ready:()=>!!release,release:()=>release(),counts:()=>[reads,aborts]};widget.open()});
 await p.waitForFunction(()=>suggestRace.ready());assert(await p.evaluate(()=>suggestRace.widget.suggest('Confirmed',{commit:true})));await p.evaluate(()=>suggestRace.release());await p.waitForFunction(()=>suggestRace.widget.input.value==='Confirmed');assert.deepEqual(await p.evaluate(()=>[suggestRace.widget.value(),suggestRace.counts()]),['Confirmed',[1,1]]);
 await p.evaluate(()=>{suggestRace.widget.close();suggestRace.widget.open()});await p.waitForFunction(()=>suggestRace.widget.getPageState().settled);assert.equal(await p.evaluate(()=>suggestRace.counts()[0]),2);assert.equal(await p.evaluate(()=>suggestRace.widget.value()),'Confirmed');await p.close();
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('automatic committed suggestion opt-in uses first verified prefix immediately while preserving preview, middle tokens and remote race', {timeout:120000},async()=>{
 const {server,url}=await startServer();let b;try{b=await launch();for(const touch of [false,true]){
 const p=await b.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:900},isMobile:touch,hasTouch:touch});await p.goto(url);const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.evaluate(async()=>{const x=await import('/dist/index.js');document.body.replaceChildren();const main=document.createElement('main');main.style.cssText='max-width:340px;margin:20px auto;padding:12px';document.body.append(main);const h=id=>{const n=document.createElement('div');n.id=id;main.append(n);return n};const items=[{value:7,label:'Trà đắng',disabled:true},{value:0,label:'Trà sen'},{value:'0',label:'Trà sen'},{value:2,label:'Trà xanh'}];let count=0,release,wire=[],pending=false;const opts={items,suggest:true,suggestMode:'commit',filter:'startswith',debounceMs:0,adaptiveMode:'auto',onChange:()=>count++};const a=x.createAutoComplete(h('autoCommit'),opts);const c=x.createComboBox(h('comboCommit'),{...opts,valueMode:'field'});const middle=x.createAutoComplete(h('middleCommit'),{...opts,separator:';'});const preview=x.createAutoComplete(h('legacyPreview'),{...opts,suggestMode:'preview'});const remote=x.createComboBox(h('remoteCommit'),{suggest:true,suggestMode:'commit',valueMode:'field',filter:'startswith',debounceMs:0,adaptiveMode:'auto',paged:{pageSize:20,read:async(q,signal)=>{wire.push(q.term);const result=await (await fetch('/api/choices?'+new URLSearchParams({term:q.term,offset:String(q.offset),take:String(q.take),filter:q.filter}),{signal})).json();if(q.term==='Mặt hàng 00009'){pending=true;await new Promise(r=>release=r)}return result}}});window.autoSuggestion={a,c,middle,preview,remote,count:()=>count,wire,pending:()=>pending,release:()=>release()};});
 const input=id=>p.locator('#'+id+' input.xv-input');const type=async(id,txt)=>{const i=input(id);await (touch?i.tap():i.click());await i.fill('');await p.keyboard.insertText(txt)};const check=async(id,result)=>{const i=input(id);await p.waitForFunction(([id,r])=>document.querySelector('#'+id+' input.xv-input').value===r[0],[id,result]);assert.deepEqual(await i.evaluate(n=>[n.value,n.selectionStart,n.selectionEnd]),result)};
 await type('autoCommit','Tr');await check('autoCommit',['Trà sen',2,7]);assert.deepEqual(await p.evaluate(()=>[autoSuggestion.a.value(),autoSuggestion.a.dataItem().value,autoSuggestion.count()]),['Trà sen',0,0]);await p.evaluate(()=>autoSuggestion.a.close());assert.equal(await p.evaluate(()=>autoSuggestion.a.value()),'Trà sen');
 await type('comboCommit','Tr');await check('comboCommit',['Trà sen',2,7]);assert.deepEqual(await p.evaluate(()=>[autoSuggestion.c.value(),autoSuggestion.c.text(),autoSuggestion.c.dataItem().value]),[0,'Trà sen',0]);await p.evaluate(()=>autoSuggestion.c.close());await type('comboCommit','Trà sen');await check('comboCommit',['Trà sen',7,7]);assert.equal(await p.evaluate(()=>autoSuggestion.c.value()),0);await p.evaluate(()=>autoSuggestion.c.close());
 await p.evaluate(()=>autoSuggestion.middle.setValue('Cà;T;Bún'));const m=input('middleCommit');await (touch?m.tap():m.click());await m.evaluate(n=>n.setSelectionRange(4,4));await p.keyboard.insertText('r');await check('middleCommit',['Cà;Trà sen;Bún',5,10]);assert.equal(await p.evaluate(()=>autoSuggestion.middle.value()),'Cà;Trà sen;Bún');await p.evaluate(()=>autoSuggestion.middle.close());
 await type('legacyPreview','Tr');await check('legacyPreview',['Trà sen',2,7]);assert.equal(await p.evaluate(()=>autoSuggestion.preview.value()),'');await p.evaluate(()=>autoSuggestion.preview.close());
 await type('remoteCommit','Mặt hàng 00009');await p.waitForFunction(()=>autoSuggestion.pending());const r=input('remoteCommit');await r.fill('');await p.keyboard.insertText('Mặt hàng 00008');await check('remoteCommit',['Mặt hàng 000080',14,15]);assert.deepEqual(await p.evaluate(()=>[autoSuggestion.remote.value(),autoSuggestion.remote.text()]),[80,'Mặt hàng 000080']);await p.evaluate(()=>autoSuggestion.release());await p.waitForTimeout(80);assert.equal(await p.evaluate(()=>autoSuggestion.remote.value()),80);await mkdir('artifacts',{recursive:true});await p.screenshot({path:'artifacts/a186-committed-suggestion-'+(touch?'mobile':'desktop')+'.png'});assert.deepEqual(errors,[]);await p.close()
 }}finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('native unfiltered prefix navigation selects verified local dropdown values and highlights ComboBox text without filtering on desktop and touch',async()=>{
 const {server,url}=await startServer();let b;try{b=await launch();await mkdir('artifacts',{recursive:true});
 for(const mobile of [false,true]){const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/choice-search.html');await p.evaluate(async()=>{const x=await import('/dist/index.js');document.querySelector('#main').replaceChildren();const events=[];const items=[{value:0,label:'Trà đen',disabled:true},{value:'0',label:'Trà sen'},{value:2,label:'Cà phê'},{value:3,label:'Sữa trà'}];window.prefixEvents=events;window.prefixWidgets={};for(const [id,make] of [['pdrop',x.createDropDownList],['pcombo',x.createComboBox]]){const h=document.createElement('div');h.id=id;document.querySelector('#main').append(h);prefixWidgets[id]=make(h,{items,filter:'none',unfilteredSearch:'prefix',adaptiveMode:'auto',onFiltering:q=>events.push(['filter',q.term]),onSelecting:e=>{events.push(['select',e.dataItem.value]);if(e.dataItem.value===2)e.preventDefault()},onChange:v=>events.push(['change',v])})}});
 const drop=inp(p,'pdrop'),combo=inp(p,'pcombo'),tap=l=>mobile?l.tap():l.click();await p.evaluate(()=>prefixWidgets.pdrop.search('trà'));assert.equal(await p.evaluate(()=>prefixWidgets.pdrop.value()),'0');assert.deepEqual(await p.evaluate(()=>prefixEvents),[]);assert.equal(await p.evaluate(()=>prefixWidgets.pdrop.getItems().length),4);
 await tap(p.locator('#pdrop .xv-control>button').last());await drop.press('C');assert.equal(await active(p,'pdrop').textContent(),'Cà phê');await drop.press('Enter');assert.equal(await p.evaluate(()=>prefixWidgets.pdrop.value()),'0');await drop.press('Escape');assert.deepEqual(await p.evaluate(()=>prefixEvents),[['select',2]]);
 if(!mobile){await drop.focus();await drop.press('S');assert.equal(await p.evaluate(()=>prefixWidgets.pdrop.value()),3);assert.equal(await p.evaluate(()=>prefixWidgets.pdrop.isOpen()),false)}else{await tap(p.locator('#pdrop .xv-control>button').last());await drop.press('S');await tap(active(p,'pdrop'));assert.equal(await p.evaluate(()=>prefixWidgets.pdrop.value()),3)}
 await p.evaluate(()=>prefixWidgets.pcombo.search('trà'));assert.equal(await active(p,'pcombo').textContent(),'Trà sen');assert.equal(await p.evaluate(()=>prefixWidgets.pcombo.getItems().length),4);assert.equal(await p.evaluate(()=>prefixWidgets.pcombo.value()),'');await combo.fill('Tr');assert.equal(await active(p,'pcombo').textContent(),'Trà sen');assert.equal(await combo.inputValue(),'Tr');await p.screenshot({path:`artifacts/alpha208-unfiltered-${mobile?'touch':'desktop'}.png`});await combo.fill('không khớp');assert.equal(await active(p,'pcombo').count(),0);assert.equal(await p.evaluate(()=>prefixWidgets.pcombo.getItems().length),4);await combo.press('Enter');assert.equal(await p.evaluate(()=>prefixWidgets.pcombo.value()),'không khớp');assert(!await p.evaluate(()=>prefixEvents.some(e=>e[0]==='filter')));assert.deepEqual(errors,[]);await p.close()
 }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('native unfiltered remote prefix locator verifies revision and actual unfiltered record page, stale HTTP and touch',async()=>{
 let gate,arrived;const {server,url}=await startServer(0,{beforeChoicePrefixResponse:async q=>{if(q.prefix==='Mặt hàng 099990'&&gate){arrived();await gate}}});let b;try{b=await launch();await mkdir('artifacts',{recursive:true});
 for(const mobile of [false,true]){const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/choice-search.html');await p.evaluate(async()=>{const x=await import('/dist/index.js');document.querySelector('#main').replaceChildren();window.remotePrefix={queries:[],locates:[],settled:[],events:[],errors:[],fault:'',pageFault:''};window.mountPrefix=(name,callback=false)=>{remotePrefix.w?.destroy();const host=document.createElement('div');host.id='rp';document.querySelector('#main').replaceChildren(host);remotePrefix.queries=[];remotePrefix.locates=[];remotePrefix.settled=[];remotePrefix.events=[];remotePrefix.errors=[];remotePrefix.fault='';remotePrefix.pageFault='';const read=async(q,signal)=>{remotePrefix.queries.push(q);const r=await fetch('/api/choices?'+new URLSearchParams({term:q.term,offset:String(q.offset),take:String(q.take),filter:q.filter,ignoreCase:String(q.ignoreCase),...(q.revision?{revision:q.revision}:{}),...(remotePrefix.pageFault&&q.offset>0?{fault:remotePrefix.pageFault}:{})}),{signal});return r.json()};const source=callback?{read:async(term,signal)=>{remotePrefix.queries.push({term});const r=await fetch('/api/choices?fixture=bulk&term=&offset=0&take=20',{signal});return (await r.json()).items}}:{paged:{pageSize:20,read,locatePrefix:async(prefix,q,signal)=>{remotePrefix.locates.push({prefix,...q});const r=await fetch('/api/choice-prefix?fault='+remotePrefix.fault,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...q,prefix}),...(prefix==='Mặt hàng 099990'?{}:{signal})});const result=await r.json();remotePrefix.settled.push(prefix);return result}}};remotePrefix.w=(name==='drop'?x.createDropDownList:x.createComboBox)(host,{...source,filter:'none',unfilteredSearch:'prefix',adaptiveMode:'auto',onFiltering:q=>remotePrefix.events.push(['filter',q.term]),onChange:v=>remotePrefix.events.push(['change',v]),onError:e=>remotePrefix.errors.push(e.message)})}});
 const input=inp(p,'rp'),get=()=>p.evaluate(()=>({value:remotePrefix.w.value(),state:remotePrefix.w.getPageState(),queries:remotePrefix.queries,locates:remotePrefix.locates,events:remotePrefix.events,errors:remotePrefix.errors}));
 await p.evaluate(()=>mountPrefix('drop'));await p.evaluate(()=>remotePrefix.w.search('Mặt hàng 099999'));let out=await get();assert.equal(out.value,99999);assert.equal(out.state.offset,99980);assert.equal(out.state.total,100000);assert.deepEqual(out.events,[]);assert.deepEqual(out.queries.map(q=>[q.term,q.offset,q.take]),[['',0,20],['',99980,20]]);assert.equal(out.queries[1].revision,'choice-fixture-1');assert.equal(out.locates.length,1);assert.equal(out.locates[0].revision,'choice-fixture-1');
 await p.evaluate(()=>mountPrefix('combo'));await p.evaluate(()=>remotePrefix.w.search('Mặt hàng 099999'));assert.equal(await active(p,'rp').textContent(),'Mặt hàng 099999');assert.equal((await get()).value,'');assert.equal((await get()).state.total,100000);await p.screenshot({path:`artifacts/alpha209-prefix-${mobile?'touch':'desktop'}.png`});await input.press('Enter');assert.equal((await get()).value,'Mặt hàng 099999');
 for(const [fault,rowFault,expected] of [['wrongRevision','','Invalid unfiltered prefix location'],['wrongRow','','does not match verified row'],['badIndex','','Invalid unfiltered prefix location'],['','revision','page revision changed']]){await p.evaluate(([f,r])=>{mountPrefix('combo');remotePrefix.fault=f;remotePrefix.pageFault=r},[fault,rowFault]);await p.evaluate(()=>remotePrefix.w.search('Mặt hàng 099999'));out=await get();assert.equal(out.value,'');assert.equal(out.state.offset,0);assert.equal(out.state.total,100000);assert.equal(await active(p,'rp').count(),0);assert(out.errors.some(e=>e.includes(expected)),JSON.stringify(out.errors));}
 // A real server-held HTTP response deliberately ignores client abort. Closing and reopening must not publish it.
 let release;gate=new Promise(r=>release=r);const entered=new Promise(r=>arrived=r);await p.evaluate(()=>{mountPrefix('combo');window.pendingPrefix=remotePrefix.w.search('Mặt hàng 099990')});await entered;await p.evaluate(()=>remotePrefix.w.close());await p.evaluate(()=>pendingPrefix);await p.evaluate(()=>remotePrefix.w.search('Mặt hàng 000002'));release();gate=undefined;await p.waitForFunction(()=>remotePrefix.settled.includes('Mặt hàng 099990')&&remotePrefix.w.isOpen()&&remotePrefix.w.getPageState().settled);assert.equal(await active(p,'rp').textContent(),'Mặt hàng 000002');assert.equal((await get()).state.offset,0);assert.equal((await get()).value,'');assert.deepEqual((await get()).errors,[]);
 await p.evaluate(()=>mountPrefix('drop',true));await p.evaluate(()=>remotePrefix.w.search('Mặt hàng 000002'));assert.equal(await p.evaluate(()=>remotePrefix.w.value()),'1');assert.deepEqual(await p.evaluate(()=>remotePrefix.queries),[{term:''}]);assert.deepEqual(errors,[]);await p.close()
 }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('complete native DropDownList and ComboBox filter modes including verified unfiltered 100k logical range and scoped DataSource on desktop touch HTTP',async()=>{
 let gate,entered,finished;const {server,url}=await startServer(0,{beforeChoicePrefixResponse:async q=>{if(q.prefix==='Mặt hàng 099990'&&gate){entered();await gate;finished()}}});let b;try{b=await launch();await mkdir('artifacts',{recursive:true});
 for(const mobile of [false,true]){const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/choice-search.html');await p.evaluate(async()=>{const x=await import('/dist/index.js');document.querySelector('#main').replaceChildren();window.prefix210={x,queries:[],locates:[],events:[],errors:[],fault:'',pageFault:'',aborts:0};window.mount210=(name,filter='none',kind='range',delayMs=0)=>{const s=prefix210;s.w?.destroy();s.parent?.destroy();s.ds?.dispose();const host=document.createElement('div');host.id='p210';document.querySelector('#main').replaceChildren(host);s.queries=[];s.locates=[];s.events=[];s.errors=[];s.fault='';s.pageFault='';s.aborts=0;const read=async(q,signal)=>{s.queries.push(q);const r=await fetch('/api/choices?'+new URLSearchParams({term:q.term,offset:String(q.offset),take:String(q.take),filter:q.filter,ignoreCase:String(q.ignoreCase),...(q.revision?{revision:q.revision}:{}),...(s.pageFault&&q.offset>0?{fault:s.pageFault}:{})}),{signal});return r.json()};const locate=async(prefix,q,signal)=>{s.locates.push({prefix,...q});signal.addEventListener('abort',()=>s.aborts++,{once:true});const r=await fetch('/api/choice-prefix?fault='+s.fault,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...q,prefix}),signal});return r.json()};let options=kind==='local'?{items:[{value:0,label:'Trà đen'},{value:1,label:'Cà trà'},{value:2,label:'Trà sen'}]}:{paged:{pageSize:20,...(kind==='range'?{scroll:{itemHeight:44,maxHeight:176,maxPages:4,maxInFlight:2}}:{}),read,locatePrefix:locate}};if(kind==='adapter'){const parentHost=document.createElement('div');document.querySelector('#main').prepend(parentHost);s.parent=x.createDropDownList(parentHost,{items:[{value:0,label:'Number zero'},{value:'0',label:'String zero'}],value:0});s.ds=new x.DataSource({pageSize:7,transport:{read:{url:'/api/choice-adapter',method:'POST'}},filter:{field:'active',operator:'eq',value:true},sort:[{field:'label',dir:'asc'}]});options={dataSource:s.ds,dataTextField:'label',dataValueField:'id',dataDisabledField:'disabled',retainRecords:true,cascadeFrom:s.parent,cascadeFromField:'category',dataSourcePaging:{pageSize:20,scroll:{itemHeight:44,maxHeight:176,maxPages:4},locatePrefix:async(prefix,q,signal)=>{s.locates.push({prefix,...q});const r=await fetch('/api/choice-adapter-prefix',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...q,prefix}),signal});return r.json()}}}}s.w=(name==='drop'?x.createDropDownList:x.createComboBox)(host,{...options,filter,...(filter==='none'?{unfilteredSearch:'prefix'}:{}),adaptiveMode:'auto',delay:delayMs,onFiltering:q=>s.events.push(['filter',q.term,q.filter]),onChange:v=>s.events.push(['change',v]),onError:e=>s.errors.push(e.message)})}});
 const input=inp(p,'p210'),state=()=>p.evaluate(()=>({value:prefix210.w.value(),range:prefix210.w.getRangeState(),queries:prefix210.queries,locates:prefix210.locates,events:prefix210.events,errors:prefix210.errors,aborts:prefix210.aborts}));
 for(const name of ['drop','combo'])for(const filter of ['contains','startswith','endswith'])for(const kind of ['local','page']){await p.evaluate(([n,f,k])=>mount210(n,f,k),[name,filter,kind]);const term=kind==='local'?'trà':filter==='contains'?'99999':filter==='startswith'?'Mặt hàng 09999':'99999';await p.evaluate(term=>prefix210.w.search(term),term);const check=await p.evaluate(()=>({items:prefix210.w.getItems(),queries:prefix210.queries,events:prefix210.events}));assert(check.items.length>0);assert(check.items.every(row=>{const label=row.label.toLocaleLowerCase(),q=term.toLocaleLowerCase();return filter==='contains'?label.includes(q):filter==='startswith'?label.startsWith(q):label.endsWith(q)}));assert(check.events.some(e=>e[0]==='filter'&&e[1]===term&&e[2]===filter));if(kind==='page'){assert.equal(check.queries.at(-1).term,term);assert.equal(check.queries.at(-1).filter,filter);assert.equal(check.queries.at(-1).take,20)}}
 await p.evaluate(()=>mount210('combo'));await p.evaluate(()=>prefix210.w.search('Mặt hàng 099999'));await p.waitForFunction(()=>prefix210.w.getRangeState().settled);assert.equal(await active(p,'p210').textContent(),'Mặt hàng 099999');assert.equal(await active(p,'p210').getAttribute('aria-posinset'),'99999');let out=await state();assert.equal(out.range.total,100000);assert(out.range.first>99970);assert(out.range.cachedPages<=4);assert(out.queries.length<=4&&out.queries.every(q=>q.term===''&&q.take===20));assert.equal(out.locates.length,1);assert.deepEqual(out.events,[]);await p.screenshot({path:`artifacts/alpha210-prefix-${mobile?'touch':'desktop'}.png`});await input.press('Enter');assert.equal((await state()).value,'Mặt hàng 099999');
 await p.evaluate(()=>mount210('drop'));await p.evaluate(()=>prefix210.w.search('Mặt hàng 099999'));out=await state();assert.equal(out.value,99999);assert.deepEqual(out.events,[]);assert(out.queries.some(q=>q.offset===99980&&q.revision==='choice-fixture-1'));
 for(const [fault,pageFault] of [['wrongRevision',''],['wrongRow',''],['','revision']]){await p.evaluate(([f,r])=>{mount210('combo');prefix210.fault=f;prefix210.pageFault=r},[fault,pageFault]);await p.evaluate(()=>prefix210.w.search('Mặt hàng 099999'));out=await state();assert.equal(out.value,'');assert.equal(out.range.first,0);assert.equal(out.range.total,100000);assert(out.errors.length===1);assert.equal(await active(p,'p210').count(),0)}
 let release;gate=new Promise(r=>release=r);const seen=new Promise(r=>entered=r),done=new Promise(r=>finished=r);await p.evaluate(()=>{mount210('combo');window.prefixPending210=prefix210.w.search('Mặt hàng 099990')});await seen;await p.evaluate(()=>prefix210.w.enable(false));await p.evaluate(()=>prefixPending210);assert.equal((await state()).aborts,1);assert.equal((await state()).value,'');release();await done;gate=undefined;assert.equal(await p.evaluate(()=>prefix210.w.isOpen()),false);await p.evaluate(()=>{prefix210.w.enable(true);return prefix210.w.search('Mặt hàng 000002')});assert.equal(await active(p,'p210').textContent(),'Mặt hàng 000002');assert.deepEqual((await state()).errors,[]);
 await p.evaluate(()=>mount210('combo','none','page',500));await input.fill('Mặt hàng 09998');await input.fill('Mặt hàng 099999');await p.waitForFunction(()=>prefix210.w.getItems().some(row=>row.label==='Mặt hàng 099999')&&prefix210.locates.length===1);assert.equal(await active(p,'p210').textContent(),'Mặt hàng 099999');assert.deepEqual(await p.evaluate(()=>prefix210.locates.map(q=>q.prefix)),['Mặt hàng 099999']);assert.equal(await input.inputValue(),'Mặt hàng 099999');
 await p.evaluate(()=>mount210('drop','none','adapter'));const before=await p.evaluate(()=>JSON.stringify(prefix210.ds.query));await p.evaluate(()=>prefix210.w.search('Mặt hàng 049999'));assert.equal(await p.evaluate(()=>prefix210.w.value()),49999);assert.equal(await p.evaluate(()=>JSON.stringify(prefix210.ds.query)),before);assert.equal(await p.evaluate(()=>prefix210.locates[0].cascade.value),0);assert.equal(await p.evaluate(()=>prefix210.w.dataItem(undefined,{record:true})?.category),0);await p.evaluate(()=>{prefix210.parent.setValue('0');return prefix210.w.search('Mặt hàng 099999')});assert.equal(await p.evaluate(()=>prefix210.w.value()),99999);assert.equal(await p.evaluate(()=>prefix210.locates.at(-1).cascade.value),'0');assert.equal(await p.evaluate(()=>prefix210.w.dataItem(undefined,{record:true})?.category),'0');assert.equal(await p.evaluate(()=>JSON.stringify(prefix210.ds.query)),before);
 assert.deepEqual(errors,[]);await p.close()
 }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});
