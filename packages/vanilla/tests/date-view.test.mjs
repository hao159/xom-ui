import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';

test('independent DateTime date and time lifecycle, atomic view veto, keyboard and touch',{timeout:180000},async()=>{
 const {server,url}=await startServer();let browser;
 try{
  browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
  for(const mobileWidth of [null,700,390]){
   const mobile=mobileWidth!==null;
   const p=await browser.newPage({viewport:mobile?{width:mobileWidth,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/date-modern.html');
   for(const mode of ['classic','modern']){
    await p.evaluate(async mode=>{
     window.views?.widget?.destroy();document.querySelector('#view-case')?.remove();const x=await import('/dist/index.js');const host=document.createElement('section');host.id='view-case';host.style.cssText='max-width:400px;margin:24px auto';(document.querySelector('main')??document.body).replaceChildren(host);
     const log=[],bad=[],changes=[];window.views={log,bad,changes,vetoOpen:null,vetoClose:null,reenter:false,force:false};
     function record(type,event){if(this!==event.sender||event.sender!==views.widget)bad.push(type);log.push([type,event.view,event.reason??null,event.sender.popupView()]);if(type==='opening'){if(views.reenter){views.reenter=false;this.open(event.view)}if(views.vetoOpen===event.view)event.preventDefault()}if(type==='closing'){if(views.force){this.enable(false);return false}if(views.vetoClose===event.view)event.preventDefault()}}
     const widget=x.createDateTimePicker(host,{componentType:mode,adaptiveMode:'auto',value:new Date(2028,1,15,10,30),min:new Date(2028,1,15,9),max:new Date(2028,1,17,12),disableDates:[new Date(2028,1,16)],startTime:new Date(2000,0,1,9),endTime:new Date(2000,0,1,12),interval:30,
      onOpening:function(e){record.call(this,'opening',e)},onClosing:function(e){record.call(this,'closing',e)},onOpen:function(e){record.call(this,'opened',e)},onClose:function(e){record.call(this,'closed',e)},onChange:function(v,e){changes.push([v.getDate(),v.getHours(),v.getMinutes(),e.source])}});
     views.widget=widget;
    },mode);
    const h=p.locator('#view-case'),pop=h.locator('.xv-popup'),calendar=h.getByRole('button',{name:'Chọn ngày giờ',exact:true}),clock=h.getByRole('button',{name:'Chọn giờ',exact:true}),tap=loc=>mobile?loc.tap():loc.click(),pull=()=>p.evaluate(()=>views.log.splice(0)),state=()=>p.evaluate(()=>({view:views.widget.popupView(),date:views.widget.isOpen('date'),time:views.widget.isOpen('time'),value:views.widget.value().getTime()}));
    const base=(await state()).value,openEvent=(view)=>[['opening',view,null,null],['opened',view,null,view]];
    await p.evaluate(()=>{views.vetoOpen='time';views.reenter=true});await tap(clock);assert(await pop.isHidden());assert.deepEqual(await pull(),[['opening','time',null,null]]);assert.equal((await state()).value,base);
    await p.evaluate(()=>views.vetoOpen=null);await tap(clock);await pop.waitFor();assert.deepEqual(await pull(),openEvent('time'));assert.equal(await clock.getAttribute('aria-expanded'),'true');assert.equal(await calendar.getAttribute('aria-expanded'),'false');assert.equal(await pop.getAttribute('aria-label'),'Giờ phút');assert.equal(await pop.locator('[data-minute="630"]').getAttribute('aria-selected'),'true');
    if(mobile){const rect=await clock.boundingBox();assert(rect.width>=44&&rect.height>=44,JSON.stringify(rect));assert(await h.locator('dialog[open]').isVisible())}
    await p.evaluate(()=>{views.widget.close('date');views.widget.open('time');views.widget.open()});assert.deepEqual(await pull(),[]);assert.equal((await state()).view,'time');
    await p.evaluate(()=>views.vetoClose='time');await tap(calendar);assert.deepEqual(await pull(),[['closing','time','toggle','time']]);assert.equal((await state()).view,'time');assert.equal((await state()).value,base);
    await p.evaluate(()=>{views.vetoClose=null;views.vetoOpen='date'});await tap(calendar);assert.deepEqual(await pull(),[['closing','time','toggle','time'],['opening','date',null,'time']]);assert.equal((await state()).view,'time');
    await p.evaluate(()=>views.vetoOpen=null);await tap(calendar);assert.deepEqual(await pull(),[['closing','time','toggle','time'],['opening','date',null,'time'],['closed','time',null,'date'],['opened','date',null,'date']]);
    assert.equal(await calendar.getAttribute('aria-expanded'),'true');assert.equal(await clock.getAttribute('aria-expanded'),'false');assert(await pop.locator('[data-date="2028-02-16"]').isDisabled());assert.equal((await state()).value,base);
    await p.evaluate(()=>views.vetoOpen='time');await tap(clock);assert.deepEqual(await pull(),[['closing','date','toggle','date'],['opening','time',null,'date']]);assert.equal((await state()).view,'date');
    await p.evaluate(()=>views.vetoOpen=null);await p.evaluate(()=>views.widget.toggle('time'));assert.deepEqual(await pull(),[['closing','date','toggle','date'],['opening','time',null,'date'],['closed','date',null,'time'],['opened','time',null,'time']]);
    await p.evaluate(()=>views.vetoClose='time');await p.keyboard.press('Escape');assert((await state()).time);assert.deepEqual(await pull(),[['closing','time','keyboard','time']]);
    await p.evaluate(()=>views.vetoClose=null);await tap(pop.locator('[data-minute="660"]'));assert(await pop.isHidden());assert.deepEqual(await pull(),[['closing','time','selection','time'],['closed','time',null,null]]);assert.deepEqual(await p.evaluate(()=>views.changes),[[15,11,0,'time']]);
    await p.evaluate(()=>views.widget.toggle('date'));assert.deepEqual(await pull(),openEvent('date'));await p.evaluate(()=>views.widget.toggle('date'));assert.deepEqual(await pull(),[['closing','date','toggle','date'],['closed','date',null,null]]);
    if(mode==='modern'){
     await tap(calendar);await pull();await p.evaluate(()=>views.vetoOpen='time');await tap(pop.locator('[data-date="2028-02-17"]'));assert.equal((await state()).view,'date');assert.deepEqual(await pull(),[['closing','date','toggle','date'],['opening','time',null,'date']]);assert.deepEqual(await p.evaluate(()=>views.changes.at(-1)),[17,11,0,'calendar']);
     await p.evaluate(()=>views.vetoOpen=null);await tap(pop.locator('[data-date="2028-02-15"]'));assert.equal((await state()).view,'time');assert.deepEqual(await pull(),[['closing','date','toggle','date'],['opening','time',null,'date'],['closed','date',null,'time'],['opened','time',null,'time']]);
    }else{await p.evaluate(()=>views.widget.open('time'));assert.deepEqual(await pull(),openEvent('time'))}
    // At tablet width the docked sheet has a real backdrop; the phone sheet
    // occupies the full viewport, so the same coordinate is inside the dialog.
    await p.evaluate(()=>views.vetoClose='time');if(mobileWidth===700){await p.touchscreen.tap(8,8);assert.deepEqual(await pull(),[['closing','time','backdrop','time']])}else if(mobileWidth===390){const bounds=await h.locator('dialog[open]').boundingBox();assert(bounds&&Math.abs(bounds.width-390)<3&&Math.abs(bounds.height-844)<3);await p.touchscreen.tap(8,8);assert.deepEqual(await pull(),[])}else{await p.mouse.click(8,8);assert.deepEqual(await pull(),[['closing','time','outside','time']])}
    assert.equal((await state()).view,'time');await p.evaluate(()=>views.widget.setReadonly(true));assert(await pop.isHidden());assert.deepEqual(await pull(),[['closed','time',null,null]]);assert(await clock.isDisabled());await p.evaluate(()=>{views.widget.setReadonly(false);views.widget.enable();views.widget.open('time');views.force=true;views.widget.close('time')});assert(await pop.isHidden());assert.deepEqual(await pull(),[...openEvent('time'),['closing','time','api','time'],['closed','time',null,null]]);assert(await clock.isDisabled());
    await p.evaluate(()=>{views.force=false;views.widget.enable();views.widget.open('time')});assert.deepEqual(await pull(),openEvent('time'));await p.evaluate(()=>views.widget.destroy());assert.deepEqual(await pull(),[['closed','time',null,null]]);assert.equal(await h.locator('.xv-popup').count(),0);
    assert.deepEqual(await p.evaluate(()=>views.bad),[]);
   }
   assert.deepEqual(errors,[]);await p.close();
  }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
