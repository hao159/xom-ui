import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';
import {mkdir} from 'node:fs/promises';
const launch=async()=>chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
const watch=p=>{const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>errors.push(r.url()+' '+r.failure()?.errorText));return errors};
const fixtures=async(p,mobile)=>{await p.goto('/demo/input-adornments.html');await p.waitForFunction(()=>window.adornmentDemo?.widgets?.multi?.value().length===2&&adornmentDemo.unit?.value()==='cm'&&document.querySelector('#length-output')?.textContent.includes('12.345'));return l=>mobile?l.tap():l.click()};
const unitInput=p=>p.getByRole('combobox',{name:'Đơn vị chiều dài',exact:true});
const unitTrigger=p=>p.locator('#length .unit-host').getByRole('button',{name:'Mở danh sách',exact:true});
test('shared native interactive adornments: actual desktop/touch actions, nested unit popup, no implicit value or form mutation',async()=>{
 const {server,url}=await startServer();let b;try{b=await launch();
 for(const mobile of [false,true]){
  const p=await b.newPage({baseURL:url,viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile});const errors=watch(p),tap=await fixtures(p,mobile);
  const length=p.getByRole('spinbutton',{name:'Chiều dài',exact:true});assert.equal(await length.inputValue(),'12,35');
  assert.equal(await p.locator('#length .xv-number-prefix svg').getAttribute('data-xv-icon-variant'),'duotone');assert.equal(await p.locator('#auto .xv-choice-prefix svg').getAttribute('data-xv-icon-variant'),'solid');
  const noOwner=await p.evaluate(()=>({unit:adornmentDemo.unit.input.form===null&&adornmentDemo.unit.input.name==='',action:document.querySelector('#auto .action').form===null&&document.querySelector('#auto .action').type==='button',data:[...new FormData(document.querySelector('#business'))]}));
  assert.deepEqual(noOwner,{unit:true,action:true,data:[['record','fixture-01']]});
  await tap(unitTrigger(p));const option=p.getByRole('option',{name:'m',exact:true});await option.waitFor();if(mobile){assert.equal(await p.locator('#length dialog[open]').count(),1);const close=await p.locator('#length dialog[open]').getByRole('button',{name:'Đóng',exact:true}).boundingBox();assert(close.width>=44-1&&close.height>=44-1)}
  await tap(option);await p.waitForFunction(()=>adornmentDemo.unit.value()==='m'&&document.querySelector('#length-output').textContent.includes('Đơn vị: m'));
  assert.equal(await p.evaluate(()=>adornmentDemo.widgets.length.value()),12.345);assert.equal(await length.inputValue(),'12,35');assert.deepEqual(await p.evaluate(()=>adornmentDemo.changes),[]);
  await tap(length);await length.fill('-13,555');await length.press('Enter');await tap(p.locator('h1'));assert.equal(await length.inputValue(),'-13,56');assert.equal(await p.evaluate(()=>adornmentDemo.widgets.length.value()),-13.555);assert.equal(await p.evaluate(()=>adornmentDemo.unit.value()),'m');
  for(const key of ['auto','combo','multi']){
   const action=p.getByRole('button',{name:'Xem '+key,exact:true});if(mobile){const box=await action.boundingBox();assert(box.width>=44-1&&box.height>=44-1,JSON.stringify(box))}await tap(action);await p.waitForFunction(k=>adornmentDemo.actions[k]===1&&document.querySelector('#'+k+'-output').textContent.includes('Đã xem'),key)
  }
  assert.deepEqual(await p.evaluate(()=>[adornmentDemo.widgets.auto.value(),adornmentDemo.widgets.combo.value(),adornmentDemo.widgets.multi.value(),adornmentDemo.submits]),['Hà Nội','Đà Nẵng',[1,2],0]);
  if(!mobile){await p.getByRole('combobox',{name:'Khách hàng'}).focus();await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.getAttribute('aria-label')),'Xem auto');await p.keyboard.press('Space');assert.equal(await p.evaluate(()=>adornmentDemo.actions.auto),2)}
  await tap(unitTrigger(p));await p.getByRole('option',{name:'cm',exact:true}).waitFor();
  await p.evaluate(()=>adornmentDemo.widgets.length.setFieldOptions({disabled:true}));await p.getByRole('option',{name:'cm',exact:true}).waitFor({state:'hidden'});assert(await unitInput(p).isDisabled());assert.equal(await p.evaluate(()=>adornmentDemo.unit.isOpen()),false);assert.equal(await p.locator('#length .xv-number-suffix').getAttribute('aria-disabled'),'true');
  await tap(p.locator('#readonly'));assert.equal(await p.locator('#length .xv-number-suffix').getAttribute('aria-disabled'),'true');assert.equal(await unitInput(p).getAttribute('readonly'),'');assert(await unitTrigger(p).isDisabled());assert(await p.evaluate(()=>document.querySelector('#auto [data-xv-interactive-adornment=true] .xv-input-adornment-content')?.inert===true));assert(await p.locator('#auto .xv-choice-prefix svg').isVisible());
  const old=await p.evaluate(()=>adornmentDemo.actions.auto);await p.evaluate(()=>document.querySelector('#auto .action').click());assert.equal(await p.evaluate(()=>adornmentDemo.actions.auto),old);assert.equal(await p.locator('#auto [data-xv-interactive-adornment=true]').getAttribute('aria-disabled'),'true');
  await tap(p.locator('#disabled'));assert(await p.getByRole('combobox',{name:'Khách hàng'}).isDisabled());await tap(p.locator('#enabled'));assert.equal(await p.locator('#auto [data-xv-interactive-adornment=true]').getAttribute('aria-disabled'),'false');await tap(p.getByRole('button',{name:'Xem auto'}));assert.equal(await p.evaluate(()=>adornmentDemo.actions.auto),old+1);
  const auto=p.getByRole('combobox',{name:'Khách hàng'});await tap(auto);await auto.fill('Cần');const found=p.getByRole('option',{name:'Cần Thơ',exact:true});await found.waitFor();await tap(found);await p.waitForFunction(()=>adornmentDemo.widgets.auto.value()==='Cần Thơ');await tap(p.getByRole('button',{name:'Xem auto',exact:true}));await p.waitForFunction(()=>document.querySelector('#auto-output').textContent.includes('Cần Thơ'));
  await tap(p.getByRole('button',{name:'Gửi form thử'}));assert.deepEqual(await p.evaluate(()=>[adornmentDemo.submits,adornmentDemo.lastForm]),[1,[['record','fixture-01']]]);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));assert.deepEqual(errors,[]);
  if(process.env.XOM_INPUT_ADORNMENT_SHOTS){await mkdir(process.env.XOM_INPUT_ADORNMENT_SHOTS,{recursive:true});await tap(p.locator('h1'));await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:process.env.XOM_INPUT_ADORNMENT_SHOTS+(mobile?'/adornments-mobile.png':'/adornments-desktop.png'),fullPage:true})}await p.close()
 }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});
