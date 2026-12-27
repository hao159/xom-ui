import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright-core';
import chrome from '@sparticuz/chromium';
import {normalizeTheme,getThemePresets} from '../src/theme-tokens.js';

const modes=['light','dark'];
const ids=getThemePresets().map(p=>p.id);
const densities=['compact','comfortable','spacious'];

test('Balanced density tokens leave more room inline than block in every preset',()=>{
 for(const preset of ids)for(const mode of modes)for(const density of densities){
  const p=normalizeTheme({mode,preset,tokens:{density}}).palettes[mode];
  assert.ok(p.cellX>=p.cellY*2);
  assert.ok(p.panelX>=p.panelY*2);
  assert.ok(p.controlHeight>=30&&p.controlHeight<=38);
  assert.ok(p.actionHeight<p.controlHeight);
 }
});

test('Theme Studio desktop/mobile: compact, balanced rows and toolbars, fixed virtual slots stay fixed', {timeout:120000},async()=>{
 const port=17919,base='http://127.0.0.1:'+port;
 const child=spawn(process.execPath,['demo/server.mjs'],{env:{...process.env,PORT:String(port)},stdio:'ignore'});
 const out=process.env.XOM_DENSITY_SCREENSHOTS;
 if(out)await mkdir(out,{recursive:true});
 let browser;
 try{
  let ready=false;
  for(let i=0;i<100;i++){try{if((await fetch(base+'/demo/theme.html')).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,100))}
  assert(ready,'demo started');
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||await chrome.executablePath(),args:process.env.CHROMIUM_PATH?['--no-sandbox','--disable-dev-shm-usage']:chrome.args,headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:1080},deviceScaleFactor:1,timezoneId:'Asia/Ho_Chi_Minh',reducedMotion:'reduce'});
  await page.goto(base+'/demo/theme.html');await page.waitForFunction(()=>window.xomThemeDemo);
  await page.evaluate(()=>xomThemeDemo.grid.dataSource.group({field:'branch',dir:'asc'}));
  const read=()=>page.evaluate(()=>{
    const grid=document.getElementById('theme-orders');
    const h=s=>grid.querySelector(s).getBoundingClientRect().height;
    const padding=s=>{const value=getComputedStyle(grid.querySelector(s));return [parseFloat(value.paddingTop),parseFloat(value.paddingRight),parseFloat(value.paddingBottom),parseFloat(value.paddingLeft)]};
    const commands=grid.querySelector('.xom-grid-data-row .xom-grid-commands');
    const commandRects=[...commands.querySelectorAll('button')].map(b=>b.getBoundingClientRect());
    return {toolbar:h('.xom-grid-toolbar'),groupbar:h('.xom-grid-groupbar'),header:h('.xom-grid-header-inner'),row:h('.xom-grid-data-row'),pager:h('.xom-grid-pager'),group:h('.xom-grid-group-row'),primary:h('.xom-grid-primary'),action:commandRects[0].height,sameLine:commandRects.every(r=>Math.abs(r.top-commandRects[0].top)<1),cellPad:padding('.xom-grid-data-row td'),panelPad:padding('.xom-grid-toolbar'),date:$('#theme-date').data('kendoDatePicker').wrapper[0].getBoundingClientRect().height};
  });
  for(const preset of ids)for(const mode of modes){
   await page.evaluate(({preset,mode})=>XomUI.setTheme({preset,mode}),{preset,mode});
   const d=await read(),label=preset+'/'+mode;
   assert(d.primary>=30&&d.primary<=38,label+' primary '+d.primary);
   assert(d.toolbar<=46&&d.groupbar<=46&&d.pager<=46,label+' panel geometry '+JSON.stringify(d));
   assert(d.row>=30&&d.row<=42,label+' row '+d.row);
   assert(d.group<=40,label+' group '+d.group);
   assert(d.date>=30&&d.date<=38,label+' date '+d.date);
   assert(d.sameLine,label+' action controls wrap');
   assert(d.cellPad[0]<d.cellPad[1]&&d.panelPad[0]<d.panelPad[1],label+' vertical padding');
   if(out)await page.locator('#theme-orders').screenshot({path:join(out,preset+'-'+mode+'.png')});
  }
  const metrics=[];
  for(const density of densities){
   await page.evaluate(density=>XomUI.setTheme({preset:'heroui',mode:'light',tokens:{density}}),density);
   metrics.push(await read());
  }
  for(const k of ['toolbar','row','primary','action','date']){
   assert(metrics[0][k]<metrics[1][k]&&metrics[1][k]<metrics[2][k],k+' density progression '+JSON.stringify(metrics));
  }
  // Fixed-height local virtual rows never depend on the theme density.
  const heights=await page.evaluate(densities=>{
    const host=document.createElement('div');document.body.append(host);
    $(host).xomGrid({dataSource:Array.from({length:150},(_,id)=>({id,name:'Row '+id})),columns:['id','name'],height:250,scrollable:{virtual:{enabled:true,rowHeight:36}}});
    const grid=$(host).data('xomGrid');
    const heights=densities.map(density=>{XomUI.setTheme({mode:'dark',tokens:{density}});return grid.items().first()[0].getBoundingClientRect().height});
    grid.destroy();host.remove();return heights;
  },densities);
  assert.deepEqual(heights,[36,36,36]);
  const phone=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  await phone.goto(base+'/demo/theme.html');await phone.waitForFunction(()=>window.xomThemeDemo);
  for(const density of densities){
   await phone.evaluate(density=>XomUI.setTheme({preset:'heroui',mode:'dark',tokens:{density}}),density);
   const d=await phone.evaluate(()=>{
    const g=document.getElementById('theme-orders'),h=s=>g.querySelector(s).getBoundingClientRect().height;
    return {width:document.documentElement.scrollWidth,view:innerWidth,primary:h('.xom-grid-primary'),action:h('.xom-grid-commands .xom-grid-btn'),picker:$('#theme-datetime').data('kendoDateTimePicker').wrapper[0].getBoundingClientRect().height};
   });
   assert.equal(d.width,d.view,'phone page overflow');
   assert(d.primary>=44&&d.action>=44&&d.picker>=44,JSON.stringify(d));
  }
  if(out)await phone.locator('#theme-orders').screenshot({path:join(out,'mobile-grid.png')});
 }finally{await browser?.close();child.kill()}
});
