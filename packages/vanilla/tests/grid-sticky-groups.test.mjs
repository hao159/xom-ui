import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {mkdir} from 'node:fs/promises';
import {startServer} from '../demo/server.mjs';
import {orders} from '../demo/fixture.mjs';
const fixture=orders(360),key=p=>JSON.stringify(p),near=(a,b,tolerance=1.6)=>assert(Math.abs(a-b)<=tolerance,`${a} !~= ${b}`);
const setup=async(fn)=>{const {server,url}=await startServer();let b;try{b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});await fn(b,url)}finally{await b?.close();await new Promise(r=>server.close(r))}};
const ready=async(p,offset=0)=>p.waitForFunction(offset=>{const d=window.stickyDemo;if(!d?.ds.snapshot.settled||d.ds.snapshot.loading||d.ds.snapshot.error||d.ds.query.offset!==offset)return false;const ids=d.grid.items().map(r=>r.dataset.rowId),expected=d.ds.snapshot.data.map(r=>String(r.id));return ids.length===100&&JSON.stringify(ids)===JSON.stringify(expected)&&!!d.grid.content.querySelector('tr[data-xv-group-footer=verified]')},offset);
const scroll=async(p,y)=>p.evaluate(y=>{stickyDemo.grid.content.scrollTop=y;return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))},y);
const getMetrics=(p)=>p.evaluate(()=>{const sc=stickyDemo.grid.content,box=sc.getBoundingClientRect(),relative=b=>({top:b.top-box.top,bottom:b.bottom-box.top,height:b.height}),rows=[...sc.querySelectorAll('tr[data-group-path]')].map(row=>{const b=relative(row.getBoundingClientRect()),path=JSON.parse(row.dataset.groupPath),kind=row.dataset.xvGroupFooter==='verified'?'footer':'header',shift=parseFloat(row.style.getPropertyValue('--xv-group-shift'))||0,clipTop=parseFloat(row.style.getPropertyValue('--xv-group-clip-top'))||0,clipBottom=parseFloat(row.style.getPropertyValue('--xv-group-clip-bottom'))||0,button=row.querySelector('button'),br=button?.getBoundingClientRect(),hit=br&&document.elementFromPoint(Math.min(br.right-5,br.left+20),br.top+br.height/2);return {...b,kind,path,active:row.dataset.xvGroupSticky===kind,shift,clipTop,clipBottom,naturalTop:b.top-shift,naturalBottom:b.bottom-shift,hit:!!button?.contains(hit),buttonBox:br&&[br.x,br.y,br.width,br.height],hitName:hit?.outerHTML.slice(0,140),box:[box.x,box.y,box.width,box.height],sum:Number(row.querySelector('.sum-block')?.dataset.sum),count:Number(row.dataset.xvGroupCount)}});return {scroll:sc.scrollTop,top:relative(sc.querySelector('thead').getBoundingClientRect()).bottom,bottom:relative(sc.querySelector('tfoot').getBoundingClientRect()).top,height:sc.clientHeight,rows,active:rows.filter(r=>r.active),sameNode:window.firstRecord===stickyDemo.grid.items()[0],itemCount:stickyDemo.grid.items().length,reads:stickyDemo.state.calls}});
const checkGeometry=m=>{const visible=m.active.map(r=>({start:r.top+r.clipTop,end:r.bottom-r.clipBottom,row:r})).sort((a,b)=>a.start-b.start);for(let i=0;i<visible.length;i++){const {start,end,row}=visible[i];assert(start>=m.top-1.6&&end<=m.bottom+1.6&&end>start,'visible sticky portion inside content');if(i)assert(start>=visible[i-1].end-1.6,'sticky groups may not overlap');const footer=m.rows.find(r=>r.kind==='footer'&&key(r.path)===key(row.path)),header=m.rows.find(r=>r.kind==='header'&&key(r.path)===key(row.path));assert(header||!footer);if(footer&&header)assert(start>=header.naturalTop-1.6&&end<=footer.naturalBottom+1.6,'sticky row cannot cross own segment');if(row.kind==='footer'){const group=fixture.filter(x=>row.path.every(([field,,value])=>x[field]===value));assert.equal(row.count,group.length);assert.equal(row.sum,group.reduce((sum,r)=>sum+r.amount,0))}}};
const press=async(p,selector,touch=false)=>touch?p.locator(selector).tap():p.locator(selector).click();
for(const mobile of [false,true])test(`sticky group geometry, page boundaries, real ${mobile?'touch':'mouse/keyboard'} and HTTP verified totals`,{timeout:60000},async()=>setup(async(b,url)=>{
 const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile});const errors=[],requests=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url().endsWith('/api/orders'))requests.push(r.postDataJSON())});
 await p.goto(url+'/demo/grid-sticky-groups.html');await ready(p);await press(p,'#remote',mobile);await ready(p);await p.waitForFunction(()=>stickyDemo.ds.remote&&stickyDemo.state.calls===1);
 await p.evaluate(()=>window.firstRecord=stickyDemo.grid.items()[0]);
 await scroll(p,180);await p.waitForFunction(()=>document.querySelectorAll('tr[data-xv-group-sticky=header]').length===2&&document.querySelectorAll('tr[data-xv-group-sticky=footer]').length>=1);
 let m=await getMetrics(p),headers=m.active.filter(r=>r.kind==='header'),footers=m.active.filter(r=>r.kind==='footer');assert.equal(headers.length,2);assert.equal(footers.length,2);assert.equal(m.sameNode,true);assert.equal(m.itemCount,100);assert.equal(requests.length,1);near(headers[0].top,m.top);near(headers[1].top,headers[0].bottom);near(footers[0].bottom,footers[1].top);near(footers[1].bottom,m.bottom);assert(headers.every(r=>r.hit));checkGeometry(m);
 // Physical wheel/touch swipe through the remaining data area. The page
 // has its own vertical scrollbar; this gesture must scroll the Grid itself.
 const gestureBox=await p.locator('.xv-grid-scroll').boundingBox();
 const pageTop=await p.evaluate(()=>scrollY),startX=Math.floor(gestureBox.x+gestureBox.width/2),startY=Math.floor(Math.min(mobile?790:820,gestureBox.y+gestureBox.height/2));
 if(mobile){const cdp=await p.context().newCDPSession(p);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:startX,y:startY}]});for(let i=1;i<=5;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:startX,y:startY-i*14}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach()}else{await p.mouse.move(startX,startY);await p.mouse.wheel(0,130)}
 await p.waitForFunction(()=>stickyDemo.grid.content.scrollTop>190);assert.equal(await p.evaluate(()=>scrollY),pageTop);assert.equal(requests.length,1);
 // Wait for touch momentum / compositor scroll to settle before measuring exact
 // segment boundaries. This is observed geometry, not an arbitrary fixed sleep.
 await p.evaluate(async()=>{let last=-1,stable=0;const deadline=performance.now()+5000;while(stable<5){await new Promise(requestAnimationFrame);const y=stickyDemo.grid.content.scrollTop;stable=y===last?stable+1:0;last=y;if(performance.now()>deadline)throw Error('Grid scroll did not settle')}});
 assert.equal(await p.evaluate(()=>window.firstRecord===stickyDemo.grid.items()[0]),true);
 await scroll(p,180);
 const firstChild=headers[1].path;

 // Locate the natural end of the actual child segment. Its sticky header is pushed
 // away and clipped, never pinned over the next child; capture several real scroll positions.
 const naturalFooter=m.rows.find(r=>r.kind==='footer'&&key(r.path)===key(firstChild));const boundary=naturalFooter.naturalBottom+m.scroll;const parentHeight=headers[0].height,childHeight=headers[1].height;
 await scroll(p,boundary-m.top-parentHeight-childHeight/2);m=await getMetrics(p);checkGeometry(m);const clipped=m.active.find(r=>key(r.path)===key(firstChild)&&r.kind==='header');assert(clipped?.clipTop>2,'outgoing header is clipped by its own end');
 await scroll(p,boundary-m.top-parentHeight+12);m=await getMetrics(p);checkGeometry(m);assert(!m.active.some(r=>r.kind==='header'&&key(r.path)===key(firstChild)));assert.equal(m.sameNode,true);assert.equal(requests.length,1);
 // Run actual controls on pinned original rows: no synthetic overlay, no fetch.
 await scroll(p,180);await p.waitForFunction(()=>document.querySelectorAll('tr[data-xv-group-sticky=header]').length===2);
 // Full-page screenshots may temporarily resize a browser viewport. Capture
 // after identity assertions, then await the exact live sticky header again.
 await mkdir('artifacts',{recursive:true});await p.screenshot({path:'artifacts/alpha133-sticky-'+(mobile?'mobile':'desktop')+'.png',fullPage:true});
 await p.waitForFunction(path=>[...document.querySelectorAll('tr[data-xv-group-sticky=header]')].some(r=>r.dataset.groupPath===path),key(firstChild));
 const sticky=p.locator('tr[data-xv-group-sticky=header]').last().locator('button');
 if(mobile)await sticky.tap();else await sticky.click();
 await p.waitForFunction(path=>[...document.querySelectorAll('tr.xv-group-row')].some(r=>r.dataset.groupPath===path&&r.querySelector('button').getAttribute('aria-expanded')==='false'),key(firstChild));
 const collapsed=await p.evaluate(path=>{const row=[...document.querySelectorAll('tr.xv-group-row')].find(r=>r.dataset.groupPath===path),foot=[...document.querySelectorAll('tr[data-xv-group-footer=verified]')].find(r=>r.dataset.groupPath===path);return {visible:row.getBoundingClientRect().bottom>stickyDemo.grid.content.getBoundingClientRect().top,focus:row.contains(document.activeElement),hasFooter:!!foot,events:stickyDemo.state.events.length,button:row.querySelector('button').getAttribute('aria-expanded')}},key(firstChild));
 assert(collapsed.visible&&collapsed.focus&&collapsed.hasFooter);assert.equal(collapsed.button,'false');assert.equal(collapsed.events,1);
 const reopen=p.locator('tr.xv-group-row').filter({has:p.locator('button[aria-expanded=false]')}).first().locator('button');if(mobile)await reopen.tap();else await reopen.press('Enter');
 await ready(p);assert.equal(requests.length,1);assert.equal(await p.evaluate(()=>stickyDemo.state.events.length),2);
 // A new remote page invalidates the old spans, and a malformed aggregate must
 // remove all previous sticky totals rather than fabricate from the current page.
 await p.evaluate(()=>stickyDemo.grid.pager.page(2));await ready(p,100);assert.equal(requests.length,2);
 await scroll(p,180);m=await getMetrics(p);checkGeometry(m);assert(m.active.length);assert(!m.sameNode);assert(!m.active.some(r=>r.path[0][2]===firstChild[0][2]));
 await p.evaluate(()=>{stickyDemo.state.fault='missing';return stickyDemo.grid.refresh()});await p.waitForFunction(()=>stickyDemo.ds.snapshot.error&&document.querySelectorAll('tr[data-xv-group-sticky],tr[data-xv-group-footer=verified]').length===0);
 assert.equal(requests.length,3);assert.match(await p.evaluate(()=>stickyDemo.ds.snapshot.error.message),/Missing requested server aggregate/);
 await p.evaluate(()=>stickyDemo.grid.refresh());await ready(p,100);await scroll(p,180);m=await getMetrics(p);checkGeometry(m);assert(m.active.length);assert.equal(requests.length,4);
 // Horizontal pan cannot strand the active header outside the viewport.
 await p.evaluate(()=>{stickyDemo.grid.content.scrollLeft=140});await scroll(p,240);m=await getMetrics(p);checkGeometry(m);assert(m.active.filter(r=>r.kind==='header'&&r.clipTop===0).every(r=>r.hit),JSON.stringify(m.active));
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(errors,[]);await p.close()
}));
test('independent sticky settings, bounded viewport, option validation and owned row lifecycle', {timeout:60000},async()=>setup(async(b,url)=>{
 const p=await b.newPage({viewport:{width:1100,height:850}});await p.goto(url+'/demo/grid-sticky-groups.html');await ready(p);
 for(const kind of ['header','footer','none']){await press(p,'#'+kind);await ready(p);await scroll(p,180);const m=await getMetrics(p);if(kind==='none')assert.equal(m.active.length,0);else{assert(m.active.length>0);assert(m.active.every(r=>r.kind===kind));checkGeometry(m)}}
 await p.evaluate(()=>stickyDemo.mount(false,'both',{height:200}));await ready(p);await scroll(p,180);let small=await getMetrics(p);checkGeometry(small);assert(small.active.reduce((n,r)=>n+r.height-r.clipTop-r.clipBottom,0)<=Math.max(0,small.bottom-small.top-38)+1.6);
 const result=await p.evaluate(async()=>{const {createGrid,DataSource}=await import('/dist/index.js');const data=[{id:1,city:'A'},{id:2,city:'B'}],invalid=[{groupable:{stickyHeaders:'yes'}},{groupable:{stickyFooters:true}},{groupable:{stickyHeaders:true},virtual:true},{groupable:{stickyHeaders:true},dataLayoutMode:'stacked'},{groupable:{stickyHeaders:true},dataSource:{data,groupPaging:true}}];const errors=[];for(const options of invalid){const root=document.createElement('div');document.body.append(root);try{createGrid(root,{dataSource:data,columns:['id','city'],...options});errors.push('accepted')}catch(e){errors.push(e.message)}if(root.children.length)errors.push('mounted invalid');root.remove()}const grid=stickyDemo.grid;let replace=false,layout=false;try{await grid.setDataSource({data,groupPaging:true})}catch{replace=true}try{grid.setDataLayoutMode('stacked')}catch{layout=true}grid.destroy();return {errors,replace,layout,stale:document.querySelectorAll('tr[data-xv-group-sticky]').length}});assert.equal(result.errors.length,5);assert(!result.errors.includes('accepted')&&!result.errors.includes('mounted invalid'));assert(result.replace&&result.layout);assert.equal(result.stale,0);await p.close()
}));
test('group controls have balanced padding, compact desktop and 44px mobile touch, actual chooser and column menu', {timeout:60000},async()=>setup(async(b,url)=>{
 for(const mobile of [false,true]){const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile});await p.goto(url+'/demo/group-totals.html');await p.waitForFunction(()=>window.groupTotals?.ds.snapshot.settled);
 const panel=p.getByRole('group',{name:'Vùng nhóm cột'});
 for(const name of ['Tỉnh/TP','Trạng thái']){const add=panel.getByText('Nhóm mới',{exact:true});mobile?await add.tap():await add.click();const choice=panel.getByRole('button',{name,exact:true});const rect=await choice.boundingBox();assert(rect.height>=(mobile?44:32));mobile?await choice.tap():await choice.click()}
 await p.waitForFunction(()=>groupTotals.ds.snapshot.settled&&groupTotals.ds.query.group.length===2&&document.querySelectorAll('tr[data-xv-group-footer]').length>=2);
 const geometry=await p.evaluate(()=>[...document.querySelectorAll('.xv-group-panel .xv-group-sort,.xv-group-panel .xv-group-move,.xv-group-panel .xv-icon-btn,.xv-group-panel summary,.xv-group-row button')].filter(n=>n.getBoundingClientRect().height>0).map(n=>{const r=n.getBoundingClientRect(),s=getComputedStyle(n);return {label:n.getAttribute('aria-label')||n.textContent,box:[r.width,r.height],square:n.matches('.xv-group-move,.xv-icon-btn'),padding:[s.paddingTop,s.paddingRight,s.paddingBottom,s.paddingLeft].map(parseFloat)}}));
 assert(geometry.length>=8);for(const g of geometry){assert(g.box[1]>=(mobile?44:30),JSON.stringify(g));if(mobile)assert(g.box[0]>=44,JSON.stringify(g));if(g.square)near(g.box[0],g.box[1]);assert(g.padding[1]>=g.padding[0]&&g.padding[3]>=g.padding[2],JSON.stringify(g));}
 await mkdir('artifacts',{recursive:true});await p.screenshot({path:'artifacts/alpha133-group-spacing-'+(mobile?'mobile':'desktop')+'.png',fullPage:true});
 // Open the same existing grouping action on a grouped leaf from actual column menu.
 const menu=p.locator('thead th[data-field=city] [data-xv-column-menu]');mobile?await menu.tap():await menu.click();const action=p.locator('.xv-group-menu-action');await action.waitFor({state:'visible'});const ag=await action.evaluate(n=>({h:n.getBoundingClientRect().height,vertical:parseFloat(getComputedStyle(n).paddingTop),horizontal:parseFloat(getComputedStyle(n).paddingLeft)}));assert(ag.h>=(mobile?44:30)&&ag.horizontal>=ag.vertical,JSON.stringify(ag));await p.keyboard.press('Escape');console.log(mobile?'MOBILE spacing':'DESKTOP spacing',JSON.stringify(geometry));await p.close()
 }
}));
