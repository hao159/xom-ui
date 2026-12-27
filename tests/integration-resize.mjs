import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright-core';
import cb from '@sparticuz/chromium';

test('Classic resize demo desktop/mobile with real drag and saved sizes', {timeout:60000}, async () => {
  const port=17866,base='http://127.0.0.1:'+port+'/demo/resize.html';
  const child=spawn(process.execPath,['demo/server.mjs'],{env:{...process.env,PORT:String(port)},stdio:'ignore'});
  let browser;
  try{
    let ready=false;
    for(let i=0;i<100;i++){try{if((await fetch(base)).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,80))}
    assert(ready,'Resize demo server not ready');
    browser=await chromium.launch({executablePath:await cb.executablePath(),args:[...cb.args,'--no-sandbox'],headless:true});
    const errors=[];
    const desktop=await browser.newPage({viewport:{width:1440,height:960},deviceScaleFactor:1});desktop.on('pageerror',e=>errors.push(e.message));
    await desktop.goto(base);await desktop.waitForFunction(()=>window.jQuery?.('#resize-orders')?.data('xomGrid')?.items().length===12);
    await desktop.click('#select-two');
    const handle=desktop.locator('tr[data-row-key] [data-row-resize][role=separator]').first(),b=await handle.boundingBox();assert(b);
    await desktop.mouse.move(b.x+b.width/2,b.y+b.height/2);await desktop.mouse.down();
    await desktop.mouse.move(b.x+b.width/2,b.y+b.height/2+56,{steps:6});await desktop.mouse.up();
    await desktop.waitForFunction(()=>document.querySelector('#resize-info').textContent.includes('2 hàng'));
    const getHeights=()=>window.jQuery('#resize-orders').data('xomGrid').getOptions().gridState.rowHeights;
    const before=await desktop.evaluate(getHeights);
    assert.equal(before.length,2);assert.equal(before[0].height,before[1].height);
    await desktop.click('#restore');
    assert.deepEqual(await desktop.evaluate(getHeights),before);
    await desktop.click('#reset-heights');assert.deepEqual(await desktop.evaluate(getHeights),[]);
    const mobile=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true});mobile.on('pageerror',e=>errors.push(e.message));
    await mobile.goto(base);await mobile.waitForFunction(()=>window.jQuery?.('#resize-orders')?.data('xomGrid')?.items().length===12);
    assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    assert.equal(await mobile.evaluate(()=>{const g=window.jQuery('#resize-orders').data('xomGrid');return g.contentNode.scrollWidth>g.contentNode.clientWidth}),true);
    assert.deepEqual(errors,[]);
  }finally{if(browser)await browser.close();child.kill()}
});
