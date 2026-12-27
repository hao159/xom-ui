import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
const PORT=17861, base='http://127.0.0.1:'+PORT;
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function waitServer(){for(let n=0;n<60;n++){try{const r=await fetch(base);if(r.ok)return}catch{}await delay(100)}throw Error('demo server did not start');}
test('classic bundled app and actual controls, local + remote data, safe default cells, lifecycle', {timeout:120000},async()=>{
 const child=spawn(process.execPath,['demo/server.mjs'],{env:{...process.env,PORT:String(PORT)},stdio:['ignore','pipe','pipe']});
 let b;try{
  await waitServer();b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
  const page=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1,acceptDownloads:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(base);
  await page.waitForFunction(()=>window.xomDemo?.grid?.dataSource?.view()?.length===15,{}, {timeout:20000});
  assert.equal(await page.locator('#boot-error').isVisible(),false);
  assert.equal(await page.evaluate(()=>window.xomDemo.grid.dataSource.total()),1000);
  const widgets=await page.evaluate(()=>{const $=window.jQuery,d=$('#order-date').data('kendoDatePicker'),dt=$('#order-datetime').data('kendoDateTimePicker'),dd=$('#branch').data('kendoDropDownList'),ms=$('#statuses').data('kendoMultiSelect');d.value(new Date(2024,1,29));dt.value(new Date(2024,1,29,13,45));dd.value('Hà Nội');ms.value(['Mới','Hoàn thành']);return{date:d.value()?.getDate(),time:dt.value()?.getHours(),branch:dd.value(),statuses:Array.from(ms.value()),dateInput:$('#order-date').val(),timeInput:$('#order-datetime').val()};});
  assert.equal(widgets.date,29);assert.equal(widgets.time,13);assert.equal(widgets.branch,'Hà Nội');assert.deepEqual(widgets.statuses,['Mới','Hoàn thành']);assert.match(widgets.dateInput,/29\/02\/2024/);assert.match(widgets.timeInput,/13:45/);
  await page.click('#reset-filters');
  // Use the actual filter UI entry: set widget selected value then click apply.
  await page.evaluate(()=>{window.jQuery('#branch').data('kendoDropDownList').value('Hà Nội')});await page.click('#apply-filters');await page.waitForFunction(()=>window.xomDemo.grid.dataSource.total()===250);
  assert(await page.evaluate(()=>window.xomDemo.grid.dataSource.view().every(r=>r.branch==='Hà Nội')));
  // Page and multi-sort use the genuine public DataSource contract.
  await page.evaluate(()=>{let d=window.xomDemo.grid.dataSource;d.sort([{field:'amount',dir:'desc'},{field:'id',dir:'asc'}]);d.page(2)});
  await page.waitForFunction(()=>window.xomDemo.grid.dataSource.page()===2);
  const v=await page.evaluate(()=>Array.from(window.xomDemo.grid.dataSource.view()).map(r=>r.amount));assert(v.every((x,i)=>!i||v[i-1]>=x));
  await page.click('#reset-filters');
  await page.click('#remote-mode');await page.waitForFunction(()=>window.xomDemo.mode()==='remote'&&window.xomDemo.grid.dataSource.total()===1000);
  await page.evaluate(()=>{let d=window.xomDemo.grid.dataSource;d.sort({field:'amount',dir:'desc'});d.page(2)});
  await page.waitForFunction(()=>window.xomDemo.grid.dataSource.page()===2&&window.xomDemo.grid.dataSource.view().length===15);
  // Check real POST read result independently against sorted mock data.
  const response=await fetch(base+'/api/read',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({sort:[{field:'amount',dir:'desc'}],skip:15,take:15})});const expected=await response.json();
  await page.waitForFunction(ids=>window.xomDemo.grid.dataSource.view().map(r=>r.id).join(',')===ids.join(','),expected.data.map(r=>r.id));
  await page.click('#local-mode');await page.waitForFunction(()=>window.xomDemo.mode()==='local'&&window.xomDemo.grid.dataSource.total()===1000);
  // Stored XSS probe is synthetic. Ordinary cells must be plain text.
  const security=await page.evaluate(()=>{const $=window.jQuery;window.__demoXss=0;let e=document.createElement('div');document.body.append(e);$(e).xomGrid({dataSource:[{name:'<img src=x onerror="window.__demoXss=1">'}],columns:[{field:'name'}]});let inst=$(e).data('xomGrid');return {hasImage:!!e.querySelector('img'),encodedText:e.textContent.includes('<img'),destroyed:(inst.destroy(),$(e).data('xomGrid')==null),injected:window.__demoXss};});
  assert.equal(security.hasImage,false);assert.equal(security.encodedText,true);assert.equal(security.destroyed,true);assert.equal(security.injected,0);
  assert.deepEqual(errors,[]);
  // The action comes from the actual Grid toolbar public API in the browser.
  const excelEvent=page.waitForEvent('download',{timeout:15000});
  await page.evaluate(()=>window.xomDemo.grid.saveAsExcel());
  const excel=await excelEvent;assert.match(excel.suggestedFilename(),/\.xlsx$/i);const xbuf=await readFile(await excel.path());assert.equal(xbuf.subarray(0,2).toString(),'PK');
  const pdfEvent=page.waitForEvent('download',{timeout:15000});
  await page.evaluate(()=>window.xomDemo.grid.saveAsPDF());
  const pdf=await pdfEvent;assert.match(pdf.suggestedFilename(),/\.pdf$/i);const pbuf=await readFile(await pdf.path());assert.equal(pbuf.subarray(0,4).toString(),'%PDF');
  // A fresh mobile viewport, real classic bundle.
  const mobile=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  await mobile.goto(base);await mobile.waitForFunction(()=>window.xomDemo?.grid?.dataSource?.view()?.length===15);
  assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),true,'page must not overflow on mobile');
  assert.equal(await mobile.locator('#order-date').isVisible(),true);
  await page.screenshot({path:'/tmp/xom-ui-desktop.png',fullPage:true});await mobile.screenshot({path:'/tmp/xom-ui-mobile.png',fullPage:true});
  await page.goto(pathToFileURL(resolve('demo/offline.html')).href);
  await page.waitForFunction(()=>window.jQuery?.('#orders').data('xomGrid')?.dataSource?.total()===100);
  assert.equal(await page.evaluate(()=>window.jQuery('#date').data('kendoDatePicker').value().getDate()),27);
  console.log('PASS classic demo 1440×900 + 390×844: all four Core forms, local filter/sort/page, remote POST result, default cell escaping, destroy, actual XLSX/PDF browser downloads, offline file demo, mobile no horizontal overflow.');
 }finally{if(b)await b.close();child.kill();}
});
