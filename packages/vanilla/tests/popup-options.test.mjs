import test from 'node:test';import assert from 'node:assert/strict';import {chromium} from 'playwright-core';import sp from '@sparticuz/chromium';import {startServer} from '../demo/server.mjs';import {mkdir} from 'node:fs/promises';
const launch=async()=>chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
const popup=(p,id)=>p.locator('#'+id+' .xv-popup');
async function bounds(p,id){const b=await popup(p,id).boundingBox(),v=p.viewportSize();assert(b&&b.x>=7&&b.y>=7&&b.x+b.width<=v.width-7&&b.y+b.height<=v.height-7,JSON.stringify({b,v,id}));return b}
test('popup placement, width, effects, dismissal and six controls in Chromium',async()=>{const{server,url}=await startServer();let browser;try{browser=await launch();await mkdir('artifacts',{recursive:true});const p=await browser.newPage({viewport:{width:1200,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/popup-options.html');await p.waitForFunction(()=>window.widgets);await p.locator('#drop button').click();const pop=popup(p,'drop');await pop.getByRole('option').first().waitFor();const b=await bounds(p,'drop'),a=await p.locator('#drop .xv-control').boundingBox();assert(b.width>a.width);assert(Math.abs(b.x+b.width-a.x-a.width)<2);await p.screenshot({path:'artifacts/alpha22-popup-desktop.png'});await p.locator('#drop input').press('Escape');assert.equal(await p.locator('#drop input').getAttribute('aria-expanded'),'false');await pop.waitFor({state:'hidden'});assert(await p.locator('#drop input').evaluate(e=>e===document.activeElement));for(const id of ['multi','auto','combo']){await p.locator('#'+id+' button').last().click();await popup(p,id).getByRole('option').first().waitFor();await bounds(p,id);await popup(p,id).getByRole('option').last().click();await p.evaluate(id=>widgets[id].close(),id);await popup(p,id).waitFor({state:'hidden'})}await p.locator('#date button').first().click();const d=await bounds(p,'date');assert.equal(Math.round(d.width),320);await p.locator('#date input').press('Escape');await popup(p,'date').waitFor({state:'hidden'});await p.locator('#datetime').getByRole('button',{name:'Chọn ngày giờ',exact:true}).scrollIntoViewIfNeeded();await p.locator('#datetime').getByRole('button',{name:'Chọn ngày giờ',exact:true}).click();await bounds(p,'datetime');await p.locator('#datetime input').first().press('Escape');assert(await popup(p,'datetime').isHidden());await p.evaluate(()=>{widgets.drop.open();widgets.drop.close();widgets.drop.open()});await pop.getByRole('option').first().waitFor();await p.waitForTimeout(150);assert(await pop.isVisible());await p.evaluate(()=>widgets.drop.destroy());assert.equal(await pop.count(),0);assert.deepEqual(errors,[]);
const m=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});await m.goto(url+'/demo/popup-options.html');await m.locator('#dark').tap();await m.locator('#drop button').tap();await popup(m,'drop').getByRole('option').first().waitFor();await bounds(m,'drop');assert.equal(await popup(m,'drop').evaluate(e=>e.getAnimations().length),0);await m.screenshot({path:'artifacts/alpha22-popup-mobile.png'});await m.locator('#drop input').fill('Trà');await popup(m,'drop').getByRole('option',{name:'Trà sen'}).tap();assert.equal(await m.evaluate(()=>widgets.drop.value()),2);assert(await popup(m,'drop').isHidden());await m.locator('#date button').tap();await bounds(m,'date');await m.screenshot({path:'artifacts/alpha22-popup-calendar.png'});await m.setViewportSize({width:844,height:390});await popup(m,'date').waitFor({state:'hidden'});await m.evaluate(()=>widgets.date.destroy());assert.equal(await popup(m,'date').count(),0);
assert.deepEqual(await m.evaluate(async()=>{const {createDropDownList,createDatePicker}=await import('/dist/index.js');const host=document.createElement('div');document.body.append(host);return [{popup:{width:NaN}},{popup:{origin:'bad'}},{animation:true},{animation:{open:{effects:'evil'}}},{autoWidth:'yes'}].map((opts,i)=>{try{(i===4?createDropDownList:createDatePicker)(host,opts);return false}catch{return host.childElementCount===0}})}),[true,true,true,true,true])
}finally{await browser?.close();await new Promise(r=>server.close(r))}});
test('autoWidth clamps long labels and leaves virtual width alone; scroll dismissal is immediate',async()=>{const{server,url}=await startServer();let browser;try{browser=await launch();const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await p.goto(url+'/demo/popup-options.html');await p.waitForFunction(()=>window.widgets);await p.evaluate(async()=>{const{createDropDownList}=await import('/dist/index.js');document.querySelector('#main').insertAdjacentHTML('afterbegin','<div id="bounded" style="width:200px"></div><div id="virtual" style="width:200px"></div><div id="baseline" style="width:200px"></div>');const items=[{value:1,label:'Tên rất dài '.repeat(50)},{value:2,label:'Ngắn'}];window.bounded=createDropDownList('#bounded',{items,autoWidth:true,popup:{maxHeight:110},animation:{close:{duration:1000}}});window.virtual=createDropDownList('#virtual',{items,autoWidth:true,virtual:{itemHeight:40,maxHeight:100}});window.baseline=createDropDownList('#baseline',{items,virtual:{itemHeight:40,maxHeight:100}})});await p.locator('#bounded button').tap();const a=await bounds(p,'bounded');assert(a.width<=374&&a.height<=111);await p.evaluate(()=>window.scrollTo(0,50));await popup(p,'bounded').waitFor({state:'hidden',timeout:500});assert(await p.evaluate(()=>!bounded.isOpen()));await p.locator('#virtual button').tap();const b=await bounds(p,'virtual');await p.evaluate(()=>virtual.close());await p.locator('#baseline button').tap();const control=await bounds(p,'baseline');assert.equal(b.width,control.width);assert.equal(await popup(p,'virtual').getAttribute('data-xv-auto-width'),null);await p.evaluate(()=>virtual.destroy());assert.equal(await popup(p,'virtual').count(),0)}finally{await browser?.close();await new Promise(r=>server.close(r))}});

test('Alpha.83 explicit choice height, short lists, virtual scrolling, real HTTP and touch viewport',async()=>{
 const {server,url}=await startServer();let browser;
 try{
  browser=await launch();
  for(const mobile of [false,true]){
   const p=await browser.newPage(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'}:{viewport:{width:1280,height:900}});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url+'/demo/popup-options.html');
   await p.evaluate(async()=>{
    const m=await import('/dist/index.js');document.querySelector('#main').replaceChildren();
    window.a83={widgets:{},queries:[]};
    const items=Array.from({length:100},(_,i)=>({value:i+1,label:'Món '+String(i+1).padStart(3,'0')}));
    const factories={drop:m.createDropDownList,multi:m.createMultiSelect,auto:m.createAutoComplete,combo:m.createComboBox};
    const page={pageSize:20,read:async(q,signal)=>{a83.queries.push({term:q.term,offset:q.offset,take:q.take});const r=await fetch('/api/choices?'+new URLSearchParams({term:q.term,offset:String(q.offset),take:String(q.take),filter:q.filter}),{signal});if(!r.ok)throw Error('HTTP '+r.status);return r.json()}};
    window.a83.page=page;
    for(const [name,factory] of Object.entries(factories)){
     const host=document.createElement('div');host.id='a83-'+name;host.style.cssText='margin:12px 0;min-width:180px';document.querySelector('#main').append(host);
     const options={height:180,items,adaptiveMode:'auto',headerTemplate:'Tiêu đề',footerTemplate:'Cuối danh sách'};
     if(name==='multi')options.virtual={itemHeight:44,maxHeight:132,overscan:2};
     if(name==='auto'){delete options.items;options.paged=page;}
     if(name==='combo'){delete options.items;options.paged={...page,scroll:{itemHeight:44,maxHeight:220,overscan:2,maxPages:5}};}
     a83.widgets[name]=factory(host,options);
    }
   });
   for(const [name,expected] of [['drop',180],['multi',132],['auto',180],['combo',180]]){
    const host=p.locator('#a83-'+name),trigger=host.locator('.xv-control>button').last(),list=host.locator('.xv-options');
    if(mobile)await trigger.tap();else await trigger.click();
    await host.locator('[role=option]').first().waitFor();
    if(name==='auto')await p.waitForFunction(()=>a83.widgets.auto.getPageState().settled);
    if(name==='combo')await p.waitForFunction(()=>a83.widgets.combo.getRangeState().settled);
    const size=await list.evaluate(e=>({client:e.clientHeight,scroll:e.scrollHeight,max:getComputedStyle(e).maxHeight}));
    assert.equal(size.client,expected,JSON.stringify({name,mobile,size}));assert(size.scroll>size.client);
    assert(await host.getByText('Tiêu đề',{exact:true}).isVisible());assert(await host.getByText('Cuối danh sách',{exact:true}).isVisible());
    if(name==='combo'){
     await p.evaluate(()=>a83.widgets.combo.scrollToIndex(80000));
     await p.waitForFunction(()=>a83.widgets.combo.getRangeState().settled&&a83.widgets.combo.dataItem(80000)?.value===80001);
     const state=await p.evaluate(()=>a83.widgets.combo.getRangeState());assert.equal(state.total,100000);assert(state.cachedPages<=5);
     assert.equal(await list.evaluate(e=>e.clientHeight),180);assert(await list.locator('[role=option]').count()<=9);
     assert(await p.evaluate(()=>a83.queries.every(q=>q.take===20)));
    }else if(name==='multi'){
     await list.evaluate(e=>e.scrollTop=44*80);
     await p.waitForFunction(()=>a83.widgets.multi.items().some(e=>e.textContent==='Món 081'));
     assert(await list.locator('[role=option]').count()<=9);
     const target=host.getByRole('option',{name:'Món 081'});
     if(mobile)await target.tap();else await target.click();
     assert.deepEqual(await p.evaluate(()=>a83.widgets.multi.value()),[81]);
    }else if(name==='drop'){
     await list.evaluate(e=>e.scrollTop=e.scrollHeight);
     const target=host.getByRole('option',{name:'Món 100'});
     if(mobile)await target.tap();else await target.click();
     assert.equal(await p.evaluate(()=>a83.widgets.drop.value()),100);
    }else{
     await host.getByRole('button',{name:'Trang sau'}).click();
     await p.waitForFunction(()=>a83.widgets.auto.getPageState().settled&&a83.widgets.auto.getPageState().offset===20);
     assert.equal(await list.evaluate(e=>e.clientHeight),180);
    }
    await p.evaluate(name=>a83.widgets[name].close(),name);
   }
   // Replacement from remote range to local list retains cap; short actual list shrinks.
   await p.evaluate(async()=>{const w=a83.widgets.combo;w.setDataSource([{value:1,label:'A'},{value:2,label:'B'}]);w.open()});
   const short=p.locator('#a83-combo .xv-options');
   assert((await short.evaluate(e=>e.clientHeight))<180);
   await p.evaluate(()=>{const w=a83.widgets.combo;w.close();w.setDataSource({paged:{...a83.page,scroll:{itemHeight:44,maxHeight:112}}});w.open()});
   await p.waitForFunction(()=>a83.widgets.combo.getRangeState().settled);
   assert.equal(await short.evaluate(e=>e.clientHeight),112);
   if(mobile){await p.setViewportSize({width:844,height:390});await p.waitForFunction(()=>!a83.widgets.combo.isOpen());await p.evaluate(()=>a83.widgets.combo.open());await p.waitForFunction(()=>a83.widgets.combo.getRangeState().settled);assert((await short.evaluate(e=>e.clientHeight))<=112)}
   assert.deepEqual(errors,[]);
   assert.deepEqual(await p.evaluate(async()=>{const{createDropDownList}=await import('/dist/index.js');const host=document.createElement('div');document.body.append(host);return [0,79,641,180.5,'180',Infinity,null].map(height=>{try{createDropDownList(host,{height});return false}catch{return host.childElementCount===0}})}),Array(7).fill(true));await p.close();
  }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});

test('Alpha.85 native cancellable opening: calendar, choices, no vetoed HTTP, real keyboard and touch',async()=>{
 const {server,url}=await startServer();let b;
 try{
  b=await launch();
  for(const mobile of [false,true]){
   const p=await b.newPage(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'}:{viewport:{width:1280,height:900}});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url+'/demo/popup-options.html');
   await p.evaluate(async()=>{
    const m=await import('/dist/index.js');document.querySelector('#main').replaceChildren();
    window.a85={widgets:{},events:[],posts:[],reads:[],mode:'prevent',reenter:false,closePost:false};
    for(const [name,factory] of Object.entries({date:m.createDatePicker,datetime:m.createDateTimePicker,drop:m.createDropDownList,multi:m.createMultiSelect,auto:m.createAutoComplete,combo:m.createComboBox})){
     const host=document.createElement('div');host.id='a85-'+name;host.style.cssText='margin:12px 0';document.querySelector('#main').append(host);
     const opts={adaptiveMode:'auto',onOpening:e=>{
      const event={name,sender:e.sender===a85.widgets[name],view:e.view,opened:e.sender.isOpen(),before:e.defaultPrevented,expanded:e.sender.input.getAttribute('aria-expanded')};
      a85.events.push(event);
      if(a85.reenter){a85.reenter=false;e.sender.open()}
      if(a85.mode==='prevent'){e.preventDefault();event.after=e.defaultPrevented}
      if(a85.mode==='false')return false;
      if(a85.mode==='disable')e.sender.enable(false);
     },onOpen:()=>{a85.posts.push({name,opened:a85.widgets[name].isOpen()});if(a85.closePost)a85.widgets[name].close()}};
     if(name==='date'||name==='datetime'){opts.value=new Date(2028,1,29,10,30)}
     else{opts.delay=0;opts.items=[{value:1,label:'Một'},{value:2,label:'Hai'}];if(name==='combo'){delete opts.items;opts.paged={pageSize:20,read:async(q,signal)=>{a85.reads.push({...q});const r=await fetch('/api/choices?'+new URLSearchParams({term:q.term,offset:String(q.offset),take:String(q.take),filter:q.filter}),{signal});if(!r.ok)throw Error('HTTP '+r.status);return r.json()}}}}
     a85.widgets[name]=factory(host,opts);
    }
   });
   const act=l=>mobile?l.tap():l.click();
   for(const name of ['date','datetime','drop','multi','auto','combo']){
    const host=p.locator('#a85-'+name),trigger=name==='datetime'?host.getByRole('button',{name:'Chọn ngày giờ',exact:true}):host.locator('.xv-control>button').last(),input=host.locator('.xv-control>input.xv-input'),date=name==='date'||name==='datetime';
    await p.evaluate(name=>{a85.mode='prevent';a85.events.length=a85.posts.length=a85.reads.length=0;a85.widgets[name].open()},name);
    assert.equal(await p.evaluate(()=>a85.events.length),1);assert.equal(await p.evaluate(()=>a85.posts.length),0);
    assert.equal(await input.getAttribute('aria-expanded'),'false');assert(await host.locator('.xv-popup').isHidden());
    await act(trigger);assert(await host.locator('.xv-popup').isHidden());
    await p.evaluate(()=>{a85.mode='false'});
    if(mobile){await input.tap()}else{await input.focus();await input.press(date?'Alt+ArrowDown':'ArrowDown')}
    assert(await host.locator('.xv-popup').isHidden());
    if(!date){
     await input.fill('veto text');
     if(name==='auto'||name==='combo'){assert.equal(await input.inputValue(),'veto text');await input.press('Enter');assert.equal(await p.evaluate(name=>a85.widgets[name].value(),name),'veto text')}
     await p.evaluate(name=>a85.widgets[name].search('Mặt hàng 00002'),name);
    }
    assert.equal(await p.evaluate(()=>a85.reads.length),0);assert.equal(await p.evaluate(()=>a85.posts.length),0);
    const events=await p.evaluate(()=>a85.events);assert(events.length>=3&&events.every(e=>e.sender&&!e.opened&&!e.before&&e.expanded==='false'&&e.view===(date?'date':'suggestions')));assert(events.some(e=>e.after===true));
    // Callback can invalidate the attempt by disabling, and a nested open is ignored.
    await p.evaluate(name=>{a85.mode='disable';a85.widgets[name].open()},name);
    assert(await input.isDisabled());assert(await host.locator('.xv-popup').isHidden());
    await p.evaluate(name=>{a85.mode='allow';a85.widgets[name].enable();a85.events.length=a85.posts.length=a85.reads.length=0;a85.reenter=true},name);
    // Actual trigger after re-enable, nested open inside callback should not duplicate.
    await act(trigger);await host.locator('.xv-popup').waitFor({state:'visible'});
    assert.equal(await p.evaluate(()=>a85.events.length),1);assert.deepEqual(await p.evaluate(()=>a85.posts),[{name,opened:true}]);
    assert.equal(await input.getAttribute('aria-expanded'),'true');
    if(name==='combo'){await p.waitForFunction(()=>a85.widgets.combo.getPageState().settled);assert.equal(await p.evaluate(()=>a85.widgets.combo.getPageState().total),100000);assert.equal(await p.evaluate(()=>a85.reads.length),1)}
    // Calling open while already open emits no lifecycle event.
    await p.evaluate(name=>a85.widgets[name].open(),name);
    assert.equal(await p.evaluate(()=>a85.events.length),1);
    await p.evaluate(name=>a85.widgets[name].close(),name);
   }
   await p.evaluate(()=>{a85.events.length=a85.posts.length=a85.reads.length=0;a85.closePost=true;a85.widgets.combo.open()});
   assert.equal(await p.evaluate(()=>a85.reads.length),0);assert.equal(await p.evaluate(()=>a85.widgets.combo.isOpen()),false);
   assert.deepEqual(await p.evaluate(()=>a85.posts),[{name:'combo',opened:true}]);
   assert.deepEqual(errors,[]);
   assert.deepEqual(await p.evaluate(async()=>{const{createDatePicker,createDropDownList}=await import('/dist/index.js');const h=document.createElement('div');document.body.append(h);return[createDatePicker,createDropDownList].map(f=>{try{f(h,{onOpening:42});return false}catch{return h.childElementCount===0}})}),[true,true]);await p.close();
  }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('Native cancellable closing: calendar and choice lifecycle, selection commit, real outside and touch',async()=>{
 const {server,url}=await startServer();let b;
 try{
 b=await launch();
 for(const mobileWidth of [0,390,700]){
  const mobile=mobileWidth>0;const p=await b.newPage(mobile?{viewport:{width:mobileWidth,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'}:{viewport:{width:1280,height:900}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url+'/demo/popup-options.html');
  await p.evaluate(async()=>{
   const m=await import('/dist/index.js');document.querySelector('#main').replaceChildren();
   window.closing={widgets:{},events:[],posts:[],reads:[],changes:[],geometry:[],mode:'prevent',reenter:false};
   for(const kind of ['scroll','resize'])window.addEventListener(kind,e=>closing.geometry.push({kind,at:performance.now(),w:innerWidth,h:innerHeight,y:scrollY,target:e.target===document?'document':e.target===window?'window':e.target?.className}),true);
   for(const [name,factory] of Object.entries({date:m.createDatePicker,datetime:m.createDateTimePicker,drop:m.createDropDownList,multi:m.createMultiSelect,auto:m.createAutoComplete,combo:m.createComboBox})){
    const host=document.createElement('div');host.id='closing-'+name;host.style.cssText='margin:12px 0';document.querySelector('#main').append(host);
    const options={adaptiveMode:'auto',onClosing:e=>{
     const evt={name,sender:e.sender===closing.widgets[name],view:e.view,reason:e.reason,open:e.sender.isOpen(),expanded:e.sender.input.getAttribute('aria-expanded'),before:e.defaultPrevented};closing.events.push(evt);
     if(closing.reenter){closing.reenter=false;e.sender.close()}
     if(closing.mode==='prevent'){e.preventDefault();evt.after=e.defaultPrevented}
     if(closing.mode==='false')return false;
     if(closing.mode==='disable')e.sender.enable(false);
    },onClose:()=>closing.posts.push({name,open:closing.widgets[name].isOpen()}),onChange:value=>closing.changes.push({name,value})};
    if(name==='date'||name==='datetime')options.value=new Date(2028,1,29,10,30);
    else{options.items=[{value:1,label:'Một'},{value:2,label:'Hai'}];if(name==='multi')options.autoClose=true;if(name==='combo'){delete options.items;options.paged={pageSize:20,read:async(q,signal)=>{closing.reads.push(q);const r=await fetch('/api/choices?'+new URLSearchParams({term:q.term,offset:String(q.offset),take:String(q.take),filter:q.filter}),{signal});return r.json()}}}}
    closing.widgets[name]=factory(host,options);
   }
  });
  const act=l=>mobile?l.tap():l.click();
  // A forced resize intentionally closes a popup. Register before the viewport
  // transition and wait for the browser's real resize/layout delivery; the
  // next widget must not inherit a pending forced dismissal.
  const resizeSettled=async size=>{
   const old=p.viewportSize();if(old.width===size.width&&old.height===size.height)return;
   await p.evaluate(()=>{window.__closeResize=new Promise(resolve=>window.addEventListener('resize',()=>requestAnimationFrame(()=>resolve(true)),{once:true}))});
   await p.setViewportSize(size);
   await p.waitForFunction(size=>innerWidth===size.width&&innerHeight===size.height,size);
   assert.equal(await p.evaluate(()=>Promise.race([window.__closeResize,new Promise(resolve=>setTimeout(()=>resolve(false),3000))])),true,'actual resize event did not settle');
  };
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))));
  for(const name of ['date','datetime','drop','multi','auto','combo']){
   const h=p.locator('#closing-'+name),pop=h.locator('.xv-popup'),input=h.locator('.xv-control>input.xv-input'),date=name==='date'||name==='datetime';
   const state=()=>p.evaluate(name=>({open:closing.widgets[name].isOpen(),expanded:closing.widgets[name].input.getAttribute('aria-expanded'),events:closing.events,posts:closing.posts,reads:closing.reads.length,geometry:closing.geometry.slice(-10),w:innerWidth,h:innerHeight,y:scrollY,focus:document.activeElement?.outerHTML?.slice(0,180)}),name);
   await p.evaluate(name=>{closing.mode='prevent';closing.geometry.length=0;closing.events.length=closing.posts.length=closing.changes.length=closing.reads.length=0;closing.widgets[name].open();closing.reenter=true;closing.widgets[name].close()},name);
   assert(await pop.isVisible());assert.deepEqual((await state()).events.map(e=>e.reason),['api']);
   if(name==='combo'){await p.waitForFunction(()=>closing.widgets.combo.getPageState().settled);assert.equal((await state()).reads,1)}
   // locator.press can implicitly scroll its target, which intentionally
   // triggers a separate forced scroll dismissal. Exercise real keyboard
   // Escape on the already focused control without adding a scroll action.
   await input.evaluate(e=>e.focus({preventScroll:true}));assert(await input.evaluate(e=>e===document.activeElement));
   await p.keyboard.press('Escape');
   if(!(await pop.isVisible()))assert.fail(JSON.stringify({name,mobile,afterEscape:await state()}));assert.deepEqual((await state()).events.map(e=>e.reason),['api','keyboard']);assert(await input.evaluate(e=>e===document.activeElement));
   if(mobile){if(mobileWidth===700){await p.touchscreen.tap(10,10);assert(await pop.isVisible());assert.equal((await state()).events.at(-1).reason,'backdrop')}else{const bounds=await h.locator('dialog[open]').boundingBox();assert(bounds&&Math.abs(bounds.height-844)<3);const count=(await state()).events.length;await p.touchscreen.tap(10,10);assert(await pop.isVisible());assert.equal((await state()).events.length,count)}await act(h.getByRole('button',{name:'Đóng',exact:true}));assert.equal((await state()).events.at(-1).reason,'dismiss-button')}
   else {await p.mouse.click(10,10);assert(await pop.isVisible());assert.equal((await state()).events.at(-1).reason,'outside');assert(await input.evaluate(e=>e===document.activeElement))}
   await p.evaluate(()=>closing.mode='false');
   if(name==='date'){await act(pop.locator('[data-date="2028-02-28"]'));assert.equal(await input.inputValue(),'28/02/2028');assert.equal(await pop.locator('[data-date="2028-02-28"]').getAttribute('aria-pressed'),'true')}
   else if(!date){const option=pop.getByRole('option').first();await act(option);assert.equal(await p.evaluate(name=>closing.changes.filter(e=>e.name===name).length,name),1);}
   else{await p.evaluate(name=>closing.widgets[name].close(),name)}
   let st=await state();assert(st.open&&st.expanded==='true');assert.equal(st.posts.length,0);assert(st.events.every(e=>e.sender&&e.open&&!e.before&&e.expanded==='true'&&e.view===(date?'date':'suggestions')));assert(st.events.some(e=>e.after));
   if(name!=='datetime')assert.equal(st.events.at(-1).reason,'selection');
   if(name==='combo')assert.equal(st.reads,1);
   await p.evaluate(name=>{closing.mode='allow';closing.widgets[name].close()},name);
   assert(await pop.isHidden());st=await state();assert.deepEqual(st.posts,[{name,open:false}]);assert.equal(st.expanded,'false');
   // Forced disable and destroy never get vetoed, including nested forced closure.
   await p.evaluate(name=>{closing.widgets[name].open();closing.mode='disable';closing.events.length=closing.posts.length=0;closing.widgets[name].close()},name);
   st=await state();assert.equal(st.open,false);assert.equal(st.events.length,1);assert.deepEqual(st.posts,[{name,open:false}]);assert(await input.isDisabled());
   await p.evaluate(name=>{closing.widgets[name].enable();closing.mode='prevent';closing.widgets[name].open();closing.events.length=closing.posts.length=0;closing.widgets[name].setReadonly(true)},name);
   st=await state();assert.equal(st.open,false);assert.deepEqual(st.events,[]);assert.deepEqual(st.posts,[{name,open:false}]);
   await p.evaluate(name=>{closing.widgets[name].setReadonly(false);closing.widgets[name].open();closing.events.length=closing.posts.length=0},name);
   const old=p.viewportSize();await resizeSettled(mobile?{width:844,height:390}:{width:1270,height:900});await p.waitForFunction(name=>!closing.widgets[name].isOpen(),name);
   st=await state();assert.deepEqual(st.events,[]);assert.deepEqual(st.posts,[{name,open:false}]);await resizeSettled(old);
   await p.evaluate(name=>{closing.widgets[name].open();closing.mode='prevent';closing.events.length=closing.posts.length=0;closing.widgets[name].destroy()},name);
   st=await state();assert.equal(st.open,false);assert.deepEqual(st.events,[]);assert.deepEqual(st.posts,[{name,open:false}]);assert.equal(await pop.count(),0);
  }
  assert.deepEqual(errors,[]);await p.close();
 }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('implicit popup collision fits tall dynamic Grid filter above a shifted host and small viewports',async()=>{
 const {server,url}=await startServer();let browser;try{browser=await launch();
 for(const [width,height,targetY] of [[1280,800,431],[390,844,408],[320,740,356]]){
  const mobile=width<800,p=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile}),act=l=>mobile?l.tap():l.click(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/distinct.html');await p.waitForFunction(()=>window.distinctDemo&&distinctDemo.grid.items().length===15);
  // A real host toolbar/header can push an anchored Grid lower in the viewport.
  // Do not alter the Popup or its DOM: shift only the surrounding document.
  await p.evaluate(y=>{const anchor=document.querySelector('[aria-label="Menu Khu vực"]'),space=document.createElement('div');space.style.height=Math.max(0,y-anchor.getBoundingClientRect().top)+'px';document.body.prepend(space)},targetY);
  const anchor=p.getByRole('button',{name:'Menu Khu vực',exact:true});await act(anchor);await act(p.getByRole('button',{name:'Lọc theo giá trị ›'}));const checkbox=p.locator('.xv-distinct-panel input[data-key="string:Hà Nội"]');await checkbox.check();
  const panel=p.locator('.xv-distinct-open'),apply=panel.getByRole('button',{name:'Lọc',exact:true}),r=await panel.boundingBox(),a=await anchor.boundingBox();assert(r&&a);assert(r.x>=7&&r.y>=7&&r.x+r.width<=width-7&&r.y+r.height<=height-7,JSON.stringify({width,height,anchor:a,popup:r}));
  if(!mobile){assert(r.y+r.height<=a.y-3,'a full-height popup fits above, not below the shifted host');assert((await apply.boundingBox()).y>=0)}
  await act(apply);await p.waitForFunction(()=>distinctDemo.ds.total()===40);assert.deepEqual(errors,[]);await p.close()
 }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
test('native composed popup zoom fade and directional slide effects in all six widgets, timing, portal geometry and reduced motion',async()=>{
 const {server,url}=await startServer();let browser;try{browser=await launch();await mkdir('artifacts',{recursive:true});
 for(const touch of [false,true]){
  const p=await browser.newPage({viewport:{width:touch?390:1200,height:850},isMobile:touch,hasTouch:touch}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/popup-options.html');
  await p.evaluate(async()=>{const api=await import('/dist/index.js');document.body.replaceChildren();const portal=document.createElement('div');portal.id='animation-portal';portal.style.transform='translate(0px, 0px) scale(.96)';portal.style.transformOrigin='0 0';document.body.append(portal);window.motionWidgets=[];
   for(const name of ['DatePicker','DateTimePicker','DropDownList','MultiSelect','AutoComplete','ComboBox']){const host=document.createElement('div');host.style.cssText='margin:8px 16px;max-width:260px';document.body.append(host);const config={open:{effects:'fadeIn zoom:in slideIn:down',duration:800},close:{effects:'zoom:out fadeOut slideOut:up',duration:700}};const date=name.startsWith('Date');const w=api['create'+name](host,{animation:config,popup:{appendTo:portal,width:240,maxHeight:230,collision:'fit'},label:name,...(date?{value:new Date(2026,11,10)}:{items:[{value:1,label:'Một'},{value:2,label:'Hai'}]})});config.open.effects='invalid';motionWidgets.push(w)}
  });
  for(let i=0;i<6;i++){
   const proof=await p.evaluate(i=>{const w=motionWidgets[i];w.open();const node=document.querySelector('#animation-portal .xv-popup:not([hidden])'),a=node?.getAnimations()[0];if(!a)return null;a.pause();a.currentTime=400;const f=a.effect.getKeyframes(),style=getComputedStyle(node),matrix=new DOMMatrixReadOnly(style.transform);return {duration:a.effect.getTiming().duration,opacity:+style.opacity,scale:matrix.a,dy:matrix.f,frames:f.map(x=>[x.opacity,x.transform]),inert:node.inert}},i);
   assert(proof);assert.equal(proof.duration,800);assert(proof.opacity>0&&proof.opacity<1);assert(proof.scale>.94&&proof.scale<1);assert(proof.dy<0);assert.equal(proof.frames[0][0],'0');assert.match(proof.frames[0][1],/scale\(0.94\)/);assert.equal(proof.inert,false);
   // Reposition while zoom is active, then finish. Layout coordinates must stay stable.
   const stable=await p.evaluate(()=>{const node=document.querySelector('#animation-portal .xv-popup:not([hidden])'),a=node.getAnimations()[0],before=[node.style.left,node.style.top];a.play();return before});
   await p.evaluate(i=>motionWidgets[i].open(),i);await p.evaluate(()=>document.querySelector('#animation-portal .xv-popup:not([hidden])').getAnimations()[0]?.finish());const after=await p.evaluate(()=>{const node=document.querySelector('#animation-portal .xv-popup:not([hidden])');return [node.style.left,node.style.top]});assert(Math.abs(parseFloat(stable[0])-parseFloat(after[0]))<2&&Math.abs(parseFloat(stable[1])-parseFloat(after[1]))<2);
   if(i===2)await p.screenshot({path:'artifacts/alpha162-popup-'+(touch?'mobile':'desktop')+'.png'});
   const close=await p.evaluate(i=>{motionWidgets[i].close();const node=document.querySelector('#animation-portal .xv-popup:not([hidden])'),a=node?.getAnimations()[0];if(!a)return null;a.pause();a.currentTime=350;const m=new DOMMatrixReadOnly(getComputedStyle(node).transform);return [a.effect.getTiming().duration,node.inert,+getComputedStyle(node).opacity,m.a,m.f]},i);assert(close);assert.equal(close[0],700);assert.equal(close[1],true);assert(close[2]>0&&close[2]<1&&close[3]<1&&close[4]<0);
   // Reopening cancels old close and restores logical interaction. Complete current open.
   await p.evaluate(i=>{motionWidgets[i].open();const node=document.querySelector('#animation-portal .xv-popup:not([hidden])');if(!node||node.inert)throw Error('stale close');node.getAnimations()[0]?.finish();motionWidgets[i].close();node.getAnimations()[0]?.finish()},i);await p.locator('#animation-portal .xv-popup:not([hidden])').waitFor({state:'detached'})
  }
  // Independent direct native Popup geometry oracle, exercising position() during zoom.
  const geometry=await p.evaluate(async()=>{const {Popup}=await import('/dist/dom.js');const h=document.createElement('div'),anchor=document.createElement('button');anchor.textContent='Anchor';h.append(anchor);document.body.append(h);const results=[];for(const dir of ['up','down','left','right']){const popup=new Popup(anchor,undefined,undefined,undefined,{popup:{appendTo:'#animation-portal',width:230,origin:'bottom right',position:'top right',collision:'fit'},animation:{open:{effects:'zoom:in slideIn:'+dir,duration:800}}});popup.node.textContent='Geometry witness';popup.show();const animation=popup.node.getAnimations()[0],before=[parseFloat(popup.node.style.left),parseFloat(popup.node.style.top)];animation.pause();animation.currentTime=200;popup.position();const after=[parseFloat(popup.node.style.left),parseFloat(popup.node.style.top)],m=new DOMMatrixReadOnly(getComputedStyle(popup.node).transform);results.push({dir,diff:before.map((n,i)=>Math.abs(n-after[i])),x:m.e,y:m.f,scale:m.a});popup.destroy()}h.remove();return results});
  for(const r of geometry){assert(Math.max(...r.diff)<1.5,JSON.stringify(r));assert(r.scale<1);assert(r.dir==='up'?r.y>0:r.dir==='down'?r.y<0:r.dir==='left'?r.x>0:r.x<0)}
  assert.deepEqual(await p.evaluate(async()=>{const {createDropDownList}=await import('/dist/index.js');return ['fadeIn fadeIn','zoom:out','slideIn:diagonal','fadeIn evil','fadeIn\nzoom:in'].map(effects=>{const h=document.createElement('div');document.body.append(h);try{createDropDownList(h,{animation:{open:{effects}}});return false}catch{return h.childElementCount===0}})}),[true,true,true,true,true]);
  await p.emulateMedia({reducedMotion:'reduce'});await p.evaluate(()=>motionWidgets[2].open());assert.equal(await p.locator('#animation-portal .xv-popup:not([hidden])').evaluate(e=>e.getAnimations().length),0);await p.evaluate(()=>motionWidgets[2].close());assert.equal(await p.locator('#animation-portal .xv-popup:not([hidden])').count(),0);
  await p.evaluate(()=>motionWidgets.forEach(w=>w.destroy()));assert.equal(await p.locator('#animation-portal .xv-popup').count(),0);assert.deepEqual(errors,[]);await p.close()
 }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});

test('all six native popup controls use an alternate placement anchor without moving widget focus, actual HTTP and touch',{timeout:120000},async()=>{
 const {server,url}=await startServer();let b;
 try{b=await launch();await mkdir('artifacts',{recursive:true});
 for(const mobile of [false,true]){
  const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:850},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),requests=[],errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url().includes('/api/choices?'))requests.push(Object.fromEntries(new URL(r.url()).searchParams))});await p.goto(url+'/demo/popup-options.html');
  await p.evaluate(async()=>{const x=await import('/dist/index.js');document.body.replaceChildren();const root=document.createElement('main');root.style.cssText='max-width:340px;margin:290px auto 0;display:grid;gap:8px';document.body.append(root);const portal=document.createElement('div');portal.id='place-portal';document.body.append(portal);const anchor=document.createElement('button');anchor.type='button';anchor.id='place-anchor';anchor.textContent='Popup placement';anchor.style.cssText='position:absolute;top:70px;right:28px;width:160px;height:36px';document.body.append(anchor);const c=window.placeCase={x,root,anchor,portal,widgets:{},reads:[]};for(const [key,factory] of Object.entries({date:x.createDatePicker,datetime:x.createDateTimePicker,drop:x.createDropDownList,multi:x.createMultiSelect,auto:x.createAutoComplete,combo:x.createComboBox})){const h=document.createElement('div');h.id='place-'+key;root.append(h);const popup={anchor:key==='date'?anchor:'#place-anchor',appendTo:portal,origin:'bottom right',position:'top right',collision:'fit fit',width:key==='date'||key==='datetime'?300:180,maxHeight:220};const opts={popup,label:key};if(key==='date'||key==='datetime')opts.value=new Date(2026,11,15,10,30);else if(key==='drop')Object.assign(opts,{paged:{pageSize:20,read:async(q,signal)=>{c.reads.push(q);const r=await fetch('/api/choices?'+new URLSearchParams(q),{signal});return r.json()}},debounceMs:20});else opts.items=[{value:1,label:'One'},{value:2,label:'Two'}];c.widgets[key]=factory(h,opts)}});
  const action=l=>mobile?l.tap():l.click(),pop=p.locator('#place-portal .xv-popup:visible'),anchor=p.locator('#place-anchor');
  const geometry=async()=>{const a=await anchor.boundingBox(),r=await pop.boundingBox();assert(a&&r);assert(Math.abs(a.x+a.width-r.x-r.width)<2,JSON.stringify({a,r}));assert(Math.abs(a.y+a.height-r.y)<2,JSON.stringify({a,r}));return r};
  for(const key of ['date','datetime','drop','multi','auto','combo']){
   const h=p.locator('#place-'+key);await action(h.locator('.xv-control>button').last());await pop.waitFor();await geometry();
   if(key==='drop'){await p.waitForFunction(()=>placeCase.widgets.drop.getPageState().settled);const before=requests.length;await p.evaluate(()=>placeCase.anchor.style.top='90px');await p.waitForFunction(()=>Math.abs(placeCase.portal.querySelector('.xv-popup').getBoundingClientRect().top-placeCase.anchor.getBoundingClientRect().bottom)<2);await geometry();assert.equal(requests.length,before);await h.locator('input').fill('099999');await pop.getByRole('option',{name:'Mặt hàng 099999',exact:true}).waitFor();await action(pop.getByRole('option',{name:'Mặt hàng 099999',exact:true}));assert.equal(await p.evaluate(()=>placeCase.widgets.drop.value()),99999);assert(await h.locator('input').evaluate(e=>e===document.activeElement));continue}
   if(key==='date'||key==='datetime'){await p.evaluate(k=>placeCase.widgets[k].close(),key)}else{await pop.getByRole('option',{name:'Two',exact:true}).waitFor();await action(pop.getByRole('option',{name:'Two',exact:true}));await p.evaluate(k=>placeCase.widgets[k].close(),key)}
   await pop.waitFor({state:'hidden'});
  }
  const h=p.locator('#place-drop');await action(h.locator('.xv-control>button').last());await pop.waitFor();await geometry();await p.screenshot({path:'artifacts/alpha205-anchor-'+(mobile?'touch':'desktop')+'.png'});await p.evaluate(()=>{const c=placeCase;c.anchor.remove();const replacement=document.createElement('button');replacement.id='place-anchor';replacement.style.cssText='position:absolute;top:10px;left:10px;width:50px;height:30px';document.body.append(replacement)});await pop.waitFor({state:'hidden'});await action(h.locator('.xv-control>button').last());await pop.waitFor();const actual=await pop.boundingBox(),control=await h.locator('.xv-control').boundingBox();const vp=p.viewportSize();assert(Math.abs(actual.x-Math.max(8,Math.min(control.x+control.width-actual.width,vp.width-8-actual.width)))<2);assert(Math.abs(actual.y-Math.max(8,Math.min(control.y+control.height,vp.height-8-actual.height)))<2);await p.evaluate(()=>placeCase.widgets.drop.close());
  const guards=await p.evaluate(()=>{const c=placeCase,h=document.createElement('div');let called=0;const getter={};Object.defineProperty(getter,'anchor',{enumerable:true,get(){called++;return document.body}});return {bad:[{anchor:'#missing'},{anchor:document.createElement('div')},getter,{anchor:42}].map(popup=>{try{c.x.createDropDownList(h,{items:[],popup});return false}catch{return h.childElementCount===0}}),called}});assert.deepEqual(guards,{bad:[true,true,true,true],called:0});assert(requests.every(q=>Number(q.take)<=20));assert.deepEqual(errors,[]);await p.close()
 }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('native popup fit adjustment and explicit viewport bound actual per-axis placement, HTTP and touch',{timeout:120000},async()=>{
 const {server,url}=await startServer();let b;
 try{b=await launch();await mkdir('artifacts',{recursive:true});
 for(const mobile of [false,true]){
  const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:850},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),requests=[],errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url().includes('/api/choices?'))requests.push(Object.fromEntries(new URL(r.url()).searchParams))});await p.goto(url+'/demo/popup-options.html');
  await p.evaluate(async()=>{const x=await import('/dist/index.js');document.body.replaceChildren();const viewport=document.createElement('div');viewport.id='fit-viewport';viewport.style.cssText='position:absolute;left:20px;top:36px;width:330px;height:250px;border:4px solid #8299ad;box-sizing:border-box';const anchor=document.createElement('button');anchor.id='fit-anchor';anchor.textContent='Anchor';anchor.style.cssText='position:absolute;right:0;bottom:0;width:65px;height:32px';viewport.append(anchor);document.body.append(viewport);const portal=document.createElement('div');portal.id='fit-portal';portal.style.cssText='position:relative;transform:translate(12px,8px) scale(.9);transform-origin:top left';document.body.append(portal);const root=document.createElement('main');root.style.cssText='max-width:340px;margin:320px auto 0;display:grid;gap:8px';document.body.append(root);const c=window.fitCase={x,viewport,anchor,portal,root,widgets:{},reads:[]};for(const [key,axis] of [['fit','fit fit'],['vflip','flip fit'],['hflip','fit flip'],['date','fit fit'],['time','fit fit']]){const host=document.createElement('div');host.id='fit-'+key;root.append(host);const popup={anchor,viewport,appendTo:portal,origin:'bottom right',position:'top left',collision:axis,width:key==='date'?270:160,maxHeight:120,adjustSize:{width:30,height:40}};if(key==='date')c.widgets[key]=x.createDatePicker(host,{value:new Date(2026,11,15),popup});else if(key==='time')c.widgets[key]=x.createDateTimePicker(host,{value:new Date(2026,11,15,10,30),popup});else c.widgets[key]=x.createDropDownList(host,{popup,debounceMs:20,...(key==='fit'?{paged:{pageSize:20,read:async(q,signal)=>{c.reads.push(q);const r=await fetch('/api/choices?'+new URLSearchParams(q),{signal});return r.json()}}}:{items:[{value:1,label:'One'},{value:2,label:'Two'}]})})}});
  const action=l=>mobile?l.tap():l.click(),pop=p.locator('#fit-portal .xv-popup:visible');
  const geometry=async(axis)=>{const g=await p.evaluate(()=>{const c=fitCase,v=c.viewport.getBoundingClientRect(),a=c.anchor.getBoundingClientRect(),r=c.portal.querySelector('.xv-popup:not([hidden])').getBoundingClientRect();return {x:r.left,y:r.top,right:r.right,bottom:r.bottom,w:r.width,h:r.height,ar:a.right,al:a.left,at:a.top,ab:a.bottom,vr:v.left+c.viewport.clientLeft+c.viewport.clientWidth,vb:v.top+c.viewport.clientTop+c.viewport.clientHeight}});if(axis!=='hflip')assert(Math.abs(g.right-(g.vr-8-30))<2,JSON.stringify(g));else assert(Math.abs(g.right-g.al)<2,JSON.stringify(g));if(axis!=='vflip')assert(Math.abs(g.bottom-(g.vb-8-40))<2,JSON.stringify(g));else assert(Math.abs(g.bottom-g.at)<2,JSON.stringify(g));return g};
  for(const key of ['fit','vflip','hflip','date','time']){
   const host=p.locator('#fit-'+key);await action(host.locator('.xv-control>button').last());await pop.waitFor();if(key==='fit')await p.waitForFunction(()=>fitCase.widgets.fit.getPageState().settled);await geometry(key);
   if(key==='fit'){const count=requests.length;await p.evaluate(()=>fitCase.viewport.style.width='310px');await p.waitForFunction(()=>{const c=fitCase,v=c.viewport.getBoundingClientRect(),r=c.portal.querySelector('.xv-popup:not([hidden])').getBoundingClientRect();return Math.abs(r.right-(v.left+c.viewport.clientLeft+c.viewport.clientWidth-38))<2});await geometry(key);assert.equal(requests.length,count);await p.screenshot({path:'artifacts/alpha206-fit-'+(mobile?'touch':'desktop')+'.png'});await host.locator('input').fill('099999');await pop.getByRole('option',{name:'Mặt hàng 099999',exact:true}).waitFor();await action(pop.getByRole('option',{name:'Mặt hàng 099999',exact:true}));assert.equal(await p.evaluate(()=>fitCase.widgets.fit.value()),99999)}
   else await p.evaluate(k=>fitCase.widgets[k].close(),key);
   await pop.waitFor({state:'hidden'})
  }
  const guard=await p.evaluate(()=>{const c=fitCase,host=document.createElement('div');let accessed=0;const bad={};Object.defineProperty(bad,'width',{enumerable:true,get(){accessed++;return 1}});return {bad:[{adjustSize:{width:-1}},{adjustSize:{height:Infinity}},{adjustSize:{other:1}},{adjustSize:bad},{viewport:'#missing'},{viewport:document.createElement('div')}].map(popup=>{try{c.x.createDropDownList(host,{popup});return false}catch{return host.childElementCount===0}}),accessed}});assert.deepEqual(guard,{bad:Array(6).fill(true),accessed:0});assert(requests.every(q=>Number(q.take)<=20));assert.deepEqual(errors,[]);await p.close()
 }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('complete native popup configuration composes anchor portal fit adjustment nested animation and widget lifecycle across all six controls on desktop touch HTTP',{timeout:150000},async()=>{
 const {server,url}=await startServer();let b;
 try{b=await launch();await mkdir('artifacts',{recursive:true});
 for(const mobile of [false,true]){
  const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:850},isMobile:mobile,hasTouch:mobile,reducedMotion:'no-preference'}),requests=[],errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url().includes('/api/choices?'))requests.push(Object.fromEntries(new URL(r.url()).searchParams))});await p.goto(url+'/demo/popup-options.html');
  await p.evaluate(async()=>{const x=await import('/dist/index.js');document.body.replaceChildren();const viewport=document.createElement('div');viewport.id='whole-view';viewport.style.cssText='position:absolute;left:20px;top:36px;width:330px;height:260px;border:3px solid #8299ad;box-sizing:border-box';const anchor=document.createElement('button');anchor.id='whole-anchor';anchor.textContent='Anchor';anchor.style.cssText='position:absolute;right:0;bottom:0;width:65px;height:32px';viewport.append(anchor);document.body.append(viewport);const portal=document.createElement('div');portal.id='whole-portal';portal.style.cssText='position:relative;transform:translate(12px,8px) scale(.94);transform-origin:top left';document.body.append(portal);const root=document.createElement('main');root.style.cssText='max-width:340px;margin:330px auto 0;display:grid;gap:8px';document.body.append(root);const c=window.wholePopup={x,viewport,anchor,portal,root,widgets:{},events:[],reads:[]};const capture=(key,phase)=>{const node=portal.querySelector('.xv-popup:not([hidden])'),animation=node?.getAnimations()[0];if(animation){animation.pause();animation.currentTime=phase==='open'?500:350}c.events.push([key,phase,animation?.effect.getTiming().duration??0,!!node?.inert,animation?+getComputedStyle(node).opacity:1])};for(const [key,factory] of Object.entries({date:x.createDatePicker,datetime:x.createDateTimePicker,drop:x.createDropDownList,multi:x.createMultiSelect,auto:x.createAutoComplete,combo:x.createComboBox})){const host=document.createElement('div');host.id='whole-'+key;root.append(host);const animation={open:{effects:'fadeIn zoom:in',duration:1000},close:{effects:'fadeOut zoom:out',duration:700}},popup={anchor,viewport,appendTo:portal,origin:'bottom right',position:'top left',collision:'fit fit',width:key==='date'||key==='datetime'?270:160,maxHeight:160,adjustSize:{width:20,height:24},animation};const opts={popup,onOpen:()=>capture(key,'open'),onClose:()=>capture(key,'close'),label:key};if(key==='date'||key==='datetime')opts.value=new Date(2026,11,15,10,30);else if(key==='drop')Object.assign(opts,{paged:{pageSize:20,read:async(q,signal)=>{c.reads.push(q);const r=await fetch('/api/choices?'+new URLSearchParams(q),{signal});return r.json()}},debounceMs:20});else opts.items=[{value:1,label:'One'},{value:2,label:'Two'}];c.widgets[key]=factory(host,opts);animation.open.duration=1;animation.close.effects='invalid'}});
  const action=l=>mobile?l.tap():l.click(),pop=p.locator('#whole-portal .xv-popup:visible');
  const finish=()=>p.evaluate(()=>wholePopup.portal.querySelector('.xv-popup:not([hidden])')?.getAnimations()[0]?.finish());
  const check=async(key,phase)=>{const e=await p.evaluate(()=>wholePopup.events.at(-1));assert.deepEqual(e.slice(0,4),[key,phase,phase==='open'?1000:700,phase==='close']);assert(e[4]>0&&e[4]<1)};
  for(const [key,view] of [['date','date'],['datetime','date'],['datetime','time'],['drop','choice'],['multi','choice'],['auto','choice'],['combo','choice']]){
   const h=p.locator('#whole-'+key),trigger=view==='date'?h.locator('.xv-control>button').first():h.locator('.xv-control>button').last();await action(trigger);await pop.waitFor();await check(key,'open');if(key==='drop')await p.waitForFunction(()=>wholePopup.widgets.drop.getPageState().settled);await finish();
   const g=await p.evaluate(()=>{const c=wholePopup,v=c.viewport.getBoundingClientRect(),r=c.portal.querySelector('.xv-popup:not([hidden])').getBoundingClientRect();return [r.right,r.bottom,v.left+c.viewport.clientLeft+c.viewport.clientWidth-28,v.top+c.viewport.clientTop+c.viewport.clientHeight-32]});assert(Math.abs(g[0]-g[2])<2&&Math.abs(g[1]-g[3])<2,JSON.stringify(g));
   if(key==='drop'){await h.locator('input').fill('099999');await pop.getByRole('option',{name:'Mặt hàng 099999',exact:true}).waitFor();await p.screenshot({path:'artifacts/alpha207-popup-'+(mobile?'touch':'desktop')+'.png'});await action(pop.getByRole('option',{name:'Mặt hàng 099999',exact:true}));assert.equal(await p.evaluate(()=>wholePopup.widgets.drop.value()),99999)}
   else if(view==='choice'){await pop.getByRole('option',{name:'Two',exact:true}).waitFor();await action(pop.getByRole('option',{name:'Two',exact:true}));if(key==='multi')await p.evaluate(()=>wholePopup.widgets.multi.close())}else await p.evaluate(k=>wholePopup.widgets[k].close(),key);
   await check(key,'close');await finish();await pop.waitFor({state:'hidden'})
  }
  const guard=await p.evaluate(()=>{const c=wholePopup,host=document.createElement('div');let calls=0;const a={};Object.defineProperty(a,'open',{enumerable:true,get(){calls++;return {duration:1}}});const bad=[{popup:{animation:true}},{popup:{animation:null}},{popup:{animation:false},animation:false},{popup:{animation:a}},{popup:{animation:{open:{effects:'illegal'}}}}].map(opts=>{try{c.x.createDropDownList(host,opts);return false}catch{return host.childElementCount===0}});return {bad,calls}});assert.deepEqual(guard,{bad:Array(5).fill(true),calls:0});
  await p.evaluate(()=>{const c=wholePopup,host=document.createElement('div');host.id='whole-reduced';c.root.append(host);c.reduced=c.x.createDropDownList(host,{items:[{value:1,label:'Lower'}],adaptiveMode:'auto',popup:{anchor:c.anchor,viewport:c.viewport,appendTo:c.portal,animation:false}})});
  await p.emulateMedia({reducedMotion:'reduce'});await action(p.locator('#whole-reduced').getByRole('button',{name:'Mở danh sách'}));const option=p.getByRole('option',{name:'Lower',exact:true});await option.waitFor();assert.equal(await option.evaluate(e=>e.closest('.xv-popup').getAnimations().length),0);assert.equal(await option.evaluate(e=>!!e.closest('dialog[open]')),mobile);await action(option);assert.equal(await p.evaluate(()=>wholePopup.reduced.value()),1);assert.equal(await p.getByRole('option',{name:'Lower',exact:true}).count(),0);assert(requests.every(q=>Number(q.take)<=20));assert.deepEqual(errors,[]);await p.close()
 }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});