test('shared adornment single ownership, exact abort and child cleanup, preflight, literal/legacy safety and nested form isolation',async()=>{
 const {server,url}=await startServer();let b;try{b=await launch();const p=await b.newPage({baseURL:url,viewport:{width:1280,height:900}});const errors=watch(p);await fixtures(p,false);
 const initial=await p.evaluate(async()=>{
  const x=await import('/dist/index.js');const main=document.querySelector('main'),form=document.createElement('form');form.id='owned-form';main.append(form);const host=document.createElement('div');host.id='owned';form.append(host);const real=document.createElement('input');real.name='real';real.value='approved';form.append(real);
  window.ownFixture={x,form,host,aborts:0,destroys:0,actions:0,reads:0,readAborts:0,late:0,submits:0};const f=ownFixture;form.addEventListener('submit',e=>{e.preventDefault();f.submits++});
  const raw=document.createElement('input');raw.required=true;raw.name='leak';const lateButton=document.createElement('button');lateButton.name='leak-button';lateButton.textContent='Action';lateButton.setAttribute('aria-label','Owned action');
  f.outer=x.createNumericTextBox(host,{label:'Owned amount',value:7.123,decimals:3,format:'0.00',spinners:false,prefixOptions:{icon:{name:'plus',variant:'solid'},render:ctx=>{f.ctx=ctx;ctx.signal.addEventListener('abort',()=>f.aborts++,{once:true});const div=document.createElement('div');div.append(raw,lateButton);raw.setAttribute('aria-label','Nested raw');lateButton.addEventListener('click',()=>f.actions++,{signal:ctx.signal});return div}},suffixOptions:{render:ctx=>{const h=document.createElement('div');h.style.width='130px';f.child=ctx.own(x.createDropDownList(h,{label:'Owned remote',filter:'none',popup:{appendTo:'body'},read:(_query,signal)=>{f.reads++;signal.addEventListener('abort',()=>f.readAborts++,{once:true});return new Promise(resolve=>{f.resolve=()=>{f.late++;resolve([{value:'z',label:'Stale row'}])}})}}));const original=f.child.destroy.bind(f.child);f.child.destroy=()=>{f.destroys++;original()};ctx.signal.addEventListener('abort',()=>f.aborts++,{once:true});return h}}});
  f.outer.input.name='amount';f.raw=raw;f.action=lateButton;const dynamic=document.createElement('input');dynamic.name='dynamic';dynamic.required=true;dynamic.setAttribute('aria-label','Dynamic');lateButton.before(dynamic);f.dynamic=dynamic;
  const literal=x.createAutoComplete(document.createElement('div'),{prefixOptions:{render:()=>'<img src=x onerror=bad()>'}});const literalGood=literal.element.textContent.includes('<img src=x onerror=bad()>')&&!literal.element.querySelector('img');literal.destroy();
  const source=document.createElement('button');source.name='static';source.textContent='Legacy';source.addEventListener('click',()=>f.actions+=100);const legacyHost=document.createElement('div');form.append(legacyHost);f.legacy=x.createNumericTextBox(legacyHost,{value:1,prefixOptions:{template:source}});const clone=f.legacy.element.querySelector('.xv-number-prefix button');clone.click();
  const legacyGood=clone!==source&&clone.disabled&&clone.form===null&&clone.name===''&&source.name==='static'&&!source.disabled&&f.actions===0;
  const badHost=document.createElement('div');let getters=0,invalid=0,aborts=0,destroys=0;const held=document.createElement('span');const verify=options=>{try{x.createAutoComplete(badHost,options)}catch{invalid++;return badHost.childElementCount===0}return false};
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS('http://www.w3.org/2000/svg','path');svg.setAttribute('viewBox','0 0 24 24');path.setAttribute('d','M2 2L8 8');path.setAttribute('fill','currentColor');svg.append(path);
  const iconWidget=x.createNumericTextBox(document.createElement('div'),{prefixOptions:{icon:svg}});const cloneIcon=iconWidget.element.querySelector('svg');const svgGood=cloneIcon!==svg&&cloneIcon.querySelector('path').getAttribute('d')==='M2 2L8 8';svg.querySelector('path').setAttribute('d','M0 0');const iconDetached=cloneIcon.querySelector('path').getAttribute('d')==='M2 2L8 8';iconWidget.destroy();svg.querySelector('path').setAttribute('fill','url(https://invalid.invalid)');
  const checks=[verify({prefixOptions:{get render(){getters++;return ()=>held}}}),verify({prefixOptions:{render:()=>main}}),verify({prefixOptions:{icon:svg}}),verify({prefixOptions:{icon:{name:'search',variant:'unknown'}}}),verify({prefixOptions:{render:()=>document.createElement('form')}}),verify({prefixOptions:{render:()=>held,template:'bad'}}),verify({prefixOptions:{render:ctx=>{ctx.signal.addEventListener('abort',()=>aborts++,{once:true});return document.createElement('span')}},suffixOptions:{render:ctx=>{ctx.signal.addEventListener('abort',()=>aborts++,{once:true});throw Error('construction')}}}),verify({prefixOptions:{render:ctx=>{const child=ctx.own(x.createNumericTextBox(document.createElement('div'),{value:1}));const d=child.destroy.bind(child);child.destroy=()=>{destroys++;d()};return document.createElement('span')}}})];
  const previous=x.createAutoComplete(document.createElement('div'),{prefixOptions:{render:()=>held}});previous.destroy();held.remove();const reused=verify({prefixOptions:{render:()=>held}});
  let lateOwnRejected=false;const late=x.createNumericTextBox(document.createElement('div'),{value:9});try{f.ctx.own(late)}catch{lateOwnRejected=true}late.destroy();
  return {literalGood,legacyGood,svgGood,iconDetached,checks,invalid,aborts,destroys,getters,reused,lateOwnRejected,outer:f.outer.value()}
 });
 assert.deepEqual(initial,{literalGood:true,legacyGood:true,svgGood:true,iconDetached:true,checks:Array(8).fill(true),invalid:9,aborts:2,destroys:1,getters:0,reused:true,lateOwnRejected:true,outer:7.123});
 await p.waitForFunction(()=>ownFixture.dynamic.form===null&&ownFixture.dynamic.name==='');
 assert.deepEqual(await p.evaluate(()=>[...new FormData(ownFixture.form)]),[['amount','7,12'],['real','approved']]);
 const ownedRaw=p.getByRole('textbox',{name:'Nested raw'});await ownedRaw.focus();await ownedRaw.press('Enter');assert.equal(await p.evaluate(()=>ownFixture.submits),0);await p.getByRole('button',{name:'Owned action'}).click();assert.equal(await p.evaluate(()=>ownFixture.actions),1);assert.equal(await p.evaluate(()=>ownFixture.submits),0);
 await p.locator('#owned .xv-number-suffix').getByRole('button',{name:'Mở danh sách',exact:true}).click();await p.waitForFunction(()=>ownFixture.reads===1&&ownFixture.child.isOpen()&&document.querySelector('.xv-popup[data-xv-portaled=true]'));
 await p.evaluate(()=>{ownFixture.outer.destroy();ownFixture.outer.destroy();ownFixture.resolve()});await p.waitForFunction(()=>ownFixture.readAborts===1&&ownFixture.aborts===2&&ownFixture.destroys===1&&ownFixture.late===1);
 assert.equal(await p.locator('#owned .xv-widget').count(),0);assert.equal(await p.locator('.xv-popup[data-xv-portaled=true]').count(),0);
 await p.evaluate(()=>{ownFixture.action.click()});assert.deepEqual(await p.evaluate(()=>[ownFixture.actions,ownFixture.submits,ownFixture.destroys,ownFixture.aborts]),[1,0,1,2]);assert.deepEqual(errors,[]);
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});
test('same shared factory composes nested native choices inside a parent popup, including small touch dialogs and local readonly state',async()=>{
 const {server,url}=await startServer();let b;try{b=await launch();for(const mode of ['desktop','portal','touch']){
 const mobile=mode==='touch',p=await b.newPage({baseURL:url,viewport:mobile?{width:320,height:740}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile});const errors=watch(p),tap=await fixtures(p,mobile);
 await p.evaluate(async mode=>{const mobile=mode==='touch',x=await import('/dist/index.js'),host=document.createElement('section');host.id='nested-choice';host.style.cssText='max-width:460px;margin:12px auto';document.querySelector('main').prepend(host);window.nestedFixture={host,changes:0,childChanges:0,aborted:0,destroyed:0};
 const f=nestedFixture;f.outer=x.createComboBox(host,{label:'Outer customer',items:[{value:1,label:'Alpha'},{value:2,label:'Beta'}],value:'Alpha',adaptiveMode:mobile?'auto':'none',onChange:()=>f.changes++,suffixOptions:{render:ctx=>{const h=document.createElement('div');h.style.width='110px';f.child=ctx.own(x.createDropDownList(h,{label:'Inner category',items:[{value:1,label:'Red'},{value:2,label:'Blue'}],value:1,filter:'none',adaptiveMode:mobile?'auto':'none',...(mode==='portal'?{popup:{appendTo:'body'}}:{}),onChange:()=>f.childChanges++}));ctx.signal.addEventListener('abort',()=>f.aborted++,{once:true});const original=f.child.destroy.bind(f.child);f.child.destroy=()=>{f.destroyed++;original()};return h}}});
 const separate=document.createElement('div');host.append(separate);f.local=x.createNumericTextBox(separate,{value:1,spinners:false,suffixOptions:{render:ctx=>{const h=document.createElement('div');f.localChild=ctx.own(x.createNumericTextBox(h,{value:2,readonly:true,spinners:false}));return h}}});
 f.local.enable(false);f.local.setReadonly(true);f.local.enable(true);f.local.setReadonly(false);
 },mode);
 assert.equal(await p.evaluate(()=>nestedFixture.localChild.getFieldOptions().readonly),true);
 const root=p.locator('#nested-choice'),outer=root.getByRole('combobox',{name:'Outer customer'}),inner=root.getByRole('combobox',{name:'Inner category'});
 // Locate the actual outer trigger via its owning control, not any inner button.
 await tap(root.locator('.xv-choice').first().locator(':scope > .xv-control > .xv-icon-btn').last());await p.getByRole('option',{name:'Beta',exact:true}).waitFor();
 const innerTrigger=root.locator('[data-xv-interactive-adornment=true]').first().getByRole('button',{name:'Mở danh sách',exact:true});await tap(innerTrigger);
 const blue=p.getByRole('option',{name:'Blue',exact:true});await blue.waitFor();if(mobile)assert.equal(await p.locator('#nested-choice dialog[open]').count(),2);
 try{await tap(blue)}catch(e){console.log('mode',mode,'nested:',await p.evaluate(()=>[...document.querySelectorAll('.xv-popup:not([hidden])')].map(n=>({names:n.textContent,z:getComputedStyle(n).zIndex,style:n.style.cssText,box:n.getBoundingClientRect().toJSON()}))));throw e}
 await p.waitForFunction(()=>nestedFixture.child.value()===2&&nestedFixture.childChanges===1);
 assert.deepEqual(await p.evaluate(()=>[nestedFixture.outer.value(),nestedFixture.changes,nestedFixture.outer.isOpen(),nestedFixture.child.isOpen()]),['Alpha',0,true,false]);
 await tap(innerTrigger);await p.getByRole('option',{name:'Red',exact:true}).waitFor();
 await inner.press('Escape');await p.waitForFunction(()=>nestedFixture.outer.isOpen()&&!nestedFixture.child.isOpen());await tap(innerTrigger);await p.getByRole('option',{name:'Red',exact:true}).waitFor();
 await p.evaluate(()=>nestedFixture.outer.setFieldOptions({disabled:true}));await p.getByRole('option',{name:'Red',exact:true}).waitFor({state:'hidden'});await p.getByRole('option',{name:'Beta',exact:true}).waitFor({state:'hidden'});assert(await inner.isDisabled());assert(await outer.isDisabled());assert.equal(await p.locator('#nested-choice dialog[open]').count(),0);
 await p.evaluate(()=>nestedFixture.outer.enable(true));assert(!await inner.isDisabled());assert(!await outer.isDisabled());
 await p.evaluate(()=>{nestedFixture.outer.destroy();nestedFixture.outer.destroy();nestedFixture.local.destroy()});assert.deepEqual(await p.evaluate(()=>[nestedFixture.aborted,nestedFixture.destroyed,nestedFixture.childChanges]),[1,1,1]);assert.equal(await root.locator('.xv-widget').count(),0);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));assert.deepEqual(errors,[]);await p.close()
 }}finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('shared explicit SVG markup adornments are inert, bounded and rendered in all four native widgets',async()=>{
 const {server,url}=await startServer();let b;try{b=await launch();
 for(const mobile of [false,true]){
  const p=await b.newPage({baseURL:url,viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile});const errors=watch(p);await fixtures(p,mobile);
  const result=await p.evaluate(async()=>{
   const x=await import('/dist/index.js'),main=document.querySelector('main');
   const mk=()=>{const h=document.createElement('div');main.append(h);return h};
   const options={prefixOptions:{icon:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="currentColor"/></svg>',separator:false},suffixOptions:{icon:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M3 8L21 8" stroke="currentColor"/></svg>'}};
   const ws=[x.createNumericTextBox(mk(),{...options,value:12}),x.createAutoComplete(mk(),{...options,items:[{value:1,label:'One'}]}),x.createComboBox(mk(),{...options,items:[{value:1,label:'One'}]}),x.createMultiSelect(mk(),{...options,items:[{value:1,label:'One'}]})];
   const actual=ws.map(w=>{const icons=w.element.querySelectorAll('.xv-input-adornment-icon');return icons.length===2&&icons[0].tagName==='svg'&&icons[0].querySelector('circle')?.getAttribute('r')==='8'&&icons[1].querySelector('path')?.getAttribute('d')==='M3 8L21 8'&&icons[0].getAttribute('aria-hidden')==='true'&&icons[1].getAttribute('focusable')==='false'});
   const invalid=['<svg><script>bad()</script></svg>','<svg><image href="https://invalid.invalid"/></svg>','<svg><path onclick="alert(1)"/></svg>','<svg><path fill="url(https://invalid.invalid)"/></svg>','<svg><path fill="u'+String.fromCharCode(92)+'72l(https://invalid.invalid)"/></svg>','<svg><foreignObject/></svg>','<svg><path></svg>','<svg xmlns="http://example.com"/>','<svg><!--comment--></svg>','<svg><path d="'+('M1 1 '.repeat(5000))+'"/></svg>'];
   const rejected=invalid.map(icon=>{const h=mk();try{x.createNumericTextBox(h,{prefixOptions:{icon}});return false}catch{return h.childElementCount===0}});
   window.svgFixture=ws;return {actual,rejected}
  });
  assert.deepEqual(result.actual,Array(4).fill(true));assert.deepEqual(result.rejected,Array(10).fill(true));
  assert.deepEqual(errors,[]);
  if(process.env.XOM_INPUT_ADORNMENT_SHOTS){await mkdir(process.env.XOM_INPUT_ADORNMENT_SHOTS,{recursive:true});await p.locator('.xv-widget').last().scrollIntoViewIfNeeded();await p.screenshot({path:process.env.XOM_INPUT_ADORNMENT_SHOTS+(mobile?'/svg-mobile.png':'/svg-desktop.png'),fullPage:true})}
  await p.close()
 }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('explicit adornment HTML descriptors and callback results render safe structural content without changing literal defaults',async()=>{
 const {server,url}=await startServer();let b;try{b=await launch();
 for(const mobile of [false,true]){
  const p=await b.newPage({baseURL:url,viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile});await fixtures(p,mobile);const errors=watch(p);
  const actual=await p.evaluate(async()=>{
   const x=await import('/dist/index.js'),main=document.querySelector('main'),mk=()=>{const h=document.createElement('div');main.append(h);return h};let calls=0,access=0;
   const descriptor={html:'<strong class="unit">kg</strong>'};
   const opts={prefixOptions:{template:descriptor,separator:false},suffixOptions:{template:()=>{calls++;return {html:'<span class="currency">VNĐ</span>'}}}};
   const ws=[x.createNumericTextBox(mk(),{...opts,value:1}),x.createAutoComplete(mk(),{...opts,items:[{value:1,label:'One'}]}),x.createComboBox(mk(),{...opts,items:[{value:1,label:'One'}]}),x.createMultiSelect(mk(),{...opts,items:[{value:1,label:'One'}]})];
   descriptor.html='<strong>mutated</strong>';
   const good=ws.map(w=>w.element.querySelector('strong.unit')?.textContent==='kg'&&w.element.querySelector('span.currency')?.textContent==='VNĐ'&&w.element.querySelector('strong.unit')?.parentElement.inert===true);
   const legacy=x.createNumericTextBox(mk(),{prefixOptions:{template:'<b>text</b>'},suffixOptions:{template:()=>'<b>callback text</b>'}});
   const literal=!legacy.element.querySelector('b')&&legacy.element.textContent.includes('<b>text</b>')&&legacy.element.textContent.includes('<b>callback text</b>');
   const invalid=[{template:{get html(){access++;return '<b>x</b>'}}},{template:{html:'<img src="https://invalid.invalid" />'}},{template:()=>({html:'<script>bad()</script>'})},{template:{html:'<span>ok</span>',extra:1}},{template:()=>({html:42})},{template:null},{template:{html:'<strong>ok</strong>'},render:()=>document.createElement('span')}];
   const rejected=invalid.map(prefixOptions=>{const h=mk();try{x.createNumericTextBox(h,{prefixOptions});return false}catch{return h.childElementCount===0}});
   return {good,literal,calls,rejected,access}
  });
  assert.deepEqual(actual,{good:Array(4).fill(true),literal:true,calls:4,rejected:Array(7).fill(true),access:0});assert.deepEqual(errors,[]);await p.close()
 }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('native prefix and suffix HTML migration renders both string forms with SVG icons, separator policy and bounded actual HTTP selection',async()=>{
 const {server,url}=await startServer();let b;try{b=await launch();
 for(const mobile of [false,true]){
  const p=await b.newPage({baseURL:url,viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile});await fixtures(p,mobile);const errors=watch(p);const requests=[];p.on('request',r=>{const u=new URL(r.url());if(u.pathname==='/api/choices')requests.push(Object.fromEntries(u.searchParams))});
  const setup=await p.evaluate(async()=>{
   const x=await import('/dist/index.js'),main=document.querySelector('main'),mk=id=>{const h=document.createElement('div');h.id=id;main.append(h);return h};let calls=0;
   const opts={prefixOptions:{icon:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="currentColor"/></svg>',templateMode:'html',template:'<strong class="unit">kg</strong>',separator:false},suffixOptions:{icon:{name:'gear',variant:'duotone'},templateMode:'html',template:()=>{calls++;return '<span class="currency">VNĐ</span>'}}};
   const items=[{value:1,label:'One'}],ws=[x.createNumericTextBox(mk('native-number'),{...opts,value:12}),x.createAutoComplete(mk('native-auto'),{...opts,items}),x.createComboBox(mk('native-combo'),{...opts,valueMode:'field',paged:{pageSize:20,read:async(q,signal)=>{const r=await fetch('/api/choices?'+new URLSearchParams(q),{signal});return r.json()}}}),x.createMultiSelect(mk('native-multi'),{...opts,items})];
   window.nativeAdornments=ws;
   const actual=ws.map(w=>{const prefix=w.element.querySelector('.xv-number-prefix,.xv-choice-prefix'),suffix=w.element.querySelector('.xv-number-suffix,.xv-choice-suffix');return prefix?.querySelector('strong.unit')?.textContent==='kg'&&prefix.querySelector('circle')?.getAttribute('r')==='8'&&!prefix.className.includes('separator')&&suffix?.className.includes('separator')&&suffix.querySelector('.currency')?.textContent==='VNĐ'&&suffix.querySelector('svg')?.dataset.xvIconVariant==='duotone'});
   const invalid=[{templateMode:'html',template:'<b onclick="bad()">X</b>'},{templateMode:'html',template:()=>'<img src="https://invalid.invalid"/>'},{templateMode:'html'},{templateMode:'bad',template:'x'},{templateMode:'html',template:{html:'<b>x</b>'}},{templateMode:'html',template:'<b>x</b>',htmlTemplate:'<b>x</b>'},{templateMode:'html',template:'<b>x</b>',text:'x'}];
   const rejected=invalid.map((prefixOptions,i)=>{const h=mk('reject-'+i);try{x.createNumericTextBox(h,{prefixOptions});return false}catch{return h.childElementCount===0}});
   return {actual,rejected,calls}
  });
  assert.deepEqual(setup,{actual:Array(4).fill(true),rejected:Array(7).fill(true),calls:4});
  const combo=p.locator('#native-combo'),input=combo.getByRole('combobox');await input.scrollIntoViewIfNeeded();if(mobile)await input.tap();else await input.click();
  await input.fill('Mặt hàng 099999');await p.waitForFunction(()=>nativeAdornments[2].getPageState().settled&&nativeAdornments[2].getItems().some(x=>x.label==='Mặt hàng 099999'));
  const option=combo.getByRole('option',{name:'Mặt hàng 099999',exact:true});if(mobile)await option.tap();else await option.click();
  assert.equal(await p.evaluate(()=>nativeAdornments[2].value()),99999);assert(requests.length>=1&&requests.every(q=>+q.take<=20));assert.equal(await combo.locator('.unit').textContent(),'kg');
  assert.deepEqual(errors,[]);if(process.env.XOM_INPUT_ADORNMENT_SHOTS){await mkdir(process.env.XOM_INPUT_ADORNMENT_SHOTS,{recursive:true});await p.screenshot({path:process.env.XOM_INPUT_ADORNMENT_SHOTS+(mobile?'/native-adornment-mobile.png':'/native-adornment-desktop.png'),fullPage:true})}await p.close()
 }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('adornment template modes reject conflicting aliases before mounting or executing callback',async()=>{
 const {server,url}=await startServer();let b;try{b=await launch();
 for(const mobile of [false,true]){
  const p=await b.newPage({baseURL:url,viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile});await fixtures(p,mobile);const errors=watch(p);
  const result=await p.evaluate(async()=>{
   const x=await import('/dist/index.js'),main=document.querySelector('main');let calls=0;const invalid=[];
   for(const templateMode of ['text','html']){
    invalid.push({templateMode,htmlTemplate:'<b>Alias conflict</b>'},
     {templateMode,template:()=>{calls++;return '<b>Callback</b>'},htmlTemplate:'<b>Alias conflict</b>'},
     {templateMode,template:()=>{calls++;return 'Text'},render:()=>{calls++;return document.createElement('span')}},
     {templateMode,template:()=>{calls++;return 'Text'},text:'Conflict'});
   }
   const rejected=[];
   for(const make of [x.createNumericTextBox,x.createAutoComplete,x.createComboBox,x.createMultiSelect])for(const side of ['prefixOptions','suffixOptions'])for(const adornment of invalid){
    const h=document.createElement('div');const sentinel=document.createElement('span');sentinel.textContent='Existing content';h.append(sentinel);main.append(h);
    try{const w=make(h,{[side]:adornment});w.destroy();rejected.push(false)}catch{rejected.push(h.childElementCount===1&&h.firstChild===sentinel&&sentinel.textContent==='Existing content')}
    h.remove()
   }
   return {rejected,calls}
  });
  assert.deepEqual(result,{rejected:Array(64).fill(true),calls:0});assert.deepEqual(errors,[]);await p.close()
 }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});
