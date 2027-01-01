import test from 'node:test';import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';import sp from '@sparticuz/chromium';
import {mkdir} from 'node:fs/promises';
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
 await p.locator('#shift').getByRole('button',{name:'Chọn ngày giờ',exact:true}).tap();await p.locator('#shift .xv-day[data-date="2028-03-01"]').tap();assert.equal(await input.inputValue(),'01/03/2028 09:15 AM');assert.equal(await p.locator('#shift .xv-time input').inputValue(),'09:15 AM');
 await p.locator('#shift .xv-time .xv-btn').nth(0).tap();assert.equal(await p.locator('#shift .xv-time input').inputValue(),'08:45 AM');await p.getByRole('button',{name:'Áp dụng'}).tap();assert.equal(await input.inputValue(),'01/03/2028 08:45 AM');
 const d=p.locator('#dst input').first();await d.fill('12/03/2028 2:30 AM');await d.press('Enter');assert.equal(await d.getAttribute('aria-invalid'),'true');assert.equal(await p.evaluate(()=>dt.dst.value().getHours()),1);
 await d.fill('12/03/2028 1:30 AM');await d.press('Enter');await p.locator('#dst').getByRole('button',{name:'Chọn ngày giờ',exact:true}).tap();await p.locator('#dst .xv-time .xv-btn').nth(1).tap();assert.equal(await p.locator('#dst .xv-time input').inputValue(),'3:00 AM');await p.screenshot({path:'/tmp/xom-date-mobile.png'});assert(await p.locator('#dst .xv-calendar').evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&el.scrollWidth<=el.clientWidth+1}));await p.keyboard.press('Escape');
 await p.locator('#week .xv-icon-btn').first().tap();assert.equal(await p.locator('#week .xv-week-number').first().textContent(),'53');assert.deepEqual(errors,[])
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
});

