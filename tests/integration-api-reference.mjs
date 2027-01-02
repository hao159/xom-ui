import {parseDeclarations} from '../scripts/api/declarations.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, stat, readdir, mkdir } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { chromium } from 'playwright-core';
import sp from '@sparticuz/chromium';

const root=resolve('_site');
const walk=async(path)=>{const out=[];for(const dir of await readdir(path,{withFileTypes:true})){const full=resolve(path,dir.name);if(dir.isDirectory())out.push(...await walk(full));else if(dir.name.endsWith('.html'))out.push(full)}return out};
test('API Reference: unique static routes, complete local links and actual browser desktop/mobile', {timeout:120000},async()=>{
 const files=await walk(resolve(root,'api'));
 const catalog=JSON.parse(await readFile(resolve(root,'api/catalog.json'),'utf8'));
 const index=JSON.parse(await readFile(resolve(root,'api/search-index.json'),'utf8'));
 const legacy=catalog.find(x=>x.edition==='legacy');
 assert.equal(legacy.components,12);
 assert(legacy.members>1000);
 assert.equal(new Set(index.map(x=>x.url)).size,index.length);
 assert(files.length>=legacy.members+15);
 for(const key of ['legacy/grid/options/filterable.rowDebounce.html','legacy/grid/methods/resizeColumn.html','legacy/grid/events/columnResize.html','legacy/grid/configuration/GridColumn.editorOptions.widget.html','legacy/datasource/options/schema.model.fields.html','legacy/dropdownlist/options/delay.html','legacy/datetimepicker/options/strictInput.html','legacy/theme/configuration/ThemeTokens.radius.html']){
   assert(index.some(row=>row.url===key),'missing member: '+key);
 }
 const pageByPath=new Map();for(const file of files)pageByPath.set(file,await readFile(file,'utf8'));
 const checked=new Set();
 for(const [file,html] of pageByPath){
  assert.match(html,/<h1[^>]*>/);
  for(const [,href] of html.matchAll(/(?:href|src)="([^"]+)"/g)){
   if(/^(?:https?:|mailto:)/.test(href))continue;
   let target=new URL(href,'http://localhost/xom-ui/'+file.slice(root.length+1));assert(target.pathname.startsWith('/xom-ui/'),href);
   let path=resolve(root,decodeURIComponent(target.pathname.slice('/xom-ui/'.length)));
   if(target.pathname.endsWith('/'))path=resolve(path,'index.html');
   if(!checked.has(path)){checked.add(path);assert((await stat(path)).isFile(),file+' → '+href)}
   if(target.hash&&pageByPath.has(path))assert(pageByPath.get(path).includes('id="'+decodeURIComponent(target.hash.slice(1))+'"'),file+' → '+href);
  }
 }
 console.log('Static crawl:', files.length,'HTML pages;',checked.size,'unique local resources; search entries',index.length);
 if(process.env.API_STATIC_ONLY==='1')return;
 const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.json':'application/json; charset=utf-8'};
 const server=createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost');if(!u.pathname.startsWith('/xom-ui/'))return res.writeHead(404).end();let file=resolve(root,decodeURIComponent(u.pathname.slice('/xom-ui/'.length)));if(file!==root&&!file.startsWith(root+sep))return res.writeHead(403).end();if((await stat(file)).isDirectory())file=resolve(file,'index.html');res.writeHead(200,{'content-type':types[extname(file)]||'application/octet-stream'}).end(await readFile(file));}catch{res.writeHead(404).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port+'/xom-ui/';
 let browser;
 try{
  browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
  const errors=[],network=[];
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const capture=p=>{p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(!r.url().startsWith(base))network.push(r.url())})};capture(page);
  await page.goto(base);
  await page.locator('.nav-links a[href="api/index.html"]').click();
  assert.match(page.url(),/api\/index\.html$/);
  await page.locator('.api-card').filter({has:page.locator('h3',{hasText:'Grid'})}).click();
  await page.locator('#options a.api-member-row').filter({has:page.locator('code',{hasText:/^filterable\.rowDebounce$/})}).click();
  assert.match(page.url(),/filterable\.rowDebounce\.html$/);
  assert.match(await page.locator('.api-facts').innerText(),/300 ms/);
  assert.match(await page.locator('#example').innerText(),/rowDebounce/);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  if(process.env.API_SHOTS){await mkdir(process.env.API_SHOTS,{recursive:true});await page.screenshot({path:process.env.API_SHOTS+'/api-member-desktop.png'});}
  await page.locator('#api-search').fill('dropdownlist delay');
  await page.locator('#api-results a').first().waitFor();
  assert.match(await page.locator('#api-results a').first().innerText(),/DropDownList · delay/);
  await page.locator('#api-search').press('Enter');
  await page.waitForURL('**/dropdownlist/options/delay.html');
  assert.match(await page.locator('.api-facts').innerText(),/500 ms/);
  await page.locator('[data-theme-toggle]').click();
  assert(await page.evaluate(()=>document.documentElement.classList.contains('site-dark')));
  await page.locator('[data-theme-toggle]').click();
  await page.goto(base+'api/legacy/datasource/server.html');
  assert.match(await page.locator('#record').innerText(),/Record paging/);
  assert((await page.locator('.api-code').count())>=4);
  if(process.env.API_SHOTS)await page.screenshot({path:process.env.API_SHOTS+'/api-server-desktop.png'});
  const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  capture(mobile);
  await mobile.goto(base+'api/legacy/grid/options/filterable.rowDebounce.html');
  assert(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Mobile overflow');
  assert.equal(await mobile.locator('.api-components').getAttribute('open'),null);
  if(process.env.API_SHOTS)await mobile.screenshot({path:process.env.API_SHOTS+'/api-member-mobile.png',fullPage:true});
  await mobile.locator('#api-search').fill('grid columnResize');
  await mobile.locator('#api-results a').first().waitFor();
  assert.match(await mobile.locator('#api-results a').first().innerText(),/Grid · columnResize/);
  await mobile.locator('#api-results a').first().click();
  assert.match(mobile.url(),/events\/columnResize\.html$/);
  assert(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await mobile.setViewportSize({width:844,height:390});await mobile.reload();
  assert(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Landscape overflow');
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
  console.log('Chromium: entry via homepage, component nested option page, deep link, exact search, keyboard navigation, dark mode, actual server contract page, mobile portrait/landscape, no unhandled errors or external requests.');
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});

// JSDoc punctuation must not make the declaration scanner skip a closing brace.
test('declaration parser ignores braces and apostrophes inside comments',()=>{const {declarations}=parseDeclarations("export class Review {\n/** user's } mark { */\nhighlight(): HTMLElement[];\nclearHighlight(): void;\n}\nexport interface Config { value: string; }");assert.deepEqual(declarations.get('Review').members.map(m=>m.name),['highlight','clearHighlight']);assert.equal(declarations.get('Config').members[0].name,'value')});
