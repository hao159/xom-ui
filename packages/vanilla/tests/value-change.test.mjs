import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';
const launch=async()=>chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});

test('committed DatePicker DateTimePicker NumericTextBox change sender, snapshots and real user actions',{timeout:180000},async()=>{
 const {server,url}=await startServer();let browser;try{browser=await launch();
 for(const mobile of [false,true]){
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:850},isMobile:mobile,hasTouch:mobile,timezoneId:'UTC'}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url);
 await p.evaluate(async mobile=>{
  const x=await import('/dist/index.js'),root=document.createElement('div');root.style.cssText='display:grid;gap:12px;width:min(350px,100%);padding:10px';document.body.prepend(root);for(const id of ['eventDate','eventTime','eventNum']){const host=document.createElement('div');host.id=id;root.append(host)}
  const logs={date:[],time:[],num:[],spin:[]},bad=[];
  const stamp=d=>d===null?null:d instanceof Date?d.toISOString():d;
  function dateListener(key){return function(value,e){const before=stamp(e.previous),after=stamp(e.value),current=stamp(this.value());if(this!==e.sender||stamp(value)!==after||current!==after||!Object.isFrozen(e))bad.push(key);if(value)value.setFullYear(1990);e.previous?.setFullYear(1991);e.value?.setFullYear(1992);if(stamp(e.previous)!==before||stamp(e.value)!==after||stamp(this.value())!==current)bad.push('mutated '+key);logs[key].push([e.source,before,after])}}
  const date=x.createDatePicker('#eventDate',{value:new Date(2028,1,15),adaptiveMode:mobile?'auto':'none',onChange:dateListener('date')});
  const time=x.createDateTimePicker('#eventTime',{value:new Date(2028,1,15,9),adaptiveMode:mobile?'auto':'none',timeInterval:15,onChange:dateListener('time')});
  const num=x.createNumericTextBox('#eventNum',{value:1.25,decimals:2,step:.1,culture:'en-US',min:0,max:5,onChange:function(value,e){if(this!==e.sender||value!==e.value||this.value()!==value||!Object.isFrozen(e))bad.push('num');logs.num.push([e.source,e.previous,e.value])},onSpin:e=>logs.spin.push(e)});
  window.changeTest={date,time,num,logs,bad,x,stamp};
 },mobile);
 const tap=async l=>mobile?l.tap():l.click(),date=p.locator('#eventDate input'),time=p.locator('#eventTime input[aria-label="Ngày giờ"]'),num=p.locator('#eventNum input'),log=key=>p.evaluate(k=>changeTest.logs[k],key),stamp=(d,h='00:00')=>`2028-02-${String(d).padStart(2,'0')}T${h}:00.000Z`;
 const edit=async(input,text)=>{await tap(input);await input.fill(text);await input.press('Enter')};
 assert.deepEqual(await p.evaluate(()=>changeTest.logs),{date:[],time:[],num:[],spin:[]});
 await edit(date,'16/02/2028');await date.press('Tab');assert.deepEqual(await log('date'),[['input',stamp(15),stamp(16)]]);
 await edit(date,'31/02/2028');assert.equal(await date.getAttribute('aria-invalid'),'true');assert.equal((await log('date')).length,1);
 // Browser composition-event simulation: candidate text is not a committed value until composition ends.
 await date.evaluate(el=>{el.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));el.value='17/02/2028';el.dispatchEvent(new Event('change',{bubbles:true}));el.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',isComposing:true,bubbles:true}))});assert.equal((await log('date')).length,1);
 await date.evaluate(el=>el.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true})));await date.press('Enter');assert.deepEqual((await log('date')).at(-1),['input',stamp(16),stamp(17)]);
 await p.evaluate(()=>{const w=changeTest.date;w.value(new Date(2028,1,20));w.setValue(new Date(2028,1,21),true);w.setValue(new Date(2028,1,21),true)});assert.deepEqual((await log('date')).at(-1),['programmatic',stamp(20),stamp(21)]);assert.equal((await log('date')).length,3);
 const openDate=async()=>{if(!await p.evaluate(()=>changeTest.date.isOpen()))await tap(p.locator('#eventDate').getByRole('button',{name:'Chọn ngày',exact:true}));await p.waitForFunction(()=>changeTest.date.isOpen())};await openDate();await tap(p.locator('#eventDate [data-date="2028-02-24"]'));assert.deepEqual((await log('date')).at(-1),['calendar',stamp(21),stamp(24)]);
 await openDate();await tap(p.locator('#eventDate [data-date="2028-02-24"]'));assert.equal((await log('date')).length,4);await openDate();await tap(p.locator('#eventDate').getByRole('button',{name:'Hôm nay',exact:true}));assert.equal((await log('date')).at(-1)[0],'today');assert.equal((await log('date')).length,5);
 await edit(time,'16/02/2028 10:30');assert.deepEqual(await log('time'),[['input',stamp(15,'09:00'),stamp(16,'10:30')]]);
 const openTime=async()=>{if(!await p.evaluate(()=>changeTest.time.isOpen()))await tap(p.locator('#eventTime').getByRole('button',{name:'Chọn ngày giờ',exact:true}));await p.waitForFunction(()=>changeTest.time.isOpen())};await openTime();await tap(p.locator('#eventTime [data-date="2028-02-17"]'));assert.deepEqual((await log('time')).at(-1),['calendar',stamp(16,'10:30'),stamp(17,'10:30')]);await tap(p.locator('#eventTime').getByRole('button',{name:'Danh sách giờ'}));await tap(p.locator('#eventTime [data-minute="645"]'));assert.deepEqual((await log('time')).at(-1),['time',stamp(17,'10:30'),stamp(17,'10:45')]);await openTime();await tap(p.locator('#eventTime').getByRole('button',{name:'Danh sách giờ'}));await p.locator('#eventTime').getByRole('textbox',{name:'Giờ phút'}).fill('11:05');await tap(p.locator('#eventTime').getByRole('button',{name:'Xong'}));assert.deepEqual((await log('time')).at(-1),['time',stamp(17,'10:45'),stamp(17,'11:05')]);await edit(time,'');assert.deepEqual((await log('time')).at(-1),['input',stamp(17,'11:05'),null]);assert.equal((await log('time')).length,5);
 await p.evaluate(()=>{const w=changeTest.num;w.value(2);w.setValue(2.1,true);w.setValue(2.1,true)});assert.deepEqual(await log('num'),[['programmatic',2,2.1]]);
 await edit(num,'2.25');await num.press('Tab');assert.deepEqual((await log('num')).at(-1),['input',2.1,2.25]);await tap(num);await num.press('ArrowUp');assert.deepEqual((await log('num')).at(-1),['spin-keyboard',2.25,2.35]);await tap(p.locator('#eventNum').getByRole('button',{name:'Giảm giá trị'}));assert.deepEqual((await log('num')).at(-1),['spin-button',2.35,2.25]);assert.deepEqual(await log('spin'),[{previous:2.25,value:2.35,direction:1,source:'keyboard'},{previous:2.35,value:2.25,direction:-1,source:'button'}]);
 await edit(num,'oops');assert.equal(await num.getAttribute('aria-invalid'),'true');assert.equal((await log('num')).length,4);
 await num.evaluate(el=>{el.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));el.value='3.12';el.dispatchEvent(new Event('change',{bubbles:true}));el.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',isComposing:true,bubbles:true}))});assert.equal((await log('num')).length,4);
 await num.evaluate(el=>el.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true})));await num.press('Enter');assert.deepEqual((await log('num')).at(-1),['input',2.25,3.12]);
 await p.evaluate(()=>changeTest.num.value(5));await tap(num);await num.press('ArrowUp');assert.equal((await log('num')).length,5);await edit(num,'');assert.deepEqual((await log('num')).at(-1),['input',5,null]);
 const checks=await p.evaluate(()=>{const {date,time,num,logs,x,bad}=changeTest,before=[logs.date.length,logs.time.length,logs.num.length];for(const [w,v] of [[date,'18/02/2028'],[time,'18/02/2028 10:00'],[num,'4.5']]){w.readonly(true);w.input.value=v;w.input.dispatchEvent(new Event('change',{bubbles:true}));w.readonly(false);w.enable(false);w.input.value=v;w.input.dispatchEvent(new Event('change',{bubbles:true}));w.enable(true)}const host=document.createElement('div');document.body.append(host);const re=[];const d=x.createDatePicker(host,{value:new Date(2028,1,1),onChange:function(v,e){this.setValue(new Date(2028,1,9));re.push([e.value.getDate(),e.previous.getDate(),this.value().getDate()])}});d.setValue(new Date(2028,1,2),true);const n=x.createNumericTextBox(host,{value:1,onChange:function(v,e){this.setValue(9);re.push([e.value,e.previous,this.value()])}});n.setValue(2,true);d.destroy();n.destroy();return{before,after:[logs.date.length,logs.time.length,logs.num.length],bad,re}});assert.deepEqual(checks.before,checks.after);assert.deepEqual(checks.bad,[]);assert.deepEqual(checks.re,[[2,1,9],[2,1,9]]);assert.deepEqual(errors,[]);
 await p.close();
 }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
