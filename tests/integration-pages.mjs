import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat,readdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';

test('Pages under /xom-ui/: docs, all nine demos, browser fixture, viewport', {timeout:120000}, async()=>{
 const root=resolve('_site'),types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8'};
 const server=createServer(async(req,res)=>{
  try{const url=new URL(req.url,'http://localhost');if(!url.pathname.startsWith('/xom-ui/')||req.method!=='GET')return res.writeHead(404).end();
   let path=resolve(root,'.'+decodeURIComponent(url.pathname.substring('/xom-ui'.length)));if(path!==root&&!path.startsWith(root+sep))return res.writeHead(403).end();
   if((await stat(path)).isDirectory())path=resolve(path,'index.html');res.writeHead(200,{'content-type':types[extname(path)]||'application/octet-stream'}).end(await readFile(path));
  }catch{res.writeHead(404).end()}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/xom-ui/';
 let browser;
 try{
  // Crawl every authored reference; verify each distinct local asset once (navigation repeats on every docs page). No root-relative paths.
  const checked=new Set();
  for(const relative of ['index.html',...(await readdir(resolve(root,'docs'))).filter(x=>x.endsWith('.html')).map(x=>'docs/'+x),...(await readdir(resolve(root,'demo'))).filter(x=>x.endsWith('.html')).map(x=>'demo/'+x)]){
   const html=await readFile(resolve(root,relative),'utf8');
   for(const [,href] of html.matchAll(/(?:href|src)="([^"]+)"/g)){
    const target=new URL(href,base+relative);
    if(target.origin!==new URL(base).origin||href.startsWith('#'))continue;
    assert(target.pathname.startsWith('/xom-ui/'),relative+' → '+href);
    target.hash='';const key=target.href;if(checked.has(key))continue;
    const response=await fetch(target);assert.equal(response.status,200,relative+' → '+href);await response.arrayBuffer();checked.add(key);
   }
  }
  browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true});
  const errors=[],network=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(base))network.push(r.url());});
  const open=async(path)=>{const r=await page.goto(base+path);assert.equal(r.status(),200);await page.waitForLoadState('load')};
  await open('');await page.waitForFunction(()=>window.jQuery?.('#hero-grid').data('xomGrid')?.dataSource.total()===5);
  await page.locator('[data-theme-toggle]').click();assert.equal(await page.evaluate(()=>window.XomUI.getTheme().resolvedMode),'dark');
  await page.locator('[data-theme-toggle]').click();
  if(process.env.PAGES_SHOTS)await page.screenshot({path:process.env.PAGES_SHOTS+'/home-desktop.png',fullPage:true});
  await open('docs/grouped-server-virtual.html');assert(await page.locator('.docs-body pre').count()>0);
  if(process.env.PAGES_SHOTS)await page.screenshot({path:process.env.PAGES_SHOTS+'/docs-desktop.png',fullPage:true});
  await open('demo/index.html');await page.waitForFunction(()=>window.xomDemo?.grid?.dataSource?.total()===1000);
  await page.click('#remote-mode');await page.waitForFunction(()=>window.xomDemo?.mode()==='remote'&&window.xomDemo.grid.dataSource.total()===1000);
  await page.evaluate(()=>window.xomDemo.grid.dataSource.filter({field:'branch',operator:'eq',value:'Hà Nội'}));await page.waitForFunction(()=>window.xomDemo.grid.dataSource.total()===250);
  await open('demo/remote-virtual.html');const virtual=(total,index)=>page.waitForFunction(({total,index})=>{let s=window.xomVirtualDemo?.grid?.virtualState();return s?.total===total&&s.firstIndex===index&&s.inFlight===0&&!s.error&&!!document.querySelector('tr[data-virtual-index="'+index+'"][data-row-key]')},{total,index});
  await virtual(100000,0);await page.click('#jump-mid');await virtual(100000,50000);
  assert((await page.evaluate(()=>window.xomVirtualDemo.grid.virtualState().cachedRows))<=600);
  await page.click('#filter-city');await virtual(25000,0);
  await open('demo/grouped-virtual.html');const grouped=(total,records,index=0)=>page.waitForFunction(({total,records,index})=>{const s=window.xomGroupedDemo?.grid?.virtualState();return s?.total===total&&s.recordTotal===records&&s.firstIndex===index&&!s.error&&s.inFlight===0},{total,records,index});
  await grouped(4,100000);assert.equal(await page.evaluate(()=>window.xomGroupedDemo.grid.virtualAggregates().amount.sum),5995000000);
  await page.click('#expand-all');await grouped(100040,100000);await page.fill('#jump-row','50023');await page.locator('#jump-form button').click();await grouped(100040,100000,50022);
  assert((await page.evaluate(()=>window.xomGroupedDemo.grid.virtualState().cachedRows))<=600);
  await page.click('#filter-city');await grouped(1,25000);assert.equal(await page.evaluate(()=>window.xomGroupedDemo.grid.virtualAggregates().amount.sum),1498750000);
  for(const [path,selector] of [['resize','resize-orders'],['autocomplete','suggest-orders'],['theme','theme-orders'],['icons','icon-orders'],['offline','orders'],['empty-state','demo-grid']]){
    await open('demo/'+path+'.html');
    if(path==='theme')await page.waitForFunction(()=>window.XomUI?.getThemePresets()?.length===8&&document.querySelectorAll('#preset-list button').length===8);
    else await page.waitForFunction(id=>!!window.jQuery?.('#'+id).data('xomGrid'),selector);
    if(path==='empty-state'){
      await page.locator('#grid-scenarios [data-mode="rows"]').click();await page.waitForFunction(()=>window.jQuery('#demo-grid').data('xomGrid').dataSource.total()===10);
      await page.locator('#grid-scenarios [data-mode="empty"]').click();await page.waitForFunction(()=>window.jQuery('#demo-grid').data('xomGrid').dataSource.total()===0);
      await page.locator('#grid-scenarios [data-mode="denied"]').click();await page.waitForFunction(()=>!!document.querySelector('#demo-grid [data-xom-empty-kind=no-permission]'));
    }
  }
  assert.deepEqual(errors,[]);assert.deepEqual(network,[],'no external requests or fake API HTTP requests');
  const mobile=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});await mobile.goto(base);
  await mobile.waitForFunction(()=>window.jQuery?.('#hero-grid').data('xomGrid')?.dataSource.total()===5);
  assert(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'mobile homepage overflow');
  if(process.env.PAGES_SHOTS)await mobile.screenshot({path:process.env.PAGES_SHOTS+'/home-mobile.png',fullPage:true});
  await mobile.goto(base+'docs/getting-started.html');assert(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'mobile docs overflow');
  assert.equal(await mobile.locator('.docs-nav details').getAttribute('open'),null);
  await mobile.locator('.docs-nav summary').click();await mobile.locator('.docs-nav a[href="theme-presets.html"]').click();assert.match(mobile.url(),/theme-presets\.html/);
  console.log('Pages static route smoke: '+checked.size+' unique local targets, 9 demos, 100k virtual/grouped fixtures, filtering, exact totals, all authored local paths, mobile and no backend requests.');
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
