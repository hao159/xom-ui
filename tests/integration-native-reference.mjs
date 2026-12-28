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
 const native=catalog.find(x=>x.edition==='native-alpha');assert.equal(native.version,'0.3.0-alpha.30');assert.equal(native.components,11);assert(native.members>500);
 // Ensure static preview assets match frozen candidate, not legacy dist.
 for(const f of ['index.js','data.js','grid.js','widgets.js','dom.js','grouped-window.js','numeric.js','clipboard.js','distinct.js','reports.js','xom-ui.css','xom-ui.iife.js','xom-ui.reports.iife.js','REPORT_LICENSES.txt']){
  assert.deepEqual(await readFile(resolve(root,'native-preview/dist',f)),await readFile(resolve(process.env.XOM_NATIVE_BUILD_ROOT||'packages/vanilla','dist',f)));
 }
 const cdnPath='cdn/vanilla/'+native.version+'/';
 const cdnManifest=JSON.parse(await readFile(resolve(root,cdnPath,'manifest.json'),'utf8'));
 assert.equal(cdnManifest.version,native.version);
 assert.deepEqual(cdnManifest.coreDependencies,[]);
 for(const item of Object.values(cdnManifest.assets)){
  assert.deepEqual(await readFile(resolve(root,cdnPath,item.file)),await readFile(resolve(process.env.XOM_NATIVE_BUILD_ROOT||'packages/vanilla','dist',item.file)));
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
  assert(await page.evaluate(async()=>{
    const {DataSource,parseNumber,createNumericTextBox,createMultiSelect}=await import('./dist/index.js');
    const ds=new DataSource({data:[{id:1,name:'An'}]});await ds.read();const settled=ds.snapshot.settled;
    await ds.setQuery({filter:{field:'name',operator:'eq',value:'Bình'}},{read:false});const cleared=!ds.snapshot.settled&&ds.snapshot.data.length===0&&ds.snapshot.aggregates===undefined;ds.dispose();
    const host=document.createElement('div');document.body.append(host);
    const number=createNumericTextBox(host,{decimals:2});number.setValue(1.005);const rounded=number.value()===1.01;number.destroy();
    const multi=createMultiSelect(host,{items:[{value:1,label:'An'},{value:2,label:'Bình'}],maxSelected:1});let limit=false;try{multi.setValue([1,2])}catch{limit=true}multi.destroy();host.remove();
    return settled&&cleared&&rounded&&limit&&parseNumber('900719925474099,91','vi-VN')===null;
  }));
  const bindingPage=await browser.newPage({viewport:{width:1280,height:900}});watch(bindingPage);await bindingPage.goto(base+'native-preview/choice-binding.html');await bindingPage.waitForFunction(()=>widgets.drop.value()==='0'&&widgets.remote.value()===90001);assert.equal(await bindingPage.evaluate(()=>widgets.drop.bindingValue().value),'0');await bindingPage.locator('#combo .xv-control>button').click();await bindingPage.locator('#combo').getByRole('option',{name:'Trà sen',exact:true}).first().click();assert.equal(await bindingPage.evaluate(()=>widgets.combo.bindingValue()),0);await bindingPage.close();
  const separatorPage=await browser.newPage({viewport:{width:1280,height:900}});watch(separatorPage);await separatorPage.goto(base+'native-preview/choice-separator.html');await separatorPage.waitForFunction(()=>window.widgets?.local);await separatorPage.locator('#local input').fill('Bánh mì; Tr');await separatorPage.waitForFunction(()=>widgets.local.input.value==='Bánh mì, Trà sen');await separatorPage.locator('#local input').press('Enter');assert.equal(await separatorPage.evaluate(()=>widgets.local.bindingValue()),'Bánh mì, Trà sen, ');await separatorPage.close();
  const approvalPage=await browser.newPage({viewport:{width:1280,height:900}});watch(approvalPage);await approvalPage.goto(base+'native-preview/approval.html');await approvalPage.waitForFunction(()=>window.approvalDemo?.ds.snapshot.settled&&approvalDemo.ds.snapshot.total===6);assert.equal(await approvalPage.evaluate(()=>approvalDemo.requests[0].filter.value),'Pending');assert.equal(await approvalPage.evaluate(()=>approvalDemo.grid.pager.totalPages()),2);await approvalPage.locator('#status-choice').getByRole('button',{name:'Mở danh sách'}).click();await approvalPage.getByRole('option',{name:'Đã duyệt',exact:true}).click();await approvalPage.waitForFunction(()=>approvalDemo.ds.snapshot.settled&&approvalDemo.ds.snapshot.total===4);assert.equal(await approvalPage.evaluate(()=>approvalDemo.isStatic),true);await approvalPage.close();
  const segmentPage=await browser.newPage({viewport:{width:1280,height:900}});watch(segmentPage);await segmentPage.goto(base+'native-preview/date-segments.html');await segmentPage.waitForFunction(()=>window.dateSegments);const segmented=segmentPage.locator('#correct input');await segmented.evaluate(e=>{e.focus();e.setSelectionRange(3,5)});await segmented.pressSequentially('02');await segmented.press('Enter');assert.equal(await segmented.inputValue(),'29/02/2028');await segmentPage.close();



  const choiceGroupPage=await browser.newPage({viewport:{width:1280,height:900}});watch(choiceGroupPage);await choiceGroupPage.goto(base+'native-preview/choice-group.html');await choiceGroupPage.locator('#drop .xv-control>button').click();assert.equal(await choiceGroupPage.locator('#drop .xv-choice-group-heading').count(),5);assert.equal(await choiceGroupPage.locator('#drop .xv-choice-fixed-group').textContent(),'Đang xem: Đồ uống');await choiceGroupPage.locator('#drop').getByRole('option',{name:'Món 06',exact:true}).click();assert.equal(await choiceGroupPage.evaluate(()=>widgets.drop.value()),6);await choiceGroupPage.close();
  const adornmentPage=await browser.newPage({viewport:{width:1280,height:900}});watch(adornmentPage);await adornmentPage.goto(base+'native-preview/choice-adornments.html');await adornmentPage.locator('#multi .xv-choice-summary').click();assert.equal(await adornmentPage.locator('#multi .xv-chip-label').count(),5);await adornmentPage.locator('#drop .xv-control>button').click();await adornmentPage.locator('#drop').getByRole('option',{name:'Chưa chọn',exact:true}).click();assert.equal(await adornmentPage.evaluate(()=>widgets.drop.value()),null);await adornmentPage.close();
  const searchPage=await browser.newPage({viewport:{width:1280,height:900}});watch(searchPage);await searchPage.goto(base+'native-preview/choice-search.html');await searchPage.locator('#auto input').fill('Tr');await searchPage.waitForFunction(()=>widgets.auto.input.value==='Trà sen');assert.equal(await searchPage.evaluate(()=>widgets.auto.value()),'');await searchPage.locator('#auto input').press('Enter');assert.equal(await searchPage.evaluate(()=>widgets.auto.value()),'Trà sen');await searchPage.close();
  const adaptivePage=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});watch(adaptivePage);await adaptivePage.goto(base+'native-preview/adaptive.html');await adaptivePage.locator('#drop input').tap();const adaptiveDialog=adaptivePage.locator('#drop dialog[open]');await adaptiveDialog.waitFor();await adaptivePage.locator('#drop input').fill('Trà');await adaptiveDialog.getByRole('option',{name:'Trà sen'}).tap();await adaptiveDialog.waitFor({state:'detached'});assert.equal(await adaptivePage.evaluate(()=>widgets.drop.value()),2);await adaptivePage.close();
  const popupPage=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});watch(popupPage);await popupPage.goto(base+'native-preview/popup-options.html');await popupPage.locator('#drop button').tap();await popupPage.locator('#drop input').fill('Trà');await popupPage.locator('#drop [role=option]').filter({hasText:'Trà sen'}).tap();assert.equal(await popupPage.evaluate(()=>widgets.drop.value()),2);await popupPage.close();
  const numericPage=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});watch(numericPage);await numericPage.goto(base+'native-preview/numeric-options.html');await numericPage.locator('#tax input').tap();await numericPage.locator('#tax input').fill('17,75');await numericPage.locator('#tax input').press('Enter');await numericPage.locator('#taxvalue').filter({hasText:'0.1775'}).waitFor();await numericPage.locator('#tax').getByRole('button',{name:'Tăng giá trị'}).tap();await numericPage.locator('#taxvalue').filter({hasText:'0.18'}).waitFor();await numericPage.close();
  const datePage=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});watch(datePage);await datePage.goto(base+'native-preview/date-options.html');await datePage.locator('#day input').fill('2028-02-29');await datePage.locator('#day input').press('Enter');assert.equal(await datePage.locator('#day input').inputValue(),'29/02/2028');await datePage.locator('#day .xv-icon-btn').first().tap();assert.equal(await datePage.locator('#day .xv-week-number').count(),6);assert(await datePage.locator('#day .xv-day[data-date="2028-02-28"]').isDisabled());await datePage.close();
  const cellPage=await browser.newPage({viewport:{width:1280,height:800}});watch(cellPage);await cellPage.goto(base+'native-preview/cells.html');await cellPage.locator('tbody tr[data-row-id="1"] td[data-field=name]').click();await cellPage.keyboard.press('Shift+ArrowRight');assert.equal(await cellPage.evaluate(()=>cells.grid.getSelectedCells().length),2);await cellPage.close();const detailPage=await browser.newPage({viewport:{width:1280,height:800}});watch(detailPage);await detailPage.goto(base+'native-preview/detail.html');await detailPage.getByRole('button',{name:'Mở chi tiết 1'}).click();await detailPage.locator('.xv-detail-host .xv-grid tbody tr[data-row-id="1"]').waitFor();await detailPage.getByRole('button',{name:'Thu gọn chi tiết 1'}).click();await detailPage.waitForFunction(()=>detail.childGrids.size===0);await detailPage.close();const layoutPage=await browser.newPage({viewport:{width:1280,height:800}});watch(layoutPage);await layoutPage.goto(base+'native-preview/layout.html');await layoutPage.locator('#pins').click();await layoutPage.waitForFunction(()=>document.querySelectorAll('tr[data-xv-row-pin]').length===3);await layoutPage.locator('#unpin').click();await layoutPage.waitForFunction(()=>layout.grid.getPinnedRows().length===0);await layoutPage.close();const distinctPage=await browser.newPage({viewport:{width:1280,height:800}});watch(distinctPage);await distinctPage.goto(base+'native-preview/distinct.html');await distinctPage.getByRole('button',{name:'Menu Khu vực',exact:true}).click();await distinctPage.getByRole('button',{name:'Lọc theo giá trị ›'}).click();await distinctPage.locator('input[data-key="string:Hà Nội"]').check();await distinctPage.locator('.xv-distinct-panel').getByRole('button',{name:'Lọc',exact:true}).click();await distinctPage.waitForFunction(()=>distinctDemo.ds.total()===40);await distinctPage.close();const datasourcePage=await browser.newPage({viewport:{width:1280,height:800}});watch(datasourcePage);await datasourcePage.goto(base+'native-preview/datasource.html');await datasourcePage.locator('#push').click();await datasourcePage.waitForSelector('tbody tr[data-row-id="25"]');await datasourcePage.waitForFunction(()=>lifecycle.log.some(e=>e.includes('push · insert')));await datasourcePage.close();const schemaPage=await browser.newPage({viewport:{width:1280,height:800}});watch(schemaPage);await schemaPage.goto(base+'native-preview/schema.html');await schemaPage.locator('#valid').click();await schemaPage.waitForSelector('tbody tr[data-row-id="13"]');assert(await schemaPage.evaluate(()=>schemaDemo.ds.get(13).date instanceof Date));await schemaPage.locator('#invalid').click();assert.match(await schemaPage.locator('#state').textContent(),/precision/);assert(await schemaPage.locator('#get').isHidden());await schemaPage.close();const choicePage=await browser.newPage({viewport:{width:1280,height:800}});watch(choicePage);await choicePage.goto(base+'native-preview/choices.html');assert(await choicePage.locator('#remote').isHidden());assert(await choicePage.locator('#scroll').isHidden());assert(await choicePage.locator('#mapped').isHidden());await choicePage.locator('#dropdown').getByRole('button',{name:'Mở danh sách'}).click();await choicePage.locator('#dropdown input').fill('000015');await choicePage.locator('#dropdown [role=option]').filter({hasText:'Mặt hàng 000015'}).click();assert.equal(await choicePage.evaluate(()=>choiceDemo.widgets.dropdown.value()),15);await choicePage.locator('#customize').click();await choicePage.locator('#dropdown').getByRole('button',{name:'Xóa mục'}).click();assert.equal(await choicePage.evaluate(()=>choiceDemo.widgets.dropdown.value()),null);await choicePage.close();const cascadePage=await browser.newPage({viewport:{width:1280,height:800}});watch(cascadePage);await cascadePage.goto(base+'native-preview/cascade.html');assert(await cascadePage.locator('#remote').isHidden());await cascadePage.locator('#parent').getByRole('button',{name:'Mở danh sách'}).click();await cascadePage.locator('#parent [role=option]').first().click();await cascadePage.locator('#child').getByRole('button',{name:'Mở danh sách'}).click();await cascadePage.locator('#child [role=option]').first().click();assert.equal(await cascadePage.evaluate(()=>cascadeDemo.child.value()),1);await cascadePage.locator('#reset').click();assert(await cascadePage.locator('#child input').isDisabled());await cascadePage.close();const adapterPage=await browser.newPage({viewport:{width:1280,height:800}});watch(adapterPage);await adapterPage.goto(base+'native-preview/choice-adapter.html');assert(await adapterPage.locator('#remote').isHidden());await adapterPage.locator('#rename').click();assert.equal(await adapterPage.locator('#choice input').inputValue(),'Trà sen ướp lạnh');await adapterPage.locator('#remove').click();assert.equal(await adapterPage.evaluate(()=>adapterDemo.choice.value()),null);await adapterPage.close();const statePage=await browser.newPage({viewport:{width:1280,height:800}});watch(statePage);await statePage.goto(base+'native-preview/grid-state.html');assert(await statePage.locator('#remote').isHidden());await statePage.getByRole('button',{name:'Trang sau'}).click();await statePage.waitForFunction(()=>stateDemo.ds.page()===2);await statePage.locator('#save').click();await statePage.locator('#reset').click();await statePage.locator('#load').click();await statePage.waitForFunction(()=>stateDemo.ds.page()===2);await statePage.close();const editPage=await browser.newPage({viewport:{width:1280,height:800}});watch(editPage);await editPage.goto(base+'native-preview/edit-events.html');assert(await editPage.locator('#remote').isHidden());await editPage.locator('#v-beforeEdit').check();await editPage.locator('tbody tr[data-row-id="1"]').getByRole('button',{name:'Sửa bản ghi'}).click();assert.equal(await editPage.locator('dialog[open]').count(),0);assert.equal(await editPage.evaluate(()=>editDemo.events[0].name),'beforeEdit');await editPage.close();const navPage=await browser.newPage({viewport:{width:1280,height:800}});watch(navPage);await navPage.goto(base+'native-preview/grid-events.html');assert(await navPage.locator('#remote').isHidden());await navPage.waitForFunction(()=>navDemo.events.some(e=>e.name==='dataBound'));await navPage.locator('tbody tr[data-row-id="1"] td[data-field=customer]').click();assert.deepEqual(await navPage.evaluate(()=>navDemo.grid.getSelection()),[1]);await navPage.locator('#v-bind').check();await navPage.locator('#filter').click();await navPage.waitForFunction(()=>navDemo.grid.isBindingPaused());assert.equal(await navPage.locator('tbody tr[data-row-id]').count(),0);await navPage.locator('#v-bind').uncheck();await navPage.getByRole('button',{name:'Tiếp tục hiển thị'}).click();await navPage.waitForFunction(()=>!navDemo.grid.isBindingPaused()&&navDemo.grid.items().length>0);await navPage.close();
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
  // Independent advanced widget controls rendered by the actual candidate demo.
  const numberInput=page.locator('#numeric input');
  await numberInput.scrollIntoViewIfNeeded();await numberInput.fill('12.34');await numberInput.press('Tab');
  assert.equal(await numberInput.getAttribute('aria-invalid'),'true');assert.equal(await page.evaluate(()=>demo.numeric.valid()),false);
  await numberInput.fill('1234');await numberInput.press('Tab');assert.equal(await page.evaluate(()=>demo.numeric.value()),1234);
  await page.locator('#longList').scrollIntoViewIfNeeded();await page.waitForTimeout(180);await page.locator('#longList button').click();
  const longOptions=page.locator('#longList [role=option]');await longOptions.first().waitFor();assert((await longOptions.count())<60);
  const choiceInput=page.locator('#longList input');await choiceInput.fill('099999');
  await longOptions.filter({hasText:'Khách hàng 099999'}).waitFor();
  await longOptions.filter({hasText:'Khách hàng 099999'}).click();
  assert.equal(await page.evaluate(()=>demo.longList.value()),99999);
  if(process.env.API_NATIVE_SHOTS)await page.screenshot({path:process.env.API_NATIVE_SHOTS+'/native-preview-advanced-widgets.png',fullPage:true});
  await page.click('[data-mode=excel]');await page.waitForSelector('tbody tr[data-row-id="1"]');
  await page.waitForFunction(()=>demo.grid.getPinnedColumns().filter(c=>c.effective).length===2);
  await page.evaluate(()=>demo.grid.autoFitRow(1));assert((await page.evaluate(()=>demo.grid.getRowHeight(1)))>38);
  await page.evaluate(()=>demo.grid.resizeRow(1,85));assert.equal(await page.evaluate(()=>demo.grid.getRowHeight(1)),85);
  if(process.env.API_NATIVE_SHOTS)await page.screenshot({path:process.env.API_NATIVE_SHOTS+'/native-preview-excel-rows.png',fullPage:true});
  await page.click('[data-mode=incell]');await page.waitForSelector('tbody tr[data-row-id="1"]');
  await page.locator('tbody tr[data-row-id="1"] td[data-field="customer"]').dblclick();
  assert.deepEqual(await page.evaluate(()=>demo.grid.getEditingState().fields),['customer']);
  const editor=page.locator('tbody .xv-inline-edit').getByRole('textbox',{name:'Khách hàng',exact:true});await editor.fill('Static incell OK');await editor.press('Enter');
  await page.waitForFunction(()=>demo.ds.rows[0].customer==='Static incell OK'&&!demo.grid.getEditingState().active);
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
  const cdnDemo=await browser.newPage();watch(cdnDemo);
  await cdnDemo.goto(base+'docs/native-cdn.html');
  await cdnDemo.getByRole('link',{name:'bản chạy và đoạn code CDN kèm SRI'}).click();
  await cdnDemo.waitForSelector('tbody tr[data-row-id="1"]');
  assert(await cdnDemo.evaluate(()=>typeof XomUIVanilla.createGrid==='function'&&typeof jQuery==='undefined'));
  assert((await cdnDemo.locator('#classicSnippet').innerText()).includes(cdnManifest.assets.core.integrity));
  const alpha3=await browser.newPage();watch(alpha3);
  await alpha3.goto(base+'native-preview/parity.html');
  await alpha3.waitForSelector('tbody tr[data-row-id="1"]');
  await alpha3.getByRole('button',{name:'Trang cuối',exact:true}).click();
  await alpha3.waitForSelector('tbody tr[data-row-id="51"]');
  await alpha3.getByRole('searchbox',{name:'Tìm kiếm bảng'}).fill('Hà Nội');
  await alpha3.waitForFunction(()=>parity.ds.total()===20);
  await alpha3.goto(base+'docs/native-kendo-audit.html');
  assert.match(await alpha3.locator('article').innerText(),/616 mục API cấp đầu/);
  assert.deepEqual(errors,[]);assert(!network.some(url=>!url.startsWith(base)||/\/api\/(orders|suggestions)/.test(url)||/\/(?:[^/]*(?:jquery|kendo)[^/]*\.(?:js|mjs|css))(?:\?|$)/i.test(url)));
  console.log('Native 0.3 preview: '+native.members+' member/type pages, search/deep links; 100k fixture record/grouped logical range, bounded cache, strict numeric & 100k choice, pin/resize/incell, mutation retry/delete, real XLSX/PDF downloads, mobile choice, classic IIFE; no jQuery/Kendo or HTTP API calls.');
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
