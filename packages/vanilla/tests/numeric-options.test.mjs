import test from 'node:test';import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';
test('native numeric formats, precision, bounds, events and editable vs displayed value', {timeout:120000},async()=>{
 const {server,url}=await startServer();let browser;
 try{
 browser=await chromium.launch({executablePath:await sp.executablePath(),args:sp.args,headless:true});const p=await browser.newPage({viewport:{width:1440,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url);
 await p.evaluate(async()=>{
 const x=await import('/dist/index.js');const root=document.createElement('div');root.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,300px));gap:12px;padding:16px';document.body.prepend(root);
 for(const id of ['cost','tax','strict','adjust','truncate','exact','narrow','bad']){const d=document.createElement('div');d.id=id;root.append(d)}
 const events=[],keys=[];const node=document.createElement('span');node.textContent='USD';
 const cost=x.createNumericTextBox('#cost',{value:1234.56,culture:'en-US',format:'c2',currency:'USD',min:0,max:10000,step:0.1,size:'large',rounded:'medium',fillMode:'outline',inputMode:'decimal',selectOnFocus:true,prefixOptions:{template:node},suffixOptions:{text:'/ kg',separator:false},upArrowText:'Increase price',downArrowText:'Decrease price',onChange:v=>events.push(['change',v]),onSpin:e=>events.push(['spin',e]),onKeyDown:e=>{keys.push(e.key);if(e.shiftKey&&e.key==='ArrowUp')return false}});node.textContent='MUTATED';
 const tax=x.createNumericTextBox('#tax',{value:0.1525,min:0,max:1,decimals:4,step:0.01,format:'p1',factor:100,culture:'vi-VN',spinners:false});
 const strict=x.createNumericTextBox('#strict',{value:2,decimals:0,restrictDecimals:true,spinners:false});
 const adjust=x.createNumericTextBox('#adjust',{value:3,min:1.01,max:4.09,decimals:1,autoAdjust:true,step:.1});
 const truncate=x.createNumericTextBox('#truncate',{value:-1.999,decimals:2,round:false,format:'f2'});
 const exact=x.createNumericTextBox('#exact',{value:9007199254740990,decimals:0,step:1,format:'n0'});
 const n=document.querySelector('#narrow');n.style.width='142px';x.createNumericTextBox(n,{value:12,size:'small',rounded:'none',fillMode:'flat',suffixOptions:{text:'kg'}});
 let invalid=0;for(const opt of [{spinner:true,spinners:false},{format:'bad'},{format:'c2'},{factor:3},{decimals:0,step:.001},{min:1.01,max:1.02,decimals:1},{value:9007199254740990,factor:100}])try{x.createNumericTextBox('#bad',opt)}catch{invalid++}
 window.num={x,cost,tax,strict,adjust,truncate,exact,events,keys,invalid};
 });
 assert.equal(await p.evaluate(()=>num.invalid),7);assert.equal(await p.locator('#bad .xv-widget').count(),0);
 const cost=p.locator('#cost input');assert.equal(await cost.inputValue(),'$1,234.56');assert.equal(await p.locator('#cost .xv-number-prefix').textContent(),'USD');assert.equal(await p.locator('#cost .xv-number-suffix').textContent(),'/ kg');assert.equal(await cost.getAttribute('inputmode'),'decimal');
 await cost.click();assert.equal(await cost.inputValue(),'1234.56');assert.deepEqual(await cost.evaluate(el=>[el.selectionStart,el.selectionEnd]),[0,7]);
 await cost.fill('200.25');assert.equal(await p.evaluate(()=>num.cost.valid()),false);
 await cost.press('Shift+ArrowUp');assert.equal(await p.evaluate(()=>num.cost.value()),1234.56);assert.equal(await p.evaluate(()=>num.events.length),0);
 await cost.press('ArrowUp');assert.equal(await p.evaluate(()=>num.cost.value()),200.35);assert.equal(await cost.inputValue(),'200.35');assert.deepEqual(await p.evaluate(()=>num.events),[['change',200.35],['spin',{previous:1234.56,value:200.35,direction:1,source:'keyboard'}]]);
 await p.getByRole('button',{name:'Decrease price'}).click();assert.equal(await p.evaluate(()=>num.cost.value()),200.25);assert.equal(await p.evaluate(()=>num.events.length),4);
 await cost.fill('oops');await p.getByRole('button',{name:'Increase price'}).click();assert.equal(await p.evaluate(()=>num.cost.value()),200.25);assert.equal(await cost.inputValue(),'oops');assert.equal(await cost.getAttribute('aria-invalid'),'true');assert.equal(await p.evaluate(()=>num.events.length),4);
 await cost.fill('201.00');await cost.press('Enter');await cost.press('Tab');assert.equal(await cost.inputValue(),'$201.00');assert.equal(await p.evaluate(()=>num.cost.value()),201);
 const bounds=await p.evaluate(()=>{const w=num.cost;let rejected=0;try{w.min(202)}catch{rejected++}try{w.step(0)}catch{rejected++}w.min(200);w.max(202);w.step(.25);return [rejected,w.min(),w.max(),w.step(),w.input.getAttribute('aria-valuemin'),w.input.getAttribute('aria-valuemax')]});assert.deepEqual(bounds,[2,200,202,.25,'200','202']);assert.deepEqual(await p.evaluate(()=>{const o=num.cost.getOptions();o.min=9;o.prefixOptions.template.textContent='changed';return [num.cost.min(),num.cost.getOptions().step,num.cost.getOptions().prefixOptions.template.textContent]}),[200,.25,'USD']);
 await cost.focus();await cost.fill('203');await cost.press('Enter');assert.equal(await cost.getAttribute('aria-invalid'),'true');assert.equal(await p.evaluate(()=>num.cost.value()),201);
 await p.evaluate(()=>{num.cost.setValue(200);num.cost.readonly();num.cost.focus()});assert(await cost.isEditable()===false);assert(await p.getByRole('button',{name:'Increase price'}).isDisabled());await p.evaluate(()=>{num.cost.readonly(false);num.cost.enable(false)});assert(await cost.isDisabled());
 const tax=p.locator('#tax input');assert.match(await tax.inputValue(),/15,3\s*%/);assert.equal(await p.locator('#tax .xv-number-stepper').count(),0);await tax.click();assert.equal(await tax.inputValue(),'15,25');await tax.fill('17,75');await tax.press('Enter');assert.equal(await p.evaluate(()=>num.tax.value()),.1775);await tax.press('Tab');assert.match(await tax.inputValue(),/17,8\s*%/);await tax.click();assert.equal(await tax.inputValue(),'17,75');await tax.press('Tab');assert.equal(await p.evaluate(()=>num.tax.value()),.1775);
 const strict=p.locator('#strict input');await strict.focus();await strict.evaluate(el=>{el.value='2,0';el.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertFromPaste',data:'2,0'}))});await strict.press('Enter');assert.equal(await strict.getAttribute('aria-invalid'),'true');assert.equal(await p.evaluate(()=>num.strict.value()),2);await strict.fill('12');await strict.press('Enter');assert.equal(await p.evaluate(()=>num.strict.value()),12);
 const adjust=p.locator('#adjust input');await adjust.fill('9');await adjust.press('Enter');assert.equal(await p.evaluate(()=>num.adjust.value()),4);await adjust.fill('-9');await adjust.press('Enter');assert.equal(await p.evaluate(()=>num.adjust.value()),1.1);
 const truncate=p.locator('#truncate input');assert.equal(await truncate.inputValue(),'-1,99');await truncate.fill('-3,129');await truncate.press('Enter');assert.equal(await p.evaluate(()=>num.truncate.value()),-3.12);
 const exact=p.locator('#exact input');await exact.focus();await exact.press('ArrowUp');assert.equal(await p.evaluate(()=>num.exact.value()),Number.MAX_SAFE_INTEGER);await exact.press('ArrowUp');assert.equal(await p.evaluate(()=>num.exact.value()),Number.MAX_SAFE_INTEGER);assert.equal(await exact.getAttribute('aria-invalid'),'true');
 assert(await p.locator('#narrow').evaluate(h=>{const a=h.querySelector('input').getBoundingClientRect(),b=h.querySelector('.xv-number-stepper').getBoundingClientRect();return a.width>0&&Math.abs(a.y-b.y)<5&&b.right<=h.getBoundingClientRect().right+1}));
 await p.screenshot({path:'/tmp/xom-numeric-desktop.png'});assert.deepEqual(errors,[]);
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
});
test('touch spinners, scaled decimals, invalid paste and IME', {timeout:120000},async()=>{
 const {server,url}=await startServer();let browser;
 try{
 browser=await chromium.launch({executablePath:await sp.executablePath(),args:sp.args,headless:true});const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url);
 await p.evaluate(async()=>{
 const x=await import('/dist/index.js');const r=document.createElement('div');r.style.cssText='width:min(350px,100%);padding:10px;display:grid;gap:9px;box-sizing:border-box';document.body.prepend(r);
 for(const id of ['touch','empty','paste','precise']){const d=document.createElement('div');d.id=id;r.append(d)}
 const spin=[];const w=x.createNumericTextBox('#touch',{value:.15,decimals:4,factor:100,format:'p2',min:0,max:1,step:.0025,culture:'vi-VN',size:'large',prefixOptions:{text:'Thuế'},suffixOptions:{text:'%'},onSpin:e=>spin.push(e),onKeyDown:e=>{if(e.key==='ArrowDown')return false}});
 const empty=x.createNumericTextBox('#empty',{allowEmpty:false,min:0,max:10,decimals:0,step:1});
 const paste=x.createNumericTextBox('#paste',{value:1,decimals:2,restrictDecimals:true,culture:'en-US'});
 const precise=x.createNumericTextBox('#precise',{value:900719925474099,decimals:2,step:.1,culture:'en-US'});
 window.num={w,empty,paste,precise,spin};
 });
 const touch=p.locator('#touch input');await p.locator('#touch').getByRole('button',{name:'Tăng giá trị'}).tap();assert.equal(await p.evaluate(()=>num.w.value()),.1525);
 await touch.tap();assert.equal(await touch.inputValue(),'15,25');await touch.fill('15,50');await touch.press('ArrowDown');assert.equal(await p.evaluate(()=>num.w.value()),.1525);await p.locator('#touch').getByRole('button',{name:'Tăng giá trị'}).tap();assert.equal(await p.evaluate(()=>num.w.value()),.1575);assert.equal(await p.evaluate(()=>num.spin.length),2);
 await p.locator('#empty').getByRole('button',{name:'Tăng giá trị'}).tap();assert.equal(await p.evaluate(()=>num.empty.value()),1);
 const paste=p.locator('#paste input');await paste.focus();await paste.evaluate(el=>{el.value='1,234.567';el.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertFromPaste',data:'1,234.567'}))});await paste.press('Enter');assert.equal(await paste.getAttribute('aria-invalid'),'true');assert.equal(await p.evaluate(()=>num.paste.value()),1);
 await paste.fill('4.25');await paste.evaluate(el=>{el.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));el.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));});assert.equal(await p.evaluate(()=>num.paste.value()),1);await paste.evaluate(el=>el.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true})));await paste.press('Enter');assert.equal(await p.evaluate(()=>num.paste.value()),4.25);
 const precise=p.locator('#precise input');await precise.focus();await precise.press('ArrowUp');assert.equal(await p.evaluate(()=>num.precise.value()),900719925474099.1);await precise.fill('900719925474099.99');await precise.press('Enter');assert.equal(await precise.getAttribute('aria-invalid'),'true');assert.equal(await p.evaluate(()=>num.precise.value()),900719925474099.1);
 await p.screenshot({path:'/tmp/xom-numeric-mobile.png'});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));assert.deepEqual(errors,[]);
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
});

