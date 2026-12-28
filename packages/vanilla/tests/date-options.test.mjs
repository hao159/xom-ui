import test from 'node:test';import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';
test('strict calendar formats, special dates, safe templates, week numbers and calendar navigation', {timeout:120000},async()=>{
 const {server,url}=await startServer();let browser;
 try {
 browser=await chromium.launch({executablePath:await sp.executablePath(),args:sp.args,headless:true});
 const p=await browser.newPage({viewport:{width:1440,height:900},timezoneId:'America/New_York'});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url);
 await p.evaluate(async()=>{
 const x=await import('/dist/index.js');const root=document.createElement('div');root.style.cssText='display:grid;gap:12px;width:330px;padding:16px';document.body.prepend(root);
 for(const id of ['dateopt','monthopt','yearopt','decadeopt','narrow','bad']){const d=document.createElement('div');d.id=id;root.append(d)}
 const special=new Date(2028,1,29),disabled=new Date(2028,1,28);let changes=0,keys=0;
 const picker=x.createDatePicker('#dateopt',{value:new Date(2028,1,27),min:new Date(2027,0,1),max:new Date(2032,11,31),parseFormats:['yyyy-MM-dd','yyyy/MM/dd','MM/dd/yyyy'],dates:[special],disableDates:[disabled],weekNumber:true,footer:false,firstDayOfWeek:1,inputMode:'numeric',size:'large',rounded:'medium',fillMode:'outline',messages:{calendar:'Schedule',week:'WK',previous:'Back',next:'Next',invalid:'Invalid format'},ARIATemplate:d=>'Day '+x.formatDate(d,'yyyy-MM-dd'),month:{content:c=>c.special?'★ '+c.value:String(c.value),empty:c=>'<'+c.value+'>',weekNumber:w=>'W'+w.weekNumber},onChange:()=>changes++,onKeyDown:e=>{keys++;if(e.key==='Enter'&&e.shiftKey)return false}});
 special.setFullYear(2030);disabled.setFullYear(2030);
 const month=x.createDatePicker('#monthopt',{value:new Date(2028,1,29),min:new Date(2028,1,12),max:new Date(2030,11,31),start:'year',depth:'year',disableDates:d=>d.getMonth()===1&&d.getDate()<14});
 const year=x.createDatePicker('#yearopt',{value:new Date(2028,1,29),min:new Date(2027,6,15),max:new Date(2030,11,31),start:'decade',depth:'decade'});
 const decade=x.createDatePicker('#decadeopt',{value:new Date(2028,1,29),min:new Date(2027,6,15),max:new Date(2040,2,31),start:'century',depth:'century'});
 const n=document.querySelector('#narrow');n.style.width='132px';x.createDatePicker(n,{size:'small',rounded:'none',fillMode:'flat'});
 let invalid=0;for(const o of [{start:'month',depth:'year'},{format:'foo'},{dates:[new Date(NaN)]},{inputMode:'bogus'}])try{x.createDatePicker('#bad',o)}catch{invalid++}
 window.dt={x,picker,month,year,decade,invalid,get changes(){return changes},get keys(){return keys}};
 });
 assert.equal(await p.evaluate(()=>dt.invalid),4);assert.equal(await p.locator('#bad .xv-widget').count(),0);
 const input=p.locator('#dateopt input');assert.equal(await input.getAttribute('inputmode'),'numeric');assert.equal(await p.locator('#dateopt .xv-date').getAttribute('data-xv-size'),'large');
 await input.fill('2028-02-29');await input.press('Shift+Enter');assert.equal(await p.evaluate(()=>dt.changes),0);assert.equal(await input.inputValue(),'2028-02-29');await input.press('Enter');assert.equal(await input.inputValue(),'29/02/2028');assert.equal(await p.evaluate(()=>dt.changes),1);
 await input.fill('02/03/2028');await input.press('Enter');assert.equal(await p.evaluate(()=>dt.picker.value().getMonth()),2);assert.equal(await input.inputValue(),'02/03/2028');await input.fill('2028-02-29');await input.press('Enter');
 for(const raw of ['2027-02-29','29/2/2028','2028-02-29x','28/02/2028']){await input.fill(raw);assert.equal(await p.evaluate(()=>dt.picker.valid()),false);await input.press('Enter');assert.equal(await input.getAttribute('aria-invalid'),'true',raw);assert.equal(await p.evaluate(()=>dt.picker.value().getDate()),29)}
 await p.locator('#dateopt .xv-icon-btn').first().click();await p.getByRole('dialog',{name:'Schedule'}).waitFor();assert.equal(await p.locator('#dateopt .xv-week-number').count(),6);assert.equal(await p.locator('#dateopt .xv-today-action').count(),0);assert.equal(await p.getByRole('button',{name:'Day 2028-02-29',exact:true}).textContent(),'★ 29');assert(await p.getByRole('button',{name:'Day 2028-02-28',exact:true}).isDisabled());assert.equal(await p.locator('#dateopt .xv-day.xv-muted').first().locator('script').count(),0);assert.match(await p.locator('#dateopt .xv-day.xv-muted').first().textContent(),/^<\d+>$/);await p.screenshot({path:'/tmp/xom-date-desktop.png'});await p.keyboard.press('Escape');
 await p.locator('#monthopt .xv-icon-btn').first().click();await p.locator('#monthopt .xv-cal-choice').nth(1).click();assert.equal(await p.locator('#monthopt input').inputValue(),'14/02/2028');assert.equal(await p.evaluate(()=>dt.month.isOpen()),false);
 await p.locator('#yearopt .xv-icon-btn').first().click();await p.locator('#yearopt').getByRole('button',{name:'2027',exact:true}).click();assert.equal(await p.locator('#yearopt input').inputValue(),'15/07/2027');
 await p.locator('#decadeopt .xv-icon-btn').first().click();await p.locator('#decadeopt').getByRole('button',{name:'2040–2049',exact:true}).click();assert.equal(await p.locator('#decadeopt input').inputValue(),'01/01/2040');
 assert(await p.locator('#narrow').evaluate(h=>{const a=h.querySelector('input').getBoundingClientRect(),b=h.querySelector('button').getBoundingClientRect();return Math.abs(a.y-b.y)<4&&b.right<=h.getBoundingClientRect().right+1}));assert.deepEqual(errors,[]);
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
});
test('DateTime daily bounds, 12-hour format, DST and narrow mobile selection', {timeout:120000},async()=>{
 const {server,url}=await startServer();let browser;
 try {
 browser=await chromium.launch({executablePath:await sp.executablePath(),args:sp.args,headless:true});const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,timezoneId:'America/New_York'});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url);
 await p.evaluate(async()=>{
 const x=await import('/dist/index.js');const r=document.createElement('div');r.style.cssText='display:grid;gap:12px;width:min(350px,100%);padding:10px;box-sizing:border-box';document.body.prepend(r);
 for(const id of ['shift','dst','week','badtime']){const d=document.createElement('div');d.id=id;r.append(d)}
 const shift=x.createDateTimePicker('#shift',{value:new Date(2028,1,29,16,30),min:new Date(2028,1,29,10),max:new Date(2028,2,1,9,15),startTime:new Date(2001,0,1,8,30),endTime:new Date(2001,0,1,17),timeFormat:'hh:mm tt',timeInterval:30,weekNumber:true,messages:{done:'Áp dụng'},footer:false});
 const dst=x.createDateTimePicker('#dst',{value:new Date(2028,2,12,1,30),timeFormat:'h:mm tt',timeInterval:60});
 x.createDatePicker('#week',{value:new Date(2021,0,1),weekNumber:true,firstDayOfWeek:1});let rejected=false;try{x.createDateTimePicker('#badtime',{startTime:new Date(2001,0,1,22),endTime:new Date(2001,0,1,8)})}catch{rejected=true}
 window.dt={shift,dst,x,rejected};
 });
 assert(await p.evaluate(()=>dt.rejected));const input=p.locator('#shift input').first();assert.equal(await input.inputValue(),'29/02/2028 04:30 PM');
 await input.fill('29/02/2028 09:30 AM');await input.press('Enter');assert.equal(await input.getAttribute('aria-invalid'),'true');
 await input.fill('29/02/2028 12:00 PM');await input.press('Enter');assert.equal(await p.evaluate(()=>dt.shift.value().getHours()),12);
 await p.locator('#shift .xv-icon-btn').first().tap();await p.locator('#shift .xv-day[data-date="2028-03-01"]').tap();assert.equal(await input.inputValue(),'01/03/2028 09:15 AM');assert.equal(await p.locator('#shift .xv-time input').inputValue(),'09:15 AM');
 await p.locator('#shift .xv-time .xv-btn').nth(0).tap();assert.equal(await p.locator('#shift .xv-time input').inputValue(),'08:45 AM');await p.getByRole('button',{name:'Áp dụng'}).tap();assert.equal(await input.inputValue(),'01/03/2028 08:45 AM');
 const d=p.locator('#dst input').first();await d.fill('12/03/2028 2:30 AM');await d.press('Enter');assert.equal(await d.getAttribute('aria-invalid'),'true');assert.equal(await p.evaluate(()=>dt.dst.value().getHours()),1);
 await d.fill('12/03/2028 1:30 AM');await d.press('Enter');await p.locator('#dst .xv-icon-btn').first().tap();await p.locator('#dst .xv-time .xv-btn').nth(1).tap();assert.equal(await p.locator('#dst .xv-time input').inputValue(),'3:00 AM');await p.screenshot({path:'/tmp/xom-date-mobile.png'});assert(await p.locator('#dst .xv-calendar').evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&el.scrollWidth<=el.clientWidth+1}));await p.keyboard.press('Escape');
 await p.locator('#week .xv-icon-btn').first().tap();assert.equal(await p.locator('#week .xv-week-number').first().textContent(),'53');assert.deepEqual(errors,[])
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
});
