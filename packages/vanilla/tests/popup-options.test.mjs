import test from 'node:test';import assert from 'node:assert/strict';import {chromium} from 'playwright-core';import sp from '@sparticuz/chromium';import {startServer} from '../demo/server.mjs';import {mkdir} from 'node:fs/promises';
const launch=async()=>chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
const popup=(p,id)=>p.locator('#'+id+' .xv-popup');
async function bounds(p,id){const b=await popup(p,id).boundingBox(),v=p.viewportSize();assert(b&&b.x>=7&&b.y>=7&&b.x+b.width<=v.width-7&&b.y+b.height<=v.height-7,JSON.stringify({b,v,id}));return b}
test('popup placement, width, effects, dismissal and six controls in Chromium',async()=>{const{server,url}=await startServer();let browser;try{browser=await launch();await mkdir('artifacts',{recursive:true});const p=await browser.newPage({viewport:{width:1200,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/popup-options.html');await p.waitForFunction(()=>window.widgets);await p.locator('#drop button').click();const pop=popup(p,'drop');await pop.getByRole('option').first().waitFor();const b=await bounds(p,'drop'),a=await p.locator('#drop .xv-control').boundingBox();assert(b.width>a.width);assert(Math.abs(b.x+b.width-a.x-a.width)<2);await p.screenshot({path:'artifacts/alpha22-popup-desktop.png'});await p.locator('#drop input').press('Escape');assert.equal(await p.locator('#drop input').getAttribute('aria-expanded'),'false');await pop.waitFor({state:'hidden'});assert(await p.locator('#drop input').evaluate(e=>e===document.activeElement));for(const id of ['multi','auto','combo']){await p.locator('#'+id+' button').last().click();await popup(p,id).getByRole('option').first().waitFor();await bounds(p,id);await popup(p,id).getByRole('option').last().click();await p.evaluate(id=>widgets[id].close(),id);await popup(p,id).waitFor({state:'hidden'})}await p.locator('#date button').first().click();const d=await bounds(p,'date');assert.equal(Math.round(d.width),320);await p.locator('#date input').press('Escape');await popup(p,'date').waitFor({state:'hidden'});await p.locator('#datetime button').first().scrollIntoViewIfNeeded();await p.locator('#datetime button').first().click();await bounds(p,'datetime');await p.locator('#datetime input').first().press('Escape');assert(await popup(p,'datetime').isHidden());await p.evaluate(()=>{widgets.drop.open();widgets.drop.close();widgets.drop.open()});await pop.getByRole('option').first().waitFor();await p.waitForTimeout(150);assert(await pop.isVisible());await p.evaluate(()=>widgets.drop.destroy());assert.equal(await pop.count(),0);assert.deepEqual(errors,[]);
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
