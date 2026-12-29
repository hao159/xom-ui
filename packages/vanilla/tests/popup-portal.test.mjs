import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';

test('explicit popup portal and independent fit flip axes, actual modal focus and theme lifecycle',{timeout:180000},async()=>{
 const {server,url}=await startServer();let browser;
 try{
  browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
  const p=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/popup-options.html');
  await p.evaluate(async()=>{
   const x=await import('/dist/index.js');document.querySelector('#main').replaceChildren();const stage=document.createElement('div');stage.id='portal-stage';stage.dataset.xvTheme='xom';stage.dataset.xvMode='dark';stage.style.cssText='position:fixed;right:26px;bottom:36px;width:170px;height:42px;overflow:hidden';document.body.append(stage);
   const target=document.createElement('section');target.id='portal-target';target.style.cssText='position:fixed;top:80px;left:120px;width:280px;height:200px;transform:translate(50px,30px) scale(1.1);transform-origin:top left';document.body.append(target);
   window.portalCase={x,stage,target,widget:null,log:[],keys:[],veto:false};
   window.mountPortal=(name,collision='fit flip',extra={})=>{
    portalCase.widget?.destroy();stage.replaceChildren();const C=portalCase;
    const opts={popup:{appendTo:'#portal-target',collision,origin:'bottom right',position:'top left',width:260,maxHeight:240},animation:false,adaptiveMode:'none',onClosing:()=>!C.veto,onClose:()=>C.log.push('closed'),onOpen:()=>C.log.push('open'),...extra};
    const fn={dropdown:x.createDropDownList,multi:x.createMultiSelect,combo:x.createComboBox,auto:x.createAutoComplete,date:x.createDatePicker,datetime:x.createDateTimePicker}[name];
    C.widget=fn(stage,name==='date'||name==='datetime'?{...opts,value:new Date(2028,1,15,10,30),onKendoKeydown:e=>C.keys.push([e.view,e.key]),...(name==='datetime'?{interval:30}:{})}:{...opts,items:[{value:1,label:'Alpha'},{value:2,label:'Beta'}]});C.log.length=C.keys.length=0;C.veto=false;
   };
  });
  const pull=()=>p.evaluate(()=>portalCase.log.splice(0));
  const portal=p.locator('#portal-target>.xv-popup');
  const geometry=()=>p.evaluate(()=>{const w=portalCase.widget,pop=portalCase.target.querySelector('.xv-popup'),a=w.input.getBoundingClientRect(),r=pop.getBoundingClientRect(),control=w.element.querySelector('.xv-control').getBoundingClientRect();return {r:{x:r.x,y:r.y,width:r.width,height:r.height},a:{x:a.x,y:a.y,width:a.width,height:a.height,right:a.right,bottom:a.bottom},control:{x:control.x,y:control.y,width:control.width,height:control.height,right:control.right,bottom:control.bottom},theme:[getComputedStyle(w.input).getPropertyValue('--xv-surface'),getComputedStyle(pop).getPropertyValue('--xv-surface')],owner:pop.parentElement.id}});
  const close=()=>p.evaluate(()=>portalCase.widget.close());
  for(const name of ['dropdown','multi','combo','auto','date','datetime']){
   await p.evaluate(name=>mountPortal(name),name);
   const trigger=p.locator('#portal-stage .xv-control>button').first();await trigger.click();await portal.waitFor();assert.deepEqual(await pull(),['open']);
   const {r,a,control,theme,owner}=await geometry(),anchor=name==='date'||name==='datetime'?a:control;
   assert.equal(owner,'portal-target');assert.equal(theme[0].trim(),theme[1].trim());assert(Math.abs(r.x-(anchor.x-r.width))<2.5,JSON.stringify({name,r,anchor}));assert(Math.abs(r.y-(900-8-r.height))<2.5,JSON.stringify({name,r,anchor}));assert(r.x>=7&&r.y>=7&&r.x+r.width<=1280-7&&r.y+r.height<=900-7,JSON.stringify({name,r}));
   if(name==='dropdown'){
    const prior=theme[0];await p.evaluate(()=>portalCase.stage.dataset.xvMode='light');await p.waitForFunction(prior=>{const C=portalCase,pop=C.target.querySelector('.xv-popup'),a=getComputedStyle(C.widget.input).getPropertyValue('--xv-surface');return a!==prior&&getComputedStyle(pop).getPropertyValue('--xv-surface')===a},prior);await p.evaluate(()=>portalCase.stage.dataset.xvMode='dark');
    await p.evaluate(()=>portalCase.veto=true);await p.mouse.click(15,15);assert(await portal.isVisible());assert.deepEqual(await pull(),[]);await p.evaluate(()=>portalCase.veto=false);
    await portal.getByRole('option',{name:'Beta',exact:true}).click();assert.equal(await p.evaluate(()=>portalCase.widget.value()),2);assert.deepEqual(await pull(),['closed']);
   }else if(name==='date'){
    const day=portal.locator('[data-date="2028-02-15"]');await day.focus();await p.keyboard.press('ArrowRight');assert.equal(await p.evaluate(()=>document.activeElement?.dataset.date),'2028-02-16');assert.deepEqual(await p.evaluate(()=>portalCase.keys),[['date','ArrowRight']]);await p.keyboard.press('Enter');assert.equal(await p.evaluate(()=>portalCase.widget.value().getDate()),16);assert.deepEqual(await pull(),['closed']);
   }else if(name==='datetime'){
    await p.evaluate(()=>portalCase.widget.open('time'));await portal.locator('[data-minute="660"]').click();assert.equal(await p.evaluate(()=>portalCase.widget.value().getHours()),11);assert.deepEqual(await pull(),['closed','open','closed']);
   }else if(name==='multi'){
    await portal.getByRole('option',{name:'Alpha',exact:true}).click();assert.deepEqual(await p.evaluate(()=>portalCase.widget.value()),[1]);assert(await portal.isVisible());await close();assert.deepEqual(await pull(),['closed']);
   }else{await portal.getByRole('option',{name:'Alpha',exact:true}).click();assert.equal(await p.evaluate(()=>portalCase.widget.value()),'Alpha');assert.deepEqual(await pull(),['closed'])}
   assert.equal(await portal.count(),0);assert(await p.locator('#portal-stage .xv-popup').isHidden());
  }
  // Flip vertical only, fit horizontal only; geometry reflects the specified axis, not an unconditional clamp.
  await p.evaluate(()=>mountPortal('dropdown','flip fit'));await p.evaluate(()=>portalCase.widget.open());const mixed=await geometry();assert(Math.abs(mixed.r.y-(mixed.control.y-mixed.r.height))<2.5);assert(Math.abs(mixed.r.x-(1280-8-mixed.r.width))<2.5);await close();
  await p.evaluate(()=>mountPortal('dropdown','fit'));await p.evaluate(()=>portalCase.widget.open());const fit=await geometry();assert(Math.abs(fit.r.x-(1280-8-fit.r.width))<2.5);assert(Math.abs(fit.r.y-(900-8-fit.r.height))<2.5);await close();
  await p.evaluate(()=>mountPortal('dropdown','flip'));await p.evaluate(()=>portalCase.widget.open());const flip=await geometry();assert(Math.abs(flip.r.x-(flip.control.x-flip.r.width))<2.5);assert(Math.abs(flip.r.y-(flip.control.y-flip.r.height))<2.5);await close();
  // Real HTTP remote choice inside the portal, bounded page reads and actual keyboard activation.
  await p.evaluate(()=>{mountPortal('dropdown','fit',{paged:{pageSize:20,read:async(q,signal)=>{const res=await fetch('/api/choices?'+new URLSearchParams({term:q.term,offset:q.offset,take:q.take,filter:q.filter,ignoreCase:q.ignoreCase}),{signal});if(!res.ok)throw Error('HTTP '+res.status);return res.json()}},items:[]});portalCase.widget.open()});
  await p.waitForFunction(()=>portalCase.widget.getPageState().settled&&portalCase.widget.getPageState().total===100000);await p.locator('#portal-stage input').fill('099999');await p.waitForFunction(()=>portalCase.widget.getPageState().settled&&portalCase.widget.getItems().length===1);await p.locator('#portal-stage input').press('ArrowDown');await p.locator('#portal-stage input').press('Enter');assert.equal(await p.evaluate(()=>portalCase.widget.value()),99999);assert.equal(await portal.count(),0);
  // Target detach must close and return the same hidden node; no orphan or stale ARIA.
  await p.evaluate(()=>{mountPortal('dropdown');portalCase.widget.open();portalCase.target.remove()});await p.waitForFunction(()=>!portalCase.widget.isOpen());assert.equal(await p.locator('#portal-stage input').getAttribute('aria-expanded'),'false');assert(await p.locator('#portal-stage .xv-popup').isHidden());
  // Actual native dialog: only targets within the same modal scope are used, and close/destroy clean up.
  const modal=await p.evaluate(async()=>{const C=portalCase;C.widget.destroy();document.body.append(C.target);const dialog=document.createElement('dialog'),host=document.createElement('div'),target=document.createElement('div');host.style.minWidth='220px';dialog.id='portal-modal';target.id='modal-target';dialog.append(host,target);document.body.append(dialog);dialog.showModal();C.widget=C.x.createDropDownList(host,{items:[{value:1,label:'Modal'}],popup:{appendTo:target,collision:'fit'}});C.widget.open();return {inside:!!target.querySelector('.xv-popup'),open:C.widget.isOpen()}});
  assert.deepEqual(modal,{inside:true,open:true});await p.locator('#modal-target').getByRole('option',{name:'Modal'}).click();assert.equal(await p.evaluate(()=>portalCase.widget.value()),1);
  await p.evaluate(()=>{portalCase.widget.open();document.querySelector('#portal-modal').close()});await p.waitForFunction(()=>!portalCase.widget.isOpen());assert.equal(await p.locator('#modal-target .xv-popup').count(),0);await p.evaluate(()=>document.querySelector('#portal-modal').showModal());
  const fallback=await p.evaluate(()=>{const C=portalCase,dialog=document.querySelector('#portal-modal'),host=dialog.firstElementChild;C.widget.destroy();C.widget=C.x.createDatePicker(host,{value:new Date(2028,1,15),popup:{appendTo:'#portal-target',collision:'fit'}});C.widget.open();return {open:C.widget.isOpen(),inline:!!host.querySelector('.xv-popup'),cross:!!C.target.querySelector('.xv-popup')}});
  assert.deepEqual(fallback,{open:true,inline:true,cross:false});await p.evaluate(()=>{portalCase.widget.destroy();document.querySelector('#portal-modal').close();document.querySelector('#portal-modal').remove()});
  const invalid=await p.evaluate(()=>{const C=portalCase,host=document.createElement('div'),duplicate=document.createElement('div'),duplicate2=document.createElement('div'),voidNode=document.createElement('input'),frame=document.createElement('iframe');duplicate.className=duplicate2.className='portal-duplicate';document.body.append(host,duplicate,duplicate2,voidNode,frame);return [ {appendTo:'#missing-target'},{appendTo:'.portal-duplicate'},{appendTo:voidNode},{appendTo:frame.contentDocument.body},{appendTo:document.body,collision:'bad'} ].map(popup=>{try{C.x.createDropDownList(host,{popup});return false}catch{return host.childElementCount===0}})});
  assert.deepEqual(invalid,[true,true,true,true,true]);
  const rotation=await p.evaluate(()=>{mountPortal('dropdown');portalCase.target.style.transform='translate(40px,30px) rotate(12deg)';portalCase.widget.open();return {open:portalCase.widget.isOpen(),inline:!!portalCase.stage.querySelector('.xv-popup'),portal:!!portalCase.target.querySelector('.xv-popup')}});assert.deepEqual(rotation,{open:true,inline:true,portal:false});await p.evaluate(()=>portalCase.widget.destroy());assert.deepEqual(errors,[]);await p.close();
  const m=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});await m.goto(url+'/demo/popup-options.html');await m.evaluate(async()=>{const x=await import('/dist/index.js');document.querySelector('#main').replaceChildren();const h=document.createElement('section'),target=document.createElement('div');h.id='mobile-portal';target.id='mobile-target';document.body.append(h,target);window.mobilePortal=x.createDateTimePicker(h,{adaptiveMode:'auto',value:new Date(2028,1,15,10,30),popup:{appendTo:target,collision:'fit flip'},interval:30})});
  await m.locator('#mobile-portal').getByRole('button',{name:'Chọn giờ',exact:true}).tap();const sheet=m.locator('#mobile-portal dialog[open]');await sheet.waitFor();assert.equal(await m.locator('#mobile-target .xv-popup').count(),0);await sheet.locator('[data-minute="660"]').tap();assert.equal(await m.evaluate(()=>mobilePortal.value().getHours()),11);assert.equal(await sheet.count(),0);assert.equal(await m.locator('#mobile-target .xv-popup').count(),0);await m.close();
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
