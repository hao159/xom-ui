import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';

test('native dataBound lifecycle on all four widgets, local, HTTP, paging and revision ranges',{timeout:180000},async()=>{
 const {server,url}=await startServer();let browser;try{
 browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
 for(const mobile of [false,true]){
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:850},isMobile:mobile,hasTouch:mobile});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/choice-adapter.html');
 const output=await p.evaluate(async()=>{
 const x=await import('/dist/index.js'),host=()=>{const h=document.createElement('div');document.querySelector('main').append(h);return h},results=[];
 const wait=async(predicate)=>{for(let i=0;i<200&&!predicate();i++)await new Promise(r=>setTimeout(r,20));if(!predicate())throw Error('binding wait timeout')};
 for(const create of [x.createDropDownList,x.createMultiSelect,x.createComboBox,x.createAutoComplete]){
 let log=[],bad=0;
 const onDataBound=function(items,event){if(this!==event.sender||JSON.stringify(items)!==JSON.stringify(event.items)||!Object.isFrozen(event)||!Object.isFrozen(event.items)||event.items.some(v=>!Object.isFrozen(v)))bad++;log.push({term:event.term,offset:event.offset,total:event.total,ids:items.map(i=>i.value),range:event.range?{...event.range}:null,mode:event.source,source:!!this.getDataSource(),count:this.element.querySelectorAll('[role=option]').length});if(items.length)items[0].label='changed copy'};
 const ds=new x.DataSource({data:[{id:1,label:'One'},{id:2,label:'Two'}]});
 const local=create(host(),{dataSource:ds,dataValueField:'id',autoBind:true,onDataBound});const eager=log.splice(0);
 await ds.pushCreate({id:3,label:'Three'});const rebound=log.splice(0),sourceItems=local.getItems();
 local.open();const opened=log.splice(0);local.close();local.setDataSource([{value:4,label:'Four'}]);const replaced=log.splice(0);
 await ds.pushCreate({id:5,label:'Old source'});const staleSource=log.splice(0);local.destroy();ds.dispose();
 const lazy=create(host(),{items:[{value:9,label:'Nine'}],minLength:2,onDataBound});const lazyBefore=log.splice(0);lazy.open();const gated=log.splice(0);await lazy.search('Ni');const searched=log.splice(0);await lazy.search('zz');const empty=log.splice(0);lazy.destroy();
 const http=create(host(),{onDataBound,minLength:1,read:async(term,signal)=>{const res=await fetch('/api/choice-adapter',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({offset:0,take:2,filter:{field:'label',operator:'contains',value:term},sort:[],group:[],aggregate:[]}),signal});if(!res.ok)throw Error('HTTP '+res.status);const body=await res.json();return body.data.map(r=>({value:r.id,label:r.label}))},onError:()=>{}});
 await http.search('099999');const httpBound=log.splice(0);http.destroy();
 let resolveSlow;const remote=create(host(),{onDataBound,minLength:1,onError:()=>{},read:(term)=>term==='slow'?new Promise(r=>resolveSlow=r):term==='error'?Promise.reject(Error('fail')):Promise.resolve(term==='empty'?[]:[{value:7,label:term}])});
 const slow=remote.search('slow');await wait(()=>!!resolveSlow);await remote.search('fast');resolveSlow([{value:8,label:'Stale'}]);await slow;const accepted=log.splice(0);
 await remote.search('error');const failed=log.splice(0);await remote.search('empty');const remoteEmpty=log.splice(0);remote.destroy();
 const page=create(host(),{onDataBound,paged:{pageSize:3,read:async q=>({total:9,items:Array.from({length:Math.min(q.take,9-q.offset)},(_,i)=>({value:q.offset+i,label:'Page '+(q.offset+i)}))})}});page.open();await wait(()=>page.getPageState().settled);await page.goToPage(2);const paged=log.splice(0);page.destroy();
 const range=create(host(),{onDataBound,paged:{pageSize:20,scroll:{itemHeight:40,maxHeight:160},read:async q=>({total:100,revision:'stable',items:Array.from({length:Math.min(q.take,100-q.offset)},(_,i)=>({value:q.offset+i,label:'Range '+(q.offset+i)}))})}});
 range.open();await wait(()=>range.getRangeState().settled);const near=log.splice(0);range.scrollToIndex(80);await wait(()=>range.getRangeState().settled&&range.getRangeState().first>60);const far=log.splice(0);range.destroy();
 results.push({bad,eager,rebound,sourceItems,opened,replaced,staleSource,lazyBefore,gated,searched,empty,httpBound,accepted,failed,remoteEmpty,paged,near,far});
 }
 // Reentrant handler changes the actual source. No stale completion may overwrite it.
 const isolated=[];const reentrant=x.createDropDownList(host(),{items:[{value:1,label:'Old'}],onDataBound:function(items,event){isolated.push(items.map(i=>i.value));if(items[0]?.value===1)this.setItems([{value:2,label:'New'}])}});reentrant.open();const finalReentrant=reentrant.getItems();reentrant.destroy();
 let resolveLate,late=0;const destroyed=x.createComboBox(host(),{minLength:1,onDataBound:()=>late++,read:()=>new Promise(r=>resolveLate=r)});const pending=destroyed.search('late');await wait(()=>!!resolveLate);destroyed.destroy();resolveLate([{value:8,label:'Late'}]);await pending;
 const localVirtualEvents=[];const localVirtual=x.createMultiSelect(host(),{items:Array.from({length:80},(_,i)=>({value:i,label:'Local '+i})),virtual:{itemHeight:40,maxHeight:160},onDataBound:(items,e)=>localVirtualEvents.push([items.length,e.total,e.range])});localVirtual.open();const virtualList=localVirtual.element.querySelector('.xv-options');virtualList.scrollTop=1600;virtualList.dispatchEvent(new Event('scroll'));const localVirtualOptions=localVirtual.items().length;localVirtual.destroy();
 const verifiedSource=new x.DataSource({transport:{read:{url:'/api/choice-adapter',method:'POST'}},pageSize:2,filter:{field:'active',operator:'eq',value:true}});const sourceBefore=verifiedSource.snapshot;
 const adapterEvents=[];const adapter=x.createDropDownList(host(),{dataSource:verifiedSource,dataValueField:'id',dataTextField:'label',minLength:1,onDataBound:function(items,e){adapterEvents.push([e.sender===this,this.getDataSource()===verifiedSource,items.map(v=>v.value),e.total])}});await adapter.search('099999');const sourceAfter=verifiedSource.snapshot;adapter.destroy();verifiedSource.dispose();
 const clickHost=host();clickHost.id='bind-click';window.clickEvents=[];window.clickWidget=x.createDropDownList(clickHost,{items:[{value:1,label:'Actual click'}],onDataBound:function(items,e){clickEvents.push([this===e.sender,items[0].value,e.total])}});clickHost.scrollIntoView();
 return {results,isolated,finalReentrant,late,localVirtualEvents,localVirtualOptions,adapterEvents,sourceBefore,sourceAfter};
 });
 assert.deepEqual(output.isolated,[[1],[2]]);assert.deepEqual(output.finalReentrant,[{value:2,label:"New"}]);assert.equal(output.late,0);assert.deepEqual(output.adapterEvents,[[true,true,[99999],1]]);assert.deepEqual(output.sourceBefore,output.sourceAfter);assert.deepEqual(output.localVirtualEvents,[[80,80,null]]);assert(output.localVirtualOptions>0&&output.localVirtualOptions<80);
 for(const r of output.results){assert.equal(r.bad,0);assert.equal(r.eager[0]?.mode,'local');assert.equal(r.replaced[0].mode,'local');assert.equal(r.httpBound[0].mode,'lookup');assert(r.paged.every(e=>e.mode==='page'));assert(r.near.concat(r.far).every(e=>e.mode==='range'));assert.deepEqual(r.eager.map(e=>[e.ids,e.source]),[[[1,2],true]]);assert.deepEqual(r.rebound.map(e=>e.ids),[[1,2,3]]);assert.equal(r.sourceItems[0].label,'One');assert.equal(r.opened.length,1);assert.deepEqual(r.replaced.map(e=>[e.ids,e.source]),[[[4],false]]);assert.deepEqual(r.staleSource,[]);assert.deepEqual(r.lazyBefore,[]);assert.deepEqual(r.gated,[]);assert.deepEqual(r.searched.map(e=>e.ids),[[9]]);assert.equal(r.empty.length,1);assert.equal(r.empty[0].total,0);assert.equal(r.httpBound.length,1);assert.deepEqual(r.httpBound[0].ids,[99999]);assert.deepEqual(r.accepted.map(e=>e.term),['fast']);assert.deepEqual(r.failed,[]);assert.equal(r.remoteEmpty.length,1);assert.equal(r.remoteEmpty[0].total,0);assert.deepEqual(r.paged.map(e=>[e.offset,e.total]),[[0,9],[3,9]]);assert(r.near.some(e=>e.range?.revision==='stable'&&e.range.settled));assert(r.far.some(e=>e.range?.revision==='stable'&&e.range.first>60&&e.range.settled));}
 const trigger=p.locator('#bind-click button[aria-label="Mở danh sách"]');await (mobile?trigger.tap():trigger.click());await p.waitForFunction(()=>clickEvents.length===1);assert.deepEqual(await p.evaluate(()=>clickEvents),[[true,1,1]]);assert.equal(await p.locator('#bind-click [role=option]').textContent(),'Actual click');
 assert.deepEqual(errors,[]);await p.close();
 }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
