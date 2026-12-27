import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {groupedLogicalRead,groupedReportRead,GROUPED_BRANCHES,GROUPED_STATUSES} from '../demo/grouped-demo.mjs';
const PORT=17865,base='http://127.0.0.1:'+PORT;
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const aggregate=[{field:'amount',aggregate:'sum'},{field:'quantity',aggregate:'sum'},{field:'id',aggregate:'count'}];
const group=['branch','status'].map(field=>({field,dir:'asc',aggregates:aggregate}));
const expandedGroups=GROUPED_BRANCHES.flatMap(branch=>[[{field:'branch',value:branch}],...GROUPED_STATUSES.map(status=>[{field:'branch',value:branch},{field:'status',value:status}])]);
const request={skip:0,take:100,group,aggregate,sort:[],filter:null,expandedGroups,requestId:'fixture',includeFooters:true};
test('grouped mock exact global/subgroup totals, boundary ranges, standard report pages',()=>{
 const res=groupedLogicalRead(request);assert.equal(res.total,100040);assert.equal(res.recordTotal,100000);
 assert.equal(res.aggregates.amount.sum,5995000000);assert.equal(res.aggregates.id.count,100000);assert.equal(res.aggregates.quantity.sum,300000);
 assert.equal(res.rows[0].count,25000);assert.equal(res.rows[0].aggregates.amount.sum,1498750000);assert.equal(res.rows[1].count,6250);
 for(const skip of [0,1,100,50000,75000,100032,100039,100040,100050]){
   const r=groupedLogicalRead({...request,skip});assert.equal(r.rows.length,Math.max(0,Math.min(request.take,res.total-skip)));
 }
 const p=groupedReportRead({...request,skip:6240});assert.equal(p.groups[0].items.length,2);assert.equal(p.total,100000);
 assert.equal(p.groups[0].items.reduce((n,x)=>n+x.items.length,0),100);
 const f=groupedLogicalRead({...request,filter:{field:'branch',operator:'eq',value:'TP. Hồ Chí Minh'},expandedGroups:[]});
 assert.equal(f.recordTotal,25000);assert.equal(f.aggregates.amount.sum,1498750000);assert.equal(f.total,1);
 assert.throws(()=>groupedLogicalRead({...request,take:100000}));
 assert.throws(()=>groupedLogicalRead({...request,group:[{field:'__proto__',dir:'asc'}]}));
 assert.throws(()=>groupedLogicalRead({...request,revision:'old'}));
});
test('built v0.3 grouped demo: real HTTP UI expands nested groups, scrolls 100k records, filters, sorts and mobile', {timeout:90000}, async()=>{
 const child=spawn(process.execPath,['demo/server.mjs'],{env:{...process.env,PORT:String(PORT)},stdio:'ignore'});
 let browser;
 try{
  let ready=false;for(let i=0;i<80;i++){try{if((await fetch(base+'/demo/grouped-virtual.html')).ok){ready=true;break}}catch{}await delay(100)}assert(ready);
  const invalid=await fetch(base+'/api/grouped-logical',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...request,take:100000})});assert.equal(invalid.status,400);
  browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
  const run=async(viewport,mobile)=>{
    const p=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});
    const errors=[],requests=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url().endsWith('/api/grouped-logical'))requests.push(r.postDataJSON())});
    await p.goto(base+'/demo/grouped-virtual.html');p.setDefaultTimeout(20000);
    const wait=state=>p.waitForFunction(q=>{
      const s=window.xomGroupedDemo?.grid?.virtualState();if(s?.error)throw Error(s.error);
      return s?.grouped===true&&s.inFlight===0&&Object.entries(q).every(([k,v])=>s[k]===v);
    },state);
    const toggle=async(text)=>p.locator('tr[data-virtual-kind=group]').filter({hasText:text}).locator('[data-action=toggleGroup]').click();
    await wait({total:4,recordTotal:100000,expandedGroups:0});
    assert.equal(await p.locator('#boot-error').isVisible(),false);
    assert.equal(await p.evaluate(()=>window.xomGroupedDemo.grid.virtualAggregates().amount.sum),5995000000);
    assert.equal(await p.locator('tr[data-virtual-kind=group]').count(),4);
    await toggle('Chi nhánh: Cần Thơ');await wait({total:9,expandedGroups:1});
    await toggle('Trạng thái: Hoàn thành');await wait({total:6260,expandedGroups:2});
    await p.waitForFunction(()=>window.xomGroupedDemo.grid.dataItem(0)?.id===12501);
    await p.locator('#expand-all').click();await wait({total:100040,recordTotal:100000,expandedGroups:20});
    await p.locator('#jump-row').fill('50023');await p.locator('#jump-form button').click();
    await wait({firstIndex:50022,total:100040});
    await p.waitForFunction(()=>!!document.querySelector('tr[data-row-key][data-virtual-index="50022"]'));
    const state=await p.evaluate(()=>window.xomGroupedDemo.grid.virtualState());
    assert(state.cachedRows<=600&&state.cachedPages<=6&&requests.every(q=>q.take>=20&&q.take<=200));
    assert(requests.some(q=>q.skip===50000));assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true,'viewport must not overflow horizontally');
    if(!mobile)await p.screenshot({path:'/tmp/xom-ui-grouped-virtual-desktop.png',fullPage:true});
    await p.locator('#filter-city').click();await wait({total:1,recordTotal:25000,expandedGroups:0});
    assert.equal(await p.evaluate(()=>window.xomGroupedDemo.grid.virtualAggregates().amount.sum),1498750000);
    await p.locator('#sort-desc').click();await wait({total:1,recordTotal:25000,expandedGroups:0});
    await toggle('Chi nhánh: TP. Hồ Chí Minh');await wait({total:6,expandedGroups:1});
    await toggle('Trạng thái: Hoàn thành');await wait({total:6257,expandedGroups:2});
    await p.waitForFunction(()=>window.xomGroupedDemo.grid.dataItem(0)?.id===93750);
    assert(requests.some(q=>q.sort.some(s=>s.field==='id'&&s.dir==='desc')));
    if(mobile)await p.screenshot({path:'/tmp/xom-ui-grouped-virtual-mobile.png',fullPage:true});
    await p.locator('#collapse-all').click();await wait({total:1,recordTotal:25000,expandedGroups:0});
    assert.deepEqual(errors,[]);await p.close();
  };
  await run({width:1440,height:900},false);await run({width:390,height:844},true);
 }finally{if(browser)await browser.close();child.kill()}
});
