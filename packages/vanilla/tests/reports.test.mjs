import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createServer} from 'node:http';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {unzipSync,strFromU8} from 'fflate';
import {createExcel,createPdf,exportGridExcel,exportGridPdf,attachGridReports} from '../dist/reports.js';

const rows=[{id:'0012',customer:'Nguyễn Văn An',amount:125000,day:new Date(2026,11,27,8,30),paid:true},{id:'=1+1',customer:'Trần Bình',amount:30000,day:new Date(2026,11,28),paid:false}];
const columns=[{field:'id',title:'Mã'},{field:'customer',title:'Khách hàng'},{field:'amount',title:'Số tiền',excelFormat:'#,##0'},{field:'day',title:'Ngày'},{field:'paid',title:'Đã trả'}];
const config={rows,columns,title:'Báo cáo đơn hàng'};
test('real XLSX typed cells and inert formula-shaped input; PDF Unicode',async()=>{
 const x=await createExcel(config),pdf=await createPdf(config);const files=unzipSync(x);
 const xml=strFromU8(files['xl/worksheets/sheet1.xml']);
 assert.match(xml,/0012/);assert.match(xml,/=1\+1/);assert.doesNotMatch(xml,/<f[ >]/);
 assert.match(xml,/<v>125000<\/v>/);assert.match(xml,/<v>1<\/v>/);
 assert.equal(new TextDecoder().decode(pdf.slice(0,4)),'%PDF');
 const dir=await mkdtemp(join(tmpdir(),'xom-report-'));
 try{
  const xp=join(dir,'out.xlsx'), pp=join(dir,'out.pdf');await writeFile(xp,x);await writeFile(pp,pdf);
  if(spawnSync('python3',['-c','import openpyxl']).status===0){const py=spawnSync('python3',['-c',"import openpyxl,sys; w=openpyxl.load_workbook(sys.argv[1]); s=w.active; assert s['A3'].value=='0012' and s['A4'].value=='=1+1' and s['A4'].data_type=='s'; assert s['C3'].value==125000 and s['E3'].value is True",xp]);assert.equal(py.status,0,py.stderr.toString());}
  if(spawnSync('pdftotext',['-v']).status===0){const extracted=spawnSync('pdftotext',[pp,'-'],{encoding:'utf8'});assert.equal(extracted.status,0);assert.match(extracted.stdout,/Nguyễn Văn An/);assert.match(extracted.stdout,/Báo cáo đơn hàng/);}
 }finally{await rm(dir,{recursive:true,force:true})}
 await assert.rejects(createExcel({rows,columns:[]}),/No exportable columns/);
 await assert.rejects(createPdf({...config,rows:[{id:'🦄'}]}),/font lacks characters/);
});
test('grid report adapter requests scope once, preserves type/visible columns, propagates failure, clean toolbar unsubscribe',async()=>{
 let calls=[];const handlers=new Map();const grid={async getExportData(o){calls.push(o.scope);if(o.scope==='all')throw Error('Full remote export blocked');return {rows,columns}},addToolbarAction(label,handler){handlers.set(label,handler);return()=>handlers.delete(label)}};
 assert((await exportGridExcel(grid,{download:false})).length>100);
 assert((await exportGridPdf(grid,{download:false})).length>100);
 await assert.rejects(exportGridExcel(grid,{scope:'all',download:false}),/Full remote export blocked/);
 assert.deepEqual(calls,['page','page','all']);
 const detach=attachGridReports(grid,{excel:{download:false},pdf:{download:false}});assert.equal(handlers.size,2);await handlers.get('Excel')();detach();assert.equal(handlers.size,0);
});
test('actual Chromium classic module XLSX and PDF downloads with no legacy global or request', {timeout:60000}, async()=>{
 const root=resolve('dist');const server=createServer(async(req,res)=>{if(req.url==='/'){res.setHeader('content-type','text/html');return res.end('<!doctype html><meta charset=utf-8><button id=x>Excel</button><button id=p>PDF</button><script src="/xom-ui.iife.js"></script><script src="/xom-ui.reports.iife.js"></script>')};if(!['/xom-ui.iife.js','/xom-ui.reports.iife.js'].includes(req.url)){res.writeHead(404).end();return}res.setHeader('content-type','text/javascript');res.end(await readFile(resolve(root,'.'+req.url)))});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let b;
 try{b=await chromium.launch({executablePath:await sp.executablePath(),args:sp.args,headless:true});const page=await b.newPage({acceptDownloads:true});let urls=[],errors=[];page.on('request',r=>urls.push(r.url()));page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:'+server.address().port);
 await page.evaluate(()=>{const data={rows:[{id:'0012',customer:'Nguyễn Văn An',amount:125000}],columns:['id','customer','amount'],title:'Báo cáo'};document.querySelector('#x').onclick=()=>XomUIVanillaReports.saveExcel({...data,fileName:'don-hang.xlsx'});document.querySelector('#p').onclick=()=>XomUIVanillaReports.savePdf({...data,fileName:'don-hang.pdf'})});
 for(const [selector,ext] of [['#x','xlsx'],['#p','pdf']]){const [download]=await Promise.all([page.waitForEvent('download'),page.click(selector)]);assert.equal(download.suggestedFilename(),'don-hang.'+ext);const bytes=await readFile(await download.path());if(ext==='pdf')assert.equal(bytes.subarray(0,4).toString(),'%PDF');else assert.equal(bytes.subarray(0,2).toString(),'PK');}
 assert.equal(await page.evaluate(()=>typeof window.jQuery+'/'+typeof window.kendo),'undefined/undefined');assert(!urls.some(url=>/kendo|jquery/i.test(url)));assert.deepEqual(errors,[]);
 }finally{if(b)await b.close();await new Promise(r=>server.close(r))}
});

