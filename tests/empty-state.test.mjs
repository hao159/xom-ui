import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import chromiumBinary from '@sparticuz/chromium';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {buildThemeVariablesCSS} from '../src/theme-tokens.js';
const root=fileURLToPath(new URL('../',import.meta.url));
const bundle=await build({absWorkingDir:root,stdin:{contents:"import './src/core-widgets.js';import './src/cultures-vi.js';import * as H from './src/runtime.js';H.finishInstall(window.jQuery);window.H=H;",resolveDir:root},bundle:true,format:'iife',platform:'browser',target:'es2020',write:false,logLevel:'warning'});
const jquery=await readFile(path.join(root,'node_modules/jquery/dist/jquery.min.js'));
const css=await readFile(path.join(root,'node_modules/@progress/kendo-theme-default/dist/default-main.css'),'utf8')+await readFile(path.join(root,'src/grid.css'),'utf8')+buildThemeVariablesCSS()+await readFile(path.join(root,'src/theme.css'),'utf8');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const requests=[];let mode='empty',latency=0,readGate=null;
const server=createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname==='/'){res.writeHead(200,{'content-type':'text/html'});res.end('<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/grid.css"><script src="/jquery.js"></script><script src="/bundle.js"></script><main style="width:100%;padding:16px;box-sizing:border-box"><div id="g"></div><div id="fixture"></div><input id="dd"><input id="combo"><input id="auto"><select id="multi" multiple></select></main></html>');return}
  if(url.pathname==='/jquery.js'){res.writeHead(200,{'content-type':'text/javascript'});res.end(jquery);return}
  if(url.pathname==='/bundle.js'){res.writeHead(200,{'content-type':'text/javascript'});res.end(bundle.outputFiles[0].contents);return}
  if(url.pathname==='/grid.css'){res.writeHead(200,{'content-type':'text/css'});res.end(css);return}
  const q=url.pathname==='/grouped'?JSON.parse(await Array.fromAsync(req).then(x=>Buffer.concat(x).toString())):JSON.parse(url.searchParams.get('q')??'{}');
  const current=mode;requests.push({kind:url.pathname,q,current});
  if(readGate)await readGate;
  if(latency||current==='delayed')await wait(latency||300);
  if(current==='denied'||current==='error'){res.writeHead(current==='denied'?403:500,{'content-type':'application/json'});res.end(JSON.stringify({message:'Synthetic unavailable'}));return}
  const filtered=q.filter?.filters?.length>0,total=current==='partial'?100:current==='rows'&&!filtered?100000:0;
  let data=current==='rows'&&!filtered?Array.from({length:Math.min(q.take??100,total-(q.skip??0))},(_,i)=>({id:(q.skip??0)+i+1,name:'Order'})):[];
  if(url.pathname==='/grouped'){
    res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify({requestId:q.requestId,skip:q.skip,take:q.take,total:0,recordTotal:0,revision:'empty-test',aggregates:{},rows:[]}));return;
  }
  res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify({data,total,skip:q.skip??0,take:q.take??100,groups:[],aggregates:{},revision:'empty-test'}));
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:await chromiumBinary.executablePath(),args:[...chromiumBinary.args,'--no-sandbox'],headless:true});
const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});page.setDefaultTimeout(6000);
const errors=[];page.on('pageerror',e=>errors.push(e.message));
async function reset(){
 mode='empty';latency=0;requests.length=0;errors.length=0;
 await page.goto(base);
 await page.evaluate(()=>{
  window.dsConfig={serverPaging:true,serverSorting:true,serverFiltering:true,pageSize:100,transport:{read:{url:'/data',dataType:'json'},parameterMap:data=>({q:JSON.stringify(data)})},schema:{data:'data',total:'total',model:{id:'id',fields:{id:{type:'number'},name:{type:'string'}}}}};
  window.gridOptions={columns:['id','name'],height:340,pageable:{refresh:true},filterable:{mode:'row'}};
  window.makeGrid=(options)=>{const old=$('#g').data('xomGrid');old?.destroy();$('#g').xomGrid({...gridOptions,...options});return window.grid=$('#g').data('xomGrid')};
 });
}
const kind=k=>page.waitForFunction(k=>document.querySelector('#g .xom-empty-state')?.dataset.xomEmptyKind===k,k);
try{
 await test('Original icon, localized empty/filtered state, literal template/custom text, explicit action, false',async()=>{
  await reset();await page.evaluate(()=>makeGrid({dataSource:[]}));
  await kind('empty');assert.equal(await page.locator('#g .xom-empty-illustration svg').count(),1);
  assert.equal(await page.locator('#g .xom-empty-state').getAttribute('role'),'status');
  await page.evaluate(()=>{H.setCulture('vi-VN');makeGrid({dataSource:[{id:1,name:'Đơn'}]});grid.dataSource.filter({field:'name',operator:'eq',value:'X'});});
  await kind('no-results');assert.match(await page.locator('#g .xom-empty-title').textContent(),/Không tìm thấy/);
  assert.equal(await page.evaluate(()=>grid.dataSource.filter().filters[0].value),'X');
  await page.evaluate(()=>{window.clicked=0;makeGrid({dataSource:[],noRecords:{title:'<img src=x onerror=clicked++>',description:false,icon:'shield',action:{label:'Add item',onClick(){clicked++}}}})});
  assert.equal(await page.locator('#g .xom-empty-title').textContent(),'<img src=x onerror=clicked++>');
  assert.equal(await page.locator('#g img').count(),0);await page.locator('#g .xom-empty-action').click();assert.equal(await page.evaluate(()=>clicked),1);
  await page.evaluate(()=>makeGrid({dataSource:[],noRecords:{template:'<b>Legacy plain</b>'}}));assert.equal(await page.locator('.xom-grid-empty td').textContent(),'<b>Legacy plain</b>');assert.equal(await page.locator('.xom-grid-empty b').count(),0);
  await page.evaluate(()=>makeGrid({dataSource:[],noRecords:false}));assert.equal(await page.locator('#g .xom-grid-empty').count(),0);
 });
 await test('Remote record page idle/loading/confirmed zero/error/permission/partial remain distinct',async()=>{
  await reset();await page.evaluate(()=>makeGrid({dataSource:dsConfig,autoBind:false}));
  await kind('idle');assert.equal(requests.length,0);
  let release;readGate=new Promise(r=>release=r);
  try{await page.evaluate(()=>{grid.dataSource.fetch()});await kind('loading');assert.equal(await page.locator('#g [data-xom-empty-kind=empty]').count(),0);assert.equal(await page.locator('#g[aria-busy=true]').count(),1)}finally{readGate=null;release()}
  await kind('empty');assert.equal(await page.locator('#g[aria-busy=true]').count(),0);
  mode='denied';readGate=new Promise(r=>release=r);try{await page.evaluate(()=>{grid.dataSource.read()});await kind('loading')}finally{readGate=null;release()}await kind('no-permission');assert.match(await page.locator('#g .xom-grid-error').textContent(),/Synthetic|Forbidden|Error/);
  mode='error';await page.locator('#g button[data-action=retry]').click();await kind('error');assert.equal(await page.locator('#g .xom-grid-data-row').count(),0);
  mode='partial';await page.locator('#g button[data-action=retry]').click();await kind('unavailable');assert.equal(await page.locator('#g table').getAttribute('aria-rowcount'),'-1');
  mode='empty';await page.evaluate(()=>{grid.dataSource.filter({field:'name',operator:'eq',value:'missing'})});await kind('no-results');
  assert.deepEqual(errors,[]);
 });
 await test('Flat virtual zero and filtered zero show correct cards; unloaded page placeholders never become empty',async()=>{
  await reset();await page.evaluate(()=>makeGrid({dataSource:dsConfig,autoBind:false,scrollable:{virtual:{remote:true,cachePages:4}}}));
  await kind('idle');latency=250;await page.evaluate(()=>{grid.dataSource.fetch()});await kind('loading');await kind('empty');
  mode='rows';await page.evaluate(()=>{grid.options.autoBind=true;grid.setDataSource(dsConfig)});
  await page.waitForFunction(()=>grid.virtualState().total===100000&&grid.items().length>0);
  await page.evaluate(()=>grid.scrollToIndex(50000));assert.equal(await page.locator('#g .xom-grid-empty').count(),0);assert.ok(await page.locator('#g .xom-grid-placeholder').count()>0);
  await page.waitForFunction(()=>grid.virtualState().firstIndex===50000&&grid.virtualState().inFlight===0);
  await page.evaluate(()=>{grid.dataSource.filter({field:'name',operator:'eq',value:'missing'})});await kind('no-results');
  mode='denied';await page.locator('#g button[data-action=refresh]').click();await kind('no-permission');
 });
 await test('Grouped virtual zero/loading and permission errors use separate state, not misleading empty',async()=>{
  await reset();latency=500;
  await page.evaluate(()=>makeGrid({dataSource:{...dsConfig,serverGrouping:true,serverAggregates:true,group:{field:'name'},aggregate:[],schema:{...dsConfig.schema,groups:'groups',aggregates:'aggregates'}},groupable:true,scrollable:{virtual:{remote:true,grouped:true,groupedRead:'/grouped',cachePages:4}}}));
  try{await kind('loading');await kind('empty')}catch(e){console.log('grouped debug',requests,await page.evaluate(()=>({state:grid.virtualState(),kind:document.querySelector('#g .xom-empty-state')?.dataset.xomEmptyKind,html:document.querySelector('#g .xom-grid-error')?.textContent})));throw e}assert.equal(await page.evaluate(()=>grid.virtualState().recordTotal),0);
  mode='denied';await page.locator('#g button[data-action=refresh]').click();await kind('no-permission');
 });
 await test('Reusable jQuery/NPM renderer and safe function template, reduced motion and theme',async()=>{
  await reset();await page.evaluate(()=>{
    H.setTheme('dark');
    $('#fixture').xomEmptyState({kind:'loading',title:'Đang tải dữ liệu',description:'Chờ trong giây lát'});
  });
  assert.equal(await page.locator('#fixture .xom-empty-state').getAttribute('aria-busy'),'true');
  assert.equal(await page.locator('#fixture svg .spin').evaluate(n=>getComputedStyle(n).animationName),'none');
  assert.notEqual(await page.locator('#fixture .xom-empty-title').evaluate(n=>getComputedStyle(n).color),'rgb(23, 39, 55)');
  await page.evaluate(()=>{window.pwn=0;$('#dd').kendoDropDownList({dataSource:[],noDataTemplate:H.emptyStateTemplate({title:'<img src=x onerror=pwn++> #= pwn++ #'})});$('#dd').data('kendoDropDownList').open()});
  assert.equal(await page.locator('.xom-empty-title').filter({hasText:'#= pwn++ #'}).count(),1);assert.equal(await page.locator('.xom-picker-empty img,.xom-empty-state img').count(),0);assert.equal(await page.evaluate(()=>pwn),0);
 });
 await test('Native Core pickers: reusable noDataTemplate, optionLabel preserved, filtered state and custom opt-out',async()=>{
  await reset();
  await page.evaluate(()=>{
    window.widgets=[];
    for(const [id,type] of [['dd','DropDownList'],['combo','ComboBox'],['auto','AutoComplete'],['multi','MultiSelect']]){
      const options=H.withPickerEmptyState({dataSource:[{id:1,name:'Apple'}],dataTextField:'name',dataValueField:'id',filter:'contains',...(type==='DropDownList'?{optionLabel:'Choose a fruit'}:{})});
      $('#'+id)['kendo'+type](options);
      const w=$('#'+id).data('kendo'+type);widgets.push(w);w.dataSource.filter({field:'name',operator:'eq',value:'Missing'});
      // Core AutoComplete opens on a search, other list controls expose open().
      w.open?.();
    }
  });
  assert.equal(await page.locator('.xom-picker-empty [data-xom-empty-kind=no-results]').count(),4);
  assert.match(await page.evaluate(()=>widgets[0].text()),/Choose a fruit/);
  await page.evaluate(()=>{for(const w of widgets){w.dataSource.filter({});w.close?.()}});
  const results=await page.evaluate(()=>widgets.map(w=>w.dataSource.total()));assert.deepEqual(results,[1,1,1,1]);
  await page.evaluate(()=>{for(const w of widgets)w.destroy();$('#dd').kendoDropDownList(H.withPickerEmptyState({dataSource:[],noDataTemplate:'Original custom'}));$('#dd').data('kendoDropDownList').open()});
  assert.equal(await page.locator('.k-no-data').filter({hasText:'Original custom'}).count(),1);
  assert.equal(await page.locator('.k-no-data .xom-picker-empty').count(),0);
 });
 await test('Picker remote data lifecycle updates an existing no-data card without forcing a popup or retry',async()=>{
  await reset();latency=200;
  await page.evaluate(()=>{window.w=H.createDropDownList('#dd',{dataSource:{...dsConfig,serverPaging:false},dataTextField:'name',dataValueField:'id',optionLabel:'Pick',filter:'none'});w.open()});
  await page.waitForFunction(()=>!!document.querySelector('.xom-picker-empty [data-xom-empty-kind=empty]'));
  const initialReads=requests.filter(r=>r.kind==='/data').length;
  mode='denied';await page.evaluate(()=>{w.dataSource.read()});await page.waitForFunction(()=>!!document.querySelector('.xom-picker-empty [data-xom-empty-kind=loading]'));
  await page.waitForFunction(()=>!!document.querySelector('.xom-picker-empty [data-xom-empty-kind=no-permission]'));
  mode='error';await page.evaluate(()=>{w.dataSource.read()});await page.waitForFunction(()=>!!document.querySelector('.xom-picker-empty [data-xom-empty-kind=error]'));
  mode='empty';await page.evaluate(()=>{w.dataSource.read()});await page.waitForFunction(()=>!!document.querySelector('.xom-picker-empty [data-xom-empty-kind=empty]'));
  assert.equal(await page.evaluate(()=>w.value()),'');
  assert.equal(requests.filter(r=>r.kind==='/data').length,initialReads+3);
  await page.evaluate(()=>{const ds=w.dataSource;w.destroy();ds.read();});await wait(250);
  assert.deepEqual(errors,[]);
 });
 assert.deepEqual(errors,[]);
}finally{await browser.close();await new Promise(r=>server.close(r))}