test('native value getter/setter strict strings and typed values across date, number and choice controls', {timeout:120000},async()=>{
 const {server,url}=await startServer();let b;try{b=await chromium.launch({executablePath:await sp.executablePath(),args:sp.args,headless:true});for(const mobile of [false,true]){
 const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile,timezoneId:'America/New_York'});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url);await p.evaluate(async()=>{const x=await import('/dist/index.js');const root=document.createElement('div');root.style.cssText='display:grid;gap:12px;max-width:320px;padding:8px';document.body.replaceChildren(root);for(const id of ['date81','time81','num81','ratio81','auto81','dd81','multi81','combo81']){const el=document.createElement('div');el.id=id;root.append(el)}const events=[];const log=name=>v=>events.push([name,v]);const items=[{value:1,label:'Một'},{value:'1',label:'Chuỗi một'},{value:2,label:'Hai'}];window.v81={events,date:x.createDatePicker('#date81',{format:'dd/MM/yyyy',parseFormats:['yyyy-MM-dd'],min:new Date(2027,0,1),max:new Date(2030,11,31),disableDates:[new Date(2028,1,28)],onChange:log('date')}),time:x.createDateTimePicker('#time81',{format:'yyyy-MM-dd',timeFormat:'hh:mm tt',onChange:log('time')}),num:x.createNumericTextBox('#num81',{culture:'vi-VN',decimals:2,min:0,max:10000,step:1,onChange:log('num')}),ratio:x.createNumericTextBox('#ratio81',{culture:'en-US',factor:100,decimals:4,format:'p2',onChange:log('ratio')}),auto:x.createAutoComplete('#auto81',{items,onChange:log('auto')}),dd:x.createDropDownList('#dd81',{items,onChange:log('dd')}),multi:x.createMultiSelect('#multi81',{items,onChange:log('multi')}),combo:x.createComboBox('#combo81',{items,onChange:log('combo')})}});
 const result=await p.evaluate(()=>{const {date,time,num,ratio,auto,dd,multi,combo,events}=v81;let rejected=0;const bad=fn=>{try{fn()}catch{rejected++}};date.value('2028-02-29');const clone=date.value();clone.setMonth(7);bad(()=>date.value('31/02/2028'));bad(()=>date.value('28/02/2028'));bad(()=>date.value('01/01/2031'));bad(()=>date.value('2028-2-29'));bad(()=>date.value(new Date(NaN)));bad(()=>date.value(undefined));time.value('2028-02-29 09:30 PM');bad(()=>time.value('2026-03-08 02:30 AM'));bad(()=>time.value('2028-02-29 24:00 PM'));num.value('1.234,56');bad(()=>num.value('1,234.56'));bad(()=>num.value('1e3'));bad(()=>num.value('900719925474099,91'));bad(()=>num.value('10001'));bad(()=>num.value(NaN));bad(()=>num.value(undefined));ratio.value('0.1234');auto.value('Hai');dd.value('1');multi.value([1,'1']);const ids=multi.value();ids.length=0;combo.value('Tùy chọn');bad(()=>multi.value([1,1]));bad(()=>auto.value(1));return{rejected,date:date.input.value,dateDay:date.value().getDate(),time:time.input.value,hour:time.value().getHours(),num:num.value(),numText:num.input.value,ratio:ratio.value(),ratioText:ratio.input.value,auto:auto.value(),autoItem:auto.dataItem()?.value,dd:dd.value(),multi:multi.value(),combo:combo.value(),events:events.length}});
 assert.deepEqual(result,{rejected:16,date:'29/02/2028',dateDay:29,time:'2028-02-29 09:30 PM',hour:21,num:1234.56,numText:'1.234,56',ratio:0.1234,ratioText:'12.34%',auto:'Hai',autoItem:2,dd:'1',multi:[1,'1'],combo:'Tùy chọn',events:0});
 // Programmatic set repaints an open calendar; real subsequent user selection emits change.
 const date=p.locator('#date81');await date.getByRole('button',{name:'Chọn ngày'}).click();await p.evaluate(()=>v81.date.value(new Date(2029,1,25)));assert.equal(await date.locator('input').inputValue(),'25/02/2029');await date.locator('.xv-day').filter({hasText:/^26$/})[mobile?'tap':'click']();assert.equal(await p.evaluate(()=>v81.events.filter(e=>e[0]==='date').length),1);
 await p.evaluate(()=>{v81.num.value(5.5);v81.dd.value(null);v81.multi.value([]);v81.combo.value('');v81.time.value(null)});assert.deepEqual(await p.evaluate(()=>[v81.num.value(),v81.dd.value(),v81.multi.value(),v81.combo.value(),v81.time.value(),v81.events.length]),[5.5,null,[],'',null,1]);
 await p.locator('#num81').getByRole('button',{name:'Tăng'})[mobile?'tap':'click']();assert.equal(await p.evaluate(()=>v81.num.value()),6.5);assert.equal(await p.evaluate(()=>v81.events.filter(e=>e[0]==='num').length),1);
 await p.locator('#auto81 input').fill('Mộ');await p.waitForFunction(()=>v81.auto.items().some(n=>v81.auto.dataItem(n)?.value===1));await p.locator('#auto81').getByRole('option',{name:'Một',exact:true})[mobile?'tap':'click']();assert.equal(await p.evaluate(()=>v81.auto.value()),'Một');assert.equal(await p.evaluate(()=>v81.events.filter(e=>e[0]==='auto').length),1);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));assert.deepEqual(errors,[]);await p.close();
 }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('Calendar footer shortcuts preserve date constraints, time precision and stale-node safety', {timeout:120000},async()=>{
 const {server,url}=await startServer();let browser;
 try{
  browser=await chromium.launch({executablePath:await sp.executablePath(),args:sp.args,headless:true});
  for(const mobile of [false,true]){
   const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:860},isMobile:mobile,hasTouch:mobile,timezoneId:'Asia/Ho_Chi_Minh'}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));await p.goto(url);
   await p.evaluate(async()=>{
    const x=await import('/dist/index.js');document.body.replaceChildren();const state={events:[],veto:false};
    const add=id=>{const e=document.createElement('div');e.id=id;e.style.cssText='width:min(330px,100%);margin:8px';document.body.append(e);return e};
    const fixed=new Date(2028,1,29);
    const options={value:new Date(2028,1,27),min:new Date(2028,1,1),max:new Date(2028,2,15),disableDates:[new Date(2028,1,28)],adaptiveMode:'auto',footer:{actions:[{label:'<strong>Cuối tháng</strong>',date:fixed},{label:'Ngày nghỉ',date:new Date(2028,1,28)},{label:'Ngoài phạm vi',date:new Date(2029,1,1)},{label:'Xóa ngày',clear:true}]},onClosing:e=>{if(state.veto)e.preventDefault()},onChange:(value,e)=>state.events.push([value?.toISOString()??null,e.source])};
    state.date=x.createDatePicker(add('footerDate'),options);fixed.setFullYear(2030);options.footer.actions[0].label='changed';
    state.dt=x.createDateTimePicker(add('footerTime'),{...options,componentType:'modern',value:new Date(2028,1,27,16,35,26,123),allowEmpty:false,footer:{actions:[{label:'Cuối tháng',date:new Date(2028,1,29)},{label:'Xóa giờ',clear:true}]}});
    const bad=add('badFooter');for(const footer of [{actions:[]},{actions:[{label:'bad',days:1,date:new Date()}]},{actions:[{label:'bad',days:3661}]},{actions:[{label:'bad',clear:false}]},{get actions(){throw Error('getter ran')}}]){let failed=false;try{x.createDatePicker(bad,{footer})}catch(e){if(e.message==='getter ran')throw e;failed=true}if(!failed||bad.children.length)throw Error('invalid footer mounted')}
    state.relative=x.createDatePicker(add('footerRelative'),{adaptiveMode:'auto',footer:{actions:[{label:'Ngày mai',days:1}]}});window.testFooters=state;
   });
   const press=l=>mobile?l.tap():l.click();const open=async(id)=>{await press(p.locator('#'+id+' button').first());await p.locator('.xv-date-footer-actions:visible').waitFor();return p.locator('.xv-date-footer-actions:visible')};
   let footer=await open('footerDate');assert.equal(await footer.locator('strong').count(),0);assert.equal(await footer.getByRole('button',{name:'Ngày nghỉ'}).isDisabled(),true);assert.equal(await footer.getByRole('button',{name:'Ngoài phạm vi'}).isDisabled(),true);
   if(mobile)assert(await footer.getByRole('button').evaluateAll(ns=>ns.every(n=>n.getBoundingClientRect().height>=44)));await mkdir('artifacts',{recursive:true});await p.screenshot({path:'artifacts/date-footer-'+(mobile?'mobile':'desktop')+'.png'});
   await p.evaluate(()=>{testFooters.veto=true;window.staleDateFooter=document.querySelector('.xv-date-footer-actions button')});await press(footer.getByRole('button',{name:'<strong>Cuối tháng</strong>'}));assert.equal(await p.evaluate(()=>testFooters.date.value().getDate()),29);assert.equal(await p.evaluate(()=>testFooters.events.length),1);assert(await footer.isVisible());await p.evaluate(()=>staleDateFooter.click());assert.equal(await p.evaluate(()=>testFooters.events.length),1);
   await p.evaluate(()=>testFooters.veto=false);await press(footer.getByRole('button',{name:'Xóa ngày'}));await footer.waitFor({state:'hidden'});assert.equal(await p.evaluate(()=>testFooters.date.value()),null);
   footer=await open('footerTime');assert.equal(await footer.getByRole('button',{name:'Xóa giờ'}).isDisabled(),true);await press(footer.getByRole('button',{name:'Cuối tháng'}));await footer.waitFor({state:'hidden'});assert.deepEqual(await p.evaluate(()=>{const d=testFooters.dt.value();return [d.getDate(),d.getHours(),d.getMinutes(),d.getSeconds(),d.getMilliseconds()]}),[29,16,35,26,123]);assert.equal(await p.evaluate(()=>testFooters.events.length),3);
   await open('footerTime');await p.evaluate(()=>{window.staleTimeFooter=document.querySelector('.xv-date-footer-actions button:not([disabled])');testFooters.dt.enable(false);staleTimeFooter.click()});assert.equal(await p.evaluate(()=>testFooters.events.length),3);footer=await open('footerRelative');await press(footer.getByRole('button',{name:'Ngày mai'}));const relative=await p.evaluate(()=>{const expected=new Date();expected.setHours(0,0,0,0);expected.setDate(expected.getDate()+1);return [testFooters.relative.value().getTime(),expected.getTime()]});assert.equal(relative[0],relative[1]);assert.deepEqual(errors,[]);await p.close();
  }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});

