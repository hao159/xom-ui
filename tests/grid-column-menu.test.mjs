import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
const root=resolve('dist'),server=createServer(async(req,res)=>{
 if(req.url==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(`<!doctype html><html lang="vi"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/xom-ui.css"><style>body{margin:0;padding:12px;font-family:system-ui}.spacer{height:340px}.outer{border:1px solid #ccc;height:540px;overflow:auto;width:100%;box-sizing:border-box}.padding{height:95px}.tail{height:900px}#fixture{width:980px;max-width:100%}.controls{display:flex;gap:15px;max-width:400px;margin:15px 0}</style><div class="spacer"></div><button id="outside">Outside</button><div class="outer"><div class="padding"></div><div id="fixture"></div><div class="tail"></div></div><div class="controls"><select id="multi" multiple></select></div><div class="tail"></div><script src="/jquery.min.js"></script><script src="/xom-ui.min.js"></script></html>`);return}
 if(!['/xom-ui.css','/jquery.min.js','/xom-ui.min.js'].includes(req.url)){res.writeHead(404).end();return}
 try{res.setHeader('Content-Type',extname(req.url)==='.css'?'text/css':'text/javascript');res.end(await readFile(resolve(root,'.'+req.url)))}catch{res.writeHead(404).end()}
});
const menu=page=>page.locator('.xom-grid-popover');
const rootButtons=page=>page.locator('.xom-grid-menu-root [data-menu-section]');
const openHeader=(page,title)=>page.locator('th').filter({hasText:title}).locator('[data-action=columnMenu]').first().click();
async function show(page,section){await page.locator(`[data-menu-section="${section}"]`).click();await page.locator(`[data-menu-view="${section}"]`).waitFor({state:'visible'})}
async function clear(page){await page.evaluate(()=>grid.dataSource.filter(null));await page.waitForFunction(()=>grid.dataSource.total()===3)}
async function load(page,options={}){
 await page.goto('http://127.0.0.1:'+server.address().port);
 await page.evaluate(({theme='shadcn',mode='light',columnMenu=true,filterMode='menu, row',fallback=false,locale='vi-VN'})=>{
  XomUI.setCulture(locale);XomUI.setTheme({preset:theme,mode});
  if(fallback){delete jQuery.fn.kendoDatePicker;delete jQuery.fn.kendoDateTimePicker;delete jQuery.fn.kendoDropDownList}
  else $('#multi').kendoMultiSelect({dataSource:['Mới','Đã trả','Chờ duyệt'],value:['Mới'],animation:false,autoClose:false});
  window.rows=[{id:1,name:'An',day:new Date(2026,11,27),paid:true,amount:100},{id:2,name:'Bình',day:new Date(2026,11,28),paid:false,amount:200},{id:3,name:'An',day:new Date(2026,11,28),paid:true,amount:300}];
  // Many columns force actual internal horizontal scrolling.
  window.cols=[{field:'id',title:'Mã',width:100},{field:'name',title:'Khách hàng',width:220},{field:'day',title:'Ngày đặt',width:220,format:'{0:dd/MM/yyyy}'},{field:'paid',title:'Đã trả',width:180},{field:'amount',title:'Thành tiền',width:220},...Array.from({length:8},(_,i)=>({field:'extra'+i,title:'Cột '+i,width:160}))];
  window.grid=XomUI.createGrid('#fixture',{dataSource:{data:rows,pageSize:5,schema:{model:{id:'id',fields:{id:{type:'number'},name:{type:'string'},day:{type:'date'},paid:{type:'boolean'},amount:{type:'number'}}}}},columns:cols,height:365,pageable:true,sortable:true,groupable:true,reorderable:true,columnMenu,filterable:{mode:filterMode}});
 },options);
 await page.evaluate(()=>window.scrollTo(0,270));await page.waitForTimeout(60);
}
function checkGeometry(page,child=false){return page.evaluate(child=>{
 const bounds=el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}};
 const p=document.querySelector('.xom-grid-popover'),a=bounds(p),c=child&&bounds(p.querySelector('.xom-grid-menu-submenu'));
 return {root:a,child:c,drill:p.classList.contains('xom-grid-menu-drilldown'),w:innerWidth,h:innerHeight}
},child).then(r=>{
 for(const b of [r.root,r.child].filter(Boolean)){assert(b.left>=-1&&b.top>=-1&&b.right<=r.w+1&&b.bottom<=r.h+1,JSON.stringify(r))}
 return r;
})}
async function pickDropdown(page,label,text){
 const select=page.locator(`.xom-grid-popover select[aria-label="${label}"]`);
 const combobox=page.getByRole('combobox',{name:label,exact:true}).first();
 await combobox.click();
 const choices=page.locator('.k-animation-container:visible .k-list-item').filter({hasText:text});
 await choices.first().click();
 await menu(page).waitFor({state:'visible'});
}
test('Compact menu, real scroll closures, keyboard, desktop flyout, mobile drill-down, typed Core filters, focus ring', {timeout:120000},async t=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
  const desktop=await browser.newPage({viewport:{width:1440,height:900},timezoneId:'Asia/Ho_Chi_Minh'});desktop.setDefaultTimeout(7000);let errors=[];desktop.on('pageerror',e=>errors.push(e.message));
  await t.test('root categories, keyboard actions, and real ancestor scroll dismiss stale anchor',async()=>{
   await load(desktop);
   const open=()=>openHeader(desktop,'Khách hàng');
   await open();assert.deepEqual(await rootButtons(desktop).evaluateAll(e=>e.map(x=>x.dataset.menuSection)),['sort','group','columns','filter']);
   assert.equal(await menu(desktop).locator('form').count(),0);assert((await checkGeometry(desktop)).root.height<270);
   assert.equal(await desktop.evaluate(()=>document.activeElement.dataset.menuSection),'sort');
   await desktop.keyboard.press('ArrowRight');await desktop.locator('[data-menu-view=sort]').waitFor();
   const geometry=await checkGeometry(desktop,true);assert.equal(geometry.drill,false);assert(geometry.child.left>=geometry.root.right||geometry.child.right<=geometry.root.left);
   await desktop.locator('[data-menu-view=sort] button').filter({hasText:'Giảm dần'}).click();
   assert.equal(await desktop.evaluate(()=>grid.dataSource.sort()[0].dir),'desc');assert.equal(await menu(desktop).count(),0);
   await open();await show(desktop,'group');await desktop.locator('[data-menu-view=group] button').filter({hasText:'Nhóm theo cột này'}).click();assert.equal(await desktop.evaluate(()=>grid.dataSource.group()[0].field),'name');
   await open();await show(desktop,'group');await desktop.locator('[data-menu-view=group] button').filter({hasText:'Bỏ nhóm'}).click();assert.equal(await desktop.evaluate(()=>grid.dataSource.group().length),0);
   await open();await show(desktop,'columns');await desktop.locator('.xom-grid-menu-columns').evaluate(el=>el.scrollTop=85);await desktop.waitForTimeout(80);assert.equal(await menu(desktop).count(),1,'scroll within column list preserves menu');
   await desktop.locator('.xom-grid-menu-columns label').filter({hasText:'Cột 7'}).locator('input').click();assert.equal(await desktop.evaluate(()=>grid.columns.find(c=>c.field==='extra7').hidden),true);
   await open();await show(desktop,'columns');await desktop.locator('[data-menu-view=columns] button').filter({hasText:'Cố định cột'}).click();assert.equal(await desktop.evaluate(()=>grid.columns.find(c=>c.field==='name').locked),true);
   await open();await show(desktop,'columns');await desktop.locator('[data-menu-view=columns] button').filter({hasText:'Bỏ cố định cột'}).click();assert.equal(await desktop.evaluate(()=>grid.columns.find(c=>c.field==='name').locked),false);
   for(const scroll of [()=>window.scrollBy(0,100),()=>document.querySelector('.outer').scrollTop+=40,()=>grid.content[0].scrollLeft+=120]){
    await open();await show(desktop,'filter');await desktop.evaluate(scroll);
    await menu(desktop).waitFor({state:'detached'});assert.equal(await desktop.locator('[aria-expanded=true][data-action=columnMenu]').count(),0);
    assert.equal(await desktop.locator('.xom-grid-filter-menu-list:visible').count(),0);
   }
   await desktop.evaluate(()=>{window.scrollTo(0,270);document.querySelector('.outer').scrollTop=0;grid.content[0].scrollLeft=0});await desktop.waitForTimeout(70);
   await open();await show(desktop,'filter');await desktop.keyboard.press('Escape');assert.equal(await menu(desktop).locator('[data-menu-view]').count(),0);
   assert.equal(await desktop.evaluate(()=>document.activeElement.dataset.menuSection),'filter');
   await desktop.keyboard.press('Escape');assert.equal(await menu(desktop).count(),0);
   await open();await desktop.locator('#outside').click();assert.equal(await menu(desktop).count(),0);
  });
  await t.test('Core date menu uses dd/MM/yyyy, calendar and keyboard; bool and operators are localized widgets',async()=>{
   await load(desktop);
   await openHeader(desktop,'Ngày đặt');await show(desktop,'filter');
   const state=await desktop.evaluate(()=>{const i=document.querySelector('.xom-grid-popover input[aria-label="Filter value"]');const w=$(i).data('kendoDatePicker');return {type:i.type,format:w?.options.format,operator:$('.xom-grid-popover select[aria-label="Filter operator"]').data('kendoDropDownList')?.text(),conjunction:$('.xom-grid-popover select[aria-label="Filter conjunction"]').data('kendoDropDownList')?.text()}});
   assert.deepEqual(state,{type:'text',format:'dd/MM/yyyy',operator:'Bằng',conjunction:'Và'});
   // Select date from actual Core calendar. Seed view using supported value() to show Dec 2026.
   await desktop.evaluate(()=>{$('.xom-grid-popover input[aria-label="Filter value"]').data('kendoDatePicker').value(new Date(2026,11,26))});
   await desktop.locator('.xom-grid-popover .k-datepicker .k-input-button').first().click();
   const calendar=desktop.locator('.k-calendar:visible');
   await calendar.waitFor();await calendar.locator('[data-value="2026/11/27"]').first().click();await menu(desktop).waitFor({state:'visible'});
   assert.equal(await desktop.locator('.xom-grid-popover input[aria-label="Filter value"]').first().inputValue(),'27/12/2026');
   await desktop.locator('.xom-grid-popover button[type=submit]').click();await desktop.waitForFunction(()=>grid.dataSource.total()===1);
   assert.deepEqual(await desktop.evaluate(()=>{const v=grid.dataSource.filter().filters[0].value;return [v instanceof Date,v.getFullYear(),v.getMonth(),v.getDate()]}),[true,2026,11,27]);
   // Keyboard date row commits as a typed Date (not an ISO/display string).
   const rowInput=desktop.locator('input[data-filter-row][aria-label="Filter: Ngày đặt"]');
   await rowInput.fill('28/12/2026');await rowInput.press('Tab');await desktop.waitForFunction(()=>grid.dataSource.total()===2);
   assert.equal(await desktop.evaluate(()=>grid.dataSource.filter().filters[0].value.getDate()),28);
   await openHeader(desktop,'Ngày đặt');await show(desktop,'filter');
   await desktop.locator('.xom-grid-popover input[aria-label="Filter value"]').first().evaluate(el=>el.setCustomValidity('Ngày không hợp lệ'));
   await desktop.locator('.xom-grid-popover button[type=submit]').click();
   assert.equal(await menu(desktop).count(),1);assert.equal(await desktop.evaluate(()=>grid.dataSource.total()),2);assert.equal(await desktop.evaluate(()=>grid.dataSource.filter().filters[0].value.getDate()),28);
   await desktop.locator('#outside').click();
   await clear(desktop);
   await openHeader(desktop,'Đã trả');await show(desktop,'filter');
   assert.equal(await desktop.evaluate(()=>$('.xom-grid-popover select[aria-label="Filter value"]').data('kendoDropDownList')?.text()),'Tất cả');
   await pickDropdown(desktop,'Filter value','Có');assert.equal(await desktop.evaluate(()=>$('.xom-grid-popover select[aria-label="Filter value"]').data('kendoDropDownList')?.value()),'true');
   await desktop.locator('.xom-grid-popover button[type=submit]').click();await desktop.waitForFunction(()=>grid.dataSource.total()===2);
   assert.equal(await desktop.evaluate(()=>grid.dataSource.filter().filters[0].value),true);
   await clear(desktop);
   const rowBool=desktop.getByRole('combobox',{name:'Filter: Đã trả',exact:true}).first();
   await rowBool.focus();await rowBool.press('ArrowDown');await desktop.waitForFunction(()=>grid.dataSource.total()===2);
   assert.equal(await desktop.evaluate(()=>grid.dataSource.filter().filters[0].value),true);
  });
  await t.test('mobile drill-down/back, anchor fits viewport; Grid-only fallback',async()=>{
   const mobile=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});
   await load(mobile);
   await openHeader(mobile,'Khách hàng');assert((await checkGeometry(mobile)).root.height<290);
   await show(mobile,'filter');const g=await checkGeometry(mobile,true);assert.equal(g.drill,true);assert.equal(await mobile.locator('.xom-grid-menu-root').isVisible(),false);
   assert(await mobile.locator('[data-action=popupBack]').isVisible());await mobile.locator('[data-action=popupBack]').click();assert(await mobile.locator('.xom-grid-menu-root').isVisible());
   await mobile.evaluate(()=>window.scrollBy(0,50));await menu(mobile).waitFor({state:'detached'});
   await mobile.close();
   const p=await browser.newPage({viewport:{width:1200,height:800}});await load(p,{fallback:true,columnMenu:false});
   await openHeader(p,'Ngày đặt');assert.equal(await p.locator('.xom-grid-popover input[type=date]').first().count(),1);assert.equal(await p.locator('.xom-grid-popover select[aria-label="Filter operator"]').isVisible(),true);
   await p.locator('.xom-grid-popover input[type=date]').first().fill('2026-12-27');await p.locator('.xom-grid-popover button[type=submit]').click();await p.waitForFunction(()=>grid.dataSource.total()===1);
   await p.close();
  });
  await t.test('all eight appearance presets light/dark: focus ring, dropdown keyboard option, menu geometry',async()=>{
   await load(desktop);
   const presets=await desktop.evaluate(()=>XomUI.getThemePresets().map(p=>p.id));
   for(const preset of presets)for(const mode of ['light','dark']){
    await desktop.evaluate(({preset,mode})=>{XomUI.setTheme({preset,mode});window.scrollTo(0,760)},{preset,mode});await desktop.waitForTimeout(40);
    const inner=desktop.locator('.k-multiselect input.k-input-inner');await inner.focus();
    const styles=await inner.evaluate(el=>({inner:getComputedStyle(el).outlineStyle,outer:getComputedStyle(el.closest('.k-multiselect')).boxShadow}));
    assert.equal(styles.inner,'none',preset+' '+mode);assert.notEqual(styles.outer,'none',preset+' '+mode);
    await inner.press('Alt+ArrowDown');await inner.press('ArrowDown');
    const focused=desktop.locator('.k-list .k-list-item.k-focus:visible').first();await focused.waitFor({state:'visible'});
    await desktop.waitForFunction(()=>{const f=document.querySelector('.k-list .k-list-item.k-focus');return f&&getComputedStyle(f).boxShadow.includes('1px')});const shadow=await focused.evaluate(el=>getComputedStyle(el).boxShadow);assert.match(shadow,/inset/);assert.match(shadow,/1px/);
    await inner.press('Escape');
    await desktop.evaluate(()=>{window.scrollTo(0,270);grid.content[0].scrollLeft=0});await desktop.waitForTimeout(40);
    await openHeader(desktop,'Khách hàng');await show(desktop,'filter');const g=await checkGeometry(desktop,true);assert(g.child.height<=desktop.viewportSize().height);
    await desktop.locator('#outside').click();assert.equal(await menu(desktop).count(),0);
   }
   await desktop.emulateMedia({forcedColors:'active'});await desktop.locator('.k-multiselect input.k-input-inner').focus();
   assert.equal(await desktop.locator('.k-multiselect').evaluate(e=>getComputedStyle(e).outlineStyle),'solid');
   await desktop.emulateMedia({forcedColors:'none'});
  });
  assert.deepEqual(errors,[]);
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
