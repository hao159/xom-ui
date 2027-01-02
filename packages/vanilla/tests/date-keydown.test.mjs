import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';

test('native date keydown interceptor and keyboard calendar navigation on desktop and touch',{timeout:180000},async()=>{
 const {server,url}=await startServer();let browser;
 try{
  browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
  for(const mobile of [false,true]){
   const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/date-modern.html');
   for(const mode of ['date','datetime']){
    await p.evaluate(async mode=>{
     window.keysCase?.widget?.destroy();const x=await import('/dist/index.js');const host=document.createElement('section');host.id='keys-case';host.style.cssText='max-width:410px;margin:24px auto';(document.querySelector('main')??document.body).replaceChildren(host);
     const log=[],bad=[],changes=[];window.keysCase={log,bad,changes,flag:null,prevent:null,legacy:null};
     const options={componentType:'modern',adaptiveMode:'auto',value:new Date(2028,1,15,10,30),min:new Date(2028,1,1),max:new Date(2030,11,31,23,59),disableDates:[new Date(2028,1,16)],onKeyDown:function(original,e){if(this!==e.sender||e.originalEvent!==original||original.key!==e.key||original.keyCode!==e.keyCode)bad.push('legacy');log.push(['legacy',e.key,e.view,e.defaultPrevented]);if(keysCase.legacy===e.key)return false},onKendoKeydown:function(e){if(this!==e.sender||!(e.originalEvent instanceof KeyboardEvent))bad.push('alias');log.push(['alias',e.key,e.view,e.defaultPrevented]);if(keysCase.flag===e.key)e.preventKendoKeydown=true;if(keysCase.prevent===e.key)e.preventDefault()},onChange:(v,e)=>changes.push([v?.getDate(),v?.getHours(),e.source])};
     keysCase.widget=mode==='date'?x.createDatePicker(host,options):x.createDateTimePicker(host,{...options,interval:30});
    },mode);
    const h=p.locator('#keys-case'),input=h.locator('.xv-control>input'),calendar=h.getByRole('button',{name:mode==='date'?'Chọn ngày':'Chọn ngày giờ',exact:true}),popup=h.locator('.xv-popup'),press=(key)=>p.keyboard.press(key),pull=()=>p.evaluate(()=>keysCase.log.splice(0)),focus=()=>p.evaluate(()=>document.activeElement?.dataset.calendarAnchor??null),value=()=>p.evaluate(()=>keysCase.widget.value()?.getTime()),view=()=>p.evaluate(()=>keysCase.widget.popupView());
    const pair=(key,view,prevented=false)=>[['legacy',key,view,false],['alias',key,view,prevented]];
    const old=await value();
    // Native flag alone permits browser text insertion; explicit preventDefault and legacy false do not.
    await input.focus();if(mobile)await popup.waitFor();await p.evaluate(()=>{keysCase.flag='x';keysCase.prevent='z';keysCase.legacy='y';keysCase.log.length=0;keysCase.widget.input.setSelectionRange(keysCase.widget.input.value.length,keysCase.widget.input.value.length)});
    const original=await input.inputValue();await press('x');assert.equal(await input.inputValue(),original+'x');assert.deepEqual(await pull(),pair('x','input'));await press('z');assert.equal(await input.inputValue(),original+'x');assert.deepEqual(await pull(),pair('z','input'));await press('y');assert.equal(await input.inputValue(),original+'x');assert.deepEqual(await pull(),pair('y','input',true));assert.equal(await value(),old);
    await p.evaluate(()=>{const w=keysCase.widget;w.setValue(new Date(2028,1,15,10,30));w.close();keysCase.flag=keysCase.prevent=keysCase.legacy=null});
    // Actual calendar trigger, then roving day focus and exactly one event pair per physical key.
    await (mobile?calendar.tap():calendar.click());await popup.waitFor();const chosen=popup.locator('button[data-calendar-anchor][tabindex="0"]');assert.equal(await chosen.count(),1);assert.equal(await chosen.getAttribute('data-calendar-anchor'),'2028-02-15');await chosen.focus();
    await p.evaluate(()=>keysCase.flag='ArrowRight');await press('ArrowRight');assert.deepEqual(await pull(),pair('ArrowRight','date'));assert.equal(await focus(),'2028-02-15');await p.evaluate(()=>keysCase.flag=null);await press('ArrowRight');assert.deepEqual(await pull(),pair('ArrowRight','date'));assert.equal(await focus(),'2028-02-17');assert.equal(await value(),old);
    await press('ArrowDown');assert.equal(await focus(),'2028-02-24');assert.deepEqual(await pull(),pair('ArrowDown','date'));await press('PageDown');assert.equal(await focus(),'2028-03-24');assert.deepEqual(await pull(),pair('PageDown','date'));await press('Home');assert.equal(await focus(),'2028-03-20');await pull();await press('End');assert.equal(await focus(),'2028-03-26');await pull();
    // Four calendar levels with a roving active cell; no commit on focus/navigation.
    for(let i=0;i<3;i++){await press('Control+ArrowUp');assert.equal(await popup.locator('button[data-calendar-anchor][tabindex="0"]').count(),1);const log=await pull();assert.deepEqual(log.filter(x=>x[1]==='ArrowUp'),pair('ArrowUp','date'))}
    assert.equal(await popup.locator('.xv-cal-choices').count(),1);await press('Control+ArrowDown');await pull();await press('Control+ArrowDown');await pull();await press('Control+ArrowDown');await pull();assert.equal(await popup.locator('.xv-days').count(),1);assert.equal(await value(),old);
    // Flag suppresses native button activation as widget logic; actual Enter commits once.
    const dayButton=popup.locator('[data-calendar-anchor="2028-02-17"]');
    await p.evaluate(()=>keysCase.widget.setValue(new Date(2028,1,15,10,30)));await dayButton.waitFor();await dayButton.focus();await p.evaluate(()=>keysCase.flag='Enter');await press('Enter');assert.equal(await value(),old);assert.equal(await view(),'date');assert.deepEqual(await pull(),pair('Enter','date'));await p.evaluate(()=>keysCase.flag=null);
    await press('Enter');assert.deepEqual(await pull(),pair('Enter','date'));assert.deepEqual(await p.evaluate(()=>keysCase.changes),[[17,mode==='date'?0:10,'calendar']]);
    if(mode==='datetime'){
      assert.equal(await view(),'time');const slot=popup.locator('[data-minute="630"]');await slot.focus();await p.evaluate(()=>keysCase.flag='ArrowDown');await press('ArrowDown');assert.deepEqual(await pull(),pair('ArrowDown','time'));assert.equal(await p.evaluate(()=>document.activeElement?.dataset.minute),'630');await p.evaluate(()=>keysCase.flag=null);await press('ArrowDown');assert.deepEqual(await pull(),pair('ArrowDown','time'));assert.equal(await p.evaluate(()=>document.activeElement?.dataset.minute),'660');
      await p.evaluate(()=>keysCase.flag='Escape');await press('Escape');assert.equal(await view(),'time');assert.deepEqual(await pull(),pair('Escape','time'));await p.evaluate(()=>keysCase.flag=null);await press('Enter');assert.deepEqual(await pull(),pair('Enter','time'));assert.equal(await view(),null);assert.deepEqual(await p.evaluate(()=>keysCase.changes.at(-1)),[17,11,'time']);
    }else assert.equal(await view(),null);
    // Simulated IME composition: keyboard event must not dispatch custom callback.
    await p.evaluate(()=>{const w=keysCase.widget;w.input.focus();w.input.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));w.input.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true,isComposing:true}));w.input.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true}));w.close()});assert.deepEqual(await pull(),[]);
    assert.deepEqual(await p.evaluate(()=>keysCase.bad),[]);
   }
   assert.deepEqual(errors,[]);await p.close();
  }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
