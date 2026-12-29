import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';
import {mkdir} from 'node:fs/promises';

test('Actual bounded All page size, safe remote guards, explicit responsive pager and text-only messages in Chromium',async()=>{
 const {server,url}=await startServer();let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.XOM_TEST_CHROMIUM||await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
  for(const mobile of [false,true]){
   const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:860},isMobile:mobile,hasTouch:mobile}),errors=[],http=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().includes('/api/server-operations'))http.push(r.postDataJSON())});
   await page.goto(url+'/demo/server-operations.html');await page.waitForFunction(()=>window.serverOpsDemo?.ds.snapshot.settled);
   await page.evaluate(async mobile=>{
    const {DataSource,Grid}=await import('/dist/index.js');serverOpsDemo.grid.destroy();serverOpsDemo.ds.dispose();
    document.body.replaceChildren();const host=document.createElement('div');host.id='pager-grid';host.style.width=mobile?'310px':'900px';host.style.maxWidth='100%';host.style.margin='10px auto';document.body.append(host);
    const state={grid:null,ds:null,veto:false,events:[],calls:[],rows:Array.from({length:520},(_,i)=>({id:i+1,customer:'A'+(i+1),amount:i+1}))};
    const options={pageable:{pageSizes:[10,20,'all'],responsive:true,refresh:true,buttonCount:5,messages:{first:'First page',previous:'Previous page',next:'Next page',last:'Last page',refresh:'Refresh page',itemsPerPage:'Page length',page:'Page',display:'<b>{0}–{1} of {2}</b>',empty:'No records',all:'All matching'}},columns:[{field:'id',width:100},{field:'customer',width:150},{field:'amount',width:120}],height:300,onPage:e=>{state.events.push([e.page,e.pageSize]);if(state.veto)e.preventDefault()}};
    const remote=cfg=>new DataSource({read:async(q,signal)=>{state.calls.push(structuredClone(q));const r=await fetch('/api/server-operations',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(q),signal});if(!r.ok)throw Error('HTTP '+r.status);return r.json()},pageSize:10,...cfg});
    state.mount=mode=>{state.grid?.destroy();state.ds?.dispose();state.ds=mode==='local'?new DataSource({data:state.rows,pageSize:10,filter:{field:'id',operator:'lte',value:25}}):remote(mode==='bounded'?{serverPaging:false,clientReadLimit:80}:{});state.grid=new Grid(host,{...options,dataSource:state.ds});return state.grid};
    state.mount('local');window.pagerBounded=state;
   },mobile);
   const grid=page.locator('#pager-grid .xv-grid'),pager=grid.locator('.xv-pager'),press=l=>mobile?l.tap():l.click(),settled=()=>page.waitForFunction(()=>{const d=pagerBounded.ds,s=d.snapshot;return s.settled&&!s.loading&&document.querySelectorAll('#pager-grid tbody tr[data-row-id]').length===s.data.length});
   await settled();assert.equal(await pager.locator('.xv-page-info').textContent(),'<b>1–10 of 25</b>');assert.equal(await pager.locator('.xv-page-info b').count(),0);assert.equal(await pager.getByRole('button',{name:'First page',exact:true}).isVisible(),!mobile);assert.equal(await pager.getByRole('button',{name:'Page 2',exact:true}).isVisible(),!mobile);
   await press(pager.getByRole('button',{name:'Next page',exact:true}));await settled();assert.equal(await page.evaluate(()=>pagerBounded.ds.page()),2);await press(pager.getByRole('button',{name:'Previous page',exact:true}));await settled();
   const openAll=async()=>{await press(pager.getByRole('button',{name:'Mở danh sách',exact:true}));return page.getByRole('option',{name:'All matching (≤ 500)',exact:true})};
   await page.evaluate(()=>pagerBounded.veto=true);await press(await openAll());await settled();assert.equal(await page.evaluate(()=>pagerBounded.ds.pageSize()),10);assert.equal(await pager.getByLabel('Page length',{exact:true}).inputValue(),'10 / trang');
   await page.evaluate(()=>pagerBounded.veto=false);await press(await openAll());await page.waitForFunction(()=>pagerBounded.ds.pageSize()===500&&document.querySelectorAll('#pager-grid tbody tr[data-row-id]').length===25);assert.equal(await pager.getByLabel('Page length',{exact:true}).inputValue(),'All matching (≤ 500)');assert.equal(await pager.locator('.xv-page-info').textContent(),'<b>1–25 of 25</b>');assert.equal(await page.evaluate(()=>pagerBounded.grid.pager.totalPages()),1);
   // Growth/widening past cap must no longer claim “all”; actual 500-row bound remains.
   await page.evaluate(()=>pagerBounded.ds.filter(null));await settled();assert.equal(await grid.locator('tbody tr[data-row-id]').count(),500);assert.equal(await pager.getByLabel('Page length',{exact:true}).inputValue(),'500 / trang');const blocked=await openAll();assert.equal(await blocked.getAttribute('aria-disabled'),'true');await page.keyboard.press('Escape');assert.equal(await page.evaluate(async()=>{try{await pagerBounded.grid.pager.pageSize('all');return false}catch(e){return /unavailable/.test(e.message)}}),true);assert.equal(await page.evaluate(()=>pagerBounded.ds.pageSize()),500);
   await page.evaluate(async()=>{await pagerBounded.grid.pager.pageSize(20);await pagerBounded.ds.filter({field:'id',operator:'lt',value:0})});await settled();assert.equal(await pager.locator('.xv-page-info').textContent(),'No records');await page.evaluate(()=>pagerBounded.mount('bounded'));await settled();const count=http.length;assert.equal(http.at(-1).take,81);assert.equal(await page.evaluate(()=>pagerBounded.ds.total()),60);
   await press(await openAll());await page.waitForFunction(()=>pagerBounded.ds.pageSize()===500&&document.querySelectorAll('#pager-grid tbody tr[data-row-id]').length===60);assert.equal(http.length,count);assert.equal(await page.evaluate(()=>pagerBounded.ds.total()),60);assert.equal(await pager.getByLabel('Page length',{exact:true}).inputValue(),'All matching (≤ 500)');
   await page.evaluate(()=>pagerBounded.grid.pager.pageSize(10));await settled();assert.equal(http.length,count);
   // Same numeric cap on a different DataSource is not a persisted All selection.
   await page.evaluate(async()=>{const {DataSource}=await import('/dist/index.js');await pagerBounded.grid.pager.pageSize('all');const old=pagerBounded.ds,replacement=new DataSource({data:[{id:1,customer:'Fresh',amount:1}],pageSize:500});await pagerBounded.grid.setDataSource(replacement);pagerBounded.ds=replacement;old.dispose()});await settled();assert.equal(await pager.getByLabel('Page length',{exact:true}).inputValue(),'500 / trang');assert.equal(http.length,count);
   await mkdir('artifacts',{recursive:true});await page.screenshot({path:'artifacts/bounded-pager-'+(mobile?'mobile':'desktop')+'.png'});
   // True server-paged source must never dispatch a fetch for “all”.
   await page.evaluate(()=>pagerBounded.mount('server'));await settled();const before=http.length;const option=await openAll();assert.equal(await option.getAttribute('aria-disabled'),'true');await page.keyboard.press('Escape');assert(await page.evaluate(async()=>{try{await pagerBounded.grid.pager.pageSize('all');return false}catch{return true}}));assert.equal(http.length,before);assert.equal(await page.evaluate(()=>pagerBounded.ds.pageSize()),10);
   await press(pager.getByRole('button',{name:'Next page',exact:true}));await settled();assert.equal(http.length,before+1);assert.equal(http.at(-1).take,10);assert.equal(http.at(-1).offset,10);
   // Invalid configs fail before mounting; no HTML interpretation.
   assert(await page.evaluate(async()=>{const {Grid}=await import('/dist/index.js');const host=document.createElement('div');const cases=[{pageSizes:['all','all']},{pageSizes:['All']},{pageSizes:[0]},{responsive:'true'},{messages:{display:'{3}'}},{messages:{of:'{1}'}},{messages:{unexpected:'x'}}];return cases.every(pageable=>{try{new Grid(host,{dataSource:[{id:1}],columns:['id'],pageable});return false}catch{return !host.children.length}})}));
   assert.deepEqual(errors,[]);await page.close();
  }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