test('range calendar templates preserve bounds, disabled dates, safe HTML and real touch selection', {timeout:120000},async()=>{
 const {server,url}=await startServer();let b;
 try{b=await chromium.launch({executablePath:await sp.executablePath(),args:sp.args,headless:true});
 for(const touch of [false,true]){
  const p=await b.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:900},isMobile:touch,hasTouch:touch,timezoneId:'Asia/Ho_Chi_Minh'});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url);
  await p.evaluate(async()=>{
   const x=await import('/dist/index.js');document.body.replaceChildren();const host=document.createElement('main');host.style.cssText='width:min(330px,100%);padding:8px';document.body.append(host);const add=id=>{const e=document.createElement('div');e.id=id;host.append(e);return e},events=[];
   const month={cellMode:'range',html:{content:'<span class="range-day">#= data.value #</span>',empty:'<small class="outside-day">#= value #</small>',weekNumber:'<b class="week-label">#= weekNumber #</b>'}};
   const opts={min:new Date(2028,0,31),max:new Date(2028,1,15),value:new Date(2028,1,10),disableDates:[new Date(2028,1,12)],weekNumber:true,adaptiveMode:'auto',month,onChange:v=>events.push(v)};
   const date=x.createDatePicker(add('rangeDate'),opts);
   month.html.content='<b>modified</b>';const observed=[];const time=x.createDateTimePicker(add('rangeTime'),{...opts,min:new Date(2028,0,31,20),max:new Date(2028,1,15,9),value:new Date(2028,1,10,8,30),month:{cellMode:'range',content:c=>{observed.push({date:c.date.getDate(),month:c.date.getMonth(),inRange:c.inRange,disabled:c.disabled});c.date.setYear(1900);return 'OK '+c.value},empty:c=>'Outside '+c.value}});
   const bad=add('badTemplates');let invalid=0,reads=0;for(const month of [{cellMode:'bad'},{html:{content:'<script>alert(1)</script>'}},{content:()=>'',html:{content:'x'}},{get content(){reads++;return ()=>''}}])try{x.createDatePicker(bad,{month})}catch{invalid++}
   window.rangeCal={date,time,events,observed,invalid,reads};
  });
  assert.deepEqual(await p.evaluate(()=>[rangeCal.invalid,rangeCal.reads,document.querySelector('#badTemplates').childElementCount]),[4,0,0]);
  const click=l=>touch?l.tap():l.click();await click(p.locator('#rangeDate button').first());
  const calendar=p.locator('.xv-calendar:visible');await calendar.waitFor();
  const day=d=>calendar.locator('.xv-day[data-date="'+d+'"]');
  assert.equal(await day('2028-01-31').locator('.range-day').textContent(),'31');assert.equal(await day('2028-02-16').locator('.outside-day').textContent(),'16');assert(await day('2028-02-16').isDisabled());
  assert.equal(await day('2028-02-12').locator('.range-day').textContent(),'12');assert(await day('2028-02-12').isDisabled());assert.equal(await day('2028-02-10').getAttribute('aria-pressed'),'true');assert.equal(await calendar.locator('.week-label').count(),6);
  await p.screenshot({path:'/tmp/xom-a169-range-calendar-'+(touch?'mobile':'desktop')+'.png'});
  await click(day('2028-02-15'));assert.equal(await p.evaluate(()=>rangeCal.date.value().getDate()),15);assert.equal(await p.evaluate(()=>rangeCal.events.length),1);
  await click(p.locator('#rangeTime button').first());await calendar.waitFor();assert.equal(await day('2028-01-31').textContent(),'OK 31');assert.equal(await day('2028-02-16').textContent(),'Outside 16');assert(await day('2028-02-16').isDisabled());
  assert(await p.evaluate(()=>rangeCal.observed.some(c=>c.date===12&&c.month===1&&c.inRange&&c.disabled)));await click(day('2028-02-15'));assert.equal(await p.evaluate(()=>rangeCal.time.value().getDate()),15);assert.equal(await p.evaluate(()=>rangeCal.time.value().getHours()),8);assert.deepEqual(errors,[]);await p.close()
 }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('live date setOptions validates entire patch and updates the open calendar without remounting', {timeout:120000},async()=>{
 const {server,url}=await startServer();let b;
 try{b=await chromium.launch({executablePath:await sp.executablePath(),args:sp.args,headless:true});for(const touch of [false,true]){
  const p=await b.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:900},isMobile:touch,hasTouch:touch,timezoneId:'Asia/Ho_Chi_Minh'});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url);
  await p.evaluate(async()=>{const x=await import('/dist/index.js');document.body.replaceChildren();const host=document.createElement('div');host.style.cssText='width:min(330px,100%);padding:8px';document.body.append(host);let changes=0,opens=0,closes=0;const date=x.createDateTimePicker(host,{value:new Date(2028,1,10,8,30,15,123),adaptiveMode:'auto',onChange:()=>changes++,onOpen:()=>opens++,onClose:()=>closes++});date.open();window.liveCalendar={date,input:date.input,orig:date.value().getTime(),counts:()=>[changes,opens,closes]};});
  const cal=p.locator('.xv-calendar:visible');await cal.waitFor();const day=d=>cal.locator('.xv-day[data-date="'+d+'"]');
  await p.evaluate(()=>liveCalendar.oldDay=document.querySelector('.xv-calendar .xv-day[data-date="2028-02-12"]'));
  const invalid=await p.evaluate(()=>{const d=liveCalendar.date;let rejected=0,reads=0;for(const patch of [{min:new Date(2028,1,11),label:'nope'},{disableDates:[new Date(2028,1,10)],weekNumber:true},{firstDayOfWeek:7,placeholder:'bad'},{month:{html:{content:'<script>alert(1)</script>'}}},{get weekNumber(){reads++;return true}}])try{d.setOptions(patch)}catch{rejected++}return{rejected,reads,min:d.min(),label:d.input.getAttribute('aria-label'),unchanged:d.value().getTime()===liveCalendar.orig,counts:liveCalendar.counts()}});
  assert.deepEqual(invalid,{rejected:5,reads:0,min:undefined,label:'Ngày giờ',unchanged:true,counts:[0,1,0]});assert.equal(await cal.locator('.xv-week-number').count(),0);
  await p.evaluate(()=>{const d=liveCalendar.date,min=new Date(2028,1,1),disabled=new Date(2028,1,12);d.setOptions({min,max:new Date(2028,1,20,9),firstDayOfWeek:0,weekNumber:true,disableDates:[disabled],dates:[new Date(2028,1,15)],month:{cellMode:'range',html:{content:'<b>#= value #</b>',empty:'<small>•</small>'}},messages:{calendar:'Lịch giao hàng',week:'W'},footer:{actions:[{label:'Ngày 15',date:new Date(2028,1,15)}]},label:'Thời hạn',size:'large'});min.setFullYear(2030);disabled.setFullYear(2030)});
  await p.evaluate(()=>liveCalendar.oldDay.click());assert.equal(await p.evaluate(()=>liveCalendar.date.value().getTime()),await p.evaluate(()=>liveCalendar.orig));
  assert.equal(await cal.getAttribute('aria-label'),'Lịch giao hàng');assert.equal(await cal.locator('.xv-week-number').count(),6);assert(await day('2028-02-12').isDisabled());assert(await day('2028-02-21').isDisabled());assert.equal(await day('2028-02-15').locator('b').textContent(),'15');assert(await day('2028-02-15').evaluate(n=>n.classList.contains('xv-special-day')));
  assert.deepEqual(await p.evaluate(()=>[liveCalendar.date.input===liveCalendar.input,liveCalendar.date.value().getTime()===liveCalendar.orig,liveCalendar.date.min().getFullYear(),liveCalendar.counts()]),[true,true,2028,[0,1,0]]);
  await p.evaluate(()=>liveCalendar.date.setOptions({disableDates:null,dates:null,min:null,max:null,month:null,footer:false,weekNumber:false,messages:null,label:null}));assert.equal(await cal.locator('.xv-week-number').count(),0);assert.equal(await day('2028-02-12').isEnabled(),true);assert.equal(await day('2028-02-15').locator('b').count(),0);assert.equal(await p.evaluate(()=>liveCalendar.date.input===liveCalendar.input),true);
  const click=l=>touch?l.tap():l.click();await click(day('2028-02-12'));assert.equal(await p.evaluate(()=>liveCalendar.date.value().getDate()),12);assert.equal(await p.evaluate(()=>liveCalendar.date.value().getMilliseconds()),123);assert.deepEqual(errors,[]);await p.close()
 }}finally{await b?.close();await new Promise(r=>server.close(r))}
});
