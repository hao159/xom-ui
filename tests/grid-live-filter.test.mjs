import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright-core';
import chrome from '@sparticuz/chromium';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const leaves=f=>Array.isArray(f?.filters)?f.filters.flatMap(leaves):f?[f]:[];
test('debounced row filters: local and 100k remote demo, drafts, IME and lifecycle',{timeout:120000},async()=>{
  const port=18479,base='http://127.0.0.1:'+port;
  const child=spawn(process.execPath,['demo/server.mjs'],{env:{...process.env,PORT:String(port)},stdio:'ignore'});
  let browser;
  try{
    for(let i=0;i<60;i++){try{if((await fetch(base)).ok)break}catch{}await delay(100)}
    browser=await chromium.launch({executablePath:await chrome.executablePath(),args:chrome.args,headless:true});
    const page=await browser.newPage({viewport:{width:1440,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base+'/demo/index.html');await page.waitForFunction(()=>!!window.xomDemo);
    await page.evaluate(()=>{
      const el=document.createElement('div');el.id='live-fixture';document.body.append(el);
      window.commits=[];
      jQuery(el).xomGrid({dataSource:{data:[{id:1,customer:'Hà An',city:'Hà Nội',amount:10},{id:2,customer:'Hà Bắc',city:'Cần Thơ',amount:20},{id:3,customer:'Đà An',city:'Đà Nẵng',amount:30}],schema:{model:{id:'id',fields:{id:{type:'number'},customer:{type:'string'},city:{type:'string'},amount:{type:'number'}}}}},
        columns:[{field:'customer',filterable:{cell:{debounce:180}}},{field:'city',filterable:{cell:{debounce:650}}},{field:'amount'}],
        filterable:{mode:'row',autocomplete:false},toolbar:['search'],search:{fields:['customer','city'],delay:140},filter:e=>commits.push([e.field,e.filter?.value??null])});
      window.fixtureGrid=jQuery(el).data('xomGrid');
    });
    const field=name=>page.locator('#live-fixture input[data-filter-row][aria-label="Filter: '+name+'"]');
    const customer=field('customer'),city=field('city'),amount=field('amount');
    await customer.pressSequentially('Hà',{delay:25});
    assert.equal(await page.evaluate(()=>commits.length),0);
    await city.fill('Hà');
    await page.waitForFunction(()=>commits.length>=1);
    assert.equal(await city.inputValue(),'Hà');
    await page.waitForFunction(()=>document.activeElement?.matches('#live-fixture input[data-filter-row][aria-label="Filter: city"]'));
    await page.waitForFunction(()=>commits.length===2&&fixtureGrid.dataSource.total()===1);
    assert.deepEqual(await page.evaluate(()=>commits),[['customer','Hà'],['city','Hà']]);
    await city.press('Enter');await page.locator('h1').click();await delay(300);
    assert.equal(await page.evaluate(()=>commits.length),2);
    await city.fill('Hà Nội');await city.evaluate(n=>n.setSelectionRange(0,2,'backward'));
    await page.evaluate(()=>fixtureGrid.refresh());
    assert.equal(await city.inputValue(),'Hà Nội');
    assert.deepEqual(await city.evaluate(n=>[n===document.activeElement,n.selectionStart,n.selectionEnd,n.selectionDirection]),[true,0,2,'backward']);
    await page.waitForFunction(()=>commits.length===3);
    const toolbar=page.locator('#live-fixture input[data-role=grid-search]');
    await toolbar.fill('An');await page.waitForFunction(()=>fixtureGrid._searchDescriptor?.filters?.[0]?.value==='An');
    assert.equal(await page.evaluate(()=>fixtureGrid.dataSource.total()),1);
    await amount.fill('10');await page.waitForFunction(()=>commits.length===4);
    assert.equal(await page.evaluate(()=>fixtureGrid.dataSource.total()),1);
    assert.equal(await toolbar.inputValue(),'An');
    await city.fill('Đà Nẵng');
    await page.locator('#live-fixture button[data-action=clearFilter][aria-label="Clear city"]').click();
    await delay(750);assert.deepEqual(await page.evaluate(()=>commits.slice(-1)),[['city',null]]);
    await city.focus();
    await city.evaluate(n=>{n.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));n.value='Đ';n.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true,data:'Đ',inputType:'insertCompositionText'}));});
    await page.evaluate(()=>fixtureGrid.refresh());await delay(720);
    assert.equal(await city.inputValue(),'Đ');assert.equal(await page.evaluate(()=>commits.length),5);
    await city.evaluate(n=>{n.value='Đà';n.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:'Đà'}));});
    await page.waitForFunction(()=>commits.length===6);assert.deepEqual(await page.evaluate(()=>commits.slice(-1)),[['city','Đà']]);
    await city.fill('Cần Thơ');await page.evaluate(()=>fixtureGrid.dataSource.filter({field:'id',operator:'eq',value:2}));await delay(750);
    assert.equal(await page.evaluate(()=>fixtureGrid.dataSource.total()),1);assert.equal(await page.evaluate(()=>commits.length),6,JSON.stringify(await page.evaluate(()=>commits)));
    await page.evaluate(()=>fixtureGrid.setOptions({columns:[{field:'customer',filterable:{cell:{debounce:false}}},{field:'city'},{field:'amount'}]}));
    await customer.fill('Hà');await delay(420);assert.equal(await page.evaluate(()=>commits.length),6);
    await customer.press('Enter');await page.waitForFunction(()=>commits.length===7);
    await city.fill('Hà');await page.evaluate(()=>fixtureGrid.destroy());await delay(450);assert.equal(await page.evaluate(()=>commits.length),7);
    const requests=[];page.on('request',r=>{if(r.url().endsWith('/api/virtual-read'))requests.push(r.postDataJSON())});
    await page.goto(base+'/demo/remote-virtual.html');
    const wait=total=>page.waitForFunction(total=>{const g=window.xomVirtualDemo?.grid,s=g?.virtualState();return s?.total===total&&s.error==null&&s.inFlight===0&&!!g.tbodyNode.querySelector('tr[data-row-key]')},total,{timeout:20000});
    await wait(100000);
    const branch=page.locator('#virtual-orders input[data-filter-row][aria-label="Lọc: Chi nhánh"]');
    const values=()=>requests.flatMap(r=>leaves(r.filter)).filter(f=>f.field==='branch').map(f=>f.value);
    await branch.focus();await branch.pressSequentially('hà',{delay:40});
    await delay(140);assert.equal(values().length,0);
    await wait(25000);assert.ok(values().length>0&&values().every(x=>x==='hà'));
    await page.waitForFunction(()=>document.activeElement?.matches('#virtual-orders input[data-filter-row][aria-label="Lọc: Chi nhánh"]'));
    const beforeBlur=requests.length;await page.locator('h1').click();await delay(450);
    assert.equal(requests.length,beforeBlur);
    await page.route('**/api/virtual-read',async route=>{
      if(leaves(route.request().postDataJSON()?.filter).some(f=>f.field==='branch'&&f.value==='đà'))await delay(650);
      try{await route.continue()}catch{}
    });
    await branch.fill('đà');await page.waitForFunction(()=>window.xomVirtualDemo.grid.dataSource.filter()?.filters?.[0]?.value==='đà');
    await branch.fill('cần');await wait(25000);
    await page.waitForFunction(()=>[...window.xomVirtualDemo.grid.tbodyNode.querySelectorAll('tr[data-row-key]')].every(row=>row.textContent.includes('Cần Thơ'))&&window.xomVirtualDemo.grid.dataSource.filter()?.filters?.[0]?.value==='cần');
    await delay(800);
    assert.ok(await page.evaluate(()=>[...window.xomVirtualDemo.grid.tbodyNode.querySelectorAll('tr[data-row-key]')].every(row=>row.textContent.includes('Cần Thơ'))));
    assert.equal(await branch.inputValue(),'cần');
    assert.ok(requests.every(r=>r.take>=20&&r.take<=500));assert.ok(!values().includes('h'));
    assert.deepEqual(errors,[]);
  }finally{await browser?.close();child.kill()}
});
