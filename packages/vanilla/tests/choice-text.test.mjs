import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';
const launch=async()=>chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
test('exact choice text setters preserve typed identity, unbound custom text and bounded stale-safe remote lookup',async()=>{
 const {server,url}=await startServer();let b;
 try{
  b=await launch();
  for(const mobile of [false,true]){
   const p=await b.newPage(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:900}});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/choice-search.html');
   await p.evaluate(async()=>{
    const {createDropDownList,createComboBox,createMultiSelect}=await import('/dist/index.js');
    document.querySelector('main').replaceChildren();window.a104={requests:[],changes:[],bindings:[],errors:[],widgets:{}};
    const host=name=>{const h=document.createElement('section');h.id=name;h.style.cssText='margin:16px 0';document.querySelector('main').append(h);return h};
    const items=[{value:0,label:'Zero'},{value:'0',label:'String zero'},{value:1,label:'Double'},{value:2,label:'Double'},{value:4,label:'Disabled',disabled:true}];
    const common={adaptiveMode:'auto',onChange:v=>a104.changes.push(v),onError:e=>a104.errors.push(e.message)};
    const build=(name,factory,config)=>{const w=factory(host(name),{...common,...config});a104.widgets[name]=w;w.subscribeBinding(v=>a104.bindings.push([name,v]));return w};
    build('drop',createDropDownList,{items,value:0,optionLabel:'Chọn mã'});
    build('combo',createComboBox,{items,value:'Zero',syncValueAndText:false});
    build('unbound',createComboBox,{items,autoBind:false,syncValueAndText:false});
    build('custom',createComboBox,{items,syncValueAndText:true});
    build('multi',createMultiSelect,{items});
    const read=async(q,signal)=>{a104.requests.push({...q});const params=new URLSearchParams({term:q.term,offset:String(q.offset),take:String(q.take),filter:q.filter,ignoreCase:String(q.ignoreCase)});if(a104.fault)params.set('fault',a104.fault);const response=await fetch('/api/choices?'+params,{signal:a104.ignoreAbort?undefined:signal});if(!response.ok)throw Error('HTTP '+response.status);return response.json()};
    build('remote',createDropDownList,{paged:{pageSize:20,read},value:1});
    build('range',createComboBox,{paged:{pageSize:20,scroll:{itemHeight:40,maxHeight:200},read},syncValueAndText:false});
    build('lazy',createComboBox,{autoBind:false,paged:{pageSize:20,read},syncValueAndText:false});
    build('strict',createDropDownList,{items:[{value:3,label:'Keep'}],value:3,paged:{pageSize:20,read:async q=>q.term==='Duplicate'?{items:[{value:9,label:q.term},{value:10,label:q.term}],total:2}:q.term==='Wrong'?{items:[{value:9,label:'Different'}],total:1}:q.term==='Disabled'?{items:[{value:9,label:q.term,disabled:true}],total:1}:{items:[],total:0}}});
   });
   const local=await p.evaluate(async()=>{
    const {drop,combo,unbound,custom,multi}=a104.widgets,attempt=fn=>{try{fn();return false}catch{return true}};
    const found=drop.text('String zero'),typed=drop.value(),duplicate=attempt(()=>drop.text('Double')),disabled=attempt(()=>drop.text('Disabled')),unknown=attempt(()=>drop.text('Missing'));
    const untouched=drop.value();drop.text('Chọn mã');const empty=drop.value();drop.text('Zero');drop.enable(false);drop.text('String zero');const programmedWhileDisabled=drop.value();drop.enable(true);
    combo.text('String zero');const comboIdentity=[combo.text(),combo.value(),combo.bindingValue(),combo.dataItem().value];combo.text('custom label');const arbitrary=[combo.value(),combo.bindingValue(),combo.dataItem()];
    unbound.text('Zero');const notBound=[unbound.value(),unbound.bindingValue(),unbound.dataItem()];custom.text('custom label');
    return {found,typed,duplicate,disabled,unknown,untouched,empty,programmedWhileDisabled,comboIdentity,arbitrary,notBound,customBinding:custom.bindingValue(),multiRejected:attempt(()=>multi.text('Zero')),changes:a104.changes,bindings:a104.bindings};
   });
   assert.deepEqual({...local,bindings:undefined},{found:'String zero',typed:'0',duplicate:true,disabled:true,unknown:true,untouched:'0',empty:null,programmedWhileDisabled:'0',comboIdentity:['String zero','String zero','0','0'],arbitrary:['custom label',null,undefined],notBound:['Zero',null,undefined],customBinding:'custom label',multiRejected:true,changes:[],bindings:undefined});
   assert(local.bindings.some(([name,value])=>name==='combo'&&value==='0'));
   assert.equal(await p.locator('#drop input').inputValue(),'String zero');
   assert.equal(await p.locator('#unbound input').inputValue(),'Zero');
   // Actual pointer/touch selection after programmatic setters remains ordinary user action.
   const trigger=p.locator('#drop').getByRole('button',{name:'Mở danh sách',exact:true});
   await (mobile?trigger.tap():trigger.click());const option=p.locator('#drop').getByRole('option',{name:'Zero',exact:true});await (mobile?option.tap():option.click());
   assert.equal(await p.evaluate(()=>a104.widgets.drop.value()),0);assert.deepEqual(await p.evaluate(()=>a104.changes),[0]);
   const remote=await p.evaluate(async()=>{
    const {remote,range,lazy}=a104.widgets;
    const before=a104.requests.length,lazyOk=await lazy.setText('Mặt hàng 099999'),lazyState=[lazy.value(),lazy.bindingValue()],lazyReads=a104.requests.length-before;
    const ok=await remote.setText('Mặt hàng 090001'),state=[remote.text(),remote.value(),remote.input.value],zero=await remote.setText('Mặt hàng 000002'),typed=remote.value();
    const missing=await remote.setText('Not found'),disabled=await remote.setText('Mặt hàng 000005'),preserved=remote.value();
    const comboOk=await range.setText('Mặt hàng 099999'),comboState=[range.value(),range.bindingValue()],customOk=await range.setText('Not found'),custom=[range.value(),range.bindingValue()];
    a104.fault='missingRevision';const bad=await range.setText('Mặt hàng 000004');a104.fault=undefined;
    a104.ignoreAbort=true;a104.fault='delay';const stale=remote.setText('Mặt hàng 099999');await new Promise(r=>setTimeout(r,30));remote.setValue(1);const staleResult=await stale;a104.fault=undefined;await new Promise(r=>setTimeout(r,450));
    return {lazyOk,lazyState,lazyReads,ok,state,zero,typed,missing,disabled,preserved,comboOk,comboState,customOk,custom,bad,staleResult,final:remote.value(),requests:a104.requests,changes:a104.changes,errors:a104.errors};
   });
   assert.deepEqual({...remote,requests:undefined,errors:undefined},{lazyOk:true,lazyState:['Mặt hàng 099999',null],lazyReads:0,ok:true,state:['Mặt hàng 090001',90001,'Mặt hàng 090001'],zero:true,typed:'1',missing:false,disabled:false,preserved:'1',comboOk:true,comboState:['Mặt hàng 099999',99999],customOk:true,custom:['Not found',null],bad:false,staleResult:false,final:1,requests:undefined,changes:[0],errors:undefined});
   assert.equal(remote.requests.length,8);assert(remote.requests.every(q=>q.offset===0&&q.take===20&&q.filter==='eq'&&q.ignoreCase===false));assert(remote.errors.some(e=>/requires revision/.test(e)));
   const guarded=await p.evaluate(async()=>{
    const {strict,remote}=a104.widgets;
    const duplicate=await strict.setText('Duplicate'),wrong=await strict.setText('Wrong'),disabled=await strict.setText('Disabled'),keep=strict.value();
    // Opening and filtering the real remote popup changes only its accepted query.
    await remote.search('Mặt hàng 0000');
    const before=remote.getPageState(),count=a104.requests.length;
    const chosen=await remote.setText('Mặt hàng 090001'),after=remote.getPageState();
    const extra=a104.requests.slice(count);remote.close();
    return {duplicate,wrong,disabled,keep,chosen,before,after,extra,closingValue:remote.value(),errors:a104.errors};
   });
   assert.deepEqual([guarded.duplicate,guarded.wrong,guarded.disabled,guarded.keep,guarded.chosen,guarded.closingValue],[false,false,false,3,true,90001]);
   assert.deepEqual(guarded.before,guarded.after);assert.equal(guarded.before.term,'Mặt hàng 0000');assert.deepEqual(guarded.extra,[{term:'Mặt hàng 090001',offset:0,take:20,filter:'eq',ignoreCase:false}]);assert(guarded.errors.some(e=>/nonmatching label/.test(e)));
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);await p.close();
  }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('bounded callback exact text resolves off-list typed identity and rejects ambiguous, disabled and stale results',async()=>{
 const {server,url}=await startServer();let browser;
 try{browser=await launch();
  for(const mobile of [false,true]){
   const p=await browser.newPage(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:900}});
   await p.goto(url+'/demo/choice-search.html');
   const result=await p.evaluate(async()=>{
    const x=await import('/dist/index.js');document.querySelector('main').replaceChildren();
    const host=()=>{const n=document.createElement('div');document.querySelector('main').append(n);return n};
    const requests=[],changes=[],errors=[];let release,started;
    const read=async term=>{requests.push(term);if(term==='Mặt hàng 090001'){const r=await fetch('/api/choices?'+new URLSearchParams({term,offset:'0',take:'20',filter:'eq',ignoreCase:'false'}));if(!r.ok)throw Error('HTTP failed');return (await r.json()).items}if(term==='Late'){started?.();await new Promise(r=>release=r);return [{value:9,label:'Late'}]}
      if(term==='Two')return [{value:0,label:'Twofold'},{value:'0',label:'Two'}];
      if(term==='Duplicate')return [{value:1,label:term},{value:2,label:term}];
      if(term==='Disabled')return [{value:3,label:term,disabled:true}];
      if(term==='Too many')return Array.from({length:10001},(_,i)=>({value:i,label:term}));
      return []};
    const d=x.createDropDownList(host(),{read,onChange:v=>changes.push(v),onError:e=>errors.push(e.message)});
    const c=x.createComboBox(host(),{read,valueMode:'field',autoBind:true,onChange:v=>changes.push(v)});
    const lazy=x.createComboBox(host(),{read,valueMode:'field',autoBind:false});
    await c.search('');c.close();
    const http=await d.setText('Mặt hàng 090001'),httpId=d.value();const good=await d.setText('Two'),id=d.value(),dupe=await d.setText('Duplicate'),bad=await d.setText('Disabled'),absent=await d.setText('Missing'),oversize=await d.setText('Too many');
    const exact=await c.setText('Two'),comboId=c.value(),custom=await c.setText('My label'),customValue=c.value();
    const before=requests.length,lazyOk=await lazy.setText('Two'),lazyRead=requests.length-before;
    const begun=new Promise(r=>started=r),late=d.setText('Late');await begun;d.setValue(null);release();const stale=await late;
    return {http,httpId,good,id,dupe,bad,absent,oversize,exact,comboId,custom,customValue,lazyOk,lazyRead,stale,final:d.value(),changes,errors}
   });
   assert.deepEqual({...result,errors:undefined},{http:true,httpId:90001,good:true,id:'0',dupe:false,bad:false,absent:false,oversize:false,exact:true,comboId:'0',custom:true,customValue:'My label',lazyOk:true,lazyRead:0,stale:false,final:null,changes:[],errors:undefined});
   assert(result.errors.some(x=>x.includes('max 10000')));await p.close();
  }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
