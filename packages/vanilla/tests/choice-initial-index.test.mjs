import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';
const launch=async()=>chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
const userInput=(p,id)=>p.locator('#'+id+' input.xv-input');
const run=async(mobile,fn)=>{const {server,url}=await startServer();let browser;try{
 browser=await launch();const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:850},isMobile:mobile,hasTouch:mobile});
 const requests=[],errors=[],external=[];page.on('request',r=>{const u=new URL(r.url());if(u.origin!==url)external.push(r.url());if(u.pathname.startsWith('/api/choice'))requests.push({path:u.pathname,query:Object.fromEntries(u.searchParams)})});page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url+'/demo/choice-binding.html?initial=1&wire=1');await page.waitForFunction(()=>window.initialDemo?.ready);assert.deepEqual(await page.evaluate(()=>initialDemo.ready),[true,true,true,true]);await fn(page,requests);assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 }finally{await browser?.close();await new Promise(resolve=>server.close(resolve))}};
const expectedStartup=()=>[
 {name:'eager',id:'0',index:1,total:5,source:'lookup'},
 {name:'empty',id:'0',index:1,total:5,source:'lookup'},
 {name:'page',id:90001,index:0,total:100000,source:'page'}
].sort((a,b)=>a.name.localeCompare(b.name));
async function startup(p,requests){
 const state=await p.evaluate(()=>({eager:initialDemo.eager.value(),lazy:initialDemo.lazy.value(),page:initialDemo.page.value(),empty:initialDemo.empty.value(),
  eagerId:initialDemo.eager.dataItem().value,lazyId:initialDemo.lazy.dataItem().value,pageId:initialDemo.page.dataItem().value,lazyIndex:initialDemo.lazy.select(),
  bind:initialDemo.bound.slice().sort((a,b)=>a.name.localeCompare(b.name)),changes:initialDemo.changes,sources:initialDemo.requests.slice().sort((a,b)=>a.name.localeCompare(b.name)),
  pageState:initialDemo.page.getPageState()}));
 assert.deepEqual([state.eager,state.lazy,state.page,state.empty],['Trà sen','Trà sen','Mặt hàng 090001','0']);assert.deepEqual([state.eagerId,state.lazyId,state.pageId,state.lazyIndex],['0','0',90001,1]);assert.deepEqual(state.bind,expectedStartup());assert.deepEqual(state.changes,[]);
 assert.deepEqual(state.sources,[{name:'eager',term:'',cascade:undefined},{name:'empty',term:'',cascade:undefined},{name:'lazy',term:'',cascade:undefined},{name:'page',offset:90000,take:40,term:''}]);assert.equal(state.pageState.settled,true);assert.equal(state.pageState.offset,90000);
 assert.equal(requests.length,4);assert.deepEqual(requests.filter(r=>r.path==='/api/choices').map(r=>[r.query.offset,r.query.take]),[['90000','40']]);assert.deepEqual(requests.filter(r=>r.path==='/api/choice-initial').map(r=>r.query.scope).sort(),['eager','empty','lazy']);assert(requests.every(r=>r.query.term===''));
 assert.equal(await userInput(p,'eager').inputValue(),'Trà sen');assert.equal(await userInput(p,'lazy').inputValue(),'Trà sen');
}
test('initial ComboBox index: one actual callback/page request, exact typed group order and silent first binding on desktop and touch',{timeout:120000},async()=>{
 await mkdir('artifacts',{recursive:true});
 for(const mobile of [false,true])await run(mobile,async(p,requests)=>{
  await startup(p,requests);
  if(mobile)await p.screenshot({path:'artifacts/a146-index-touch.png'});else await p.screenshot({path:'artifacts/a146-index-desktop.png'});
  const box=p.locator('#eager');
  if(mobile)await userInput(p,'eager').tap();else await box.getByRole('button',{name:'Mở danh sách',exact:true}).click();
  const num=box.getByRole('option',{name:'Trà sen',exact:true}).filter({hasText:/^Trà sen · số 0$/}),str=box.getByRole('option',{name:'Trà sen',exact:true}).filter({hasText:/^Trà sen · chuỗi "0"$/});
  await str.waitFor();assert.equal(await str.getAttribute('aria-selected'),'true');assert.equal(await num.getAttribute('aria-selected'),'false');
  if(mobile)await num.tap();else await num.click();
  assert.equal(await p.evaluate(()=>initialDemo.eager.dataItem().value),0);assert.equal(await p.evaluate(()=>initialDemo.eager.value()),'Trà sen');
  // Same label, different typed record: change's canonical binding is the chosen ID, not a first-name guess.
  assert.equal(requests.filter(r=>r.query.scope==='eager').length,2);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  const drop=p.locator('#empty');if(mobile)await userInput(p,'empty').tap();else await drop.getByRole('button',{name:'Mở danh sách',exact:true}).click();
  await drop.getByRole('option',{name:'Chọn món…',exact:true}).waitFor();
  assert.equal(await drop.getByRole('option',{name:'Trà sen',exact:true}).filter({hasText:/^Trà sen · chuỗi "0"$/}).getAttribute('aria-selected'),'true');
  if(mobile)await drop.getByRole('option',{name:'Chọn món…',exact:true}).tap();else await drop.getByRole('option',{name:'Chọn món…',exact:true}).click();
  assert.equal(await p.evaluate(()=>initialDemo.empty.value()),null);
 });
});
test('initial index cancellation, ignored abort, source/cascade changes and real errors never select stale or invalid data',{timeout:120000},async()=>run(false,async(p,requests)=>{
 await startup(p,requests);
 const result=await p.evaluate(async()=>{
  const x=await import('/dist/index.js'),host=()=>{const n=document.createElement('div');document.body.append(n);return n},wait=ms=>new Promise(r=>setTimeout(r,ms));
  const responses=[],aborts=[],errors=[],bind=[],changes=[];
  const read=(scope,{ignore=false,delay=180,fault}={})=>async(term,signal,cascade)=>{
   signal.addEventListener('abort',()=>aborts.push(scope),{once:true});
   const q=new URLSearchParams({scope,term,delay:String(delay),parent:JSON.stringify(cascade?.value??null),...(fault?{fault}:{})});
   const res=await fetch('/api/choice-initial?'+q,ignore?{}:{signal});if(!res.ok)throw Error('HTTP '+res.status);const raw=await res.json();responses.push(scope);return raw
  };
  const make=(scope,opts={})=>x.createComboBox(host(),{index:1,valuePrimitive:false,read:read(scope,{ignore:true}),onDataBound:function(){bind.push([scope,this.dataItem()?.value??null,this.value()])},onError:e=>errors.push([scope,String(e)]),onChange:v=>changes.push([scope,v]),change:e=>changes.push([scope,e.value]),...opts});
  let blockedR;const started=new Promise(r=>blockedR=r);
  const canceled=make('manual',{read:async(...args)=>{blockedR();return read('manual',{ignore:true})(...args)}});
  await started;canceled.setValue('Tự nhập');const canceledResult=await canceled.whenInitialSelection();
  if(canceledResult)throw Error('manual initial should cancel')
  const eager=make('eager-cancel',{autoBind:true});await Promise.resolve();eager.setValue('Giữ bản nháp');const eagerResult=await eager.whenInitialSelection();
  const source=make('source');await Promise.resolve();source.setDataSource([{value:88,label:'Mới'}]);source.setValue('Mới');const sourceResult=await source.whenInitialSelection();
  const disabled=make('disabled');await Promise.resolve();disabled.enable(false);const disabledResult=await disabled.whenInitialSelection();disabled.enable(true);
  const readonly=make('readonly');await Promise.resolve();readonly.setReadonly(true);const readonlyResult=await readonly.whenInitialSelection();readonly.setReadonly(false);
  const dead=make('dead');await Promise.resolve();dead.destroy();const deadResult=await dead.whenInitialSelection();
  const parent=x.createDropDownList(host(),{items:[{value:0,label:'Số'},{value:'0',label:'Chuỗi'}],value:0});
  const child=make('cascade',{cascadeFrom:parent,cascadeFromField:'parent'});await Promise.resolve();parent.setValue('0');const cascadeResult=await child.whenInitialSelection();
  const goodCascade=make('cascade-good',{cascadeFrom:parent,cascadeFromField:'parent',autoBind:true});const goodCascadeResult=await goodCascade.whenInitialSelection();
  await wait(350);
  const statuses=[canceledResult,eagerResult,sourceResult,disabledResult,readonlyResult,deadResult,cascadeResult,goodCascadeResult],states=[canceled,eager,source,disabled,readonly,child,goodCascade].map(w=>({value:w.value(),id:w.dataItem()?.value??null}));
  const invalid=await Promise.all([
   ['out-of-range',{index:88,autoBind:true}],
   ['disabled-item',{index:2}],
   ['duplicate',{read:read('duplicate',{delay:0,fault:'duplicate'})}],
   ['malformed',{read:read('malformed',{delay:0,fault:'malformed'}),autoBind:true}],
   ['oversize',{read:read('oversize',{delay:0,fault:'over'})}],
   ['http-error',{read:read('http-error',{delay:0,fault:'error'}),autoBind:true}]
  ].map(async([scope,opts])=>{const w=make(scope,opts);const ok=await w.whenInitialSelection();return [scope,ok,w.value(),w.dataItem()??null]}));
  const explicit=make('explicit',{value:'Giá trị đã có',autoBind:false}),negative=make('negative',{index:-1,autoBind:false}),defaultIndex=make('default',{index:undefined,autoBind:false}),zero=make('zero',{index:0,minLength:3,autoBind:true});const zeroResult=await zero.whenInitialSelection();let invalidConfig=false;const bad=host();try{x.createComboBox(bad,{index:1.5,items:[{value:1,label:'x'}]})}catch{invalidConfig=bad.children.length===0}
  return {statuses,states,aborts,responses,bind,changes,errors,invalid,explicit:[await explicit.whenInitialSelection(),explicit.value(),explicit.dataItem()??null],negative:[await negative.whenInitialSelection(),negative.value()],defaultIndex:[await defaultIndex.whenInitialSelection(),defaultIndex.value()],zero:[zeroResult,zero.dataItem()?.value,zero.select()],invalidConfig}
 });
 assert.deepEqual(result.statuses,[false,false,false,false,false,false,false,true]);
 assert.deepEqual(result.states,[{value:'Tự nhập',id:null},{value:'Giữ bản nháp',id:null},{value:'Mới',id:88},{value:'',id:null},{value:'',id:null},{value:'',id:null},{value:'Nhóm chuỗi 1',id:'101'}]);
 for(const scope of ['manual','source','disabled','readonly','dead','cascade'])assert(result.aborts.includes(scope),scope);
 assert(result.responses.includes('manual'),'ignored abort actually returned late');assert(result.responses.includes('eager-cancel'));
 assert.deepEqual(result.bind.filter(a=>a[0]==='eager-cancel'),[['eager-cancel',null,'Giữ bản nháp']]);
 assert.deepEqual(result.bind.filter(a=>a[0]==='cascade-good'),[['cascade-good','101','Nhóm chuỗi 1']]);
 assert.deepEqual(result.changes,[]);for(const [scope,ok,value,item] of result.invalid){assert.equal(ok,false,scope);assert.equal(value,'',scope);assert.equal(item,null,scope)}
 assert.deepEqual(result.errors.map(a=>a[0]).sort(),['duplicate','http-error','malformed','oversize']);
 assert.deepEqual(result.explicit,[false,'Giá trị đã có',null]);assert.deepEqual(result.negative,[false,'']);assert.deepEqual(result.defaultIndex,[false,'']);assert.deepEqual(result.zero,[true,0,0]);assert(result.invalidConfig);
 assert.equal(requests.filter(r=>['explicit','negative','default'].includes(r.query.scope)).length,0);assert.deepEqual(requests.filter(r=>r.query.scope==='zero').map(r=>r.query.term),['']);
 assert.deepEqual(requests.filter(r=>r.query.scope==='cascade').map(r=>r.query.parent),['0']);assert.deepEqual(requests.filter(r=>r.query.scope==='cascade-good').map(r=>r.query.parent),['"0"']);
}));
test('initial local/eager page order, explicit out-of-range page does not fall back, and callback timeout ends safely',{timeout:90000},async()=>run(false,async(p,requests)=>{
 await startup(p,requests);
 const result=await p.evaluate(async()=>{
  const x=await import('/dist/index.js'),host=()=>{const n=document.createElement('div');document.body.append(n);return n},bind=[],errors=[];
  const local=x.createComboBox(host(),{index:1,autoBind:true,items:[{value:0,label:'Same'},{value:'0',label:'Same'}],onDataBound:function(){bind.push(['local',this.dataItem()?.value??null,this.select()])}});
  const page=x.createComboBox(host(),{index:100040,autoBind:true,paged:{pageSize:40,read:async(q,signal)=>{const r=await fetch('/api/choices?'+new URLSearchParams({offset:q.offset,take:q.take,term:q.term,filter:q.filter,scope:'outpage'}),{signal});return r.json()}},onDataBound:function(){bind.push(['page',this.dataItem()?.value??null,this.select()])}});
  const badPage=await page.whenInitialSelection();const before={value:page.value(),item:page.dataItem()??null,state:page.getPageState()};page.open();await new Promise((r,reject)=>{const timer=setTimeout(()=>{clearInterval(t);reject(Error('Page did not settle'))},5000),t=setInterval(()=>{if(page.getPageState().settled){clearInterval(t);clearTimeout(timer);r()}},20)});
  const timed=x.createComboBox(host(),{index:1,autoBind:true,read:async(_term,signal)=>{signal.addEventListener('abort',()=>errors.push('aborted'),{once:true});return new Promise(()=>{})},onError:e=>errors.push(String(e)),onDataBound:()=>bind.push(['unexpected'])});
  const timedResult=await timed.whenInitialSelection();return {localResult:await local.whenInitialSelection(),local:local.dataItem(),badPage,before,after:{item:page.dataItem()??null,value:page.value(),state:page.getPageState()},timedResult,timedValue:timed.value(),timedItem:timed.dataItem()??null,errors,bind}
 });
 assert.equal(result.localResult,true);assert.equal(result.local.value,'0');assert.equal(result.badPage,false);assert.equal(result.before.item,null);assert.equal(result.before.state.settled,false);assert.equal(result.before.state.offset,0);assert.equal(result.after.state.settled,true);assert.equal(result.after.state.offset,0);assert.equal(result.after.item,null);assert.equal(result.after.value,'');
 assert.deepEqual(result.bind,[['local','0',1],['page',null,-1]]);assert.equal(result.timedResult,false);assert.equal(result.timedValue,'');assert.equal(result.timedItem,null);assert.deepEqual(result.errors,[ 'aborted','Error: Initial choice index timed out' ]);
 assert.deepEqual(requests.filter(r=>r.query.scope==='outpage').map(r=>[r.query.offset,r.query.take]),[['100040','40'],['0','40']]);
}));

