import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';import sp from '@sparticuz/chromium';
import {readFile,mkdir} from 'node:fs/promises';
import {strFromU8,unzipSync} from 'fflate';
import {startServer} from '../demo/server.mjs';
const browserCase=async(fn,mobile=false)=>{const {server,url}=await startServer();let browser;try{
 browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:850},isMobile:mobile,hasTouch:mobile,acceptDownloads:true});
 await p.goto(url+'/demo/grid-source.html');await p.evaluate(async()=>{const x=await import('/dist/index.js'),reports=await import('/dist/reports.js');document.body.replaceChildren();const host=document.createElement('div');host.id='reportGrid';document.body.append(host);window.exp={x,reports,host,events:[],cancel:false};});
 await fn(p);
 }finally{await browser?.close();await new Promise(r=>server.close(r))}};
test('CSV export event customizes actual toolbar file, vetoes download and protects raw data',async()=>browserCase(async p=>{
 await p.evaluate(()=>{const e=exp;e.g=e.x.createGrid(e.host,{dataSource:[{id:1,name:'=1+1'},{id:2,name:'An'}],columns:['id','name'],onCsvExport(ev){e.events.push({same:ev.sender===e.g,scope:ev.scope});ev.csv=ev.csv.replace('"name"','"Tên"');ev.fileName='bao-cao.csv';if(e.cancel)ev.preventDefault()}})});
 await p.locator('#reportGrid tbody tr[data-row-id="1"]').waitFor();
 const [d]=await Promise.all([p.waitForEvent('download'),p.getByRole('button',{name:'CSV',exact:true}).click()]);assert.equal(d.suggestedFilename(),'bao-cao.csv');const csv=(await readFile(await d.path())).toString();assert.equal(csv,'\uFEFF"id","Tên"\r\n"1","\'=1+1"\r\n"2","An"');
 assert.deepEqual(await p.evaluate(()=>exp.events),[{same:true,scope:'all'}]);assert.match(await p.evaluate(()=>exp.g.exportCsv()),/"name"/);assert.equal(await p.evaluate(()=>exp.events.length),1);
 let downloads=0;p.on('download',()=>downloads++);await p.evaluate(()=>{exp.cancel=true});assert.equal(await p.evaluate(()=>exp.g.saveAsCSV()),null);await p.getByRole('button',{name:'CSV',exact:true}).click();await p.waitForFunction(()=>exp.events.length===3);assert.equal(downloads,0);
 assert.equal(await p.evaluate(()=>exp.g.dataSource.get(1).name),'=1+1');
 await p.evaluate(()=>{exp.g.destroy();exp.g=exp.x.createGrid(exp.host,{dataSource:[{id:1,name:'A'}],columns:['id','name'],onCsvExport(e){e.fileName='../bad.csv'}})});assert.match(await p.evaluate(()=>exp.g.saveAsCSV().then(()=>'',e=>e.message)),/Invalid CSV/);
 await p.evaluate(()=>{exp.g.destroy();exp.g=exp.x.createGrid(exp.host,{dataSource:[{id:1,name:'A'}],columns:['id','name'],onCsvExport:async()=>{}})});assert.match(await p.evaluate(()=>exp.g.saveAsCSV().then(()=>'',e=>e.message)),/synchronously/);assert.equal(downloads,0);
}));
test('Excel and PDF export events customize typed reports, prevent real downloads and preserve Grid data',async()=>browserCase(async p=>{
 await p.evaluate(()=>{const e=exp;e.g=e.x.createGrid(e.host,{dataSource:[{id:1,name:'=1+1',amount:123.45},{id:2,name:'Bình',amount:20}],columns:['id','name','amount'],onExcelExport(ev){e.events.push(['excel',ev.sender===e.g,ev.scope]);ev.options.fileName='doanh-thu.xlsx';ev.options.sheetName='Doanh thu';ev.rows[0].amount=987.65;ev.columns=ev.columns.filter(c=>c.field!=='id');if(e.cancel)ev.preventDefault()},onPdfExport(ev){e.events.push(['pdf',ev.sender===e.g,ev.scope]);ev.options.fileName='doanh-thu.pdf';ev.options.title='Báo cáo tùy chỉnh';ev.options.orientation='landscape';if(e.cancel)return false}});e.reports.attachGridReports(e.g,{excel:{scope:'all'},pdf:{scope:'all'}})});
 await p.locator('#reportGrid tbody tr[data-row-id="1"]').waitFor();
 for(const [name,ext] of [['Excel','xlsx'],['PDF','pdf']]){
  const [d]=await Promise.all([p.waitForEvent('download'),p.getByRole('button',{name,exact:true}).click()]);assert.equal(d.suggestedFilename(),'doanh-thu.'+ext);const bytes=await readFile(await d.path());
  if(ext==='xlsx'){const z=unzipSync(bytes),sheet=strFromU8(z['xl/worksheets/sheet1.xml']);assert.match(sheet,/<v>987.65<\/v>/);assert.match(sheet,/=1\+1/);assert.doesNotMatch(sheet,/<f[ >]/);assert.match(strFromU8(z['xl/workbook.xml']),/Doanh thu/);assert.doesNotMatch(sheet,/<t[^>]*>id<\/t>/)}else{assert.equal(bytes.subarray(0,4).toString(),'%PDF');const box=bytes.toString('latin1').match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/);assert(box);assert(Math.abs(Number(box[1])-841.89)<0.01);assert(Math.abs(Number(box[2])-595.28)<0.01)}
 }
 assert.deepEqual(await p.evaluate(()=>exp.events),[['excel',true,'all'],['pdf',true,'all']]);assert.equal(await p.evaluate(()=>exp.g.dataSource.get(1).amount),123.45);
 let count=0;p.on('download',()=>count++);const results=await p.evaluate(async()=>{const e=exp;e.cancel=true;const excel=await e.reports.exportGridExcel(e.g),pdf=await e.reports.exportGridPdf(e.g);return {excel:[excel[0],excel[1]],pdf:[...pdf.slice(0,4)],events:e.events.length}});assert.deepEqual(results,{excel:[80,75],pdf:[37,80,68,70],events:4});assert.equal(count,0);
 await p.evaluate(async()=>{const e=exp;e.cancel=false;await e.reports.exportGridExcel(e.g,{download:false});await e.reports.exportGridPdf(e.g,{download:false})});assert.equal(count,0);assert.equal(await p.evaluate(()=>exp.events.length),6);
 await mkdir('artifacts',{recursive:true});await p.screenshot({path:'artifacts/alpha34-report-events-mobile.png'});
},true));
test('Remote export events only receive bounded settled page, reject full remote and active editor',async()=>browserCase(async p=>{
 const requests=[];p.on('request',r=>{if(r.url().endsWith('/api/orders'))requests.push(r.postDataJSON())});
 await p.evaluate(()=>{const e=exp;e.g=e.x.createGrid(e.host,{dataSource:{read:async(q,s)=>{const r=await fetch('/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(q),signal:s});return r.json()},pageSize:5},columns:['id','customer','amount'],onExcelExport(ev){e.events.push([ev.scope,ev.rows.length])},onCsvExport(ev){e.events.push([ev.scope,ev.csv.split('\r\n').length])}})});
 await p.waitForFunction(()=>exp.g.dataSource.snapshot.settled);const before=requests.length;assert.equal(before,1);
 const results=await p.evaluate(async()=>{const e=exp;await e.reports.exportGridExcel(e.g,{download:false});await e.g.saveAsCSV({download:false});let failures=[];for(const action of [()=>e.reports.exportGridExcel(e.g,{scope:'all',download:false}),()=>e.g.saveAsCSV({scope:'all',download:false})])try{await action()}catch(err){failures.push(err.message)}return {events:e.events,failures}});assert.deepEqual(results.events,[['page',5],['page',6]]);assert(results.failures.every(x=>x.includes('Full remote exports')));assert.equal(requests.length,before);
 await p.evaluate(()=>{const e=exp;e.g.destroy();e.g=e.x.createGrid(e.host,{dataSource:[{id:1,name:'A'}],columns:['id','name'],editable:true});e.g.editRow(1)});
 assert.match(await p.evaluate(()=>exp.g.saveAsCSV({download:false}).then(()=>'',e=>e.message)),/Save or cancel/);
}));
