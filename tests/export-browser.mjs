// Manual real Chromium download smoke: node tests/export-browser.mjs
// Kept separate from concurrent unit-test Chromium workloads.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdtemp,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import chromiumBinary from '@sparticuz/chromium';
import { chromium } from 'playwright-core';
import { unzipSync,strFromU8 } from 'fflate';

const project=fileURLToPath(new URL('..',import.meta.url));
const bundle=await build({stdin:{contents:`
import {saveExcel,savePdf,saveCsv} from './src/grid-export.js';
const options={title:'Báo cáo tháng 12',columns:[{field:'person',title:'Tên nhân viên'},{field:'amount',title:'Số tiền',format:'{0:n2}'},{field:'paidAt',title:'Ngày',format:'{0:dd/MM/yyyy}'},{field:'formula',title:'Ghi chú'}], rows:[{person:'Hảo Nguyễn',amount:1234.5,paidAt:new Date(2026,11,27),formula:'=1+1'}]};
window.addEventListener('load',()=>{
 for(const [id,fn,ext] of [['excel',saveExcel,'xlsx'],['pdf',savePdf,'pdf'],['csv',saveCsv,'csv']]) {
  document.getElementById(id).addEventListener('click',async()=>{
   await fn({...options,fileName:'bao-cao.'+ext});
   document.getElementById('status').textContent=id+' done';
  });
 }
});`,resolveDir:project,loader:'js'},bundle:true,write:false,platform:'browser',format:'iife'});
const server=createServer((req,res)=>{
 if(req.url==='/app.js') {res.writeHead(200,{'Content-Type':'application/javascript; charset=utf-8'});res.end(bundle.outputFiles[0].contents);return;}
 if(req.url==='/') {res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end('<!doctype html><meta charset="utf-8"><button id="excel">Excel</button><button id="pdf">PDF</button><button id="csv">CSV</button><output id="status"></output><script src="/app.js"></script>');return;}
 res.writeHead(404);res.end();
});
const temp=await mkdtemp(join(tmpdir(),'hao-export-browser-'));
let browser;
try {
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 browser=await chromium.launch({executablePath:await chromiumBinary.executablePath(),headless:true,args:[...chromiumBinary.args,'--no-sandbox','--disable-dev-shm-usage']});
 const context=await browser.newContext({acceptDownloads:true});
 const page=await context.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port);
 for(const [label,ext] of [['Excel','xlsx'],['PDF','pdf'],['CSV','csv']]) {
  const [download]=await Promise.all([page.waitForEvent('download',{timeout:60_000}),page.getByRole('button',{name:label,exact:true}).click()]);
  assert.equal(download.suggestedFilename(),'bao-cao.'+ext);
  const path=join(temp,'download.'+ext);
  await download.saveAs(path);
  assert.equal(await download.failure(),null);
  const data=await readFile(path);
  assert.ok(data.length>90);
  if(ext==='xlsx'){
   const sheet=strFromU8(unzipSync(data)['xl/worksheets/sheet1.xml']);
   assert.match(sheet,/Hảo Nguyễn/);assert.match(sheet,/t="n"><v>1234.5<\/v>/);
   assert.match(sheet,/t="inlineStr"><is><t xml:space="preserve">=1\+1/);
  } else if(ext==='pdf') assert.equal(data.subarray(0,4).toString(),'%PDF');
  else {assert.deepEqual([...data.subarray(0,3)],[0xef,0xbb,0xbf]);assert.match(data.toString(),/"'=1\+1"/);}
  console.log(`Chromium downloaded ${label}: ${data.length.toLocaleString()} bytes, validated file signature and content`);
 }
 assert.deepEqual(errors,[]);
 console.log('PASS real Chromium: XLSX, PDF, CSV anchor downloads; no page errors.');
} finally {
 await browser?.close();
 server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
 await rm(temp,{recursive:true,force:true});
}
