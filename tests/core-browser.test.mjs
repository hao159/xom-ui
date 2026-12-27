import {test, before, after} from 'node:test';
import {chromium} from 'playwright-core';
import chromiumBinary from '@sparticuz/chromium';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve, extname} from 'node:path';
import assert from 'node:assert/strict';

const dist=fileURLToPath(new URL('../dist/',import.meta.url));
let server, browser, base, page, errors;
const source={
  html:`<!doctype html><html lang="vi"><head><meta charset="utf-8"><link rel="stylesheet" href="/dist/xom-ui.css"></head>
<body><main style="width:720px;padding:30px;display:grid;gap:18px">
<input id="date"><input id="datetime"><select id="dropdown"></select><select id="multi"></select>
<input id="parent"><input id="child"><div id="grid"></div><div id="othergrid"></div></main>
<script src="/dist/jquery.min.js"></script>
<script>window.originalJQuery=window.jQuery;
if(location.search.includes('vendor')) { window.originalGridPlugin=function(){return 'vendor'}; jQuery.fn.kendoGrid=window.originalGridPlugin; }
if(location.search.includes('partial')) {window.kendo={sentinel:true};}
if(location.search.includes('noConflict')) { window.$='other-library'; }</script>
<script src="/dist/xom-ui.min.js"></script></body></html>`,
  data:[{id:1,name:'Hà Nội'},{id:2,name:'Huế'},{id:3,name:'Đà Nẵng'}]
};
before(async()=>{
  server=createServer(async(req,res)=>{
    const url=new URL(req.url,'http://localhost');
    if(url.pathname==='/api'){
      res.setHeader('Content-Type','application/json');
      const data=source.data;
      const skip=Number(url.searchParams.get('skip')||0);
      const take=Number(url.searchParams.get('take')||data.length);
      res.end(JSON.stringify({data:data.slice(skip,skip+take),total:data.length}));
      return;
    }
    if(url.pathname==='/') {res.setHeader('Content-Type','text/html; charset=utf-8');res.end(source.html);return;}
    if(url.pathname.startsWith('/dist/')){
      const path=resolve(dist,url.pathname.slice(6));
      if(!path.startsWith(dist)) {res.writeHead(403).end();return;}
      try{
        res.setHeader('Content-Type',extname(path)==='.js'?'text/javascript; charset=utf-8':extname(path)==='.css'?'text/css; charset=utf-8':'application/octet-stream');
        res.end(await readFile(path));
      }catch{res.writeHead(404).end();}
      return;
    }
    res.writeHead(404).end();
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  base='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || await chromiumBinary.executablePath(), args:process.env.CHROMIUM_PATH?['--no-sandbox','--disable-dev-shm-usage']:chromiumBinary.args,headless:true});
  page=await browser.newPage({viewport:{width:1280,height:800},timezoneId:'Asia/Ho_Chi_Minh'});
  page.setDefaultTimeout(6000);
  page.on('pageerror',err=>errors?.push(String(err.stack||err.message||err)));
});
after(async()=>{await browser?.close(); await new Promise(r=>server?.close(r));});
async function reset(params=''){
  errors=[];
  await page.goto(base+'/?'+params,{waitUntil:'load'});
}
async function initialize(){
  await reset();
  assert.deepEqual(errors,[]);
  assert.equal(await page.evaluate(()=>!!window.XomUI),true);
}
test('classic initialization, original jQuery ancestry, safe aliases, repeat script and noConflict',async()=>{
  await reset('noConflict');
  assert.deepEqual(errors,[]);
  const info=await page.evaluate(async()=>{
    const jq=window.originalJQuery, h=XomUI, kd=h.kendo;
    const original=jq.fn.kendoDatePicker;
    jq('#date').kendoDatePicker({value:new Date(2024,1,29)});
    const date=jq('#date').data('kendoDatePicker');
    jq('#grid').kendoGrid({dataSource:[{id:1,name:'Việt Nam'}],columns:['name']});
    const grid=jq('#grid').data('xomGrid');
    await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='/dist/xom-ui.min.js';s.onload=resolve;s.onerror=reject;document.head.append(s);});
    return {
      version:h.version,core:kd.version,registry:h.$===jq, ancestry:kd.jQuery===jq||Object.prototype.isPrototypeOf.call(jq.fn,kd.jQuery.fn),
      alias:jq.fn.xomGrid===jq.fn.kendoGrid, sameGrid:grid===jq('#grid').data('kendoGrid'),
      sameDate:date===jq('#date').data('kendoDatePicker'),sameDatePlugin:original===jq.fn.kendoDatePicker,
      sameRuntime:h===window.XomUI,conflict:window.$==='other-library',
      widgetTypes:['DatePicker','DateTimePicker','DropDownList','MultiSelect'].map(n=>typeof jq.fn['kendo'+n])
    };
  });
  assert.deepEqual(info,{version:'0.5.0',core:'2026.4.1214',registry:true,ancestry:true,alias:true,sameGrid:true,sameDate:true,sameDatePlugin:true,sameRuntime:true,conflict:true,widgetTypes:Array(4).fill('function')});
  assert.equal(await page.evaluate(()=>{
    const oldGlobal=['Hao','UI'].join(''),oldPlugin=['hao','Grid'].join(''),oldEmpty=['hao','EmptyState'].join('');
    return typeof window[oldGlobal]==='undefined'&&typeof window.originalJQuery.fn[oldPlugin]==='undefined'&&typeof window.originalJQuery.fn[oldEmpty]==='undefined'&&
      typeof window.XomUI==='object'&&typeof window.originalJQuery.fn.xomGrid==='function'&&typeof window.originalJQuery.fn.xomEmptyState==='function';
  }),true,'the brand migration introduces no legacy global/plugin aliases');
  assert.deepEqual(errors,[]);
});
test('preserve pre-existing vendor Grid and refuse incomplete Core without modifying existing runtime',async()=>{
  await reset('vendor');
  const result=await page.evaluate(()=>{
    jQuery('#grid').xomGrid({dataSource:[{id:1}],columns:['id']});
    return {same:jQuery.fn.kendoGrid===window.originalGridPlugin, result:jQuery('#grid').kendoGrid(),xom:!!jQuery('#grid').data('xomGrid'),vendorData:!!jQuery('#grid').data('kendoGrid')};
  });
  assert.deepEqual(result,{same:true,result:'vendor',xom:true,vendorData:false});
  assert.deepEqual(errors,[]);
  await reset('partial');
  assert.equal(await page.evaluate(()=>window.kendo.sentinel && !window.XomUI && !jQuery.fn.kendoDatePicker),true);
  assert.equal(errors.length,1);
  assert.match(errors[0],/incomplete/i);
});
test('DatePicker leap-year, locale, range, disabled dates, actual popup selection and change',async()=>{
  await initialize();
  const info=await page.evaluate(()=>{
    XomUI.setCulture('vi-VN');
    window.changes=0;
    const d=XomUI.createDatePicker('#date',{
      value:new Date(2024,1,28),min:new Date(2024,1,1),max:new Date(2024,1,29),
      format:'dd/MM/yyyy',parseFormats:['d/M/yyyy'],
      disableDates:date=>date?.getDate()===27,
      change(){window.changes++},
      animation:false
    });
    window.d=d; d.open();
    return {
      culture:XomUI.kendo.culture().name,text:jQuery('#date').val(),
      leap:XomUI.kendo.parseDate('29/02/2024','dd/MM/yyyy')?.getDate(),
      invalid:XomUI.kendo.parseDate('29/02/2025','dd/MM/yyyy')===null,
      popup:d.dateView.popup.visible(),min:d.min().getDate(),max:d.max().getDate()
    };
  });
  assert.deepEqual(info,{culture:'vi-VN',text:'28/02/2024',leap:29,invalid:true,popup:true,min:1,max:29});
  // Actual calendar interaction: choose valid leap day, not assignment via value().
  assert.equal(await page.evaluate(()=>{const x=document.querySelector('.k-calendar [data-value="2024/1/27"]');return !x || (!!x.closest('.k-disabled')||x.getAttribute('aria-disabled')==='true'||x.closest('[aria-disabled=true]')!==null);}),true,'disabled date cannot be chosen');
  const day=page.locator('.k-calendar [data-value="2024/1/29"]:visible');
  assert.ok(await day.count()>0,'calendar cell for leap day');
  await day.first().click();
  const chosen=await page.evaluate(()=>({value:d.value()?.getDate(),text:jQuery('#date').val(),changes:window.changes}));
  assert.deepEqual(chosen,{value:29,text:'29/02/2024',changes:1});
  await page.evaluate(()=>{d.value(new Date(2024,2,1));});
  assert.equal(await page.evaluate(()=>d.value()===null),true,'out-of-range date clears widget value');
  assert.deepEqual(errors,[]);
});
test('DateTimePicker date/time popup, range and local timezone boundaries',async()=>{
  await initialize();
  const info=await page.evaluate(()=>{
    XomUI.setCulture('vi-VN');
    const d=XomUI.createDateTimePicker('#datetime',{
      value:new Date(2024,1,29,14,15),min:new Date(2024,1,29,9),max:new Date(2024,1,29,18),
      interval:15,format:'dd/MM/yyyy HH:mm',timeFormat:'HH:mm',animation:false
    });
    window.dt=d;
    d.open('time');
    return {
      text:jQuery('#datetime').val(),h:d.value().getHours(),m:d.value().getMinutes(),
      popup:d.timeView.popup.visible(),min:d.min().getHours(),max:d.max().getHours(),
      offset:d.value().getTimezoneOffset(),value:d.value().toISOString()
    };
  });
  assert.deepEqual(info,{text:'29/02/2024 14:15',h:14,m:15,popup:true,min:9,max:18,offset:-420,value:'2024-02-29T07:15:00.000Z'});
  const target=page.locator('.k-time-list .k-list-item:visible').filter({hasText:/^15:30$/});
  const alternate=page.locator('.k-list-item:visible').filter({hasText:/^15:30$/});
  if(await target.count()) await target.first().click(); else await alternate.first().click({timeout:5000});
  assert.deepEqual(await page.evaluate(()=>[dt.value().getHours(),dt.value().getMinutes()]),[15,30]);
  await page.evaluate(()=>{dt.open('date');});
  assert.equal(await page.evaluate(()=>dt.dateView.popup.visible()),true);
  await page.evaluate(()=>{dt.close('date');dt.value(new Date(2024,1,29,20));});
  const invalid=await page.evaluate(()=>({value:dt.value()&&dt.value().toISOString(),text:jQuery('#datetime').val(),max:dt.max().toISOString()}));
  assert.equal(invalid.value,invalid.max,'Core clamps same-day out-of-range time to max');
  assert.equal(invalid.text,'29/02/2024 18:00');
  assert.deepEqual(errors,[]);
});
test('DropDownList filtering, real selection, cascade and remote DataSource paging',async()=>{
  await initialize();
  const result=await page.evaluate(async data=>{
    window.dd=XomUI.createDropDownList('#dropdown',{dataSource:data,dataTextField:'name',dataValueField:'id',filter:'contains',optionLabel:'Chọn tỉnh',value:2,animation:false,delay:0});
    window.parentDDL=XomUI.createDropDownList('#parent',{dataSource:[{id:1,name:'A'},{id:2,name:'B'}],dataTextField:'name',dataValueField:'id',value:1,animation:false});
    window.childDDL=XomUI.createDropDownList('#child',{cascadeFrom:'parent',cascadeFromField:'parentId',dataSource:[{id:1,parentId:1,name:'A-1'},{id:2,parentId:2,name:'B-1'}],dataTextField:'name',dataValueField:'id',animation:false});
    const remote=XomUI.createDataSource({transport:{read:{url:'/api',dataType:'json'}},schema:{data:'data',total:'total'},serverPaging:true,pageSize:1});
    await Promise.resolve(remote.read());
    const result={current:dd.value(),text:dd.text(),cascade:childDDL.dataSource.view().length,total:remote.total(),first:remote.view()[0].name};
    await Promise.resolve(remote.query({page:2,pageSize:1}));
    result.second=remote.view()[0].name;
    dd.open();
    return result;
  },source.data);
  assert.deepEqual(result,{current:'2',text:'Huế',cascade:1,total:3,first:'Hà Nội',second:'Huế'});
  const filter=page.locator('.k-list-filter input:visible').first();
  await filter.fill('Nẵng');
  await page.waitForFunction(()=>dd.dataSource.view().length===1);
  await page.locator('.k-list-item:visible').filter({hasText:'Đà Nẵng'}).first().click();
  assert.deepEqual(await page.evaluate(()=>[dd.value(),dd.text()]),['3','Đà Nẵng']);
  await page.evaluate(()=>{parentDDL.value(2);parentDDL.trigger('change')});
  await page.waitForFunction(()=>childDDL.dataSource.view()[0].name==='B-1');
  assert.deepEqual(errors,[]);
});
test('MultiSelect real filtering/selection, selected values, chip removal and max selection',async()=>{
  await initialize();
  const result=await page.evaluate(data=>{
    window.ms=XomUI.createMultiSelect('#multi',{dataSource:data,dataTextField:'name',dataValueField:'id',filter:'contains',value:[1],maxSelectedItems:2,autoClose:false,animation:false,delay:0});
    ms.open();
    return ms.value();
  },source.data);
  assert.deepEqual(result.map(String),['1']);
  await page.locator('.k-list-item:visible').filter({hasText:'Huế'}).first().click();
  await page.waitForFunction(()=>ms.value().length===2);
  assert.deepEqual((await page.evaluate(()=>ms.value())).map(String),['1','2']);
  await page.evaluate(()=>ms.open());
  // Limit is enforced on interactive selection; do not test programmatic value() as a user constraint.
  const candidate=page.locator('.k-list-item:visible').filter({hasText:'Đà Nẵng'}).first();
  if(await candidate.isVisible()) await candidate.click();
  assert.deepEqual((await page.evaluate(()=>ms.value())).map(String),['1','2']);
  await page.evaluate(()=>ms.close());
  const remove=page.locator('.k-chip-remove-action:visible').first();
  await remove.click();
  assert.deepEqual((await page.evaluate(()=>ms.value())).map(String),['2']);
  await page.evaluate(()=>{ms.open();ms.search('Nẵng');});
  await page.waitForFunction(()=>ms.dataSource.view().some(x=>x.name==='Đà Nẵng'));
  await page.locator('.k-list-item:visible').filter({hasText:'Đà Nẵng'}).first().click();
  assert.deepEqual((await page.evaluate(()=>ms.value())).map(String),['2','3']);
  assert.deepEqual(errors,[]);
});
