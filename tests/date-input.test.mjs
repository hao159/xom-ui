import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright-core';
import chromiumBinary from '@sparticuz/chromium';
import {numericDatePrefix} from '../src/date-input.js';

test('numeric format prefix blocks unrelated text and separators but permits partial/repair',()=>{
  const r=numericDatePrefix('dd/MM/yyyy HH:mm');
  for(const x of ['', '2','27/','27/12/2026 1','27/12/2026 14:','27/12/2026 14:00','/12/2026','27//2026']) assert.ok(r.test(x),x);
  for(const x of ['27/12/2026 uerr:00','27//12/2026','27-12-2026','27/12/20266','27/12/2026 143:00'])assert.ok(!r.test(x),x);
  assert.equal(numericDatePrefix('dd MMM yyyy'),null);
  assert.ok(numericDatePrefix('yyyy-MM-dd HH:mm:ss').test('2024-02-29 17:45:30'));
});

test('strict dates in the real demo: manual entry, paste, invalid commit, culture, lifecycle', {timeout:100000},async()=>{
 const port=18373,base='http://127.0.0.1:'+port;
 const child=spawn(process.execPath,['demo/server.mjs'],{env:{...process.env,PORT:String(port)},stdio:'ignore'});
 let browser;
 try{
   for(let i=0;i<60;i++){try{if((await fetch(base)).ok)break}catch{} await new Promise(r=>setTimeout(r,100));}
   browser=await chromium.launch({executablePath:await chromiumBinary.executablePath(),args:chromiumBinary.args,headless:true});
   const context=await browser.newContext({timezoneId:'Asia/Ho_Chi_Minh',permissions:['clipboard-read','clipboard-write']});
   const p=await context.newPage();
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(base);await p.waitForFunction(()=>!!window.xomDemo);
   const date=p.locator('#order-date'), dt=p.locator('#order-datetime');
   const blur=()=>p.locator('h1').click();
   const snapshot=id=>p.evaluate(id=>{const el=document.getElementById(id),w=jQuery(el).data('kendoDatePicker')||jQuery(el).data('kendoDateTimePicker'),v=w.value();return {text:el.value,value:v?[v.getFullYear(),v.getMonth()+1,v.getDate(),v.getHours(),v.getMinutes()]:null,invalid:el.getAttribute('aria-invalid')==='true',error:el.validity.customError,notice:!!w.wrapper[0].nextElementSibling?.classList.contains('xom-date-input-error')};},id);
   await date.focus();await date.pressSequentially('29/02/2024');await blur();
   assert.deepEqual(await snapshot('order-date'),{text:'29/02/2024',value:[2024,2,29,0,0],invalid:false,error:false,notice:false});
   await dt.focus();await dt.pressSequentially('27/12/2026 14:00');
   await dt.press('End');await dt.pressSequentially('uerr');
   assert.equal(await dt.inputValue(),'27/12/2026 14:00');
   await blur();
   assert.deepEqual(await snapshot('order-datetime'),{text:'27/12/2026 14:00',value:[2026,12,27,14,0],invalid:false,error:false,notice:false});
   // Invalid day and time cannot overwrite the last committed model value.
   await dt.fill('31/02/2026 25:70');await blur();
   assert.deepEqual(await snapshot('order-datetime'),{text:'27/12/2026 14:00',value:[2026,12,27,14,0],invalid:true,error:true,notice:true});
   await dt.fill('29/02/2024 23:59');await dt.press('Enter');
   assert.deepEqual(await snapshot('order-datetime'),{text:'29/02/2024 23:59',value:[2024,2,29,23,59],invalid:false,error:false,notice:false});
   // Real keyboard clipboard paste, not a programmatic widget assignment.
   await dt.focus();await dt.press('Control+a');
   await p.evaluate(()=>navigator.clipboard.writeText('01/03/2024 15:30'));
   await dt.press('Control+v');await blur();
   assert.deepEqual(await snapshot('order-datetime'),{text:'01/03/2024 15:30',value:[2024,3,1,15,30],invalid:false,error:false,notice:false});
   // A non-leap-year date, partial text, min/max and strict zero padding.
   for(const invalid of ['29/02/2025','01/01/2019','1/03/2024','1/03']){
     await date.fill(invalid);await blur();assert.equal((await snapshot('order-date')).invalid,true,invalid);assert.equal((await snapshot('order-date')).text,'29/02/2024');
   }
   await date.fill('');await blur();assert.equal((await snapshot('order-date')).value,null);
   // Culture-specific format and alternative display string, disableDates.
   await p.evaluate(()=>{
     const input=document.createElement('input');input.id='custom';document.body.append(input);
     jQuery(input).kendoDatePicker({culture:'en-US',format:'yyyy-MM-dd',min:new Date(2024,0,1),max:new Date(2024,11,31),disableDates:d=>d?.getDate()===10});
     const textual=document.createElement('input');textual.id='textual';document.body.append(textual);
     XomUI.createDatePicker(textual,{culture:'en-US',format:'dd MMM yyyy'});
   });
   const custom=p.locator('#custom'), textual=p.locator('#textual');
   await custom.fill('2024-02-10');await blur();assert.equal((await snapshot('custom')).invalid,true);
   await custom.fill('2024-02-29');await blur();assert.equal((await snapshot('custom')).text,'2024-02-29');
   await textual.fill('29 Feb 2024');await blur();assert.deepEqual((await snapshot('textual')).value,[2024,2,29,0,0]);
   await custom.fill('2024-02-30');await blur();assert.equal((await snapshot('custom')).invalid,true);
   await p.evaluate(()=>jQuery('#custom').data('kendoDatePicker').value(new Date(2024,2,4)));
   assert.deepEqual(await snapshot('custom'),{text:'2024-03-04',value:[2024,3,4,0,0],invalid:false,error:false,notice:false});
   // Existing calendar selection works and clears any prior error.
   await custom.fill('2024-03-32');await blur();
   // The appended custom control is below the fold after blur() clicks h1.
   // Core dismisses its calendar on ancestor scroll, even during animation.
   // Move the actual anchor into view before opening, not the open popup.
   await p.evaluate(()=>new Promise((resolve,reject)=>{
     const node=jQuery('#custom').data('kendoDatePicker').wrapper[0];let previous='',stable=0,last=performance.now(),frame=0,finished=false;
     const onScroll=()=>{last=performance.now();stable=0};
     const done=error=>{if(finished)return;finished=true;window.removeEventListener('scroll',onScroll,true);cancelAnimationFrame(frame);clearTimeout(timeout);error?reject(error):resolve()};
     window.addEventListener('scroll',onScroll,true);
     const timeout=setTimeout(()=>done(Error('Custom date anchor did not settle')),5000);
     node.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
     const poll=()=>{const r=node.getBoundingClientRect(),key=[scrollX,scrollY,r.x,r.y,r.width,r.height].map(v=>Math.round(v*2)).join('/');
       if(key!==previous){previous=key;last=performance.now();stable=0}else stable++;
       if(r.width>0&&r.height>0&&r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth+1&&stable>=4&&performance.now()-last>=100)done();else frame=requestAnimationFrame(poll)
     };frame=requestAnimationFrame(poll)
   }));
   const popupId=await p.evaluate(()=>{const w=jQuery('#custom').data('kendoDatePicker');w.open();return w.dateView.popup.element[0].id});
   assert(popupId,'Owned calendar popup must have an id');
   await p.waitForFunction(()=>{const pop=jQuery('#custom').data('kendoDatePicker').dateView.popup,day=pop.element.find('[data-value="2024/2/5"]')[0];
     if(!pop.visible()||!pop.wrapper.hasClass('k-animation-container-shown')||!day)return false;
     const r=day.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
     return r.width>0&&r.height>0&&r.top>=0&&r.left>=0&&r.bottom<=innerHeight&&r.right<=innerWidth&&!!hit&&day.contains(hit)
   });
   const day=p.locator('[id="'+popupId+'"] [data-value="2024/2/5"]');
   assert.equal(await day.count(),1);await day.click();
   assert.deepEqual(await snapshot('custom'),{text:'2024-03-05',value:[2024,3,5,0,0],invalid:false,error:false,notice:false});
   await custom.fill('2024-03-32');await blur();
   await p.evaluate(()=>jQuery('#custom').data('kendoDatePicker').readonly(true));
   assert.equal((await snapshot('custom')).error,false);assert.equal(await custom.getAttribute('readonly'),'readonly');
   await p.evaluate(()=>jQuery('#custom').data('kendoDatePicker').readonly(false));
   await custom.fill('2024-03-32');await blur();
   await p.evaluate(()=>jQuery('#custom').data('kendoDatePicker').destroy());
   assert.equal(await p.locator('#custom').getAttribute('aria-describedby'),null);
   assert.deepEqual(errors,[]);
 }finally{await browser?.close();child.kill();}
});