test('restrictDecimals blocks excessive typed digits at caret without truncating paste or composition', {timeout:180000},async()=>{
 const {server,url}=await startServer();let browser;
 try{
 browser=await chromium.launch({executablePath:await sp.executablePath(),args:sp.args,headless:true});
 for(const mobile of [false,true]){
  const p=await browser.newPage(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1}:{viewport:{width:1280,height:900}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url);
  await p.evaluate(async()=>{
   const x=await import('/dist/index.js'),root=document.createElement('div');root.style.cssText='width:min(350px,100%);padding:10px;display:grid;gap:8px;box-sizing:border-box';document.body.prepend(root);
   window.restrict={widgets:{},events:[],before:[]};
   for(const [id,opt] of Object.entries({vi:{value:1.23,culture:'vi-VN',decimals:2},zero:{value:12,culture:'en-US',decimals:0},scaled:{value:.1525,culture:'vi-VN',decimals:4,factor:100,format:'p2'},arabic:{value:1.23,culture:'ar-EG',decimals:2},loose:{value:1.23,culture:'en-US',decimals:2,restrictDecimals:false},paste:{value:3.25,culture:'en-US',decimals:2}})){
    const h=document.createElement('div');h.id='restrict-'+id;root.append(h);
    const w=x.createNumericTextBox(h,{restrictDecimals:true,spinners:false,...opt,onChange:v=>restrict.events.push({id,v})});restrict.widgets[id]=w;
    w.input.addEventListener('beforeinput',e=>restrict.before.push({id,type:e.inputType,data:e.data,prevented:e.defaultPrevented}));
   }
  });
  const input=id=>p.locator('#restrict-'+id+' input');
  const pick=async id=>{const l=input(id);await (mobile?l.tap():l.click());return l};
  const at=(l,a,b=a)=>l.evaluate((e,[a,b])=>e.setSelectionRange(a,b),[a,b]);
  const insert=async (l,t)=>{if(mobile||Array.from(t).some(c=>c.charCodeAt(0)>127))await p.keyboard.insertText(t);else await l.pressSequentially(t)};
  const value=id=>p.evaluate(id=>restrict.widgets[id].value(),id);
  const last=id=>p.evaluate(id=>restrict.before.filter(e=>e.id===id).at(-1),id);
  let l=await pick('vi');assert.equal(await l.inputValue(),'1,23');await at(l,4);await insert(l,'4');assert.equal(await l.inputValue(),'1,23');assert.equal((await last('vi')).prevented,true);assert.equal(await value('vi'),1.23);
  await at(l,3,4);await insert(l,'7');assert.equal(await l.inputValue(),'1,27');assert.equal((await last('vi')).prevented,false);
  await at(l,1);await insert(l,'2');assert.equal(await l.inputValue(),'12,27');await at(l,0);await insert(l,'-');assert.equal(await l.inputValue(),'-12,27');
  await at(l,6);await insert(l,',');assert.equal(await l.inputValue(),'-12,27');assert.equal((await last('vi')).prevented,true);await l.press('Enter');assert.equal(await value('vi'),-12.27);
  l=await pick('zero');await at(l,2);await insert(l,'.');assert.equal(await l.inputValue(),'12');assert.equal((await last('zero')).prevented,true);await insert(l,'3');assert.equal(await l.inputValue(),'123');await at(l,0);await insert(l,'-');await l.press('Enter');assert.equal(await value('zero'),-123);
  l=await pick('scaled');assert.equal(await l.inputValue(),'15,25');await at(l,5);await insert(l,'9');assert.equal(await l.inputValue(),'15,25');assert.equal((await last('scaled')).prevented,true);await at(l,3,4);await insert(l,'7');await l.press('Enter');assert.equal(await value('scaled'),.1575);
  l=await pick('arabic');assert.equal(await l.inputValue(),'١٫٢٣');await at(l,4);await insert(l,'٤');assert.equal(await l.inputValue(),'١٫٢٣');assert.equal((await last('arabic')).prevented,true);await at(l,3,4);await insert(l,'٧');assert.equal(await l.inputValue(),'١٫٢٧');await l.press('Enter');assert.equal(await value('arabic'),1.27);
  l=await pick('loose');await at(l,4);await insert(l,'4');assert.equal(await l.inputValue(),'1.234');assert.equal((await last('loose')).prevented,false);await l.press('Enter');assert.equal(await value('loose'),1.23);
  l=await pick('paste');await at(l,0,4);
  if(!mobile){await p.context().grantPermissions(['clipboard-read','clipboard-write']);await p.evaluate(()=>navigator.clipboard.writeText('1.2345'));await l.press('Control+V');assert.equal(await l.inputValue(),'1.2345');assert.equal((await last('paste')).type,'insertFromPaste')}
  else{await l.evaluate(e=>{e.value='1.2345';e.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertFromPaste',data:'1.2345'}))})}
  await l.press('Enter');assert.equal(await value('paste'),3.25);assert.equal(await l.getAttribute('aria-invalid'),'true');
  await at(l,4,6);await l.press('Backspace');assert.equal(await l.inputValue(),'1.23');await l.press('Enter');assert.equal(await value('paste'),1.23);
  await l.evaluate(e=>{e.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));e.setSelectionRange(4,4);e.dispatchEvent(new InputEvent('beforeinput',{bubbles:true,cancelable:false,inputType:'insertCompositionText',data:'9',isComposing:true}));e.value='1.239';e.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertCompositionText',data:'9',isComposing:true}))});
  await l.press('Enter');assert.equal(await value('paste'),1.23);await l.evaluate(e=>e.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true})));await l.press('Enter');assert.equal(await value('paste'),1.23);assert.equal(await l.getAttribute('aria-invalid'),'true');
  await at(l,4,5);await l.press('Backspace');await l.press('Enter');assert.equal(await l.getAttribute('aria-invalid'),'false');
  assert.deepEqual(errors,[]);await p.close();
 }
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
});
