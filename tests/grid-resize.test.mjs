import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import chromiumBinary from '@sparticuz/chromium';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const bundle=await build({absWorkingDir:root,stdin:{contents:"import './src/core-widgets.js';import {installGrid} from './src/grid.js';installGrid(window.jQuery,window.kendo);",resolveDir:root},bundle:true,format:'iife',platform:'browser',target:'es2020',write:false,logLevel:'warning'});
const jquery=await readFile(path.join(root,'node_modules/jquery/dist/jquery.min.js'));
const css=await readFile(path.join(root,'src/grid.css'));
let requests=[];
const server=createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/jquery.js'){res.setHeader('Content-Type','text/javascript');return res.end(jquery)}
 if(url.pathname==='/bundle.js'){res.setHeader('Content-Type','text/javascript');return res.end(bundle.outputFiles[0].contents)}
 if(url.pathname==='/grid.css'){res.setHeader('Content-Type','text/css');return res.end(css)}
 if(url.pathname==='/range'){
  const skip=Number(url.searchParams.get('skip')??0),take=Number(url.searchParams.get('take')??100);
  requests.push({skip,take});
  const total=100000;
  const data=Array.from({length:Math.min(take,total-skip)},(_,i)=>({id:skip+i+1,name:'Record '+(skip+i+1),notes:'sample'}));
  res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({skip,take,total,data,revision:'same'}));
 }
 if(url.pathname==='/'){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/grid.css"><script src="/jquery.js"></script><script src="/bundle.js"></script><style>body{margin:8px;font:14px system-ui,sans-serif}#fixture{max-width:900px}</style><div id="fixture"></div>')}
 res.writeHead(404);res.end();
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:await chromiumBinary.executablePath(),args:[...chromiumBinary.args,'--no-sandbox'],headless:true});
const page=await browser.newPage({viewport:{width:1280,height:900}});page.setDefaultTimeout(6000);
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const close=(a,b,msg)=>assert.ok(Math.abs(a-b)<1.1,msg??('expected '+a+' approximately '+b));
const reset=async(overrides={})=>{
 await page.goto(base);await page.waitForFunction(()=>!!window.jQuery?.fn?.haoGrid);
 await page.evaluate(opts=>{
  window.rows=Array.from({length:25},(_,i)=>({id:i+1,name:i===0?'Hảo Nguyễn · A long customer name for AutoFit':('Customer '+(i+1)),notes:'Some wrapped notes for customer '+(i+1),amount:i+10,team:i%2?'South':'North'}));
  window.model={id:'id',fields:{id:{type:'number',editable:false},name:{type:'string'},notes:{type:'string'},amount:{type:'number'},team:{type:'string'}}};
  window.cols=[{field:'id',title:'ID',width:80,locked:true},{field:'name',title:'Customer name',width:210,locked:true,minResizableWidth:'75px',maxResizableWidth:600},{field:'notes',width:180},{field:'amount',width:100,resizable:false}];
  window.log=[];
  window.create=(options={})=>{
   $('#fixture').haoGrid({dataSource:{data:rows,pageSize:5,schema:{model}},columns:cols,resizable:{columns:true,rows:true,minRowHeight:28,maxRowHeight:180},height:540,pageable:true,sortable:true,columnMenu:true,selectable:'multiple,row',navigatable:true,columnResize(e){log.push(['col',e.column.field,e.oldWidth,e.newWidth])},rowResize(e){log.push(['row',this.dataItem(e.row).id,e.rows.length,e.oldHeight,e.newHeight]);},...options});
   return window.grid=$('#fixture').data('haoGrid');
  };
  window.measure=()=>Object.fromEntries(grid._visible().map(c=>[c.field,grid.theadNode.querySelector('th[data-col-key="'+c._key+'"]').getBoundingClientRect().width]));
  window.heights=()=>Array.from(grid.items()).map(row=>[grid.dataItem(row).id,row.getBoundingClientRect().height]);
  create(opts);
 },overrides);
 await page.waitForFunction(()=>grid.items().length>0);
};
async function locationOfColumn(field){
 const key=await page.evaluate(f=>grid.columns.find(c=>c.field===f)._key,field);
 return page.locator('[data-resize="'+key+'"]');
}
async function drag(locator,dx,dy,finish=true){
 const b=await locator.boundingBox();assert(b);
 const x=b.x+b.width/2, y=b.y+b.height/2;
 await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y+dy,{steps:5});
 await page.waitForTimeout(50);
 if(finish)await page.mouse.up();
}
try{
 await test('Exact column width after pointer drag, unaffected neighboring widths and locked offsets',async()=>{
  await reset();const old=await page.evaluate(()=>measure());
  const h=await locationOfColumn('id');
  await drag(h,90,0);
  const now=await page.evaluate(()=>measure());
  close(now.id,Math.round(old.id+90));
  for(const f of ['name','notes','amount'])close(now[f],old[f],f+' width changed unexpectedly');
  const res=await page.evaluate(()=>({table:grid.tableNode.getBoundingClientRect().width,left:Number.parseFloat(grid.theadNode.querySelector('th[data-col-key="'+grid.columns[1]._key+'"]').style.left),events:log.slice(),state:grid.getOptions().gridState}));
  close(res.table,Object.values(now).reduce((s,v)=>s+v,0));close(res.left,now.id);
  assert.equal(res.events.length,1);assert.equal(res.events[0][1],'id');close(res.events[0][2],old.id);close(res.events[0][3],now.id);
  assert.equal(res.state.columnLayout,'fixed');
  assert.equal(await page.evaluate(()=>grid.resizeColumn('notes',420)),true);
  const final=await page.evaluate(()=>measure());close(final.notes,420);
  await page.setViewportSize({width:390,height:844});
  await page.waitForTimeout(120);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.equal(await page.evaluate(()=>grid.contentNode.scrollWidth>grid.contentNode.clientWidth),true);
  close((await page.evaluate(()=>measure())).notes,420);
  await page.setViewportSize({width:1280,height:900});
 });
 await test('Canceled pointer preview and vetoed events leave exact prior layout and no leaked drag state',async()=>{
  await reset();const width=await page.evaluate(()=>measure().name);
  const h=await locationOfColumn('name');
  await drag(h, -65, 0, false);
  assert.ok(await page.evaluate(()=>measure().name)<width-30);
  assert.equal(await page.evaluate(()=>log.length),0);
  assert.equal(await page.locator('.hao-grid-size-indicator').count(),1);
  await page.keyboard.press('Escape');await page.mouse.up();
  close(await page.evaluate(()=>measure().name),width);
  assert.equal(await page.locator('.hao-grid-size-indicator').count(),0);
  assert.equal(await page.evaluate(()=>grid.node.classList.contains('hao-grid-resizing')||!!grid._sizing.drag),false);
  assert.equal(await page.evaluate(()=>{grid.bind('columnResize',e=>e.preventDefault());return grid.resizeColumn('name',75)}),false);
  close(await page.evaluate(()=>measure().name),width);
  await drag(h,-50,0,false);
  await page.evaluate(()=>grid.refresh());
  await page.mouse.up();
  close(await page.evaluate(()=>measure().name),width);
  assert.equal(await page.evaluate(()=>!!grid._sizing.drag),false);
 });
 await test('Double-click and keyboard auto-fit inspect header+content, respect bounds, preserve hidden and disabled handles',async()=>{
  await reset({width:640});
  assert.equal(await page.locator('th').filter({hasText:'amount'}).locator('[data-resize]').count(),0);
  assert.equal(await page.evaluate(()=>grid.resizeColumn('name',20)),true);close(await page.evaluate(()=>measure().name),75);
  const h=await locationOfColumn('name');await h.dblclick();
  const fitted=await page.evaluate(()=>{
   const c=grid.columns.find(c=>c.field==='name'), td=grid.items()[0].querySelector('td[data-field="name"]');
   const context=document.createElement('canvas').getContext('2d');context.font=getComputedStyle(td).font;
   return {actual:measure().name,natural:context.measureText(td.textContent).width+21,events:log.slice()};
  });
  assert.ok(fitted.actual>=fitted.natural-1,JSON.stringify(fitted));assert.ok(fitted.actual<=600);
  await h.focus();await h.press('Home');close(await page.evaluate(()=>measure().name),75);
  await h.press('ArrowRight');close(await page.evaluate(()=>measure().name),83);
  assert.equal(await h.getAttribute('aria-valuenow'),'83');
  await h.press('Enter');close(await page.evaluate(()=>measure().name),fitted.actual);
  await page.evaluate(()=>{grid.hideColumn('notes');window.hidden=grid.columns.find(c=>c.field==='notes').width;grid.autoFitColumns();});
  assert.equal(await page.evaluate(()=>grid.columns.find(c=>c.field==='notes').width===hidden),true);
  await page.evaluate(()=>{grid.showColumn('notes');grid.resizeColumn('name',1e6);});
  close(await page.evaluate(()=>measure().name),600);
 });
 await test('Selected rows resize together, clipping is exact and row auto-fit returns natural height',async()=>{
  await reset();const old=await page.evaluate(()=>heights());
  await page.evaluate(()=>grid.select(grid.items().slice(0,2)));
  const handle=page.locator('tr[data-row-key]').first().locator('[data-row-resize][role=separator]');
  await drag(handle,0,52);
  let actual=await page.evaluate(()=>heights());
  close(actual[0][1],Math.round(old[0][1]+52));close(actual[1][1],actual[0][1]);close(actual[2][1],old[2][1]);
  const ev=await page.evaluate(()=>log.find(x=>x[0]==='row'));assert.equal(ev[1],1);assert.equal(ev[2],2);
  assert.equal(await page.evaluate(()=>grid.resizeRow(0,10)),true);close((await page.evaluate(()=>heights()))[0][1],28);
  await page.evaluate(()=>grid.clearSelection());
  await handle.dblclick();
  actual=await page.evaluate(()=>heights());close(actual[0][1],old[0][1]);
  await handle.focus();await handle.press('ArrowDown');close((await page.evaluate(()=>heights()))[0][1],Math.round(old[0][1]+8));
  await handle.press('End');close((await page.evaluate(()=>heights()))[0][1],180);
  await page.evaluate(()=>grid.resetRowHeight(0));close((await page.evaluate(()=>heights()))[0][1],old[0][1]);
  assert.equal(await page.evaluate(()=>grid.select().length),0);
 });
 await test('Rows-only mode respects cancellation and persisted row sizes cannot enter local virtual mode',async()=>{
  await reset({resizable:{rows:true,minRowHeight:28,maxRowHeight:150}});
  assert.equal(await page.locator('[data-resize]').count(),0);
  const h=page.locator('tr[data-row-key] [data-row-resize][role=separator]').first();
  const old=await page.evaluate(()=>heights()[0][1]);
  await drag(h,0,35,false);assert.ok(await page.evaluate(()=>heights()[0][1])>old+20);
  await page.keyboard.press('Escape');await page.mouse.up();close(await page.evaluate(()=>heights()[0][1]),old);
  await page.evaluate(()=>grid.bind('rowResize',e=>e.preventDefault()));
  await drag(h,0,35);close(await page.evaluate(()=>heights()[0][1]),old);
  assert.deepEqual(await page.evaluate(()=>grid.getOptions().gridState.rowHeights),[]);
  await page.evaluate(()=>{grid.unbind('rowResize');grid.resizeRow(0,110);grid.setOptions({scrollable:{virtual:{rowHeight:36}}});});
  assert.equal(await page.locator('[data-row-resize]').count(),0);assert.equal(await page.evaluate(()=>grid.resizeRow(0,100)),false);
  assert.ok(await page.evaluate(()=>heights().every(([,h])=>Math.abs(h-36)<1.1)));
  await page.evaluate(()=>grid.setOptions({scrollable:true}));close(await page.evaluate(()=>heights()[0][1]),110);
 });
 await test('Sizing survives sort/page/reconfigure by stable ID; editing remains usable; new source clears row overrides',async()=>{
  await reset();
  await page.evaluate(()=>{grid.resizeColumn('name',333);grid.resizeRow(1,112);grid.dataSource.sort({field:'id',dir:'desc'});grid.dataSource.page(5)});
  let restored=await page.evaluate(()=>({h:heights().find(([id])=>id===2)?.[1],w:measure().name,state:grid.getOptions().gridState}));
  close(restored.h,112);close(restored.w,333);assert.deepEqual(restored.state.rowHeights,[{id:2,height:112}]);
  await page.evaluate(()=>{const o=grid.getOptions();grid.destroy();$('#fixture').haoGrid(o);window.grid=$('#fixture').data('haoGrid');});
  restored=await page.evaluate(()=>({h:heights().find(([id])=>id===2)?.[1],w:measure().name}));close(restored.h,112);close(restored.w,333);
  await page.evaluate(()=>{grid.setOptions({editable:'inline'});grid.resizeRow(grid.items().toArray().find(r=>grid.dataItem(r).id===2),28);grid.editRow(grid.items().toArray().find(r=>grid.dataItem(r).id===2))});
  const edit=page.locator('tr.hao-grid-editing-row input[name="name"]');assert.equal(await edit.count(),1);assert.ok((await edit.boundingBox()).height>=20);
  assert.equal(await page.evaluate(()=>grid.resizeRow(0,100)),false);
  await page.evaluate(()=>grid.cancelRow());close((await page.evaluate(()=>heights())).find(([id])=>id===2)[1],28);
  await page.evaluate(()=>grid.setDataSource({data:rows,schema:{model},pageSize:5}));
  assert.deepEqual(await page.evaluate(()=>grid.getOptions().gridState.rowHeights),[]);
  close(await page.evaluate(()=>measure().name),333);
 });
 await test('Grouping, nested headers and locked/detail cells remain functional with resizable rows',async()=>{
  await page.goto(base);await page.waitForFunction(()=>!!window.jQuery?.fn?.haoGrid);
  await page.evaluate(()=>{
   $('#fixture').haoGrid({dataSource:{data:[{id:1,team:'North',amount:8},{id:2,team:'South',amount:9}],schema:{model:{id:'id'}},group:[{field:'team',aggregates:[{field:'amount',aggregate:'sum'}]}]},columns:[{title:'Order',columns:[{field:'id',locked:true},{field:'team'}]},{field:'amount',groupFooterTemplate:'#: sum #'}],resizable:{rows:true,columns:true},groupable:true,detailTemplate:'<b>Details</b>'});
   window.grid=$('#fixture').data('haoGrid');
  });
  assert.equal(await page.locator('.hao-grid-group-row').count(),2);
  assert.equal(await page.locator('.hao-grid-group-row [data-row-resize]').count(),0);
  assert.equal(await page.locator('.hao-grid-group-footer [data-row-resize]').count(),0);
  await page.evaluate(()=>{grid.resizeRow(0,88);grid.resizeColumn('amount',280);grid.expandRow(grid.items()[0])});
  close(await page.evaluate(()=>grid.items()[0].getBoundingClientRect().height),88);
  assert.equal(await page.locator('.hao-grid-detail-row').count(),1);
  const toggler=page.locator('.hao-grid-group-row button[data-action=toggleGroup]').first();await toggler.click();await toggler.click();
  close(await page.evaluate(()=>grid.items()[0].getBoundingClientRect().height),88);
  assert.equal(await page.locator('.hao-grid-detail-row').count(),1);
 });
 await test('Remote virtual 100k logical positions remain unchanged after columns resize, variable-row handles/API disabled',async()=>{
  await page.goto(base);await page.waitForFunction(()=>!!window.jQuery?.fn?.haoGrid);
  await page.evaluate(()=>{
   $('#fixture').haoGrid({columns:[{field:'id',locked:true,width:90},{field:'name',width:150},{field:'notes',width:120}],height:450,resizable:{columns:true,rows:true},dataSource:{serverPaging:true,serverSorting:true,serverFiltering:true,pageSize:100,transport:{read:{url:'/range'}},schema:{data:'data',total:'total',model:{id:'id'}}},scrollable:{virtual:{remote:true,rowHeight:36,pageSize:100,snapshotField:'revision'}}});
   window.grid=$('#fixture').data('haoGrid');
  });
  await page.waitForFunction(()=>grid.virtualState().total===100000&&grid.items().length>0);
  await page.evaluate(()=>grid.scrollToIndex(50000));
  await page.waitForFunction(()=>Array.from(grid.items()).some(r=>grid.dataItem(r).id===50001));
  const old=await page.evaluate(()=>({index:grid.virtualState().firstIndex,scroll:grid.contentNode.scrollTop}));
  const before=requests.length;
  assert.equal(await page.evaluate(()=>grid.resizeColumn('name',320)),true);
  assert.equal(await page.evaluate(()=>grid.resizeRow(0,100)),false);
  assert.equal(await page.evaluate(()=>grid.autoFitRows()),false);
  assert.equal(await page.locator('[data-row-resize]').count(),0);
  await page.waitForTimeout(100);
  const final=await page.evaluate(()=>({index:grid.virtualState().firstIndex,scroll:grid.contentNode.scrollTop,heights:Array.from(grid.items()).map(r=>r.getBoundingClientRect().height),state:grid.virtualState()}));
  assert.equal(final.index,old.index);close(final.scroll,old.scroll);assert.ok(final.heights.every(h=>Math.abs(h-36)<1.1));
  assert.equal(requests.length,before);assert.ok(requests.every(q=>q.take===100));
  await page.evaluate(()=>grid.scrollToIndex(99999));await page.waitForFunction(()=>Array.from(grid.items()).some(r=>grid.dataItem(r).id===100000));
 });
 await test('Mobile touch: actual CDP touch drags resize without leaking page overflow',async()=>{
  const phone=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  phone.on('pageerror',e=>errors.push(e.message));
  try{
   await phone.goto(base);await phone.waitForFunction(()=>!!window.jQuery?.fn?.haoGrid);
   await phone.evaluate(()=>{
    $('#fixture').haoGrid({dataSource:{data:[{id:1,name:'Hảo'},{id:2,name:'Nguyễn'}],schema:{model:{id:'id'}}},columns:[{field:'id',width:85},{field:'name',width:120}],height:420,resizable:{columns:true,rows:true}});
    window.grid=$('#fixture').data('haoGrid');
   });
   const client=await phone.context().newCDPSession(phone);
   const touch=async(locator,dx,dy)=>{
    const b=await locator.boundingBox();assert(b);const x=b.x+b.width/2,y=b.y+b.height/2;
    const dispatch=(type,points)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:points});
    await dispatch('touchStart',[{x,y,id:1}]);
    for(let i=1;i<=5;i++)await dispatch('touchMove',[{x:x+dx*i/5,y:y+dy*i/5,id:1}]);
    await dispatch('touchEnd',[]);
   };
   const w=await phone.evaluate(()=>grid.theadNode.querySelector('th').getBoundingClientRect().width);
   await touch(phone.locator('[data-resize]').first(),50,0);
   close(await phone.evaluate(()=>grid.theadNode.querySelector('th').getBoundingClientRect().width),Math.round(w+50));
   const h=await phone.evaluate(()=>grid.items()[0].getBoundingClientRect().height);
   await touch(phone.locator('[data-row-resize][role=separator]').first(),0,40);
   close(await phone.evaluate(()=>grid.items()[0].getBoundingClientRect().height),Math.round(h+40));
   const handle=phone.locator('[data-row-resize][role=separator]').first();
   for(let i=0;i<2;i++){const b=await handle.boundingBox();const x=b.x+b.width/2,y=b.y+b.height/2;await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
   close(await phone.evaluate(()=>grid.items()[0].getBoundingClientRect().height),Math.round(h));
   assert.equal(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   assert.equal(await phone.evaluate(()=>grid.contentNode.scrollWidth>grid.contentNode.clientWidth),true);
  }finally{await phone.close()}
 });
 assert.deepEqual(errors,[]);
}finally{await browser.close();await new Promise(r=>server.close(r))}
