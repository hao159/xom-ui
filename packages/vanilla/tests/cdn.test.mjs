import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdtemp,rm,writeFile} from 'node:fs/promises';
import {join,basename} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {stageCdn} from '../scripts/cdn.mjs';
const listen = async handler => {
  const server=createServer(handler);
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  return {server,url:'http://127.0.0.1:'+server.address().port};
};
test('CDN assets: exact bytes, independent classic and ESM on another origin, SRI, no third-party requests', {timeout:120000}, async()=>{
  const temp=await mkdtemp(join(tmpdir(),'xom-cdn-'));
  let browser,cdn,consumer;
  try{
    const {manifest,dest}=await stageCdn(temp);
    assert.deepEqual(manifest.coreDependencies,[]);
    for(const item of Object.values(manifest.assets)){
      const bytes=await readFile(join(dest,item.file));
      assert.equal(item.integrity,'sha384-'+createHash('sha384').update(bytes).digest('base64'));
      assert.deepEqual(bytes,await readFile(join('dist',item.file)));
    }
    const prefix='/cdn/vanilla/'+manifest.version+'/';
    const requests=[];
    const allowed=new Set(['index.html','manifest.json',...Object.values(manifest.assets).map(x=>x.file)]);
    cdn=await listen(async(req,res)=>{
      const key=req.url.slice(prefix.length);
      if(!req.url.startsWith(prefix)||!allowed.has(key)){res.writeHead(404).end();return}
      requests.push(key);
      res.setHeader('Access-Control-Allow-Origin','*');
      res.setHeader('Content-Type',key.endsWith('.css')?'text/css; charset=utf-8':key.endsWith('.html')?'text/html; charset=utf-8':key.endsWith('.json')?'application/json':'text/javascript; charset=utf-8');
      res.end(await readFile(join(dest,key)));
    });
    const url=cdn.url+prefix;
    const css='<link rel="stylesheet" href="'+url+manifest.assets.styles.file+'" integrity="'+manifest.assets.styles.integrity+'" crossorigin="anonymous">';
    const core=hash=>'<script src="'+url+manifest.assets.core.file+'" integrity="'+hash+'" crossorigin="anonymous"></script>';
    const init=`const {createGrid,createDatePicker,createDateTimePicker,createNumericTextBox,createDropDownList,createMultiSelect,createComboBox,createAutoComplete,setTheme}=X;
      setTheme('#app',{preset:'shadcn',mode:'dark',density:'compact'});
      const options=[{value:'a',label:'Mới'},{value:'b',label:'Hoàn tất'}];
      const g=createGrid('#orders',{dataSource:[{id:1,name:'Sông Mây'},{id:2,name:'Bến Chuông'}],columns:['id','name'],filterMode:'menu'});
      const date=createDatePicker('#date',{culture:'fr-FR',format:'d MMMM yyyy',value:new Date(2028,1,29)});createDateTimePicker('#datetime');
      createNumericTextBox('#num',{value:150000,culture:'vi-VN'});
      const d=createDropDownList('#dropdown',{items:options});
      createMultiSelect('#multi',{items:options});createComboBox('#combo',{items:options});createAutoComplete('#auto',{items:options});
      const lookup=new X.DataSource({data:[{id:1,name:'Số'},{id:'1',name:'Chữ'}]});
      const largeHost=document.createElement('div');document.body.append(largeHost);const large=createMultiSelect(largeHost,{maxSelectedItems:null,tagMode:'single',paged:{read:async()=>{throw Error('Unexpected CDN choice read')}}});large.setValue(Array.from({length:205},(_,i)=>i%2?String(i>>1):i>>1));window.check={g,d,X,lookup,large,date};document.body.dataset.ready='yes';`;
    const markup='<main id="app">'+['orders','date','datetime','num','dropdown','multi','combo','auto'].map(id=>'<div id="'+id+'"></div>').join('')+'</main>';
    consumer=await listen((req,res)=>{
      res.setHeader('Content-Type','text/html; charset=utf-8');
      const opening='<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1">'+css+markup;
      if(req.url==='/classic')res.end(opening+core(manifest.assets.core.integrity)+'<script>const X=XomUIVanilla;'+init+'</script>');
      else if(req.url==='/esm')res.end(opening+'<script type="module">import * as X from "'+url+manifest.assets.module.file+'";'+init+'</script>');
      else if(req.url==='/tampered')res.end(opening+core('sha384-'+Buffer.alloc(48,1).toString('base64'))+'<script>document.body.dataset.blocked=String(typeof XomUIVanilla==="undefined")</script>');
      else res.writeHead(404).end();
    });
    browser=await chromium.launch({executablePath:await sp.executablePath(),args:sp.args,headless:true});
    for(const mode of ['classic','esm']){
      const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
      const errors=[],network=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>network.push(r.url()));
      await page.goto(consumer.url+'/'+mode);
      await page.waitForSelector('tbody tr[data-row-id="1"]');
      assert.equal(await page.evaluate(()=>document.body.dataset.ready),'yes');
      assert.equal(await page.evaluate(()=>[typeof jQuery,typeof kendo,typeof XomUI,typeof XomUIVanilla].join(' ')),mode==='classic'?'undefined undefined undefined object':'undefined undefined undefined undefined');
      assert.equal(await page.evaluate(()=>document.querySelector('#app').dataset.xvMode),'dark');
      assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('.xv-grid')).getPropertyValue('--xv-accent').trim().length>0),true);
      await page.locator('#dropdown button').first().tap();await page.getByRole('option',{name:'Hoàn tất'}).tap();
      assert.equal(await page.evaluate(()=>check.d.value()),'b');
      assert.equal(await page.locator('#date input').inputValue(),'29 février 2028');
      await page.locator('#date input').fill('1 mars 2028');await page.locator('#date input').press('Enter');assert.deepEqual(await page.evaluate(()=>[check.date.value().getFullYear(),check.date.value().getMonth(),check.date.value().getDate(),check.date.valid()]),[2028,2,1,true]);
      assert.deepEqual(await page.evaluate(()=>{const ds=check.lookup,h=ds.get(1,{model:true}),t=ds.get('1',{model:true});return [h===ds.at(0,{model:true}),h!==t,ds.indexOf(t),ds.get(1).name,t.get('name')]}),[true,true,1,'Số','Chữ']);
      assert.deepEqual(await page.evaluate(()=>[check.large.value().length,check.large.value()[0],check.large.value()[1]]),[205,0,'0']);
      assert.deepEqual(errors,[]);
      const cdnRequests=network.filter(u=>u.startsWith(url)).map(u=>basename(u)).sort();
      assert.deepEqual(cdnRequests,[manifest.assets.styles.file,manifest.assets[mode==='classic'?'core':'module'].file].sort());
      assert(network.every(u=>u.startsWith(url)||u.startsWith(consumer.url)));
      await page.close();
    }
    const bad=await browser.newPage();await bad.goto(consumer.url+'/tampered');assert.equal(await bad.evaluate(()=>document.body.dataset.blocked),'true');
    // Preview is served from the exact replicated CDN directory and includes usable SRI snippets.
    const page=await browser.newPage();await page.goto(url+'index.html');await page.waitForSelector('tbody tr[data-row-id="1"]');
    assert((await page.locator('#classicSnippet').innerText()).includes(manifest.assets.core.integrity));
    assert.match(await page.locator('#esmSnippet').innerText(),/xom-ui\.esm\.js/);
    assert(!requests.some(x=>x.includes('reports')));
    console.log('CDN PASS: classic and single-file ESM loaded cross-origin, SRI rejected incorrect hash, mobile grid/widgets, zero extra network dependency.');
  }finally{
    await browser?.close();
    for(const entry of [cdn,consumer])if(entry)await new Promise(r=>entry.server.close(r));
    await rm(temp,{recursive:true,force:true});
  }
});