test('eager logical-range index reuses first range, far index verifies before viewport binding and exposes no duplicate initial read',{timeout:60000},async()=>run(false,async(p,requests)=>{
 await startup(p,requests);
 const result=await p.evaluate(async()=>{
  const x=await import('/dist/index.js'),host=()=>{const n=document.createElement('div');document.body.append(n);return n},calls=[],bind=[];
  const create=(scope,index)=>x.createComboBox(host(),{index,autoBind:true,paged:{pageSize:40,scroll:{itemHeight:40,maxHeight:220},read:async(q,signal)=>{calls.push([scope,q.offset,q.take]);const r=await fetch('/api/choices?'+new URLSearchParams({scope,offset:q.offset,take:q.take,term:q.term,filter:q.filter}),{signal});return r.json()}},onDataBound:function(){bind.push([scope,this.dataItem()?.value??null])}});
  const near=create('virtual-near',1),far=create('virtual-far',90000),ok=await Promise.all([near.whenInitialSelection(),far.whenInitialSelection()]);
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>{clearInterval(t);reject(Error('Range not settled'))},5000),t=setInterval(()=>{if(near.getRangeState().settled&&far.getRangeState().settled){clearInterval(t);clearTimeout(timer);resolve()}},20)});
  return {ok,states:[near.dataItem(),far.dataItem()],calls,bind};
 });
 assert.deepEqual(result.ok,[true,true]);assert.deepEqual(result.states.map(r=>r.value),['1',90001]);
 assert.deepEqual(result.calls.filter(r=>r[0]==='virtual-near'),[['virtual-near',0,40]]);
 assert.deepEqual(result.calls.filter(r=>r[0]==='virtual-far'),[['virtual-far',90000,40],['virtual-far',0,40]]);
 assert.deepEqual(result.bind.filter(r=>r[0]==='virtual-near'),[['virtual-near','1']]);assert.deepEqual(result.bind.filter(r=>r[0]==='virtual-far'),[['virtual-far',90001]]);
 assert.deepEqual(requests.filter(r=>r.query.scope==='virtual-near').map(r=>r.query.offset),['0']);
 assert.deepEqual(requests.filter(r=>r.query.scope==='virtual-far').map(r=>r.query.offset),['90000','0']);
}));