import {startServer} from '../demo/server.mjs';
test('native Grid downloads real XLSX/PDF and exports bounded remote windows without hidden rows/fetch-all', {timeout:120000}, async()=>{
 const {server,url}=await startServer();let browser;
 try {
  browser=await chromium.launch({executablePath:await sp.executablePath(),args:sp.args,headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true});
  const requests=[], errors=[];page.on('request',r=>requests.push(r.url()));page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);await page.getByRole('button',{name:'Excel',exact:true}).waitFor();
  assert(!requests.some(x=>x.endsWith('/dist/reports.js')),'report code must be lazy');
  for(const [name,ext] of [['Excel','xlsx'],['PDF','pdf']]){
   const [d]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name,exact:true}).click()]);
   const bytes=await readFile(await d.path());assert.equal(d.suggestedFilename(),'don-hang.'+ext);
   if(ext==='xlsx'){const xml=strFromU8(unzipSync(bytes)['xl/worksheets/sheet1.xml']);assert.match(xml,/Khách hàng/);assert.match(xml,/<v>1<\/v>/)}else assert.equal(bytes.subarray(0,4).toString(),'%PDF');
  }
  for(const mode of ['virtual','remote-group']){
   await page.click('[data-mode='+mode+']');
   await page.waitForFunction(()=>{const s=demo.grid.virtualState();return !!s&&!s.loading&&!s.error&&s.total>0});
   if(mode==='remote-group'){await page.locator('.xv-group-toggle[aria-expanded=false]').first().click();await page.waitForFunction(()=>{const s=demo.grid.virtualState();return !!s&&!s.loading&&!s.error&&s.total>10})}
   await page.waitForFunction(()=>document.querySelectorAll('tbody tr[data-row-id]').length>0);
   const result=await page.evaluate(async()=>{
    const reports=await import('/dist/reports.js'), before=demo.reads;
    const data=await demo.grid.getExportData({scope:'page'});
    const x=await reports.exportGridExcel(demo.grid,{scope:'page',download:false});
    let allError='';try{await reports.exportGridExcel(demo.grid,{scope:'all',download:false})}catch(e){allError=e.message}
    return {rows:data.rows.length,ids:data.rows.map(x=>x.id),before,after:demo.reads,allError,magic:[x[0],x[1]]};
   });
   assert(result.rows>0&&result.rows<100);assert(result.ids.every(Number.isFinite));assert.equal(result.before,result.after);
   assert.match(result.allError,/Full remote exports/);assert.deepEqual(result.magic,[80,75]);
  }
  assert.equal(await page.evaluate(()=>typeof window.jQuery+'/'+typeof window.kendo),'undefined/undefined');
  assert(!requests.some(url=>/kendo|jquery/i.test(url)));assert.deepEqual(errors,[]);
 } finally {if(browser)await browser.close();await new Promise(r=>server.close(r))}
});
