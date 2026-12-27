import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
test('Vanilla alpha: separately labeled API pages and static browser fixture preview from released candidate', {timeout:120000},async()=>{
 const root=resolve('_site'),types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.css':'text/css; charset=utf-8','.json':'application/json'};
 const catalog=JSON.parse(await readFile(resolve(root,'api/catalog.json'),'utf8'));
 const native=catalog.find(x=>x.edition==='native-alpha');assert.equal(native.version,'0.2.0-alpha.1');assert.equal(native.components,10);assert(native.members>450);
 // Ensure static preview assets match frozen candidate, not legacy dist.
 for(const f of ['index.js','data.js','grid.js','widgets.js','dom.js','grouped-window.js','reports.js','xom-ui.css','xom-ui.iife.js','xom-ui.reports.iife.js','REPORT_LICENSES.txt']){
  assert.deepEqual(await readFile(resolve(root,'native-preview/dist',f)),await readFile(resolve(process.env.XOM_NATIVE_BUILD_ROOT||'packages/vanilla','dist',f)));
 }
 const server=createServer(async(req,res)=>{try{const url=new URL(req.url,'http://localhost');if(!url.pathname.startsWith('/xom-ui/')||req.method!=='GET')return res.writeHead(404).end();let file=resolve(root,decodeURIComponent(url.pathname.slice('/xom-ui/'.length)));if(file!==root&&!file.startsWith(root+sep))return res.writeHead(403).end();if((await stat(file)).isDirectory())file=resolve(file,'index.html');res.writeHead(200,{'content-type':types[extname(file)]||'application/octet-stream'}).end(await readFile(file));}catch{res.writeHead(404).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/xom-ui/';
 let browser;
 try{
  browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
  const errors=[],network=[];
  const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true});
  const watch=p=>{p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>network.push(r.url()))};watch(page);
  await page.goto(base+'api/index.html');
  await page.locator('.api-version-card').filter({hasText:'Vanilla'}).click();assert.match(page.url(),/native-alpha\/index\.html$/);
  await page.locator('.api-card').filter({has:page.locator('h3',{hasText:/^Grid$/})}).click();await page.locator('#options .api-member-row').filter({has:page.locator('code',{hasText:/^debounceMs$/})}).click();
  assert.match(page.url(),/native-alpha\/grid\/options\/debounceMs\.html$/);
  assert.match(await page.locator('#example').innerText(),/createGrid.*|filterMode:'row'/);
  assert.match(await page.locator('.api-facts').innerText(),/300 ms/);
  if(process.env.API_NATIVE_SHOTS){await mkdir(process.env.API_NATIVE_SHOTS,{recursive:true});await page.screenshot({path:process.env.API_NATIVE_SHOTS+'/native-api-desktop.png'})}
  await page.locator('#api-search').fill('vanilla datasource readWindow');await page.locator('#api-results a').first().waitFor();
  assert.match(await page.locator('#api-results a').first().innerText(),/DataSource · readWindow/);
  await page.locator('#api-search').press('Enter');await page.waitForURL('**/native-alpha/datasource/methods/readWindow.html');
  await page.locator('.api-bread a').filter({hasText:'DataSource'}).click();
  await page.locator('.api-actions a').filter({hasText:'Mở preview'}).click();assert.match(page.url(),/native-preview\/index\.html$/);
  await page.waitForSelector('tbody tr[data-row-id="1"]');
  assert.equal(await page.evaluate(()=>typeof jQuery+':'+typeof kendo),'undefined:undefined');
  const customer=page.getByRole('textbox',{name:'Lọc Khách hàng'});await customer.fill('Mai');await page.waitForFunction(()=>demo.ds.snapshot.total>0&&demo.ds.snapshot.total<250);assert((await page.locator('tbody tr[data-row-id] td[data-field="customer"]').allTextContents()).every(v=>v.includes('Mai')));await page.getByRole('button',{name:'Xóa lọc',exact:true}).click();await page.waitForFunction(()=>demo.ds.snapshot.total===250);
  await page.click('[data-mode=remote]');await page.waitForFunction(()=>demo.ds.snapshot.total===100000&&!demo.ds.snapshot.loading);await page.getByRole('button',{name:'Trang sau',exact:true}).click();await page.waitForSelector('tbody tr[data-row-id="26"]');await page.getByRole('button',{name:'Menu Khu vực',exact:true}).click();await page.getByRole('button',{name:'Nhóm theo cột',exact:true}).click();await page.waitForSelector('tbody .xv-group-row');
  await page.click('[data-mode=virtual]');await page.waitForFunction(()=>demo.grid.virtualState().total===100000);await page.waitForSelector('tbody tr[data-row-id="1"]');await page.evaluate(()=>demo.grid.scrollToIndex(50000));await page.waitForSelector('tbody tr[data-row-id="50001"]');assert((await page.evaluate(()=>demo.grid.virtualState().cachedPages))<=5);assert((await page.locator('tbody tr[data-row-id]').count())<80);
  if(process.env.API_NATIVE_SHOTS)await page.screenshot({path:process.env.API_NATIVE_SHOTS+'/native-preview-desktop.png',fullPage:true});
  await page.click('[data-mode=remote-group]');
  await page.waitForFunction(()=>demo.grid.virtualState().grouped&&demo.grid.virtualState().total===6&&!demo.grid.virtualState().loading);
  const initial=await page.evaluate(()=>demo.grid.virtualState());assert.equal(initial.recordTotal,100000);
  await page.locator('.xv-group-toggle').first().click();
  await page.waitForFunction(()=>demo.grid.virtualState().total>6&&demo.grid.virtualState().recordTotal===100000&&!demo.grid.virtualState().loading);
  const openState=await page.evaluate(()=>demo.grid.virtualState());assert.equal(openState.revision,initial.revision);
  assert(openState.cachedPages<=5);
  await page.evaluate(()=>demo.grid.scrollToIndex(10000));await page.waitForFunction(()=>!!document.querySelector('tbody tr[data-index="10000"][data-row-id]')&&!demo.grid.virtualState().loading);
  assert((await page.evaluate(()=>demo.grid.virtualState().cachedPages))<=5);
  if(process.env.API_NATIVE_SHOTS)await page.screenshot({path:process.env.API_NATIVE_SHOTS+'/native-preview-grouped.png',fullPage:true});
  // Actual opt-in report module: verified binary downloads, not fake CSV wrappers.
  await page.click('[data-mode=local]');await page.waitForSelector('tbody tr[data-row-id="1"]');
  for(const [label,expected] of [['Excel','PK'],['PDF','%PDF-']]){
    const event=page.waitForEvent('download');await page.getByRole('button',{name:label,exact:true}).click();const download=await event;const bytes=await readFile(await download.path());assert.equal(bytes.subarray(0,expected.length).toString(),expected);
  }
  await page.click('[data-mode=remote]');await page.waitForFunction(()=>demo.ds.snapshot.total===100000&&!demo.ds.snapshot.loading);
  await page.getByRole('button',{name:'Thêm bản ghi',exact:true}).click();let dialog=page.locator('dialog[open]');
  await dialog.getByRole('textbox',{name:'Khách hàng',exact:true}).fill('Fixture kiểm thử');
  await dialog.getByRole('spinbutton',{name:'Tổng tiền',exact:true}).fill('123456');
  await page.evaluate(()=>demo.mutationFault='?lose=1');await dialog.getByRole('button',{name:'Lưu',exact:true}).click();
  await dialog.locator('[role=alert]').getByText(/gián đoạn/).waitFor();
  await page.evaluate(()=>demo.mutationFault='');await dialog.getByRole('button',{name:'Lưu',exact:true}).click();
  await page.waitForFunction(()=>demo.ds.snapshot.total===100001&&!demo.ds.snapshot.loading);
  await page.evaluate(()=>demo.ds.sort([{field:'id',dir:'desc'}]));await page.waitForFunction(()=>document.querySelector('tbody tr[data-row-id] td[data-field="customer"]')?.textContent.includes('Fixture kiểm thử'));
  await page.locator('tbody tr[data-row-id]').first().getByRole('button',{name:'Xóa bản ghi'}).click();await dialog.getByRole('button',{name:'Xóa',exact:true}).click();await page.waitForFunction(()=>demo.ds.snapshot.total===100000&&!demo.ds.snapshot.loading);
  const mobile=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});watch(mobile);await mobile.goto(base+'api/native-alpha/grid/options/debounceMs.html');assert(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  if(process.env.API_NATIVE_SHOTS)await mobile.screenshot({path:process.env.API_NATIVE_SHOTS+'/native-api-mobile.png',fullPage:true});
  await mobile.goto(base+'native-preview/index.html');await mobile.waitForSelector('tbody tr[data-row-id="1"]');assert(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));await mobile.locator('#dropdown').scrollIntoViewIfNeeded();await mobile.waitForTimeout(180);await mobile.locator('#dropdown button').tap();await mobile.locator('#dropdown [role=option]').filter({hasText:'Hoàn tất'}).tap({timeout:5000});assert.equal(await mobile.evaluate(()=>demo.dropdown.value()),'Hoàn tất');
  if(process.env.API_NATIVE_SHOTS)await mobile.screenshot({path:process.env.API_NATIVE_SHOTS+'/native-preview-mobile.png',fullPage:true});
  const classic=await browser.newPage();watch(classic);await classic.goto(base+'native-preview/classic.html');await classic.getByText('Bản ghi không jQuery',{exact:true}).waitFor();assert.equal(await classic.evaluate(()=>typeof XomUIVanilla.createGrid+' '+typeof jQuery+' '+typeof kendo),'function undefined undefined');
  assert.deepEqual(errors,[]);assert(!network.some(url=>!url.startsWith(base)||/\/api\/(orders|suggestions)/.test(url)||/jquery|kendo/i.test(url)));
  console.log('Native combined preview: 463 member/type pages, search/deep links; 100k fixture record/grouped logical range, bounded cache, mutation retry/delete, real XLSX/PDF downloads, mobile choice, classic IIFE; no jQuery/Kendo or HTTP API calls.');
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
