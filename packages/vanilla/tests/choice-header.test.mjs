import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';

test('native static and interactive choice headers survive bounded reads, portal and adaptive touch', {timeout:180000},async()=>{
 const {server,url}=await startServer();let browser;
 try{
  browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
  for(const mobile of [false,true]){
   const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:850},isMobile:mobile,hasTouch:mobile});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/choices.html');
   for(let index=0;index<4;index++){
    await p.evaluate(async({index,mobile})=>{
     const x=await import('/dist/index.js'),create=[x.createDropDownList,x.createMultiSelect,x.createComboBox,x.createAutoComplete][index];
     const host=document.createElement('section');host.id='header-fixture';Object.assign(host.style,{position:'fixed',top:'80px',left:'20px',width:mobile?'300px':'360px',zIndex:9000});document.body.append(host);
     const portal=document.createElement('div');portal.id='header-portal';document.body.append(portal);
     const log={factory:0,argumentCount:-1,sameWidget:false,clicks:0,submits:0,reads:[],veto:true};let owned,widget;
     const form=document.createElement('form');form.addEventListener('submit',e=>{e.preventDefault();log.submits++});host.append(form);
     widget=create(form,{adaptiveMode:mobile?'auto':'none',popup:{appendTo:portal},onOpening:()=>!log.veto,headerTemplate:function(){
      log.factory++;log.argumentCount=arguments.length;log.sameWidget=this===widget;
      const fragment=document.createDocumentFragment(),label=document.createElement('strong'),button=document.createElement('button'),counter=document.createElement('output');
      label.textContent='Điều khiển danh sách';button.className='xv-button';button.textContent='Thao tác riêng';counter.textContent='0';button.addEventListener('click',()=>{counter.textContent=String(++log.clicks);this.setValue(index===0?1:index===1?[1]:'Giá trị riêng')});fragment.append(label,button,counter);owned=button;return fragment;
     },paged:{pageSize:20,scroll:{itemHeight:40,maxHeight:160,overscan:3,maxPages:4},read:async(q,signal)=>{
      log.reads.push({term:q.term,take:q.take,offset:q.offset});const params=new URLSearchParams({term:q.term,offset:q.offset,take:q.take,filter:q.filter,ignoreCase:q.ignoreCase});const response=await fetch('/api/choices?'+params,{signal});if(!response.ok)throw Error('HTTP '+response.status);return response.json()
     }}});
     window.headerCase={widget,host,portal,log,owned:()=>owned};widget.open();
    },{index,mobile});
    assert.deepEqual(await p.evaluate(()=>({factory:headerCase.log.factory,expanded:headerCase.widget.input.getAttribute('aria-expanded'),reads:headerCase.log.reads})),{factory:0,expanded:'false',reads:[]});
    await p.evaluate(()=>{headerCase.log.veto=false;headerCase.widget.open()});
    const header=p.locator('.xv-choice-header').filter({hasText:'Điều khiển danh sách'});
    await header.waitFor({state:'visible'});await p.waitForFunction(()=>headerCase.widget.getRangeState().settled);
    const action=header.getByRole('button',{name:'Thao tác riêng'});assert.equal(await action.getAttribute('type'),'button');
    assert.equal(await p.evaluate(()=>headerCase.owned()===document.querySelector('.xv-choice-header button')),true);
    assert.equal(await p.evaluate(()=>headerCase.log.sameWidget&&headerCase.log.argumentCount===0&&headerCase.log.factory===1),true);
    assert.equal(await header.evaluate((node,mobile)=>mobile?!!node.closest('dialog[open]'):!!node.closest('#header-portal'),mobile),true);
    if(mobile){await action.tap()}else{await p.locator('#header-fixture .xv-input').press('Tab');assert.equal(await action.evaluate(e=>document.activeElement===e),true);await action.press('Enter')}
    assert.equal(await header.locator('output').innerText(),'1');assert.deepEqual(await p.evaluate(()=>headerCase.widget.value()),index===0?1:index===1?[1]:'Giá trị riêng');
    await p.evaluate(()=>headerCase.widget.scrollToIndex(90000));await p.waitForFunction(()=>{const s=headerCase.widget.getRangeState();return s.settled&&s.first>89000});
    assert.equal(await header.locator('output').innerText(),'1');assert.equal(await p.evaluate(()=>headerCase.owned()===document.querySelector('.xv-choice-header button')),true);
    await p.evaluate(()=>headerCase.widget.search('09999'));await p.waitForFunction(()=>headerCase.widget.getRangeState().settled);assert.equal(await header.locator('output').innerText(),'1');
    if(mobile)await action.tap();else await action.click();
    assert.equal(await header.locator('output').innerText(),'2');assert.equal(await p.evaluate(()=>headerCase.log.submits),0);
    await action.press('Escape');await header.waitFor({state:'hidden'});assert.equal(await p.evaluate(()=>document.activeElement===headerCase.widget.input),true);
    await p.evaluate(()=>headerCase.widget.open());await header.waitFor({state:'visible'});assert.equal(await header.locator('output').innerText(),'2');
    if(!mobile){await p.locator('#header-fixture .xv-input').press('Tab');await action.press('Shift+Tab');assert.equal(await p.evaluate(()=>document.activeElement===headerCase.widget.input),true);await p.locator('#header-fixture .xv-input').press('Tab');await action.press('Tab');await header.waitFor({state:'hidden'});await p.evaluate(()=>headerCase.widget.open());await header.waitFor({state:'visible'})}
    const proof=await p.evaluate(()=>{const {widget,host,portal,log,owned}=headerCase;widget.setReadonly(true);const closed=widget.input.getAttribute('aria-expanded')==='false';widget.destroy();const removed=!owned().isConnected&&!portal.querySelector('.xv-choice-header');host.remove();portal.remove();return {...log,closed,removed}});
    assert.equal(proof.factory,1);assert.equal(proof.clicks,2);assert.equal(proof.submits,0);assert.equal(proof.closed,true);assert.equal(proof.removed,true);assert.ok(proof.reads.some(r=>r.offset>89000));assert.ok(proof.reads.every(r=>r.take===20));assert.ok(proof.reads.length<20);
   }
   const safe=await p.evaluate(async()=>{
    const x=await import('/dist/index.js'),host=()=>{const h=document.createElement('div');document.body.append(h);return h},logs=[];
    const local=[];
    for(const create of [x.createDropDownList,x.createMultiSelect,x.createComboBox,x.createAutoComplete]){
     let calls=0,clicks=0,owned;const nodeHost=host(),widget=create(nodeHost,{items:[{value:1,label:'One'},{value:2,label:'Two'}],headerTemplate(){calls++;owned=document.createElement('button');owned.textContent='Local';owned.addEventListener('click',()=>clicks++);return owned}});widget.open();owned.click();await widget.search('Two');owned.click();widget.close();widget.open();local.push({calls,clicks,mounted:owned===nodeHost.querySelector('.xv-choice-header button'),items:widget.getItems().length});widget.destroy();nodeHost.remove()
    }

    const connected=document.createElement('button');connected.textContent='Original';document.body.append(connected);
    const plain=x.createDropDownList(host(),{headerTemplate:connected,items:[]});connected.textContent='Changed';plain.open();const clone=plain.element.querySelector('.xv-choice-header').textContent==='Original'&&connected.isConnected;plain.destroy();
    const text=x.createMultiSelect(host(),{headerTemplate:()=>'<script>bad()</script>',items:[]});text.open();const literal=text.element.querySelector('.xv-choice-header').textContent==='<script>bad()</script>'&&!text.element.querySelector('.xv-choice-header script');text.destroy();
    const foreignDocument=document.implementation.createHTMLDocument();
    for(const factory of [()=>connected,()=>document.createElement('script'),()=>foreignDocument.createElement('span'),()=>{const a=document.createElement('a');a.href='javascript:alert(1)';return a},()=>{const b=document.createElement('button');b.type='submit';return b},()=>{throw Error('boom')}]){const w=x.createComboBox(host(),{headerTemplate:factory,items:[{value:1,label:'One'}],onError:e=>logs.push(e.message)});w.open();if(w.element.querySelector('.xv-choice-header').childNodes.length)throw Error('Invalid factory mounted');w.destroy()}
    connected.remove();return {clone,literal,logs,local};
   });
   assert.equal(safe.clone,true);assert.equal(safe.literal,true);assert.equal(safe.logs.length,6);assert.deepEqual(safe.local,Array.from({length:4},()=>({calls:1,clicks:2,mounted:true,items:2})));assert.deepEqual(errors,[]);await p.close();
  }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
