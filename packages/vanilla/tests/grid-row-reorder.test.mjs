import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';
test('canonical Grid rowReorder veto and stable multi-row movement on desktop and touch',{timeout:180000},async()=>{
 const {server,url}=await startServer();let browser;
 try{
 browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
 for(const mobile of [false,true]){
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:850},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/layout.html');
 await p.evaluate(async()=>{
 const x=await import('/dist/index.js'),main=document.querySelector('main');main.replaceChildren();window.rc={x,log:[],bad:[],mode:'accept'};
 window.mount=(page=1)=>{
 const c=rc;c.grid?.destroy();c.ds?.dispose();main.replaceChildren();const host=document.createElement('section');host.id='ordercase';main.append(host);c.log=[];c.mode='accept';
 c.ds=new x.DataSource({data:[1,'1',2,3,4,5,6,7,8,9].map((id,i)=>({id,name:'Row '+i,amount:i+1})),pageSize:5,page,aggregate:[{field:'amount',aggregate:'sum'}]});c.ds.on('push',e=>c.log.push(['push',e.kind,e.ids,e.items.map(r=>r.id)]));
 c.grid=x.createGrid(host,{dataSource:c.ds,columns:[{field:'name',width:140},{field:'amount',width:90,type:'number'}],height:330,selectable:'multiple',reorderable:{rows:true},pinnable:true,rowReorder:function(e){
 if(this!==c.grid||e.sender!==this||!Object.isFrozen(e)||!Object.isFrozen(e.ids)||!Object.isFrozen(e.rows)||e.defaultPrevented||!e.row.isConnected||!e.target.isConnected||e.rows.some(r=>!r.isConnected||!this.items().includes(r))||!this.items().includes(e.target))c.bad.push('event');
 c.log.push(['pre',e.ids,e.oldIndex,e.newIndex,e.oldSourceIndex,e.newSourceIndex,e.insertIndex,e.position,e.source,JSON.parse(e.row.dataset.rowKey)[1],JSON.parse(e.target.dataset.rowKey)[1]]);
 if(c.mode==='veto'){e.preventDefault();if(!e.defaultPrevented)c.bad.push('veto')}
 if(c.mode==='false')return false;
 if(c.mode==='select')this.setSelection([5]);
 if(c.mode==='query')void c.ds.sort([{field:'amount',dir:'desc'}]);
 if(c.mode==='custom')void c.ds.pushMoveAt(0,[2]);
 if(c.mode==='nested')void this.reorderRow(1,4,'after').then(result=>{if(result)c.bad.push('nested')});
 if(c.mode==='throw')throw Error('expected reorder veto');
 },onRowReorder:e=>c.log.push(['post',e.ids,e.oldIndex,e.newIndex]),onError:e=>c.log.push(['error',e.message])});
 };
 });
 const host=p.locator('#ordercase'),row=id=>host.locator('tbody tr[data-row-key='+JSON.stringify(JSON.stringify([typeof id,id]))+']'),handle=id=>row(id).locator('.xv-row-drag'),order=()=>p.evaluate(()=>rc.ds.rows.map(r=>r.id)),log=()=>p.evaluate(()=>rc.log.splice(0)),setMode=m=>p.evaluate(m=>rc.mode=m,m);
 const mount=async(page=1)=>{await p.evaluate(page=>window.mount(page),page);await p.waitForFunction(page=>rc.ds.snapshot.settled&&rc.grid.items().length===5&&JSON.parse(rc.grid.items()[0].dataset.rowKey)[1]===(page===1?1:5),page)};
 const pick=async ids=>{await p.evaluate(ids=>rc.grid.setSelection(ids),ids);await p.waitForFunction(ids=>rc.grid.items().every(tr=>tr.getAttribute('aria-selected')===String(ids.includes(JSON.parse(tr.dataset.rowKey)[1]))),ids)};
 const drag=async(id,target,after=true,cancel=false)=>{
 await handle(id).waitFor({state:'visible'});assert(!await handle(id).isDisabled());const a=await handle(id).boundingBox(),b=await row(target).boundingBox();assert(a&&b);
 const x=a.x+a.width/2,y=a.y+a.height/2,endX=Math.min(b.x+b.width/2,mobile?360:1200),endY=b.y+(after?b.height-4:4);
 const marker=()=>p.waitForFunction(({id,side})=>[...document.querySelectorAll('#ordercase tbody tr[data-row-key]')].some(tr=>tr.dataset.rowKey===JSON.stringify([typeof id,id])&&tr.dataset.xvDrop===side),{id:target,side:after?'bottom':'top'});
 if(mobile){const cdp=await p.context().newCDPSession(p);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(endX-x)*i/8,y:y+(endY-y)*i/8}]});await marker();assert.equal(await row(target).getAttribute('data-xv-drop'),after?'bottom':'top');await cdp.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]});await cdp.detach()}
 else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(endX,endY,{steps:8});await marker();assert.equal(await row(target).getAttribute('data-xv-drop'),after?'bottom':'top');if(cancel)await p.keyboard.press('Escape');await p.mouse.up()}
 };
 const base=[1,'1',2,3,4,5,6,7,8,9];
 await mount();assert(await handle(1).isDisabled());
 if(!mobile){await row(1).locator('[data-field=amount]').click();await row('1').locator('[data-field=amount]').click({modifiers:['Control']});assert.deepEqual(await p.evaluate(()=>rc.grid.getSelection()),[1,'1'])}else await pick([1,'1']);
 assert(!await handle(1).isDisabled());assert(!await handle('1').isDisabled());assert(await handle(2).isDisabled());
 await setMode('veto');await drag('1',4);assert.deepEqual(await order(),base);assert.deepEqual(await log(),[['pre',[1,'1'],1,4,1,4,3,'after','pointer','1',4]]);
 await setMode('false');await drag('1',4);assert.deepEqual(await order(),base);assert.equal((await log()).length,1);
 await setMode('accept');await drag('1',4,true,true);assert.deepEqual(await order(),base);assert.deepEqual(await log(),[]);
 await drag('1',4);await p.waitForFunction(()=>rc.ds.rows[4].id==='1'&&rc.grid.items()[4]?.dataset.rowKey==='["string","1"]');assert.deepEqual(await order(),[2,3,4,1,'1',5,6,7,8,9]);assert.deepEqual(await log(),[['pre',[1,'1'],1,4,1,4,3,'after','pointer','1',4],['push','move',[1,'1'],[1,'1']],['post',[1,'1'],1,4]]);
 assert.deepEqual(await p.evaluate(()=>rc.grid.getSelection()),[1,'1']);assert.equal(await p.evaluate(()=>rc.ds.snapshot.aggregates.amount.sum),55);
 await handle('1').press('ArrowUp');await p.waitForFunction(()=>rc.ds.rows[3].id==='1'&&rc.grid.items()[3]?.dataset.rowKey==='["string","1"]');assert.deepEqual(await order(),[2,3,1,'1',4,5,6,7,8,9]);assert.deepEqual(await log(),[['pre',[1,'1'],4,3,4,3,2,'before','keyboard','1',4],['push','move',[1,'1'],[1,'1']],['post',[1,'1'],4,3]]);assert(await handle('1').evaluate(e=>e===document.activeElement));
 await pick([1,9]);assert(await handle(1).isDisabled());assert(await handle(2).isDisabled());
 await pick([1]);await p.evaluate(()=>rc.ds.sort([{field:'amount',dir:'asc'}]));await p.waitForFunction(()=>rc.grid.items().every(tr=>tr.querySelector('.xv-row-drag').disabled));assert.match(await p.evaluate(()=>rc.grid.reorderRow(1,2).then(()=>'',e=>e.message)),/unsorted/);
 await mount(2);await pick([5,7]);await drag(7,9);await p.waitForFunction(()=>rc.ds.rows[9].id===7&&rc.grid.items()[4]?.dataset.rowId==='7');assert.deepEqual(await order(),[1,'1',2,3,4,6,8,9,5,7]);assert.deepEqual(await log(),[['pre',[5,7],2,4,7,9,8,'after','pointer',7,9],['push','move',[5,7],[5,7]],['post',[5,7],7,9]]);
 for(const m of ['select','query','throw','custom','nested']){await mount();await pick([1,'1']);await setMode(m);await drag(1,4);const expected=m==='nested'?[2,3,4,1,'1',5,6,7,8,9]:m==='custom'?[2,1,'1',3,4,5,6,7,8,9]:base;await p.waitForFunction(expected=>JSON.stringify(rc.ds.rows.map(r=>r.id))===JSON.stringify(expected),expected);assert.deepEqual(await order(),expected);assert.deepEqual((await log()).map(e=>e[0]),m==='throw'?['pre','error']:m==='custom'?['pre','push']:m==='nested'?['pre','push','post']:['pre'])}
 await mount();await pick([1,'1']);await p.evaluate(()=>rc.grid.pinRows([4]));await p.waitForFunction(()=>rc.grid.items().every(tr=>tr.querySelector('.xv-row-drag').disabled));assert.deepEqual(await order(),base);assert.deepEqual(await log(),[]);
 await mount();await pick([1,'1']);await p.evaluate(()=>rc.ds.filter({field:'amount',operator:'gt',value:2}));await p.waitForFunction(()=>rc.grid.items().length>0&&rc.grid.items().every(tr=>tr.querySelector('.xv-row-drag').disabled));assert.deepEqual(await order(),base);assert.deepEqual(await log(),[]);
 await mount();await pick([1,'1']);await p.evaluate(()=>{const h=document.createElement('section');h.id='otherorder';h.style.cssText='position:fixed;right:4px;bottom:4px;width:210px;z-index:1000;background:white';document.querySelector('main').append(h);rc.other=rc.x.createGrid(h,{dataSource:[{id:100,name:'Other'}],columns:[{field:'name',width:100}],height:160,rowReorderable:true})});await p.waitForFunction(()=>rc.other.items().length===1);
 // ResizeObserver may repaint either Grid between two independent locator
 // geometry reads. Take both current owned nodes, bounds and hittable points
 // in one browser task; never drag from a detached handle or offscreen target.
 const points=await p.waitForFunction(()=>{const origin=rc.grid.items().find(tr=>tr.dataset.rowKey==='["number",1]'),target=rc.other.items().find(tr=>tr.dataset.rowKey==='["number",100]'),handle=origin?.querySelector('.xv-row-drag');if(!origin?.isConnected||!target?.isConnected||!handle?.isConnected||handle.disabled)return false;const a=handle.getBoundingClientRect(),b=target.getBoundingClientRect(),sx=a.x+a.width/2,sy=a.y+a.height/2,ex=b.x+Math.min(60,b.width/2),ey=b.y+b.height/2;if(!(a.width>0&&a.height>0&&b.width>0&&b.height>0&&document.elementFromPoint(sx,sy)?.closest('.xv-row-drag')===handle&&document.elementFromPoint(ex,ey)?.closest('tr[data-row-key]')===target))return false;return {sx,sy,ex,ey}});const {sx,sy,ex,ey}=await points.jsonValue();await points.dispose();
 await p.evaluate(()=>{window.crossRelease=null;document.addEventListener('pointerup',e=>{const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('tr[data-row-key]');window.crossRelease={row:target?.dataset.rowKey,other:!!target?.closest('#otherorder')}},{capture:true,once:true})});
 if(mobile){const cdp=await p.context().newCDPSession(p);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:sx,y:sy}]});for(let i=1;i<=10;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:sx+(ex-sx)*i/10,y:sy+(ey-sy)*i/10}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach()}else{await p.mouse.move(sx,sy);await p.mouse.down();await p.mouse.move(ex,ey,{steps:10});await p.mouse.up()}
 await p.waitForFunction(()=>crossRelease!==null);assert.deepEqual(await p.evaluate(()=>crossRelease),{row:'["number",100]',other:true});assert.deepEqual(await order(),base);assert.deepEqual(await p.evaluate(()=>rc.other.dataSource.rows.map(r=>r.id)),[100]);assert.deepEqual(await log(),[]);await p.evaluate(()=>rc.other.destroy());
 await mount();assert(await p.evaluate(()=>rc.grid.reorderRow(1,4,'after')));assert.deepEqual((await log()).map(e=>e[0]),['push','post']);assert.deepEqual(await order(),['1',2,3,4,1,5,6,7,8,9]);
 const invalid=await p.evaluate(()=>{const {x}=rc;const host=document.createElement('div');document.body.append(host);return [{reorderable:{rows:true,dropTargets:true}},{reorderable:{rows:true},rowReorderable:false},{reorderable:{rows:true},virtual:true},{reorderable:{rows:true},dataSource:{read:async()=>({data:[],total:0})}},{rowReorder:'invalid'}].map(opts=>{try{x.createGrid(host,{columns:['id'],dataSource:[{id:1}],...opts});return false}catch{return !host.childNodes.length}})});assert.deepEqual(invalid,[true,true,true,true,true]);
 assert.deepEqual(await p.evaluate(()=>rc.bad),[]);assert.deepEqual(errors,[]);await p.close();
 }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
