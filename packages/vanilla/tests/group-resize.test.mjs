import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';
const wait=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
test('group resize pointer and keyboard, fixed leaves and bounds, split pin segment, atomic hide/show and layout state',async()=>{
 const {server,url}=await startServer();let b;try{
 b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});const p=await b.newPage({viewport:{width:844,height:700}});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/column-bands.html');await p.waitForSelector('tbody tr[data-row-id]');
 await p.evaluate(()=>{const {createGrid}=bandDemo;bandDemo.grid.destroy();const events=[];const grid=createGrid('#grid',{dataSource:[{id:1,name:'Nguyễn',city:'Huế',amount:10,status:'Mới'}],columns:[{title:'Khách',columns:[{field:'id',width:90,resizable:false},{title:'Địa chỉ',columns:[{field:'name',width:160,minWidth:150,maxWidth:180},{field:'city',width:120,minWidth:90,maxWidth:200}]}]},{field:'amount',width:530},{field:'status',width:200}],resizable:true,reorderable:true,height:300,onColumnResize:e=>events.push(['resize',e.field,e.oldWidth,e.width]),onColumnHide:e=>events.push(['hide',e.field]),onColumnShow:e=>events.push(['show',e.field])});window.groupResize={grid,events}});
 await wait(p);const groups=()=>p.evaluate(()=>groupResize.grid.getColumnGroups()),widths=()=>p.evaluate(()=>Object.fromEntries(groupResize.grid.getColumns().map(c=>[c.field,c.width])));
 assert.deepEqual((await groups()).map(g=>[g.id,g.parentId,g.title,g.width]),[[1,null,'Khách',370],[2,1,'Địa chỉ',280]]);assert.equal(await p.evaluate(()=>{const copy=groupResize.grid.getColumnGroups();copy[0].fields.length=0;return groupResize.grid.getColumnGroups()[0].fields.length}),3);
 const main=p.locator('th.xv-column-band[data-xv-group-id="1"] .xv-band-resizer');assert.equal(await main.getAttribute('aria-valuenow'),'370');const box=await main.boundingBox();assert(box);await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.mouse.down();await p.mouse.move(box.x+box.width/2+60,box.y+box.height/2,{steps:10});await p.mouse.up();await wait(p);
 assert.deepEqual(await widths(),{id:90,name:180,city:160,amount:530,status:200});assert.equal(await main.getAttribute('aria-valuenow'),'430');assert.equal(await p.locator('th.xv-column-band[data-xv-group-id="2"] .xv-band-resizer').getAttribute('aria-valuenow'),'340');
 await main.press('End');assert.equal((await groups())[0].width,470);await main.press('Home');assert.equal((await groups())[0].width,330);assert.deepEqual(await widths(),{id:90,name:150,city:90,amount:530,status:200});
 assert.equal(await p.evaluate(()=>groupResize.grid.resizeColumnGroup(1,350)),350);assert.equal((await widths()).id,90);
 const layout=await p.evaluate(()=>groupResize.grid.getLayout());assert.equal(await p.evaluate(()=>groupResize.grid.showColumnGroup(2,false)),true);await wait(p);assert.equal(await p.locator('th.xv-column-band[data-xv-group-id="2"]').count(),0);assert.deepEqual((await groups())[1].visibleFields,[]);
 await p.evaluate(()=>groupResize.grid.showColumnGroup(2,true));await wait(p);assert.equal((await groups())[1].width,260);assert.equal(await p.evaluate(()=>groupResize.grid.getColumnGroups()[0].id),1);
 await p.evaluate(l=>{groupResize.grid.restoreLayout(l);groupResize.grid.pinColumn('city','right')},layout);await wait(p);
 const group= (await groups())[0];assert.deepEqual(group.segments,[['id','name'],['city']]);
 const split=p.locator('th.xv-column-band[data-xv-group-id="1"]').filter({has:p.locator('.xv-band-resizer')});assert.equal(await split.count(),2);
 const before=(await widths()).city;await split.first().locator('.xv-band-resizer').press('ArrowRight');assert.equal((await widths()).city,before);
 await p.evaluate(()=>{groupResize.grid.hideColumn('amount');groupResize.grid.hideColumn('status')});assert.equal(await p.evaluate(()=>groupResize.grid.showColumnGroup(1,false)),false);
 assert.equal((await groups())[0].visibleFields.length,3);assert.equal(await p.evaluate(()=>groupResize.events.some(x=>x[0]==='resize'&&x[1]==='id')),false);
 assert.deepEqual(await p.evaluate(()=>groupResize.events.filter(e=>e[0]==='hide').map(e=>e[1]).slice(0,2)),['name','city']);assert.deepEqual(errors,[]);
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});
test('mobile touch group resize stays bounded and stacked group visibility works',async()=>{
 const {server,url}=await startServer();let b;try{
 b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await p.goto(url+'/demo/column-bands.html');await p.waitForSelector('tbody tr[data-row-id]');
 await p.evaluate(()=>{const {createGrid}=bandDemo;bandDemo.grid.destroy();window.touchGrid=createGrid('#grid',{dataSource:[{id:1,name:'A',city:'Huế',status:'Mới'}],columns:[{title:'Khách',columns:[{field:'id',width:82,minWidth:72,maxWidth:140},{field:'name',width:160,minWidth:100,maxWidth:200}]},{field:'city',width:200},{field:'status',width:190}],resizable:true,height:240})});await wait(p);
 const handle=p.locator('.xv-column-band .xv-band-resizer');const box=await handle.boundingBox();assert(box);const cd=await p.context().newCDPSession(p);const x=Math.round(box.x+box.width/2),y=Math.round(box.y+box.height/2);
 await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+30,y}]});await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait(p);
 assert.equal(await p.evaluate(()=>touchGrid.getColumnGroups()[0].width),272);
 await p.evaluate(()=>touchGrid.setDataLayoutMode('stacked'));await wait(p);assert.equal(await p.locator('.xv-band-resizer').count(),0);assert.equal(await p.evaluate(()=>touchGrid.resizeColumnGroup(1,500)),272);assert.equal(await p.evaluate(()=>touchGrid.showColumnGroup(1,false)),true);await wait(p);assert.equal(await p.locator('.xv-stacked-band').count(),0);await p.evaluate(()=>touchGrid.showColumnGroup(1,true));await wait(p);assert.equal(await p.locator('.xv-stacked-band').count(),2);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('column resize emits one committed old/new width per leaf, live preview, Escape and touch cancel rollback', {timeout:120000},async()=>{
 const {server,url}=await startServer();let b;try{b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});for(const mobile of [false,true]){
 const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1100,height:850},isMobile:mobile,hasTouch:mobile});await p.goto(url+'/demo/column-bands.html');await p.waitForSelector('tbody tr[data-row-id]');
 await p.evaluate(()=>{const {createGrid}=bandDemo;bandDemo.grid.destroy();window.resize78={events:[]};resize78.g=createGrid('#grid',{dataSource:[{id:1,name:'A',city:'Huế',status:'Mới'}],columns:[{title:'Khách',columns:[{field:'id',width:90,minWidth:75,maxWidth:160},{field:'name',width:130,minWidth:100,maxWidth:250}]},{field:'city',width:150},{field:'status',width:150}],resizable:true,height:240,onColumnResize:e=>{if(e.sender!==resize78.g||e.column.field!==e.field||e.column.width!==e.newWidth||e.width!==e.newWidth)throw Error('Invalid resize metadata');e.column.width=999;resize78.events.push([e.field,e.oldWidth,e.width])}})});await wait(p);
 const model=()=>p.evaluate(()=>({widths:resize78.g.columns.map(c=>c.width),events:resize78.events}));const handle=p.locator('th[data-field=id] .xv-resizer'),box=await handle.boundingBox();assert(box);const x=Math.round(box.x+box.width/2),y=Math.round(box.y+box.height/2);
 if(mobile){const cd=await p.context().newCDPSession(p);await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+35,y}]});await p.waitForFunction(()=>resize78.g.columns[0].width===125);assert.deepEqual((await model()).events,[]);await cd.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await p.waitForFunction(()=>resize78.g.columns[0].width===90);assert.deepEqual((await model()).events,[]);
 await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+30,y}]});await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForFunction(()=>resize78.events.length===1);assert.deepEqual((await model()).events,[['id',90,120]]);
 }else{
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+35,y,{steps:8});assert.equal((await model()).widths[0],125);assert.deepEqual((await model()).events,[]);await p.keyboard.press('Escape');await p.mouse.up();assert.equal((await model()).widths[0],90);assert.deepEqual((await model()).events,[]);
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+30,y,{steps:8});assert.equal((await model()).widths[0],120);assert.deepEqual((await model()).events,[]);await p.mouse.up();assert.deepEqual((await model()).events,[['id',90,120]]);await handle.press('ArrowRight');assert.deepEqual((await model()).events.at(-1),['id',120,130]);
 const band=p.locator('.xv-band-resizer').first(),bb=await band.boundingBox();assert(bb);const start=await model();await p.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2);await p.mouse.down();await p.mouse.move(bb.x+bb.width/2+40,bb.y+bb.height/2,{steps:8});assert.deepEqual((await model()).events,start.events);await p.mouse.up();const end=await model();assert.deepEqual(end.events.slice(start.events.length),[['id',130,150],['name',130,150]]);assert.deepEqual(end.widths.slice(0,2),[150,150]);
 }
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));await p.close();
 }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});
