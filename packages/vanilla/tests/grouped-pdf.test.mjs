import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';
import {createPdf} from '../dist/reports.js';

async function extract(bytes){
 assert.equal(Buffer.from(bytes.slice(0,4)).toString(),'%PDF');
 const d=await mkdtemp(join(tmpdir(),'xom-pdf-bands-'));
 try{
  const f=join(d,'report.pdf');await writeFile(f,bytes);
  const result=spawnSync('pdftotext',['-bbox-layout',f,'-'],{encoding:'utf8',maxBuffer:16*1024*1024});
  assert.equal(result.status,0,result.error?.message||result.stderr||'pdftotext is required for grouped PDF geometry checks');
  const pages=[...result.stdout.matchAll(/<page width="([^"]+)" height="([^"]+)">([\s\S]*?)<\/page>/g)].map(m=>({
   width:Number(m[1]),height:Number(m[2]),words:[...m[3].matchAll(/<word xMin="([^"]+)" yMin="([^"]+)" xMax="([^"]+)" yMax="([^"]+)">([^<]*)<\/word>/g)].map(w=>({x:Number(w[1]),y:Number(w[2]),right:Number(w[3]),bottom:Number(w[4]),text:w[5]}))
  }));
  assert(pages.length>0&&pages.every(p=>p.words.length>0));
  for(const p of pages)for(const w of p.words)assert(w.x>=0&&w.right<=p.width+.1&&w.y>=0&&w.bottom<=p.height+.1,'text lies outside page: '+w.text);
  return pages;
 }finally{await rm(d,{recursive:true,force:true})}
}
const words=pages=>pages.flatMap(p=>p.words.map(w=>w.text));
const word=(p,text)=>{const w=p.words.find(w=>w.text===text);assert(w,'missing '+text);return w};
const center=w=>(w.x+w.right)/2;
const rows=Array.from({length:75},(_,i)=>({id:'ID'+String(i).padStart(3,'0'),name:'NAME'+i,city:'CITY'+i,status:'STATUS'+i,amount:'AMOUNT'+i,paid:'PAID'+i,secret:'secret'}));
const columns=[{field:'id',title:'ID'},{title:'CUSTOMER',columns:[{field:'name',title:'Name'},{title:'DETAIL',columns:[{field:'city',title:'City'},{field:'status',title:'Status'}]}]},{title:'PAYMENT',columns:[{field:'amount',title:'Amount'},{field:'paid',title:'Paid'}]},{title:'HIDDEN',hidden:true,columns:['secret']}];
test('grouped PDF fits leaf widths, writes genuine nested colSpan bands and repeats exact headers vertically',async()=>{
 const opts={rows,columns,groupedHeaders:true,title:'Báo cáo',orientation:'landscape'};
 const pages=await extract(await createPdf(opts));assert(pages.length>1);
 for(const p of pages){
  const id=word(p,'ID'),name=word(p,'Name'),city=word(p,'City'),status=word(p,'Status'),amount=word(p,'Amount'),paid=word(p,'Paid');
  const customer=word(p,'CUSTOMER'),detail=word(p,'DETAIL'),payment=word(p,'PAYMENT');
  assert(customer.y<detail.y&&detail.y<name.y&&payment.y===customer.y);
  assert(id.x<name.x&&name.x<city.x&&city.x<status.x&&status.x<amount.x&&amount.x<paid.x);
  // Group labels are centered in the appropriate leaves, never a separate
  // horizontal page section. Check the actual positions extracted from PDF.
  assert(center(customer)>name.x&&center(customer)<amount.x);
  assert(center(detail)>city.x&&center(detail)<amount.x);
  assert(center(payment)>amount.x&&center(payment)<p.width-28);
  const first=p.words.find(w=>/^ID[0-9]+$/.test(w.text));assert(first&&first.y>id.y);
  assert(Math.abs(first.x-id.x)<.1);
 }
 const all=words(pages);for(let i=0;i<rows.length;i++){assert.equal(all.filter(s=>s===rows[i].id).length,1);for(const f of ['name','city','status','amount','paid'])assert.equal(all.filter(s=>s===rows[i][f]).length,1)}
 assert(!all.includes('HIDDEN')&&!all.includes('secret'));
 const flat=words(await extract(await createPdf({...opts,groupedHeaders:undefined})));assert(!flat.includes('CUSTOMER')&&!flat.includes('DETAIL'));assert(flat.includes('ID074'));
 const wideFields=Array.from({length:8},(_,i)=>({field:'wide'+i,title:'WIDE'+i,pdfWidth:180}));
 const wideRow=Object.fromEntries(wideFields.map((c,i)=>[c.field,'DATA'+i]));
 const fit=await extract(await createPdf({rows:[wideRow],columns:[{title:'FIT',columns:wideFields}],groupedHeaders:true}));
 assert.equal(fit.length,1);assert(words(fit).includes('FIT'));for(let i=0;i<8;i++)assert(words(fit).includes('DATA'+i));
 for(const w of fit[0].words.filter(w=>/^(?:DATA|WIDE)/.test(w.text)))assert(w.x>=28&&w.right<=fit[0].width-28+.1);
 const flatWide=await extract(await createPdf({rows:[wideRow],columns:wideFields}));assert(flatWide.length>1);
 for(let i=1;i<8;i++)assert.equal(words(flatWide).filter(w=>w==='DATA'+i).length,1);
 const firstOnly=await extract(await createPdf({...opts,repeatHeaders:false}));assert.equal(words(firstOnly).filter(w=>w==='CUSTOMER').length,1);assert(words(firstOnly).includes('ID074'));
 const empty=await extract(await createPdf({...opts,rows:[]}));assert.equal(empty.length,1);assert(words(empty).includes('CUSTOMER')&&words(empty).includes('Paid'));
 // Different group IDs with the same name and discontiguous leaves retain
 // distinct band cells; do not merge across a gap.
 const split=await extract(await createPdf({rows:rows.slice(0,1),groupedHeaders:true,columns:[{field:'id',headerPath:[{id:'a',title:'SAME'}]},'city',{field:'status',headerPath:[{id:'a',title:'SAME'}]},{field:'amount',headerPath:[{id:'b',title:'SAME'}]},{field:'paid',headerPath:[{id:'b',title:'SAME'}]}]}));
 assert.equal(words(split).filter(w=>w==='SAME').length,3);
 await assert.rejects(createPdf({...opts,horizontalPageBreak:true}),/require fit-page mode/);
 await assert.rejects(createPdf({...opts,groupedHeaders:'true'}),/Invalid groupedHeaders/);
 await assert.rejects(createPdf({rows,groupedHeaders:true,columns:[{field:'id',headerPath:[{id:'a',title:'A'}]},{field:'city',headerPath:[{id:'a',title:'B'}]}]}),/Conflicting report header band/);
 await assert.rejects(createPdf({rows,groupedHeaders:true,columns:[{title:'🦄',columns:['id','name']}]}),/font lacks characters/);
 await assert.rejects(createPdf({rows,groupedHeaders:true,columns:[{title:'MANY',columns:Array.from({length:30},(_,i)=>'f'+i)}]}),/Too many PDF columns/);
 await assert.rejects(createPdf({rows,groupedHeaders:true,columns:[{title:'very long title '.repeat(1400),columns:['id','name']}]}),/too tall/);
});
test('actual Chromium grouped PDF download follows final leaf event order, selection, remote scope and veto', {timeout:120000},async()=>{
 const {server,url}=await startServer();let browser;
 try{
  browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
  const p=await browser.newPage({viewport:{width:1280,height:900},acceptDownloads:true});const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url+'/demo/column-bands.html');await p.waitForSelector('tbody tr[data-row-id]');
  await p.evaluate(async()=>{
   const {exportGridPdf}=await import('/dist/reports.js');const {createGrid}=bandDemo;bandDemo.grid.destroy();
   const grid=createGrid('#grid',{dataSource:[{id:'ID001',name:'An',city:'Hue',status:'OPEN',amount:'MONEY',paid:'YES'}],columns:['id',{title:'CUSTOMER',columns:['name',{title:'DETAIL',columns:['city','status']}]},{title:'PAYMENT',columns:['amount','paid']}],cellSelection:'multiple',
    onPdfExport:e=>{window.exportPaths=e.columns.map(c=>[c.field,c.headerPath?.map(g=>g.title)]);if(window.cancelExport)e.preventDefault();if(window.dropStatus)e.columns=e.columns.filter(c=>c.field!=='status')}});
   window.pdfDemo={grid,exportGridPdf};grid.hideColumn('city');grid.reorderColumn('id',2);
   const btn=document.createElement('button');btn.id='download-grouped-pdf';btn.textContent='Xuất PDF nhóm';document.querySelector('main').append(btn);btn.onclick=()=>exportGridPdf(grid,{groupedHeaders:true,fileName:'grouped.pdf',title:'REPORT'});
  });
  const [download]=await Promise.all([p.waitForEvent('download'),p.locator('#download-grouped-pdf').click()]);assert.equal(download.suggestedFilename(),'grouped.pdf');
  const first=await extract(await readFile(await download.path()));assert.equal(first.length,1);assert(words(first).includes('DETAIL'));assert(!words(first).includes('city'));
  const f=first[0];assert(word(f,'name').x<word(f,'id').x&&word(f,'id').x<word(f,'status').x);
  await p.evaluate(()=>window.dropStatus=true);
  const [d2]=await Promise.all([p.waitForEvent('download'),p.locator('#download-grouped-pdf').click()]);const after=words(await extract(await readFile(await d2.path())));assert(!after.includes('DETAIL')&&!after.includes('OPEN')&&after.includes('CUSTOMER'));
  let count=0;const veto=()=>count++;p.on('download',veto);
  const vetoed=await p.evaluate(async()=>{window.cancelExport=true;window.dropStatus=false;const data=await pdfDemo.exportGridPdf(pdfDemo.grid,{groupedHeaders:true});return {data:Array.from(data),paths:window.exportPaths}});
  assert(vetoed.paths.some(([f,path])=>f==='status'&&path.join('/')==='CUSTOMER/DETAIL'));assert(words(await extract(Uint8Array.from(vetoed.data))).includes('DETAIL'));await p.waitForTimeout(250);assert.equal(count,0);p.off('download',veto);
  await p.evaluate(()=>{window.cancelExport=false;pdfDemo.grid.selectCells([{start:{id:'ID001',field:'amount'},end:{id:'ID001',field:'paid'}}])});
  const sel=await p.evaluate(async()=>Array.from(await pdfDemo.exportGridPdf(pdfDemo.grid,{scope:'selection',groupedHeaders:true,download:false})));const selected=words(await extract(Uint8Array.from(sel)));assert(selected.includes('PAYMENT')&&selected.includes('MONEY')&&!selected.includes('CUSTOMER')&&!selected.includes('id'));
  const remote=await p.evaluate(async()=>{const {DataSource,createGrid}=await import('/dist/index.js');const {exportGridPdf}=pdfDemo;pdfDemo.grid.destroy();let reads=0;
   const ds=new DataSource({pageSize:10,read:async(q,signal)=>{reads++;const r=await fetch('/api/orders',{method:'POST',body:JSON.stringify(q),headers:{'content-type':'application/json'},signal});return r.json()}});
   const g=createGrid('#grid',{dataSource:ds,columns:['id',{title:'CUSTOMER',columns:['customer','city']}]});await ds.fetch();const before=reads,rows=(await g.getExportData({scope:'page'})).rows;let refused=false;try{await exportGridPdf(g,{scope:'all',groupedHeaders:true,download:false})}catch{refused=true}
   return {before,after:reads,total:ds.total(),refused,ids:rows.map(r=>r.id),bytes:Array.from(await exportGridPdf(g,{groupedHeaders:true,download:false})),finalReads:reads}});
  assert.equal(remote.total,100000);assert.equal(remote.ids.length,10);assert(remote.refused);assert.equal(remote.before,remote.finalReads);assert.equal(remote.before,remote.after);
  const rem=words(await extract(Uint8Array.from(remote.bytes)));assert(rem.includes('CUSTOMER'));for(const id of remote.ids)assert(rem.includes(String(id)));assert.deepEqual(errors,[]);
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
