import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';

test('reactive verified native footerTemplate for all choices, HTTP totals and bounded ranges',{timeout:180000},async()=>{
 const {server,url}=await startServer();let browser;try{
 browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
 for(const mobile of [false,true]){
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:850},isMobile:mobile,hasTouch:mobile});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/choices.html');
 const result=await p.evaluate(async mobile=>{
 const x=await import('/dist/index.js'),host=()=>{const h=document.createElement('div');document.querySelector('main').append(h);return h},results=[],bad=[];
 const wait=async(pred)=>{for(let i=0;i<300&&!pred();i++)await new Promise(r=>setTimeout(r,20));if(!pred())throw Error('footer wait timed out')};
 const factories=[x.createDropDownList,x.createMultiSelect,x.createComboBox,x.createAutoComplete];
 for(const [index,create] of factories.entries()){
 let log=[];function footer(ctx){const {instance,source,term,status,total,loaded}=ctx;if(instance!==this||!Object.isFrozen(ctx)||status!=='ready'&&(total!==null||loaded!==0))bad.push('context');log.push({source,term,status,total,loaded,bound:!!instance.getDataSource()});const n=document.createElement('span');n.textContent=`${status} · ${total===null?'?':total} · ${loaded} · ${term}`;return n}
 const ds=new x.DataSource({data:[{id:1,label:'One'},{id:2,label:'Two'}]});const local=create(host(),{dataSource:ds,dataValueField:'id',autoBind:true,footerTemplate:footer});const eager=log.splice(0);await ds.pushCreate({id:3,label:'Three'});const changed=log.splice(0);await local.search('One');const localFound=log.splice(0);await local.search('nothing');const localEmpty=log.splice(0);const localText=local.element.querySelector('.xv-choice-footer').textContent;local.destroy();ds.dispose();
 const h=host(),lazy=create(h,{items:[{value:8,label:'Eight'}],minLength:2,footerTemplate:function(c){footer.call(this,c);return '<script>bad()</script>'}});const unbound=log.splice(0);lazy.open();const gated=log.splice(0);await lazy.search('Ei');const lazyFound=log.splice(0),safeText=h.querySelector('.xv-choice-footer').textContent,safeDOM=!!h.querySelector('.xv-choice-footer script');lazy.destroy();
 const virtual=create(host(),{items:Array.from({length:80},(_,i)=>({value:i,label:'V '+i})),virtual:{itemHeight:40,maxHeight:160},footerTemplate:footer});virtual.open();const virtualBound=log.splice(0);const vl=virtual.element.querySelector('.xv-options');vl.scrollTop=1200;vl.dispatchEvent(new Event('scroll'));const virtualPaint=log.splice(0);virtual.destroy();
 // Actual independent HTTP DataSource query: 11 matching records, page size three.
 const remoteDS=new x.DataSource({transport:{read:{url:'/api/choice-adapter',method:'POST'}},pageSize:3});const original=remoteDS.snapshot;
 const page=create(host(),{dataSource:remoteDS,dataValueField:'id',dataTextField:'label',dataSourcePaging:{pageSize:3},minLength:1,footerTemplate:footer});await page.search('09999');const pageOne=log.splice(0);await page.goToPage(4);const pageFour=log.splice(0),sameSource=JSON.stringify(original)===JSON.stringify(remoteDS.snapshot);page.destroy();remoteDS.dispose();
 // Real 100k provider, one revision and bounded cache. Total must never be loaded-count.
 const range=create(host(),{footerTemplate:footer,paged:{pageSize:20,scroll:{itemHeight:40,maxHeight:160,overscan:3,maxPages:4},read:async(q,signal)=>{const params=new URLSearchParams({term:q.term,offset:q.offset,take:q.take,filter:q.filter,ignoreCase:q.ignoreCase});const r=await fetch('/api/choices?'+params,{signal});if(!r.ok)throw Error('HTTP '+r.status);return r.json()}}});
 range.open();await wait(()=>range.getRangeState().settled);const rangeNear=log.splice(0);range.scrollToIndex(90000);await wait(()=>range.getRangeState().settled&&range.getRangeState().first>89000);const rangeFar=log.splice(0);range.scrollToIndex(90001);await new Promise(r=>setTimeout(r,30));const rangePaint=log.splice(0);range.close();const rangeClosed=log.splice(0);range.destroy();
 let slowResolve;const lookup=create(host(),{minLength:2,footerTemplate:footer,onError:()=>{},read:term=>term==='slow'?new Promise(r=>slowResolve=r):term==='error'?Promise.reject(Error('failure')):Promise.resolve(term==='empty'?[]:[{value:2,label:term}])});
 const slow=lookup.search('slow');await wait(()=>!!slowResolve);await lookup.search('fast');slowResolve([{value:4,label:'Old'}]);await slow;const stale=log.splice(0);await lookup.search('error');const failed=log.splice(0);await lookup.search('empty');const empty=log.splice(0);await lookup.search('x');const gatedAgain=log.splice(0);
 lookup.setDataSource([{value:9,label:'Replacement'}]);const replaced=log.splice(0);await lookup.search('Rep');const replacementFound=log.splice(0);lookup.destroy();
 results.push({eager,changed,localFound,localEmpty,localText,unbound,gated,lazyFound,safeText,safeDOM,virtualBound,virtualPaint,pageOne,pageFour,sameSource,rangeNear,rangeFar,rangePaint,rangeClosed,stale,failed,empty,gatedAgain,replaced,replacementFound});
 // Visible real widget for actual click/tap and input debounce outside the evaluate.
 const ui=host();ui.id='footer-ui-'+index;const events=[];const widget=create(ui,{items:[{value:11,label:'Visible'},{value:12,label:'Different'}],adaptiveMode:mobile?'auto':'none',debounceMs:350,footerTemplate(c){events.push([c.status,c.term,c.total,c.loaded]);return c.status+':'+c.term+':'+c.total}});(window.footerUI??=[]).push({widget,events});
 }
 // Reentrant template must not overwrite a more recent accepted footer.
 const h=host(),reentrant=x.createDropDownList(h,{items:[{value:1,label:'Old'}],footerTemplate:function(c){if(c.status==='ready'&&this.getItems()[0]?.value===1){this.setItems([{value:2,label:'New'}]);return 'stale outer'}return c.status==='ready'?this.getItems()[0]?.label:'pending'}});reentrant.open();const reentrantText=h.querySelector('.xv-choice-footer').textContent;reentrant.destroy();
 const staticHost=host(),node=document.createElement('strong');node.textContent='Original';const staticWidget=x.createDropDownList(staticHost,{items:[{value:1,label:'One'}],footerTemplate:node});node.textContent='Mutated';staticWidget.open();const staticText=staticHost.querySelector('.xv-choice-footer').textContent;staticWidget.destroy();
 const canceled=[];let finishClosed,finishDestroyed,finishSeparator;
 const remember=function(c){canceled.push([c.status,c.total]);return c.status};
 const closed=x.createComboBox(host(),{minLength:1,footerTemplate:remember,read:()=>new Promise(r=>finishClosed=r)});const closeRead=closed.search('Pending');await wait(()=>!!finishClosed);closed.close();finishClosed([{value:1,label:'Late'}]);await closeRead;const closedLog=canceled.splice(0);closed.destroy();
 const destroyed=x.createMultiSelect(host(),{minLength:1,footerTemplate:remember,read:()=>new Promise(r=>finishDestroyed=r)});const destroyRead=destroyed.search('Pending');await wait(()=>!!finishDestroyed);destroyed.destroy();finishDestroyed([{value:1,label:'Late'}]);await destroyRead;const destroyedLog=canceled.splice(0);
 const separator=x.createAutoComplete(host(),{separator:',',autoBind:true,footerTemplate:remember,read:()=>new Promise(r=>finishSeparator=r)});await wait(()=>!!finishSeparator);separator.setValue('Custom');finishSeparator([{value:1,label:'Late'}]);await new Promise(r=>setTimeout(r,20));const separatorLog=canceled.splice(0);separator.destroy();
 let legacyCalls=0;const legacy=x.createDropDownList(host(),{items:[{value:1,label:'One'}],footerTemplate:()=>{legacyCalls++;return 'legacy'}});legacy.open();const legacyText=legacy.element.querySelector('.xv-choice-footer').textContent;legacy.destroy();
 return {results,bad,reentrantText,staticText,closedLog,destroyedLog,separatorLog,legacyCalls,legacyText};
 },mobile);
 assert.deepEqual(result.bad,[]);assert.equal(result.reentrantText,'New');assert.equal(result.staticText,'Original');assert.deepEqual(result.closedLog,[['unbound',null],['loading',null],['unbound',null]]);assert.deepEqual(result.destroyedLog,[['unbound',null],['loading',null]]);assert.deepEqual(result.separatorLog,[['unbound',null],['loading',null],['unbound',null]]);assert.equal(result.legacyText,'legacy');assert.equal(result.legacyCalls,2);
 const ready=events=>events.filter(e=>e.status==='ready'),last=events=>events.at(-1);
 for(const r of result.results){
  assert.deepEqual(r.eager.map(e=>[e.status,e.total,e.bound]),[['unbound',null,true],['ready',2,true]]);
  assert.equal(last(r.changed).total,3);assert.equal(last(r.localFound).total,1);assert.equal(last(r.localEmpty).total,0);assert.equal(r.localText,'ready · 0 · 0 · nothing');
  assert.equal(last(r.unbound).total,null);assert.equal(last(r.gated).status,'gated');assert.equal(last(r.gated).total,null);assert.equal(last(r.lazyFound).total,1);assert.equal(r.safeText,'<script>bad()</script>');assert.equal(r.safeDOM,false);
  assert.equal(last(r.virtualBound).total,80);assert.deepEqual(r.virtualPaint,[]);
  assert.deepEqual([last(r.pageOne).source,last(r.pageOne).total,last(r.pageOne).loaded],['page',11,3]);assert.deepEqual([last(r.pageFour).total,last(r.pageFour).loaded],[11,2]);assert(r.sameSource);
  assert(ready(r.rangeNear).length>0&&ready(r.rangeNear).every(e=>e.total===100000&&e.loaded<=80));assert(ready(r.rangeFar).length>0&&ready(r.rangeFar).every(e=>e.total===100000&&e.loaded<=80));assert.deepEqual(r.rangePaint,[]);assert.equal(last(r.rangeClosed).status,'unbound');assert.equal(last(r.rangeClosed).total,null);
  assert.deepEqual(ready(r.stale).map(e=>e.term),['fast']);assert.equal(last(r.failed).status,'error');assert.equal(last(r.failed).total,null);assert.equal(last(r.empty).total,0);assert.equal(last(r.gatedAgain).status,'gated');assert.equal(last(r.replaced).source,'local');assert.equal(last(r.replaced).total,null);assert.equal(last(r.replacementFound).total,1);
 }
 for(let i=0;i<4;i++){
  const h=p.locator('#footer-ui-'+i),button=h.getByRole('button',{name:'Mở danh sách'});await (mobile?button.tap():button.click());await p.waitForFunction(i=>footerUI[i].events.at(-1)?.[0]==='ready',i);
  const input=h.locator('input[role=combobox]');await input.fill('Visible');const pending=await p.evaluate(i=>footerUI[i].events.at(-1),i);assert.deepEqual(pending,['loading','Visible',null,0]);await p.waitForFunction(i=>footerUI[i].events.at(-1)?.join(':')==='ready:Visible:1:1',i);
  await h.locator('.xv-choice-footer').waitFor({state:'visible'});assert.equal(await h.locator('.xv-choice-footer').textContent(),'ready:Visible:1');const rect=await h.locator('.xv-choice-footer').boundingBox();assert(rect.x>=0&&rect.x+rect.width<=p.viewportSize().width+1);await p.evaluate(i=>footerUI[i].widget.close(),i);
 }
 assert.deepEqual(errors,[]);await p.close();
 }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
