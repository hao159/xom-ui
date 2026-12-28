import test from 'node:test';
import assert from 'node:assert/strict';
import {unzipSync,strFromU8} from 'fflate';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {chromium} from 'playwright-core';import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';
import {createExcel,exportGridExcel} from '../dist/reports.js';
const xml=bytes=>strFromU8(unzipSync(bytes)['xl/worksheets/sheet1.xml']);
const merged=s=>[...s.matchAll(/<mergeCell ref="([^"]+)"/g)].map(x=>x[1]);
const rows=[{id:'0012',customer:'Nguyễn An',city:'Huế',status:'Mới',amount:125000,paid:true,ignored:'secret'}];
const columns=[{field:'id',title:'Mã'},{title:'Khách hàng',columns:['customer',{title:'Địa chỉ',columns:['city','status']}]},{title:'Thanh toán',columns:['amount','paid']},{title:'Ẩn',hidden:true,columns:['ignored']}];
test('grouped XLSX writes valid merged bands, leaf autofilter row, correct freeze and typed cells; flat remains default',async()=>{
 const opts={rows,columns,title:'Báo cáo',groupedHeaders:true};
 const data=await createExcel(opts),s=xml(data);
 assert.deepEqual(merged(s),['A1:F1','B2:D2','E2:F2','C3:D3']);
 assert.match(s,/dimension ref="A1:F5"/);assert.match(s,/ySplit="4" topLeftCell="A5"/);assert.match(s,/autoFilter ref="A4:F5"/);
 assert.match(s,/<c r="A5"[^>]*>[\s\S]*?0012/);assert.match(s,/<c r="E5"[^>]*><v>125000<\/v>/);assert.match(s,/<c r="F5"[^>]*t="b"><v>1<\/v>/);
 assert.doesNotMatch(s,/secret|ignored|<f[ >]/);
 const flat=xml(await createExcel({...opts,groupedHeaders:false}));assert.deepEqual(merged(flat),['A1:F1']);assert.match(flat,/autoFilter ref="A2:F3"/);
 const noOptions=xml(await createExcel({rows,columns:[{title:'=1+1',columns:['id','amount']}],groupedHeaders:true,filterable:false,freezeHeader:false}));assert.deepEqual(merged(noOptions),['A1:B1']);assert.match(noOptions,/=1\+1/);assert.doesNotMatch(noOptions,/<f[ >]|<autoFilter |<pane /);
 const d=await mkdtemp(join(tmpdir(),'xom-bands-'));try{const file=join(d,'group.xlsx');await writeFile(file,data);
 if(spawnSync('python3',['-c','import openpyxl']).status===0){const p=spawnSync('python3',['-c',"import openpyxl,sys; s=openpyxl.load_workbook(sys.argv[1]).active; assert set(map(str,s.merged_cells.ranges))=={'A1:F1','B2:D2','E2:F2','C3:D3'}; assert s.freeze_panes=='A5'; assert s.auto_filter.ref=='A4:F5'; assert s['A5'].value=='0012' and s['E5'].value==125000 and s['F5'].value is True",file]);assert.equal(p.status,0,p.stderr.toString())}
 }finally{await rm(d,{recursive:true,force:true})}
 const split=xml(await createExcel({rows,groupedHeaders:true,columns:[{field:'id',headerPath:[{id:'a',title:'Same'}]},'city',{field:'status',headerPath:[{id:'a',title:'Same'}]},{field:'amount',headerPath:[{id:'b',title:'Same'}]},{field:'paid',headerPath:[{id:'b',title:'Same'}]}]}));
 assert.deepEqual(merged(split),['D1:E1']); // equal labels and nonadjacent positions do not merge
 await assert.rejects(createExcel({rows,groupedHeaders:true,columns:[{field:'id',headerPath:[{id:'a',title:'A'}]},{field:'city',headerPath:[{id:'a',title:'B'}]}]}),/Conflicting report header band/);
 await assert.rejects(createExcel({rows,groupedHeaders:true,columns:[{title:'A',columns:[{field:'id',headerPath:[{id:'a',title:'B'}]}]}]}),/Ambiguous report header path/);
 await assert.rejects(createExcel({rows,groupedHeaders:true,columns:[{title:'Empty',columns:[]},'id']}),/Invalid report column group/);
 await assert.rejects(createExcel({rows,groupedHeaders:true,columns:[{title:'A',columns:['id']},{field:'paid',headerPath:[{id:'xom-direct:1',title:'A'}]}]}),/Ambiguous report header path/);
 const cyclic=[];cyclic.push({title:'Cycle',columns:cyclic});await assert.rejects(createExcel({rows,groupedHeaders:true,columns:cyclic}),/Invalid export columns/);
});
test('actual browser grouped export follows visible order and export event override, preserves selected/remote scope and veto',async()=>{
 const {server,url}=await startServer();let b;try{
 b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});const p=await b.newPage({viewport:{width:1280,height:900},acceptDownloads:true});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/column-bands.html');await p.waitForSelector('tbody tr[data-row-id]');
 await p.evaluate(async()=>{const {exportGridExcel}=await import('/dist/reports.js');const {createGrid}=bandDemo;bandDemo.grid.destroy();
 const rows=[{id:'0012',name:'An',city:'Huế',status:'Mới',amount:125000,paid:true}];const columns=['id',{title:'Khách',columns:['name',{title:'Chi tiết',columns:['city','status']}]},{title:'Tiền',columns:['amount','paid']}];
 const grid=createGrid('#grid',{dataSource:rows,columns,cellSelection:'multiple',onExcelExport:e=>{window.exportHeaders=e.columns.map(c=>[c.field,c.headerPath?.map(g=>g.title)]);if(window.cancelExport)e.preventDefault();if(window.dropStatus)e.columns=e.columns.filter(c=>c.field!=='status')}});
 window.reportDemo={grid,columns,exportGridExcel};grid.hideColumn('city');grid.reorderColumn('id',2);const button=document.createElement('button');button.id='download-grouped';button.textContent='Xuất Excel nhóm';document.querySelector('main').append(button);button.onclick=()=>exportGridExcel(grid,{groupedHeaders:true,fileName:'grouped.xlsx',title:'Giao dịch'})});
 const [download]=await Promise.all([p.waitForEvent('download'),p.locator('#download-grouped').click()]);assert.equal(download.suggestedFilename(),'grouped.xlsx');const data=await readFile(await download.path()),s=xml(data);
 const ordered=await p.evaluate(()=>reportDemo.grid.getColumnGroups());assert.equal(ordered.find(g=>g.title==='Khách').visibleFields.length,2);assert.deepEqual(merged(s),['A1:E1','D2:E2']);assert.match(s,/autoFilter ref="A4:E5"/);assert.doesNotMatch(s,/>city</);
 // Event may remove a column; grouping must be recalculated from the final leaf payload.
 await p.evaluate(()=>{window.dropStatus=true});
 const [d2]=await Promise.all([p.waitForEvent('download'),p.locator('#download-grouped').click()]);const s2=xml(await readFile(await d2.path()));assert.deepEqual(merged(s2),['A1:D1','C2:D2']);assert.doesNotMatch(s2,/>status</);
 let vetoDownloads=0;const vetoListener=()=>vetoDownloads++;p.on('download',vetoListener);const eventResult=await p.evaluate(async()=>{window.dropStatus=false;window.cancelExport=true;const result=await reportDemo.exportGridExcel(reportDemo.grid,{groupedHeaders:true});return {size:result.length,headers:window.exportHeaders}});assert(eventResult.size>100);assert(eventResult.headers.some(([f,path])=>f==='status'&&path.join('/')==='Khách/Chi tiết'));await p.waitForTimeout(250);assert.equal(vetoDownloads,0);p.off('download',vetoListener);
 await p.evaluate(()=>{window.cancelExport=false;reportDemo.grid.selectCells([{start:{id:'0012',field:'amount'},end:{id:'0012',field:'paid'}}])});
 const selection=await p.evaluate(async()=>Array.from(await reportDemo.exportGridExcel(reportDemo.grid,{groupedHeaders:true,scope:'selection',download:false})));const selected=xml(Uint8Array.from(selection));assert.deepEqual(merged(selected),['A1:B1']);assert.match(selected,/autoFilter ref="A2:B3"/);assert.doesNotMatch(selected,/>name</);
 // A true remote provider returns only the verified page; grouped header export must never request all.
 const remote=await p.evaluate(async()=>{const {DataSource,createGrid}=await import('/dist/index.js');const {exportGridExcel}=reportDemo;reportDemo.grid.destroy();const ds=new DataSource({pageSize:10,read:async(q,signal)=>{const r=await fetch('/api/orders',{method:'POST',body:JSON.stringify(q),headers:{'content-type':'application/json'},signal});return r.json()}});const g=createGrid('#grid',{dataSource:ds,columns:['id',{title:'Khách',columns:['customer','city']}]});window.remoteReport={g,ds};await ds.fetch();let refused=false;try{await exportGridExcel(g,{scope:'all',groupedHeaders:true,download:false})}catch{refused=true}return {refused,bytes:Array.from(await exportGridExcel(g,{groupedHeaders:true,download:false})),total:ds.total()}});
 assert.equal(remote.total,100000);assert.equal(remote.refused,true);const rem=xml(Uint8Array.from(remote.bytes));assert.match(rem,/autoFilter ref="A2:C12"/);assert.deepEqual(merged(rem),['B1:C1']);assert.deepEqual(errors,[]);
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});
