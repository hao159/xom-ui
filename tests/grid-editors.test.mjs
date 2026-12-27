import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join,extname} from 'node:path';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
const root=fileURLToPath(new URL('../',import.meta.url));
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 const path=url.pathname==='/'?'demo/index.html':url.pathname.replace(/^\//,'');
 if(!/^(?:demo|dist)\/[\w./-]+$/.test(path)||path.includes('..')){res.writeHead(404);res.end();return}
 try{const f=await readFile(join(root,path));res.writeHead(200,{'Content-Type':extname(path)==='.html'?'text/html':extname(path)==='.css'?'text/css':'text/javascript'});res.end(f)}catch{res.writeHead(404);res.end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
const p=await browser.newPage({viewport:{width:1440,height:900}});p.setDefaultTimeout(7000);
const errors=[];p.on('pageerror',e=>errors.push(e.message));
const choice=async(field,label)=>{
 const input=p.locator('.xom-grid-editing-row td[data-field="'+field+'"] .k-dropdownlist');
 await input.click();
 await p.locator('.k-list-container:visible [role=option]').filter({hasText:label}).first().click();
};
const fillNum=async(scope,field,value)=>{
 const fieldInput=scope.locator('input[name="'+field+'"]');
 if(!await fieldInput.isVisible())await fieldInput.locator('..').locator('input:visible').click();
 await fieldInput.fill(value);
};
try{
 await test('Live classic demo inline create uses themed Core widgets and commits typed record',async()=>{
   await p.goto(base);await p.waitForFunction(()=>window.xomDemo?.grid?.dataSource?.total()===1000);
   await p.locator('#orders button[data-action="toolbar:create"]').click();
   const row=p.locator('.xom-grid-editing-row');
   assert.equal(await row.locator('.k-dropdownlist').count(),2);
   assert.equal(await row.locator('.k-datepicker').count(),1);
   assert.equal(await row.locator('.k-numerictextbox').count(),2);
   await row.locator('input[name=customer]').fill('Đơn kiểm thử');
   await choice('branch','Hà Nội');
   await choice('status','Hoàn thành');
   await row.locator('input[name=date]').fill('29/02/2028');
   await row.locator('input[name=customer]').click();
   await fillNum(row,'amount','175000');
   await fillNum(row,'quantity','2');
   await row.locator('input[name=paid]').check();
   await row.locator('button[data-action=editSave]').click();
   await p.waitForFunction(()=>!xomDemo.grid._edit);
   const saved=await p.evaluate(()=>{const m=xomDemo.grid.dataSource.data().find(m=>m.customer==='Đơn kiểm thử');return {branch:m.branch,status:m.status,date:[m.date.getFullYear(),m.date.getMonth()+1,m.date.getDate()],amount:m.amount,quantity:m.quantity,paid:m.paid}});
   assert.deepEqual(saved,{branch:'Hà Nội',status:'Hoàn thành',date:[2028,2,29],amount:175000,quantity:2,paid:true});
 });
 await test('Popup editor calendar/list remain in modal top layer; numeric range and typed choices; cleanup',async()=>{
   await p.goto(base);await p.waitForFunction(()=>!!window.XomUI);
   const initial=await p.evaluate(()=>{
     XomUI.setCulture('vi-VN');
     const holder=document.createElement('div');holder.id='editor-fixture';document.body.replaceChildren(holder);
     window.g=XomUI.createGrid(holder,{dataSource:{data:[{id:1,n:'Test',d:new Date(2026,11,27),dt:new Date(2026,11,27,9,45),a:5.1234,active:false,kind:1}],schema:{model:{id:'id',fields:{id:{type:'number',editable:false},n:{type:'string',validation:{required:true}},d:{type:'date'},dt:{type:'date'},a:{type:'number',validation:{min:0,max:100}},active:{type:'boolean'},kind:{type:'number'}}}}},editable:'popup',columns:[{field:'n'},{field:'d',format:'{0:dd/MM/yyyy}'},{field:'dt',format:'{0:dd/MM/yyyy HH:mm}'},{field:'a'},{field:'active'},{field:'kind',values:[{text:'Một',value:1},{text:'Hai',value:2}]},{command:'edit'}]});
     return g.dataSource.get(1).a;
   });assert.equal(initial,5.1234);
   await p.locator('button[data-action="command:edit"]').click();
   const dialog=p.locator('.xom-grid-editor-dialog');
   assert.equal(await dialog.locator('.k-datepicker').count(),1);
   assert.equal(await dialog.locator('.k-datetimepicker').count(),1);
   assert.equal(await dialog.locator('input[name=d]').inputValue(),'27/12/2026');
   assert.equal(await dialog.locator('input[name=dt]').inputValue(),'27/12/2026 09:45');
   await dialog.locator('.k-datepicker button.k-input-button').click();
   assert.equal(await dialog.locator('.k-calendar:visible').count(),1);
   await dialog.locator('.k-calendar:visible td').filter({hasText:/^28$/}).first().click();
   await dialog.locator('.k-dropdownlist').click();
   assert.ok(await dialog.locator('.k-list-container:visible').count()>0);
   await p.keyboard.press('Escape');assert.equal(await dialog.count(),1,'Escape first dismisses nested popup, not record edit');
   await dialog.locator('.k-dropdownlist-popup').waitFor({state:'hidden'});
   await dialog.locator('.k-dropdownlist').click();
   await dialog.locator('.k-list-container:visible [role=option]').filter({hasText:'Hai'}).first().click();
   await dialog.locator('input[name=d]').fill('31/02/2026');
   await dialog.locator('button[data-action=editSave]').click();
   assert.equal(await dialog.count(),1);assert.ok(await dialog.locator('.xom-grid-validation').count()>0);
   await dialog.locator('input[name=d]').fill('28/12/2026');
   await fillNum(dialog,'a','101');
   await dialog.locator('button[data-action=editSave]').click();
   assert.equal(await dialog.count(),1);assert.ok(await dialog.locator('.xom-grid-validation').count()>0);
   await fillNum(dialog,'a','42');
   await dialog.locator('input[name=active]').check();
   await dialog.locator('button[data-action=editSave]').click();
   await p.waitForFunction(()=>!g._edit);
   const result=await p.evaluate(()=>{const m=g.dataSource.get(1);return {day:m.d.getDate(),h:m.dt.getHours(),min:m.dt.getMinutes(),a:m.a,active:m.active,kind:m.kind,popups:document.querySelectorAll('.k-calendar-container,.k-list-container,.k-time-container').length}});
   assert.deepEqual(result,{day:28,h:9,min:45,a:42,active:true,kind:2,popups:0});
 });
 await test('Mobile offline demo create/cancel and real in-cell Core editing',async()=>{
   await p.setViewportSize({width:390,height:844});await p.goto(base+'/demo/offline.html');
   await p.waitForFunction(()=>$('#orders').data('xomGrid')?.dataSource?.total()===100);
   await p.locator('#orders button[data-action="toolbar:create"]').click();
   const row=p.locator('.xom-grid-editing-row');
   assert.equal(await row.locator('.k-dropdownlist').count(),2);
   assert.equal(await row.locator('.k-datepicker').count(),1);
   await row.locator('.k-datepicker button.k-input-button').click();
   await p.evaluate(()=>$('#orders').data('xomGrid').cancelRow());
   assert.equal(await p.evaluate(()=>$('#orders').data('xomGrid').dataSource.total()),100);
   await p.evaluate(()=>{window.g=$('#orders').data('xomGrid');g.setOptions({editable:'incell',selectable:false,columns:[{field:'date',format:'{0:dd/MM/yyyy}'},{field:'amount',format:'{0:n0}'}]});});
   await p.locator('td[data-field=amount]').first().click();
   const cell=p.locator('.xom-grid-editing-cell');
   assert.equal(await cell.locator('.k-numerictextbox').count(),1);
   await fillNum(cell,'amount','120000');await p.keyboard.press('Enter');
   await p.waitForFunction(()=>!g._edit);
   assert.equal(await p.evaluate(()=>g.dataSource.get(1).amount),120000);
 });
 assert.deepEqual(errors,[]);
}finally{await browser.close();server.close()}
