import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';

test('committed choice change events are detached, precise and user-caused on desktop and touch',{timeout:180000},async()=>{
 const {server,url}=await startServer();let browser;
 try{
  browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
  for(const mobile of [false,true]){
   const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:850},isMobile:mobile,hasTouch:mobile});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/choices.html');
   await p.evaluate(async()=>{
    const x=await import('/dist/index.js');document.querySelector('main').replaceChildren();window.caseChange={log:[],canonical:[],bad:[],widgets:{},veto:false,desel:false};
    const host=name=>{const h=document.createElement('section');h.id=name;h.style.cssText='margin:12px;max-width:420px';document.querySelector('main').append(h);return h};
    const items=[{value:1,label:'Alpha'},{value:2,label:'Beta'},{value:3,label:'Gamma',disabled:true}];
    const track=name=>function(value,event){
     const {sender,previous,value:next,source}=event;
     if(sender!==this||!Object.isFrozen(event)||JSON.stringify(value)!==JSON.stringify(next)||JSON.stringify(this.value())!==JSON.stringify(next))caseChange.bad.push(name);
     if(Array.isArray(next)&&(!Object.isFrozen(next)||!Object.isFrozen(previous)||value===next))caseChange.bad.push('array');
     caseChange.log.push({name,previous,next,source});
     if(Array.isArray(value))value.push(999);
    };
    const create=(name,factory,extra={})=>caseChange.widgets[name]=factory(host(name),{items,clearButton:true,debounceMs:10,onChange:track(name),onSelecting:e=>{if(caseChange.veto)e.preventDefault()},...(factory===x.createDropDownList||factory===x.createComboBox?{change:function(event){if(event.sender!==this||this.value()!==event.value||!Object.isFrozen(event))caseChange.bad.push('canonical:'+name);caseChange.canonical.push({name,previous:event.previous,next:event.value,source:event.source})}}:{}),...extra});
    create('multi',x.createMultiSelect,{selectAll:true,checkboxes:true,onDeselect:()=>!caseChange.desel,maxSelectedItems:2});
    create('auto',x.createAutoComplete,{suggest:true,highlightFirst:true});
    create('dropdown',x.createDropDownList,{optionLabel:'None'});
    create('combo',x.createComboBox,{suggest:true});
    const read=async(q,signal)=>{const params=new URLSearchParams({term:q.term,offset:q.offset,take:q.take,filter:q.filter,ignoreCase:q.ignoreCase});const res=await fetch('/api/choices?'+params,{signal});if(!res.ok)throw Error('HTTP '+res.status);return res.json()};
    for(const [name,factory] of [['rangeMulti',x.createMultiSelect],['rangeAuto',x.createAutoComplete],['rangeDrop',x.createDropDownList],['rangeCombo',x.createComboBox]])create(name,factory,{items:[],paged:{pageSize:20,scroll:{itemHeight:40,maxHeight:160,overscan:3,maxPages:4},read},onChange:track(name)});
    window.addEventListener('error',e=>caseChange.bad.push(e.message));
   });
   const tap=async loc=>mobile?loc.tap():loc.click();
   const inp=name=>p.locator('#'+name+' input.xv-input');
   const role=(name,label)=>p.locator('#'+name).getByRole('option',{name:label,exact:true});
   const trigger=name=>p.locator('#'+name+' .xv-control>button[aria-label="Mở danh sách"]');
   const pull=async()=>{const {legacy,canonical}=await p.evaluate(()=>({legacy:caseChange.log.splice(0),canonical:caseChange.canonical.splice(0)}));assert.deepEqual(canonical,legacy.filter(e=>['dropdown','combo','rangeDrop','rangeCombo'].includes(e.name)&&e.source!=='programmatic'));return legacy};
   const e=(name,previous,next,source)=>({name,previous,next,source});
   await tap(trigger('multi'));await role('multi','Alpha').waitFor();await tap(role('multi','Alpha'));
   assert.deepEqual(await pull(),[e('multi',[],[1],'selection')]);
   await p.evaluate(()=>caseChange.veto=true);await tap(role('multi','Beta'));assert.deepEqual(await pull(),[]);
   await p.evaluate(()=>caseChange.veto=false);await tap(role('multi','Beta'));assert.deepEqual(await pull(),[e('multi',[1],[1,2],'selection')]);
   await p.evaluate(()=>caseChange.desel=true);await tap(role('multi','Alpha'));assert.deepEqual(await pull(),[]);
   await p.evaluate(()=>caseChange.desel=false);await tap(role('multi','Alpha'));assert.deepEqual(await pull(),[e('multi',[1,2],[2],'deselection')]);
   await tap(p.locator('#multi .xv-choice-bulk button'));assert.deepEqual(await pull(),[e('multi',[2],[2,1],'bulk')]);
   await tap(p.locator('#multi .xv-choice-bulk button'));assert.deepEqual(await pull(),[e('multi',[2,1],[],'bulk')]);
   await p.evaluate(()=>{const w=caseChange.widgets.multi;w.close();w.setValue([1]);w.setValue([1],true);w.setValue([2],true)});
   assert.deepEqual(await pull(),[e('multi',[1],[2],'programmatic')]);
   await tap(p.locator('#multi .xv-chip button'));assert.deepEqual(await pull(),[e('multi',[2],[],'deselection')]);
   await p.evaluate(()=>{const w=caseChange.widgets.multi;w.setValue([1,2]);w.enable(false);w.clear();w.enable();w.setReadonly();w.clear();w.setReadonly(false)});
   assert.deepEqual(await pull(),[]);await tap(p.locator('#multi .xv-choice-clear'));assert.deepEqual(await pull(),[e('multi',[1,2],[],'clear')]);

   await inp('auto').focus();await inp('auto').fill('Al');await role('auto','Alpha').waitFor();assert.deepEqual(await pull(),[]);
   await tap(role('auto','Alpha'));assert.deepEqual(await pull(),[e('auto','','Alpha','selection')]);
   await inp('auto').fill('Beta');await role('auto','Beta').waitFor();await inp('auto').press('Escape');assert.deepEqual(await pull(),[]);assert.equal(await inp('auto').inputValue(),'Alpha');
   await inp('auto').fill('Free text');await inp('auto').press('Enter');assert.deepEqual(await pull(),[e('auto','Alpha','Free text','input')]);
   await p.evaluate(()=>{const w=caseChange.widgets.auto;w.close();w.input.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));w.input.value='Đ';w.input.dispatchEvent(new Event('input',{bubbles:true}));w.input.dispatchEvent(new Event('change',{bubbles:true}));});
   assert.deepEqual(await pull(),[]);await p.evaluate(()=>caseChange.widgets.auto.input.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true})));await inp('auto').press('Enter');assert.deepEqual(await pull(),[e('auto','Free text','Đ','input')]);
   await tap(p.locator('#auto .xv-choice-clear'));assert.deepEqual(await pull(),[e('auto','Đ','','clear')]);
   await p.evaluate(()=>{const w=caseChange.widgets.auto;w.close();w.setValue('manual');w.setValue('manual',true);w.setValue('next',true)});
   assert.deepEqual(await pull(),[e('auto','manual','next','programmatic')]);

   for(const [name,initial,value] of [['dropdown',null,1],['combo','','Alpha']]){
    await tap(trigger(name));await role(name,'Alpha').waitFor();await tap(role(name,'Alpha'));assert.deepEqual(await pull(),[e(name,initial,value,'selection')]);
    await p.evaluate(name=>caseChange.widgets[name].close(),name);
    await tap(p.locator('#'+name+' .xv-choice-clear'));assert.deepEqual(await pull(),[e(name,value,initial,'clear')]);
   }
   for(const name of ['rangeMulti','rangeAuto','rangeDrop','rangeCombo']){
    await tap(trigger(name));await p.waitForFunction(name=>caseChange.widgets[name].getRangeState()?.settled,name);
    await p.evaluate(name=>caseChange.widgets[name].scrollToIndex(90000),name);
    await p.waitForFunction(name=>{const state=caseChange.widgets[name].getRangeState();return state?.settled&&state.first>89000},name);
    assert.deepEqual(await pull(),[]);
    const active=await p.evaluate(name=>{const w=caseChange.widgets[name],bounds=w.element.querySelector('.xv-options').getBoundingClientRect();const item=w.dataItem(w.items().find(el=>{const r=el.getBoundingClientRect();return el.getAttribute('aria-disabled')==='false'&&r.top>=bounds.top+4&&r.bottom<=bounds.bottom-4}));return item},name);
    const row=role(name,active.label);
    assert(active);await tap(row);
    const prev=name==='rangeMulti'?[]:name==='rangeDrop'?null:'',next=name==='rangeMulti'?[active.value]:name==='rangeDrop'?active.value:active.label;
    assert.deepEqual(await pull(),[e(name,prev,next,'selection')]);
    await p.evaluate(name=>caseChange.widgets[name].close(),name);
   }
   const extra=await p.evaluate(async()=>{
    const x=await import('/dist/index.js'),host=()=>document.querySelector('main').appendChild(document.createElement('section')),out=[];
    const reentrant=x.createMultiSelect(host(),{items:[{value:1,label:'One'},{value:2,label:'Two'}],onChange:function(v,event){
      out.push([event.previous,event.value,this===event.sender,event.source]);
      if(v[0]===1){this.setValue([2],true);v.push(999);out.push([event.previous,event.value,this.value()])}
    }});
    reentrant.setValue([1],true);const reentrantValue=reentrant.value();reentrant.destroy();
    const local=x.createMultiSelect(host(),{items:Array.from({length:80},(_,i)=>({value:i,label:'V'+i})),virtual:{itemHeight:40,maxHeight:160},value:[1],onChange:(v,event)=>out.push([event.previous,event.value,event.source])});
    local.open();local.select(0,true);local.close();local.deselect(1);const localValue=local.value();local.destroy();
    let finishSlow;const late=[];const lookup=x.createAutoComplete(host(),{minLength:1,read:term=>term==='slow'?new Promise(r=>finishSlow=r):Promise.resolve([{value:1,label:'Fast'}]),onChange:(_,event)=>late.push(event.source)});
    const pending=lookup.search('slow');await lookup.search('fast');finishSlow([{value:2,label:'Stale'}]);await pending;lookup.close();lookup.destroy();
    const offpage=x.createMultiSelect(host(),{value:[90000],paged:{pageSize:20,read:async q=>({total:100000,items:Array.from({length:q.take},(_,i)=>({value:q.offset+i,label:'P'+(q.offset+i)}))})},onChange:(v,event)=>out.push([event.previous,event.value,event.source])});
    offpage.open();await offpage.search('');offpage.select(0,true);offpage.deselect(90000);const offpageValue=offpage.value();offpage.destroy();
    return {out,reentrantValue,localValue,late,offpageValue};
   });
   assert.deepEqual(extra,{out:[ [[],[1],true,'programmatic'],[[1],[2],true,'programmatic'],[[],[1],[2]],[[1],[1,0],'programmatic'],[[1,0],[0],'deselection'],[[90000],[90000,0],'programmatic'],[[90000,0],[0],'deselection']],reentrantValue:[2],localValue:[0],late:[],offpageValue:[0]});
   assert.deepEqual(await p.evaluate(()=>caseChange.bad),[]);assert.deepEqual(errors,[]);await p.close();
  }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
