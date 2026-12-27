import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {readFile} from 'node:fs/promises';
const PORT=17863, base='http://127.0.0.1:'+PORT;
const delay=ms=>new Promise(r=>setTimeout(r,ms));
test('classic 100k-row demo: real HTTP jumps, filter, sort, bounded cache, CSV and mobile', {timeout:90000}, async()=>{
 const child=spawn(process.execPath,['demo/server.mjs'],{env:{...process.env,PORT:String(PORT)},stdio:'ignore'});
 let browser;try{
  let ready=false;
  for(let i=0;i<60;i++){try{if((await fetch(base)).ok){ready=true;break}}catch{}await delay(100)}assert(ready);
  browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
  const run=async(viewport,mobile)=>{
    const p=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1,acceptDownloads:true});
    const errors=[],requests=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url().endsWith('/api/virtual-read'))requests.push(r.postDataJSON())});
    await p.goto(base+'/demo/remote-virtual.html');
    const wait=async(total,index,id)=>p.waitForFunction(({total,index,id})=>{
      const g=window.xomVirtualDemo?.grid,s=g?.virtualState(),row=document.querySelector(`tr[data-virtual-index="${index}"][data-row-key]`);
      return s?.total===total&&s.error==null&&s.inFlight===0&&row&&Number(row.querySelector('td[data-col-key]')?.textContent.trim())===id;
    },{total,index,id},{timeout:20000});
    await wait(100000,0,1);assert.equal(await p.locator('#boot-error').isVisible(),false);
    await p.click('#jump-mid');await wait(100000,50000,50001);
    await p.click('#jump-last');await wait(100000,99999,100000);
    const s=await p.evaluate(()=>window.xomVirtualDemo.grid.virtualState());assert(s.cachedRows<=600&&s.cachedPages<=6);
    await p.click('#sort-desc');await wait(100000,0,100000);
    await p.click('#filter-city');await wait(25000,0,99997);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true);
    assert(requests.every(r=>r.take>=20&&r.take<=200));assert(requests.some(r=>r.skip===50000));
    if(!mobile){
      const download=p.waitForEvent('download');await p.evaluate(()=>window.xomVirtualDemo.grid.saveAsCSV());
      const file=await download;const b=await readFile(await file.path());const csv=b.toString('utf8');assert.match(file.suggestedFilename(),/\.csv$/i);assert(csv.includes('99997'));assert(!csv.includes('100000'));
    }
    assert.deepEqual(errors,[]);
    await p.screenshot({path:`/tmp/xom-ui-virtual-${mobile?'mobile':'desktop'}.png`,fullPage:true});await p.close();
  };
  await run({width:1440,height:900},false);await run({width:390,height:844},true);
 }finally{if(browser)await browser.close();child.kill()}
});
