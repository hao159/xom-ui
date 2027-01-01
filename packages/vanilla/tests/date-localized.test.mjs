import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';
import {formatDate,parseDate} from '../dist/index.js';
const launch=async()=>chromium.launch({executablePath:process.env.XOM_CHROMIUM_PATH||await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
const civil=(y,m,d,h=0,min=0,sec=0,ms=0)=>{const x=new Date(0);x.setFullYear(y,m-1,d);x.setHours(h,min,sec,ms);return x};
const parts=x=>x&&[x.getFullYear(),x.getMonth()+1,x.getDate(),x.getHours(),x.getMinutes(),x.getSeconds()];
const fmt=(date,pattern,locale)=>formatDate(date,pattern,false,'HH:mm',locale);
const parse=(text,pattern,locale)=>parseDate(text,pattern,false,'HH:mm',locale);
test('bounded localized Gregorian patterns, literal grammar, independent civil oracle and strict ambiguity rejection',()=>{
 const p='dddd, d MMMM yyyy',leap=civil(2028,2,29);
 assert.equal(fmt(leap,p,'en-US'),'Tuesday, 29 February 2028');
 assert.equal(fmt(leap,p,'fr-FR'),'mardi, 29 février 2028');
 assert.equal(fmt(leap,p,'vi-VN'),'Thứ Ba, 29 tháng 2 2028');
 assert.equal(fmt(leap,'ddd, MMM d, yyyy','en-US'),'Tue, Feb 29, 2028');
 assert.equal(fmt(leap,"d 'de' MMMM 'de' yyyy",'fr-FR'),'29 de février de 2028');
 assert.equal(fmt(leap,"d 'l''an' M yyyy",'en-US'),"29 l'an 2 2028");
 assert.equal(fmt(leap,'yyyy\\年 M\\月 d\\日','ja-JP'),'2028年 2月 29日');
 assert.deepEqual(parts(parse('MARDI, 29 FE\u0301VRIER 2028',p,'fr-FR')),parts(leap));
 assert.deepEqual(parts(parse('29 de février de 2028',"d 'de' MMMM 'de' yyyy",'fr-FR')),parts(leap));
 for(const [raw,pattern,locale] of [['Wednesday, 29 February 2028',p,'en-US'],['Tuesday, 29 February 2027',p,'en-US'],['Tuesday, 29 Feb 2028',p,'en-US'],['Tuesday, 29 février 2028',p,'en-US'],['Tuesday, 29 February 2028Z',p,'en-US'],['Tuesday, 29 February 2028 ',p,'en-US'],['Tuesday, 29 February 2028\n',p,'en-US'],['February 30, 2028','MMMM d, yyyy','en-US'],['2028-2-0','yyyy-M-d','en-US'],['2028-13-1','yyyy-M-d','en-US'],['2028-2-29','yyyy-MM-dd','en-US'],['0000-2-1','yyyy-M-d','en-US'],['2028-٢-١','yyyy-M-d','ar-EG'],['1 February 2028','d MMMM yyyy','zz-ZZ'],['01/02/2028','d/M/yy','vi-VN']])assert.equal(parse(raw,pattern,locale),null,raw);
 for(const pattern of ['M/d/y','d MMMM','yyyy','dd MM yyyy d','d MMMM MMM yyyy','yyyyMMdd','yyyyqMd',"d'1'M yyyy","d 'unclosed MMMM yyyy",'d MMMM yyyy '+ 'a'.repeat(100)]){assert.throws(()=>fmt(leap,pattern,'en-US'));assert.equal(parse('29 February 2028',pattern,'en-US'),null)}
 const expectedDate=(y,m,d)=>[y,m,d,0,0,0];
 // Independent Date/Intl date-component oracle, not parsing back an assumed string.
 let count=0;for(const locale of ['vi-VN','en-US','fr-FR','de-DE','ru-RU','ja-JP','ar-EG','tr-TR']){
  const mf=new Intl.DateTimeFormat(locale,{timeZone:'UTC',calendar:'gregory',numberingSystem:'latn',month:'long',day:'numeric'}),wf=new Intl.DateTimeFormat(locale,{timeZone:'UTC',calendar:'gregory',numberingSystem:'latn',weekday:'long'});
  for(const y of [1,4,99,1582,1900,2000,2028,2100,9999])for(const m of [1,2,3,6,12])for(const d of [1,15,28]){
   const date=civil(y,m,d),utc=new Date(0);utc.setUTCFullYear(y,m-1,d);const month=mf.formatToParts(utc).find(p=>p.type==='month').value,weekday=wf.formatToParts(utc).find(p=>p.type==='weekday').value;
   const text=weekday+', '+d+' '+month+' '+String(y).padStart(4,'0');assert.equal(fmt(date,p,locale),text);assert.deepEqual(parts(parse(text,p,locale))?.slice(0,3),expectedDate(y,m,d).slice(0,3));count++
  }
 }assert.equal(count,1080);
 const timestamp=civil(2028,2,29,16,4,5);
 assert.equal(formatDate(timestamp,'MMM d, yyyy',true,'h:mm:ss tt','en-US'),'Feb 29, 2028 4:04:05 PM');
 assert.deepEqual(parts(parseDate('Feb 29, 2028 4:04:05 PM','MMM d, yyyy',true,'h:mm:ss tt','en-US')),parts(timestamp));
 assert.equal(parseDate('Feb 29, 2028 4:04:60 PM','MMM d, yyyy',true,'h:mm:ss tt','en-US'),null);
});
const ready=(p)=>p.waitForFunction(()=>window.dateLocalizedDemo?.grid?.dataSource.snapshot.settled&&dateLocalizedDemo.grid.items().length===2);
test('desktop and touch date widgets use named calendars, strict typed input, alternate formats, exact timestamps and numeric mask', {timeout:120000},async()=>{
 const{server,url}=await startServer();let b;try{b=await launch();await mkdir('artifacts',{recursive:true});
 for(const mobile of [false,true]){
  const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:850},isMobile:mobile,hasTouch:mobile,timezoneId:'UTC'}),errors=[],httpErrors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)httpErrors.push(r.status()+':'+r.url())});await p.goto(url+'/demo/date-localized.html');await ready(p);const tap=l=>mobile?l.tap():l.click(),box=id=>p.locator('#'+id+' input.xv-input').first(),value=id=>p.evaluate(id=>[dateLocalizedDemo[id].value()?.toISOString()??null,dateLocalizedDemo[id].valid(),dateLocalizedDemo.changes.filter(c=>c.name===id)],id);
  let input=box('vi');assert.equal(await input.inputValue(),'Thứ Ba, 29 tháng 2 2028');await tap(input);await input.fill('Thứ Tư, 29 tháng 2 2028');await input.press('Enter');assert.equal(await input.getAttribute('aria-invalid'),'true');assert.deepEqual(await value('vi'),['2028-02-29T00:00:00.000Z',false,[]]);
  await input.fill('Thứ Tư, 1 tháng 3 2028');await input.press('Enter');assert.deepEqual(await value('vi'),['2028-03-01T00:00:00.000Z',true,[{name:'vi',value:'2028-03-01T00:00:00.000Z',source:'input'}]]);
  // Actual calendar button and locale-aware ARIA name, including mobile dialog.
  await tap(p.locator('#vi').getByRole('button',{name:'Chọn ngày',exact:true}));const march2=p.getByRole('button',{name:'Thứ Năm, 2 tháng 3 2028',exact:true});await march2.waitFor();await p.screenshot({path:'artifacts/a142-calendar-'+(mobile?'touch':'desktop')+'.png'});await tap(march2);assert.equal(await box('vi').inputValue(),'Thứ Năm, 2 tháng 3 2028');assert.equal((await value('vi'))[2].at(-1).source,'calendar');
  input=box('en');assert.equal(await input.inputValue(),'Feb 29, 2028 10:30:45 AM');await tap(input);await input.fill('FEB 29, 2028 10:30:45 AM');await input.press('Enter');assert.deepEqual(await value('en'),['2028-02-29T10:30:45.789Z',true,[]]);
  await tap(input);await input.fill('2028-02-29 10:30:45 AM');await input.press('Enter');assert.equal(await input.inputValue(),'Feb 29, 2028 10:30:45 AM');assert.deepEqual(await value('en'),['2028-02-29T10:30:45.789Z',true,[]]);
  await tap(input);await input.fill('Mar 1, 2028 4:05:60 PM');await input.press('Enter');assert.equal(await input.getAttribute('aria-invalid'),'true');assert.equal((await value('en'))[0],'2028-02-29T10:30:45.789Z');
  await input.fill('Mar 1, 2028 4:05:06 PM');await input.press('Enter');assert.deepEqual(await value('en'),['2028-03-01T16:05:06.000Z',true,[{name:'en',source:'input',value:'2028-03-01T16:05:06.000Z'}]]);
  input=box('fr');await tap(input);await input.fill('03/04/2028');await input.press('Enter');assert.equal(await input.getAttribute('aria-invalid'),'true');assert.deepEqual(await value('fr'),['2028-02-29T00:00:00.000Z',false,[]]);await input.fill('5 fe\u0301vrier 2028');await input.press('Enter');assert.equal(await input.inputValue(),'5 février 2028');assert.equal((await value('fr'))[0],'2028-02-05T00:00:00.000Z');
  await p.evaluate(()=>dateLocalizedDemo.fr.setBounds(new Date(2028,1,1),new Date(2028,1,29)));await tap(input);await input.fill('1 mars 2028');await input.press('Enter');assert.equal(await input.getAttribute('aria-invalid'),'true');assert.equal((await value('fr'))[0],'2028-02-05T00:00:00.000Z');
  const safeSetter=await p.evaluate(()=>{const w=dateLocalizedDemo.fr,before=dateLocalizedDemo.changes.length;w.value('15 février 2028');let rejected=false;try{w.value('31 février 2028')}catch{rejected=true}return [w.value().toISOString(),w.valid(),dateLocalizedDemo.changes.length===before,rejected]});assert.deepEqual(safeSetter,['2028-02-15T00:00:00.000Z',true,true,true]);
  await tap(input);await input.evaluate(e=>{e.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));e.value='16 février 2028';e.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true,inputType:'insertCompositionText'}));e.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,isComposing:true,cancelable:true}))});assert.equal((await value('fr'))[0],'2028-02-15T00:00:00.000Z');await input.evaluate(e=>e.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true})));await input.press('Enter');assert.equal((await value('fr'))[0],'2028-02-16T00:00:00.000Z');
  // True native clipboard on desktop; mobile emulation does not expose OS paste
  // UI, but browser paste event exercises the same production masked handler.
  input=box('mask');await tap(input);await input.press('Control+A');
  if(!mobile){await p.context().grantPermissions(['clipboard-read','clipboard-write']);await p.evaluate(()=>navigator.clipboard.writeText('1 March 2028'));await input.press('Control+V')}
  else await input.evaluate(e=>{const dt=new DataTransfer();dt.setData('text/plain','1 March 2028');e.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}))});
  await input.press('Enter');assert.equal(await input.inputValue(),'2028-03-01');assert.deepEqual(await value('mask'),['2028-03-01T00:00:00.000Z',true,[{name:'mask',value:'2028-03-01T00:00:00.000Z',source:'input'}]]);
  const bad=await p.evaluate(async()=>{const x=await import('/dist/index.js'),h=document.createElement('div');document.body.append(h);const rejects=[{dateInput:true,format:'d MMMM yyyy MMM',culture:'en-US'},{format:'d MMMM yyyy',culture:'zz-ZZ'},{format:'d MMMM yyyy',parseFormats:['yyyy-MM-dd','d/M/y']},{format:'d MMMM yyyy',parseFormats:['yyyyMMdd']}].map(o=>{try{x.createDatePicker(h,o);return false}catch{return h.childElementCount===0}});const edgeDate=new Date(0);edgeDate.setFullYear(1,0,1);edgeDate.setHours(0,0,0,0);const edge=x.createDatePicker(h,{value:edgeDate,format:'d MMMM yyyy',culture:'en-US'});edge.open();const edgeText=edge.input.value,edgeButtons=h.querySelectorAll('.xv-day').length;edge.close();edgeDate.setFullYear(9999,11,31);edge.setValue(edgeDate);edge.open();const maxEdge=[edge.input.value,h.querySelectorAll('.xv-day').length];edge.destroy();h.remove();return {rejects,edgeText,edgeButtons,maxEdge}});
  assert.deepEqual(bad,{rejects:[true,true,true,true],edgeText:'1 January 0001',edgeButtons:42,maxEdge:['31 December 9999',42]});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await p.screenshot({path:'artifacts/a142-localized-'+(mobile?'touch':'desktop')+'.png',fullPage:true});assert.deepEqual(errors,[]);assert.deepEqual(httpErrors,[]);await p.close()
 }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});
test('localized DateTime DST gaps and folds preserve exact existing epoch and reject nonexistent local time',async()=>{
 const{server,url}=await startServer();let b;try{b=await launch();const p=await b.newPage({timezoneId:'America/New_York'});await p.goto(url+'/demo/date-localized.html');await ready(p);const result=await p.evaluate(async()=>{const x=await import('/dist/index.js'),host=document.createElement('div');document.body.append(host);const w=x.createDateTimePicker(host,{culture:'en-US',format:'dddd, MMMM d, yyyy',timeFormat:'HH:mm:ss',value:new Date('2028-11-05T06:30:45.789Z'),min:new Date('2028-11-05T06:00:00.000Z'),max:new Date('2028-11-05T06:59:59.999Z')});w.input.focus();w.input.blur();const untouched=w.value().toISOString();w.input.value='Sunday, November 5, 2028 01:45:12';w.input.dispatchEvent(new Event('change',{bubbles:true}));const changed=w.value().toISOString();w.destroy();return {untouched,changed,gap:x.parseDate('Sunday, March 12, 2028 02:30:00','dddd, MMMM d, yyyy',true,'HH:mm:ss','en-US'),weekday:x.parseDate('Monday, March 12, 2028','dddd, MMMM d, yyyy',false,'HH:mm','en-US')}});assert.deepEqual(result,{untouched:'2028-11-05T06:30:45.789Z',changed:'2028-11-05T06:45:12.000Z',gap:null,weekday:null});await p.close()
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});

/** Synthetic independent HTTP authority; no source queryLocal or shared parser
 * on the server. Only the exact ISO filter and exact previous row can commit. */
async function dateAuthority(){
 const initial=[{id:1,name:'A',stamp:'2028-02-29T10:30:45.789Z'},{id:2,name:'B',stamp:'2028-03-01T16:05:06.000Z'}];let rows=structuredClone(initial);const reads=[],writes=[],errors=[];
 const server=createServer(async(req,res)=>{res.setHeader('access-control-allow-origin','*');res.setHeader('access-control-allow-methods','POST,OPTIONS');res.setHeader('access-control-allow-headers','content-type');res.setHeader('content-type','application/json');if(req.method==='OPTIONS'){res.writeHead(204).end();return}
  try{let body='';for await(const chunk of req)body+=chunk;if(body.length>2048)throw Error('Oversized');const v=JSON.parse(body);if(req.method!=='POST')throw Error('POST only');
   if(req.url==='/read'){reads.push(v);const match=(row,f)=>!f||Array.isArray(f.filters)?!f||(f.logic==='and'?f.filters.every(c=>match(row,c)):f.filters.some(c=>match(row,c))):f.field==='stamp'&&f.operator==='eq'&&row.stamp===f.value;const data=rows.filter(r=>match(r,v.filter));res.end(JSON.stringify({data:data.slice(v.offset,v.offset+v.take),total:data.length,aggregates:{}}));return}
   if(req.url==='/write'){const {row,previous,context}=v,i=rows.findIndex(r=>r.id===row?.id);if(i<0||JSON.stringify(rows[i])!==JSON.stringify(previous)||context?.kind!=='update'||typeof context.requestId!=='string'||new Date(row.stamp).toISOString()!==row.stamp)throw Error('Invalid authoritative mutation');writes.push(v);rows[i]=structuredClone(row);res.end('{"ok":true}');return}
   throw Error('Unknown route')
  }catch(e){errors.push(e.message);res.writeHead(400).end(JSON.stringify({error:e.message}))}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));return {server,url:'http://127.0.0.1:'+server.address().port,reads,writes,errors,reset(){reads.length=writes.length=errors.length=0;rows=structuredClone(initial)},rows:()=>structuredClone(rows)}
}
test('actual Grid row/menu dateFilter and popup dateEditor transmit one exact authorized Date, invalid zero reads or writes', {timeout:120000},async()=>{
 const{server,url}=await startServer(),api=await dateAuthority();let b;try{b=await launch();
  for(const [mobile,namedMask] of [[false,false],[true,false],[false,true],[true,true]]){api.reset();const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:850},isMobile:mobile,hasTouch:mobile,timezoneId:'UTC'}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/date-localized.html');await ready(p);
   await p.evaluate(async ({endpoint,namedMask})=>{const x=await import('/dist/index.js');dateLocalizedDemo.grid.destroy();dateLocalizedDemo.ds.dispose();for(const id of ['vi','en','fr','mask'])dateLocalizedDemo[id].destroy();const host=document.createElement('main');host.style.cssText='width:100%;padding:8px';document.body.replaceChildren(host);
    const post=async(path,body,signal)=>{const r=await fetch(endpoint+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),signal});if(!r.ok)throw Error('HTTP '+r.status);return r.json()};
    const ds=new x.DataSource({pageSize:8,read:async(q,signal)=>{const result=await post('/read',q,signal);return {...result,data:result.data.map(r=>({...r,stamp:new Date(r.stamp)}))}}}),grid=x.createGrid(host,{dataSource:ds,columns:[{field:'name',title:'Tên',width:90},{field:'stamp',title:'Thời điểm',type:'datetime',width:260,required:true,dateFilter:{dateInput:namedMask,culture:'fr-FR',format:'dddd, d MMMM yyyy',timeFormat:'HH:mm:ss'},dateEditor:{dateInput:namedMask,culture:'en-US',format:'dddd, MMMM d, yyyy',timeFormat:'h:mm:ss tt'}}],height:360,filterable:{mode:'both'},editable:{mode:'popup',save:(row,previous,signal,context)=>post('/write',{row,previous,context},signal)}});window.authorityDate={ds,grid}
   },{endpoint:api.url,namedMask});
   const settled=()=>p.waitForFunction(()=>authorityDate.ds.snapshot.settled&&authorityDate.grid.items().length===authorityDate.ds.total());await settled();assert.equal(api.reads.length,1);const tap=l=>mobile?l.tap():l.click();
   let row=p.getByRole('textbox',{name:'Lọc Thời điểm',exact:true});await row.fill('jeudi, 1 mars 2028 16:05:06');await row.press('Enter');assert.equal(await row.getAttribute('aria-invalid'),'true');assert.equal(api.reads.length,1);assert.equal(api.writes.length,0);
   await row.fill('mercredi, 1 mars 2028 16:05:06');await row.press('Enter');await p.waitForFunction(()=>authorityDate.ds.snapshot.settled&&authorityDate.ds.total()===1&&authorityDate.grid.dataItem(authorityDate.grid.items()[0])?.id===2);
   assert.equal(api.reads.length,2);assert.deepEqual(api.reads[1].filter.filters.map(f=>[f.field,f.operator,f.value]),[['stamp','eq','2028-03-01T16:05:06.000Z']]);
   await tap(p.getByRole('button',{name:'Menu Thời điểm',exact:true}));await tap(p.getByText('Bộ lọc ›',{exact:true}));let menu=p.getByRole('textbox',{name:'Giá trị lọc',exact:true});await menu.waitFor();assert.equal(await menu.inputValue(),'mercredi, 1 mars 2028 16:05:06');await menu.fill('lundi, 2 mars 2028 12:00:00');await tap(p.getByRole('button',{name:'Áp dụng',exact:true}));assert.equal(api.reads.length,2);assert.equal(api.writes.length,0);assert.equal(await menu.getAttribute('aria-invalid'),'true');assert.match(await p.locator('.xv-menu-filter').textContent(),/Nhập đúng định dạng dddd, d MMMM yyyy HH:mm:ss/);
   await menu.fill('jeudi, 2 mars 2028 12:00:00');await tap(p.getByRole('button',{name:'Áp dụng',exact:true}));await p.waitForFunction(()=>authorityDate.ds.snapshot.settled&&authorityDate.ds.total()===0);assert.equal(api.reads.length,3);assert.equal(api.reads[2].filter.filters[0].value,'2028-03-02T12:00:00.000Z');
   await p.evaluate(()=>authorityDate.grid.setColumnFilter('stamp',null));await p.waitForFunction(()=>authorityDate.ds.snapshot.settled&&authorityDate.ds.total()===2&&authorityDate.grid.items().length===2);
   assert.equal(api.reads.length,4);await tap(p.getByRole('button',{name:'Sửa bản ghi',exact:true}).first());let dialog=p.locator('dialog[open]');await dialog.waitFor();let stamp=dialog.getByRole('textbox',{name:'Thời điểm',exact:true});assert.equal(await stamp.inputValue(),'Tuesday, February 29, 2028 10:30:45 AM');
   await stamp.fill('tuesday, february 29, 2028 10:30:45 AM');await tap(dialog.getByRole('textbox',{name:'Tên',exact:true}));await dialog.getByRole('textbox',{name:'Tên',exact:true}).fill('A updated');await tap(dialog.getByRole('button',{name:'Lưu',exact:true}));await p.waitForFunction(()=>!authorityDate.grid.getEditingState().active&&authorityDate.ds.snapshot.settled&&authorityDate.ds.get(1)?.name==='A updated');
   assert.equal(api.writes.length,1);assert.equal(api.writes[0].row.stamp,'2028-02-29T10:30:45.789Z');assert.equal(api.writes[0].previous.stamp,'2028-02-29T10:30:45.789Z');const readCount=api.reads.length;
   await tap(p.getByRole('button',{name:'Sửa bản ghi',exact:true}).first());dialog=p.locator('dialog[open]');await dialog.waitFor();stamp=dialog.getByRole('textbox',{name:'Thời điểm',exact:true});await stamp.fill('Wednesday, March 2, 2028 12:01:02 PM');await tap(dialog.getByRole('button',{name:'Lưu',exact:true}));assert.equal(await stamp.getAttribute('aria-invalid'),'true');assert.equal(api.writes.length,1);assert.equal(api.reads.length,readCount);assert.equal(api.rows()[0].stamp,'2028-02-29T10:30:45.789Z');
   await stamp.fill('Thursday, March 2, 2028 12:01:02 PM');await tap(dialog.getByRole('button',{name:'Lưu',exact:true}));await p.waitForFunction(()=>!authorityDate.grid.getEditingState().active&&authorityDate.ds.snapshot.settled&&authorityDate.ds.get(1)?.stamp?.toISOString()==='2028-03-02T12:01:02.000Z');assert.equal(api.writes.length,2);assert.equal(api.reads.length,readCount+1);assert.equal(api.writes[1].row.stamp,'2028-03-02T12:01:02.000Z');assert.equal(api.writes[1].previous.stamp,'2028-02-29T10:30:45.789Z');assert.notEqual(api.writes[0].context.requestId,api.writes[1].context.requestId);assert.deepEqual(api.errors,[]);assert.deepEqual(errors,[]);await p.close()
  }
 }finally{await b?.close();await new Promise(r=>server.close(r));await new Promise(r=>api.server.close(r))}
});

test('two-digit Gregorian year window: exhaustive independent oracle, named dates, leap rules and strict parsing',()=>{
 const f='dd/MM/yy';let checks=0;
 for(const pivot of [100,1900,1999,2029,2050,2099,9999]){
  const window=Array.from({length:100},(_,i)=>pivot-99+i);
  for(let digits=0;digits<100;digits++){
   const year=window.find(y=>y%100===digits),text='15/06/'+String(digits).padStart(2,'0');
   assert.deepEqual(parts(parseDate(text,f,false,'HH:mm','vi-VN',pivot)),[year,6,15,0,0,0]);assert.equal(formatDate(civil(year,6,15),f),text);checks++
  }
 }
 assert.equal(checks,700);assert.equal(parseDate('29/02/00',f)?.getFullYear(),2000);assert.equal(parseDate('29/02/00',f,false,'HH:mm','vi-VN',1999),null);assert.equal(parseDate('01/01/30',f)?.getFullYear(),1930);
 assert.deepEqual(parts(parseDate('mardi, 29 février 28','dddd, d MMMM yy',false,'HH:mm','fr-FR')),[2028,2,29,0,0,0]);assert.equal(parseDate('mercredi, 29 février 28','dddd, d MMMM yy',false,'HH:mm','fr-FR'),null);
 assert.equal(formatDate(civil(1,1,1),'yyyy-MM-dd'),'0001-01-01');assert.equal(formatDate(civil(1,1,1),'yy-MM-dd'),'01-01-01');
 for(const invalid of ['29/02/29','31/04/28','01/01/7','01/01/2029','01/01/30Z','01/01/30 ','01/01/٣٠'])assert.equal(parseDate(invalid,f),null,invalid);
 for(const pivot of [99,10000,2029.5,NaN,Infinity,null,'2099'])assert.equal(parseDate('01/01/30',f,false,'HH:mm','vi-VN',pivot),null);
 for(const invalid of ['dd/MM/yyy','yy/yyyy/MM/dd','y-MM-dd','ddMMyy','yy'])assert.throws(()=>formatDate(civil(2028,1,1),invalid));
 assert.deepEqual(parts(parseDate('29/02/28 04:05:06 PM',f,true,'hh:mm:ss tt','en-US')),[2028,2,29,16,5,6]);assert.equal(parseDate('29/02/28 04:05:60 PM',f,true,'hh:mm:ss tt','en-US'),null)
});

test('actual desktop and touch yy input, two-digit mask, explicit century change and historical exact DateTime', {timeout:120000},async()=>{
 const {server,url}=await startServer();let b;try{b=await launch();await mkdir('artifacts',{recursive:true});
 for(const mobile of [false,true]){
  const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile,timezoneId:'UTC'}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/date-localized.html?short=1');await p.waitForFunction(()=>window.shortDateDemo?.ds.snapshot.settled);
  const input=id=>p.locator('#'+id+' input.xv-input').first(),v=id=>p.evaluate(id=>shortDateDemo[id].value()?.toISOString()??null,id),enter=async(id,text)=>{const i=input(id);await i.fill(text);await i.press('Enter')};
  const touch=l=>mobile?l.tap():l.click();
  assert.equal(await input('history-short').inputValue(),'29/02/00');
  await input('history-short').press('Enter');assert.equal(await v('historyShort'),'2000-02-29T00:00:00.000Z');assert(await p.evaluate(()=>shortDateDemo.historyShort.valid()));assert.equal(await p.evaluate(()=>shortDateDemo.changes.length),0);
  await enter('history-short','28/02/00');assert.equal(await v('historyShort'),'2000-02-28T00:00:00.000Z');
  await enter('history-short','28/02/1900');assert.equal(await v('historyShort'),'1900-02-28T00:00:00.000Z');assert.equal(await input('history-short').inputValue(),'28/02/00');
  await enter('history-short','29/02/00');assert.equal(await input('history-short').getAttribute('aria-invalid'),'true');assert.equal(await v('historyShort'),'1900-02-28T00:00:00.000Z');
  await enter('history-short','29/02/2000');assert.equal(await v('historyShort'),'2000-02-29T00:00:00.000Z');assert.equal(await input('history-short').getAttribute('aria-invalid'),'false');
  await enter('default-short','01/01/30');assert.equal(await v('defaultShort'),'1930-01-01T00:00:00.000Z');await enter('default-short','29/02/30');assert.equal(await input('default-short').getAttribute('aria-invalid'),'true');assert.equal(await v('defaultShort'),'1930-01-01T00:00:00.000Z');await enter('default-short','29/02/00');assert.equal(await v('defaultShort'),'2000-02-29T00:00:00.000Z');
  const mask=input('mask-short');await touch(mask);await mask.press('Home');await mask.pressSequentially('150629');await mask.press('Enter');assert.equal(await v('maskShort'),'2029-06-15T00:00:00.000Z');await mask.press('End');assert.equal(await p.evaluate(()=>{const i=shortDateDemo.maskShort.input;return i.value.slice(i.selectionStart,i.selectionEnd)}),'29');await mask.press('ArrowUp');await mask.press('Enter');assert.equal(await v('maskShort'),'2030-06-15T00:00:00.000Z');assert.equal(await mask.inputValue(),'15/06/30');
  await mask.press('End');await mask.press('Backspace');await mask.press('Enter');assert.equal(await mask.getAttribute('aria-invalid'),'true');assert.equal(await v('maskShort'),'2030-06-15T00:00:00.000Z');await enter('mask-short','15/06/30');assert.equal(await mask.getAttribute('aria-invalid'),'false');
  await p.evaluate(async()=>{const x=await import('/dist/index.js'),h=document.createElement('div');h.id='boundary-short';document.querySelector('main').append(h);window.boundaryShort=x.createDatePicker(h,{format:'dd/MM/yy',dateInput:true,autoCorrectParts:false,autoAdjust:false,twoDigitYearMax:2029,value:new Date(2029,5,15)})});const boundaryInput=input('boundary-short');const spin=async()=>{await boundaryInput.press('End');await boundaryInput.press('ArrowUp');await boundaryInput.press('Enter');return p.evaluate(()=>boundaryShort.value().getFullYear())};assert.equal(await spin(),2029);await p.evaluate(()=>boundaryShort.setValue(new Date(1999,5,15)));assert.equal(await spin(),2000);await p.evaluate(()=>boundaryShort.setValue(new Date(2050,5,15)));assert.equal(await spin(),2050);await p.evaluate(()=>{boundaryShort.destroy();document.querySelector('#boundary-short').remove()});
  const stamp=input('stamp-short');assert.equal(await stamp.inputValue(),'20/05/50 10:30:45');await stamp.press('Enter');assert.equal(await v('stampShort'),'2050-05-20T10:30:45.789Z');await enter('stamp-short','21/05/50 10:30:45');assert.equal(await v('stampShort'),'2050-05-21T10:30:45.000Z');await enter('stamp-short','21/05/1950 10:30:45');assert.equal(await v('stampShort'),'1950-05-21T10:30:45.000Z');
  const invalid=await p.evaluate(async()=>{const x=await import('/dist/index.js'),h=document.createElement('div');const bad=[99,10000,2029.5,NaN,null,'2099'].map(twoDigitYearMax=>{try{x.createDatePicker(h,{format:'dd/MM/yy',twoDigitYearMax});return false}catch{return h.childElementCount===0}});const w=x.createDatePicker(h,{format:'dd/MM/yy',twoDigitYearMax:2029,value:new Date(2050,0,1)});w.value('01/01/50');const explicit=w.value().toISOString();w.destroy();return {bad,explicit}});assert.deepEqual(invalid,{bad:[true,true,true,true,true,true],explicit:'1950-01-01T00:00:00.000Z'});
  await p.screenshot({path:'artifacts/a151-short-year-'+(mobile?'mobile':'desktop')+'.png'});assert.deepEqual(errors,[]);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await p.close();
 }
 const p=await b.newPage({timezoneId:'America/New_York'});await p.goto(url+'/demo/date-localized.html?short=1');await p.waitForFunction(()=>window.shortDateDemo);const dst=await p.evaluate(async()=>{const x=await import('/dist/index.js'),h=document.createElement('div');document.body.append(h);const w=x.createDateTimePicker(h,{format:'MM/dd/yy',timeFormat:'HH:mm:ss',value:new Date('2028-11-05T06:30:45.789Z'),min:new Date('2028-11-05T06:00:00.000Z'),max:new Date('2028-11-05T06:59:59.999Z')});w.input.focus();w.input.blur();const untouched=w.value().toISOString();w.input.value='11/05/28 01:45:12';w.input.dispatchEvent(new Event('change',{bubbles:true}));const changed=w.value().toISOString();w.destroy();return {untouched,changed,gap:x.parseDate('03/12/28 02:30:00','MM/dd/yy',true,'HH:mm:ss','en-US')}});assert.deepEqual(dst,{untouched:'2028-11-05T06:30:45.789Z',changed:'2028-11-05T06:45:12.000Z',gap:null});await p.close()
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('actual Grid yy dateFilter and dateEditor send exact ISO year and preserve timestamp on unchanged edit', {timeout:120000},async()=>{
 const {server,url}=await startServer(),api=await dateAuthority();let b;try{b=await launch();
 for(const mobile of [false,true]){api.reset();const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile,timezoneId:'UTC'});await p.goto(url+'/demo/date-localized.html?short=1');await p.waitForFunction(()=>window.shortDateDemo?.ds.snapshot.settled);
  await p.evaluate(async endpoint=>{const x=await import('/dist/index.js');shortDateDemo.grid.destroy();shortDateDemo.ds.dispose();for(const id of ['defaultShort','maskShort','historyShort','stampShort'])shortDateDemo[id].destroy();const host=document.createElement('main');host.style.cssText='width:100%;padding:8px';document.body.replaceChildren(host);
   const post=async(path,body,signal)=>{const r=await fetch(endpoint+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),signal});if(!r.ok)throw Error('HTTP '+r.status);return r.json()};
   const ds=new x.DataSource({pageSize:8,read:async(q,signal)=>{const result=await post('/read',q,signal);return {...result,data:result.data.map(r=>({...r,stamp:new Date(r.stamp)}))}}}),grid=x.createGrid(host,{dataSource:ds,columns:[{field:'name',title:'Tên',width:90},{field:'stamp',title:'Thời điểm',type:'datetime',width:250,required:true,dateFilter:{format:'dd/MM/yy',twoDigitYearMax:2029,timeFormat:'HH:mm:ss'},dateEditor:{format:'dd/MM/yy',parseFormats:['dd/MM/yyyy'],twoDigitYearMax:2099,timeFormat:'HH:mm:ss'}}],height:360,filterable:{mode:'both'},editable:{mode:'popup',save:(row,previous,signal,context)=>post('/write',{row,previous,context},signal)}});window.shortAuthority={ds,grid}
  },api.url);
  const tap=l=>mobile?l.tap():l.click();await p.waitForFunction(()=>shortAuthority.ds.snapshot.settled&&shortAuthority.grid.items().length===2);
  let row=p.getByRole('textbox',{name:'Lọc Thời điểm',exact:true});await row.fill('29/02/29 16:05:06');await row.press('Enter');assert.equal(await row.getAttribute('aria-invalid'),'true');assert.equal(api.reads.length,1);assert.equal(api.writes.length,0);
  await row.fill('01/03/28 16:05:06');await row.press('Enter');await p.waitForFunction(()=>shortAuthority.ds.snapshot.settled&&shortAuthority.ds.total()===1&&shortAuthority.grid.dataItem(shortAuthority.grid.items()[0])?.id===2);assert.equal(api.reads.length,2);assert.equal(api.reads[1].filter.filters[0].value,'2028-03-01T16:05:06.000Z');
  await p.evaluate(()=>shortAuthority.grid.setColumnFilter('stamp',null));await p.waitForFunction(()=>shortAuthority.ds.snapshot.settled&&shortAuthority.grid.items().length===2);
  await tap(p.getByRole('button',{name:'Sửa bản ghi',exact:true}).first());let dialog=p.locator('dialog[open]');await dialog.waitFor();let stamp=dialog.getByRole('textbox',{name:'Thời điểm',exact:true});assert.equal(await stamp.inputValue(),'29/02/28 10:30:45');
  await stamp.fill('29/02/28 10:30:45');await tap(dialog.getByRole('textbox',{name:'Tên',exact:true}));await dialog.getByRole('textbox',{name:'Tên',exact:true}).fill('A updated');await tap(dialog.getByRole('button',{name:'Lưu',exact:true}));await p.waitForFunction(()=>!shortAuthority.grid.getEditingState().active&&shortAuthority.ds.snapshot.settled&&shortAuthority.ds.get(1)?.name==='A updated');
  assert.equal(api.writes.length,1);assert.equal(api.writes[0].row.stamp,'2028-02-29T10:30:45.789Z');const readCount=api.reads.length;
  await tap(p.getByRole('button',{name:'Sửa bản ghi',exact:true}).first());dialog=p.locator('dialog[open]');stamp=dialog.getByRole('textbox',{name:'Thời điểm',exact:true});await stamp.fill('29/02/30 10:30:45');await tap(dialog.getByRole('button',{name:'Lưu',exact:true}));assert.equal(await stamp.getAttribute('aria-invalid'),'true');assert.equal(api.writes.length,1);assert.equal(api.reads.length,readCount);
  await stamp.fill('01/03/30 12:01:02');await tap(dialog.getByRole('button',{name:'Lưu',exact:true}));await p.waitForFunction(()=>!shortAuthority.grid.getEditingState().active&&shortAuthority.ds.snapshot.settled&&shortAuthority.ds.get(1)?.stamp.toISOString()==='2030-03-01T12:01:02.000Z');assert.equal(api.writes.length,2);assert.equal(api.writes[1].row.stamp,'2030-03-01T12:01:02.000Z');assert.equal(api.writes[1].previous.stamp,'2028-02-29T10:30:45.789Z');assert.deepEqual(api.errors,[]);await p.close()
 }
 }finally{await b?.close();await new Promise(r=>server.close(r));await new Promise(r=>api.server.close(r))}
});

test('standard Gregorian aliases and combined date/time patterns have independent locale oracles and strict round trips',()=>{
 const locales=['vi-VN','en-US','fr-FR','de-DE','ru-RU','ja-JP','ar-EG','tr-TR','zh-CN','es-ES'];let tested=0;
 for(const locale of locales)for(const date of [civil(2028,2,29,16,5,6),civil(2031,1,2,0,0,0),civil(2030,12,9,12,59,59)]){
  for(const alias of ['d','D','g','G','f','F']){
   const long=['D','f','F'].includes(alias),withTime=!['d','D'].includes(alias),seconds=['G','F'].includes(alias);
   const oracle=new Intl.DateTimeFormat(locale,{calendar:'gregory',numberingSystem:'latn',year:'numeric',month:long?'long':'numeric',day:'numeric',...(long?{weekday:'long'}:{})}).formatToParts(date).map(part=>part.value).join('');
   const cycle=new Intl.DateTimeFormat(locale,{hour:'numeric',minute:'2-digit'}).resolvedOptions().hourCycle,twelve=cycle==='h11'||cycle==='h12',h=date.getHours(),m=String(date.getMinutes()).padStart(2,'0'),sec=seconds?':'+String(date.getSeconds()).padStart(2,'0'):'';
   const clock=(twelve?String(h%12||12):String(h).padStart(2,'0'))+':'+m+sec+(twelve?(h<12?' AM':' PM'):'');
   const expected=oracle+(withTime?' '+clock:'');const actual=formatDate(date,alias,withTime,'HH:mm',locale);
   assert.equal(actual,expected,locale+' '+alias);
   assert.deepEqual(parts(parseDate(actual,alias,withTime,'HH:mm',locale)),[date.getFullYear(),date.getMonth()+1,date.getDate(),withTime?h:0,withTime?date.getMinutes():0,withTime&&seconds?date.getSeconds():0]);
   assert.equal(parseDate(actual+'Z',alias,withTime,'HH:mm',locale),null);assert.deepEqual(parts(parseDate(actual.replace(/[\u00a0\u202f]/g,' '),alias,withTime,'HH:mm',locale)),parts(parseDate(actual,alias,withTime,'HH:mm',locale)));tested++
  }
 }
 assert.equal(tested,180);
 const sample=civil(2028,2,29,16,5,6);
 assert.equal(formatDate(sample,'MM/dd/yyyy hh:mm:ss tt',true),'02/29/2028 04:05:06 PM');
 assert.deepEqual(parts(parseDate('02/29/2028 04:05:06 PM','MM/dd/yyyy hh:mm:ss tt',true)),parts(sample));
 assert.equal(parseDate('02/30/2028 04:05:06 PM','MM/dd/yyyy hh:mm:ss tt',true),null);
 assert.equal(formatDate(sample,'d',true,'T','de-DE'),'29.2.2028 16:05:06');
 assert.equal(formatDate(sample,'d',true,'t','en-US'),'2/29/2028 4:05 PM');
 assert.equal(parseDate('2/30/2028 4:05 PM','g',true,'HH:mm','en-US'),null);
 assert.equal(parseDate('2/29/2028 4:05 PM','g',false,'HH:mm','en-US'),null);
 assert.throws(()=>formatDate(sample,'D',false,'HH:mm','zz-ZZ'));
});

test('standard aliases in actual date input, masked culture, alternate datetime formats and Grid HTTP editors on desktop and touch',{timeout:180000},async()=>{
 const {server,url}=await startServer(),api=await dateAuthority();let b;try{b=await launch();
 for(const mobile of [false,true]){
  api.reset();const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile,timezoneId:'UTC'});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/date-localized.html');
  await p.waitForFunction(()=>window.dateLocalizedDemo?.grid?.dataSource.snapshot.settled);
  await p.evaluate(async endpoint=>{
   const x=await import('/dist/index.js');document.body.replaceChildren();const main=document.createElement('main');document.body.append(main);
   const widgets={};const make=(id,opts,dt=false)=>{const h=document.createElement('div');h.id=id;main.append(h);return widgets[id]=(dt?x.createDateTimePicker:x.createDatePicker)(h,opts)};
   make('short',{format:'d',culture:'en-US',value:new Date(2028,1,29),parseFormats:['D']});
   make('long',{format:'D',culture:'fr-FR',value:new Date(2028,1,29),parseFormats:['d']});
   make('mask',{format:'d',culture:'de-DE',dateInput:true,value:new Date(2028,1,29)});
   make('general',{format:'G',culture:'en-US',parseFormats:['g','MM/dd/yyyy HH:mm:ss'],value:new Date(2028,1,29,16,5,6,789)},true);
   make('clock',{format:'d',culture:'de-DE',timeFormat:'T',value:new Date(2028,1,29,16,5,6)},true);
   make('combined',{format:'yyyy-MM-dd HH:mm:ss',value:new Date(2028,1,29,16,5,6)},true);
   const host=document.createElement('section');main.append(host);
   const post=async(path,body,signal)=>{const r=await fetch(endpoint+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),signal});if(!r.ok)throw Error('HTTP '+r.status);return r.json()};
   const ds=new x.DataSource({pageSize:8,read:async(q,signal)=>{const r=await post('/read',q,signal);return {...r,data:r.data.map(v=>({...v,stamp:new Date(v.stamp)}))}}});
   const grid=x.createGrid(host,{dataSource:ds,columns:[{field:'name',title:'Tên',width:90},{field:'stamp',title:'Thời điểm',type:'datetime',width:250,required:true,dateFilter:{format:'G',culture:'en-US'},dateEditor:{format:'F',culture:'fr-FR',parseFormats:['G']}}],height:320,filterable:{mode:'both'},editable:{mode:'popup',save:(row,previous,signal,context)=>post('/write',{row,previous,context},signal)}});
   window.standardDateDemo={widgets,grid,ds};
  },api.url);
  const input=id=>p.locator('#'+id+' input.xv-input'),enter=async(id,value)=>{const i=input(id);await i.fill(value);await i.press('Enter')},current=id=>p.evaluate(id=>standardDateDemo.widgets[id].value().toISOString(),id),tap=l=>mobile?l.tap():l.click();
  assert.equal(await input('short').inputValue(),'2/29/2028');
  await enter('short','Wednesday, March 1, 2028');assert.equal(await current('short'),'2028-03-01T00:00:00.000Z');
  assert.equal(await input('long').inputValue(),'mardi 29 février 2028');await enter('long','01/03/2028');assert.equal(await input('long').inputValue(),'mercredi 1 mars 2028');
  assert.equal(await input('mask').inputValue(),'29.02.2028');await enter('mask','01.03.2028');assert.equal(await current('mask'),'2028-03-01T00:00:00.000Z');
  assert.equal(await input('general').inputValue(),'2/29/2028 4:05:06 PM');await input('general').press('Enter');assert.equal(await current('general'),'2028-02-29T16:05:06.789Z');
  await enter('general','3/1/2028 4:06 PM');assert.equal(await current('general'),'2028-03-01T16:06:00.000Z');
  await enter('general','2/30/2028 4:05:06 PM');assert.equal(await input('general').getAttribute('aria-invalid'),'true');assert.equal(await current('general'),'2028-03-01T16:06:00.000Z');
  assert.equal(await input('clock').inputValue(),'29.2.2028 16:05:06');assert.equal(await input('combined').inputValue(),'2028-02-29 16:05:06');
  await enter('combined','2028-03-01 11:02:03');assert.equal(await current('combined'),'2028-03-01T11:02:03.000Z');
  await p.waitForFunction(()=>standardDateDemo.ds.snapshot.settled&&standardDateDemo.grid.items().length===2);
  const row=p.getByRole('textbox',{name:'Lọc Thời điểm',exact:true});await row.fill('2/30/2028 4:05:06 PM');await row.press('Enter');assert.equal(await row.getAttribute('aria-invalid'),'true');assert.equal(api.reads.length,1);
  await row.fill('3/1/2028 4:05:06 PM');await row.press('Enter');await p.waitForFunction(()=>standardDateDemo.ds.snapshot.settled&&standardDateDemo.ds.total()===1);assert.equal(api.reads[1].filter.filters[0].value,'2028-03-01T16:05:06.000Z');
  await p.evaluate(()=>standardDateDemo.grid.setColumnFilter('stamp',null));await p.waitForFunction(()=>standardDateDemo.ds.snapshot.settled&&standardDateDemo.grid.items().length===2);
  await tap(p.getByRole('button',{name:'Sửa bản ghi',exact:true}).first());const dialog=p.locator('dialog[open]'),stamp=dialog.getByRole('textbox',{name:'Thời điểm',exact:true});await stamp.waitFor();assert.equal(await stamp.inputValue(),'mardi 29 février 2028 10:30:45');
  await stamp.fill('vendredi 31 février 2028 10:30:45');await tap(dialog.getByRole('button',{name:'Lưu',exact:true}));assert.equal(await stamp.getAttribute('aria-invalid'),'true');assert.equal(api.writes.length,0);
  await stamp.fill('mercredi 1 mars 2028 12:01:02');await tap(dialog.getByRole('button',{name:'Lưu',exact:true}));await p.waitForFunction(()=>!standardDateDemo.grid.getEditingState().active&&standardDateDemo.ds.snapshot.settled);assert.equal(api.writes[0].row.stamp,'2028-03-01T12:01:02.000Z');
  assert.deepEqual(errors,[]);assert.deepEqual(api.errors,[]);await p.close()
 }
 }finally{await b?.close();await new Promise(r=>server.close(r));await new Promise(r=>api.server.close(r))}
});

test('named month segments retain canonical numeric state with localized labels, keyboard cycling, strict paste and exact DateTime desktop and touch', {timeout:120000},async()=>{
 const {server,url}=await startServer();let b;try{b=await launch();
 for(const mobile of [false,true]){
  const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:850},isMobile:mobile,hasTouch:mobile,timezoneId:'UTC'}),errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(url+'/demo/date-localized.html');await ready(p);
  await p.evaluate(async()=>{const x=await import('/dist/index.js');document.body.replaceChildren();const host=document.createElement('main');document.body.append(host);const add=id=>{const h=document.createElement('div');h.id=id;host.append(h);return h};const changes=[];const w=x.createDatePicker(add('a220named'),{culture:'en-US',format:'dddd, MMMM d, yyyy',dateInput:true,adaptiveMode:'none',autoCorrectParts:false,value:new Date(2028,1,29),messages:{dateInput:{month:'Month',day:'Day',year:'Year',weekday:'Weekday'}},onChange:v=>changes.push(v?.toISOString())});const dt=x.createDateTimePicker(add('a220time'),{culture:'fr-FR',format:"d 'de' MMMM 'de' yyyy",dateInput:true,adaptiveMode:'none',timeFormat:'h:mm:ss tt',value:new Date('2028-03-09T16:05:06.789Z')});const de=x.createDatePicker(add('a220alias'),{format:'D',culture:'de-DE',dateInput:true,value:new Date(2028,1,29),adaptiveMode:'none'});window.a220={w,dt,de,changes}});
  const i=p.locator('#a220named input'),tap=l=>mobile?l.tap():l.click();
  assert.equal(await i.inputValue(),'Tuesday, February 29, 2028');await tap(i);await i.press('Home');await i.press('ArrowRight');assert.equal(await i.evaluate(e=>e.value.slice(e.selectionStart,e.selectionEnd)),'February');
  await i.press('ArrowDown');assert.match(await i.inputValue(),/January/);await i.press('ArrowUp');assert.match(await i.inputValue(),/February/);await i.press('m');assert.match(await i.inputValue(),/March/);await i.press('m');assert.match(await i.inputValue(),/May/);await i.press('Enter');assert.equal(await i.inputValue(),'Monday, May 29, 2028');
  assert.deepEqual(await p.evaluate(()=>a220.changes),['2028-05-29T00:00:00.000Z']);
  await tap(i);await i.press('Home');await i.press('ArrowRight');await i.press('Delete');assert.match(await i.inputValue(),/Month/);await i.press('0');await i.press('2');assert.match(await i.inputValue(),/February/);await i.press('Enter');assert.equal(await i.inputValue(),'Tuesday, February 29, 2028');
  await i.fill('Tuesday, 02 29, 2028');await i.press('Enter');assert.equal(await i.getAttribute('aria-invalid'),'true');assert.equal(await p.evaluate(()=>a220.w.value().toISOString()),'2028-02-29T00:00:00.000Z');
  await tap(i);await i.fill('Wednesday, March 1, 2028');await i.press('Enter');assert.equal(await i.inputValue(),'Wednesday, March 1, 2028');assert.equal(await p.evaluate(()=>a220.w.valid()),true);
  const time=p.locator('#a220time input');assert.equal(await time.inputValue(),'9 de mars de 2028 4:05:06 PM');await tap(time);await time.press('Home');await time.press('ArrowRight');assert.equal(await time.evaluate(e=>e.value.slice(e.selectionStart,e.selectionEnd)),'mars');assert.equal(await p.evaluate(()=>a220.dt.valid()),true);await time.press('Enter');assert.equal(await p.evaluate(()=>a220.dt.value().toISOString()),'2028-03-09T16:05:06.789Z');
  const de=p.locator('#a220alias input');assert.equal(await de.inputValue(),'Dienstag, 29. Februar 2028');await tap(de);await de.press('Home');await de.press('ArrowRight');await de.press('ArrowRight');assert.equal(await de.evaluate(e=>e.value.slice(e.selectionStart,e.selectionEnd)),'Februar');await de.press('ArrowUp');await de.press('Enter');assert.equal(await de.inputValue(),'Mittwoch, 29. März 2028');
  assert.deepEqual(errs,[]);await mkdir('artifacts',{recursive:true});await p.screenshot({path:'artifacts/a220-named-'+(mobile?'touch':'desktop')+'.png'});await p.close();
 }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('bounded native custom clock grammar round trips independent wall-time oracle and rejects ambiguous malformed formats',()=>{
 const patterns=["H.mm.ss","tt h 'h' m","h:m:s t","HH 'giờ' mm 'phút' ss","hh-mm-ss tt","H\\h m\\m s\\s"],hours=[0,1,9,11,12,13,23];let checks=0;
 for(const h of hours)for(const m of [0,5,59])for(const sec of [0,8,59]){
  const dt=civil(2028,2,29,h,m,sec),p=n=>String(n).padStart(2,'0'),period=h<12?'AM':'PM',short=period[0],h12=h%12||12;
  const expected=[h+'.'+p(m)+'.'+p(sec),period+' '+h12+' h '+m,h12+':'+m+':'+sec+' '+short,p(h)+' giờ '+p(m)+' phút '+p(sec),p(h12)+'-'+p(m)+'-'+p(sec)+' '+period,h+'h '+m+'m '+sec+'s'];
  for(let i=0;i<patterns.length;i++){const format=patterns[i],text='29 February 2028 '+expected[i];assert.equal(formatDate(dt,'d MMMM yyyy',true,format,'en-US'),text);assert.deepEqual(parts(parseDate(text,'d MMMM yyyy',true,format,'en-US')),[2028,2,29,h,m,i===1?0:sec]);checks++}
 }assert.equal(checks,378);
 for(const bad of ['HHHH:mm','HH','hh:mm','HH:mm tt','HH:mm:mm','HHmm','HH:mm zzz','HH:mm\n','HH:mm:ss:ss','HH:mm '+ 'a'.repeat(100)]){assert.throws(()=>formatDate(civil(2028,2,29,16,5),'yyyy-MM-dd',true,bad));assert.equal(parseDate('2028-02-29 16:05','yyyy-MM-dd',true,bad),null)}
 for(const bad of ['2028-02-29 24.05.06','2028-02-29 16.60.06','2028-02-29 16.05.60','2028-02-29 016.05.06','2028-02-29 16.5.06','2028-02-29 16.05.06Z'])assert.equal(parseDate(bad,'yyyy-MM-dd',true,'H.mm.ss'),null);
 const combined="d MMMM yyyy tt h 'h' m";assert.equal(formatDate(civil(2028,2,29,16,5),combined,true,'HH:mm','en-US'),'29 February 2028 PM 4 h 5');assert.deepEqual(parts(parseDate('29 February 2028 PM 4 h 5',combined,true,'HH:mm','en-US')),[2028,2,29,16,5,0]);
});

test('custom timeFormat popup list is independent of combined main format and Grid HTTP uses exact custom clock desktop touch', {timeout:120000},async()=>{
 const {server,url}=await startServer(),api=await dateAuthority();let browser;try{browser=await launch();for(const mobile of [false,true]){
  api.reset();const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile,timezoneId:'UTC'}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/date-localized.html');await ready(p);
  await p.evaluate(async endpoint=>{const x=await import('/dist/index.js');dateLocalizedDemo.grid.destroy();dateLocalizedDemo.ds.dispose();for(const id of ['vi','en','fr','mask'])dateLocalizedDemo[id].destroy();document.body.replaceChildren();const main=document.createElement('main');document.body.append(main);const add=id=>{const h=document.createElement('div');h.id=id;main.append(h);return h};
   const changes=[],w=x.createDateTimePicker(add('a221clock'),{format:'yyyy-MM-dd H.mm.ss',timeFormat:"tt h 'h' m",value:new Date('2028-02-29T16:05:06.789Z'),dateInput:true,adaptiveMode:'none',timeInterval:30,onChange:v=>changes.push(v?.toISOString())});
   const modern=x.createDateTimePicker(add('a221modern'),{format:'yyyy-MM-dd',timeFormat:"h 'h' m 'min' s 'sec' t",componentType:'modern',interval:{hour:1,minute:5,second:5},value:new Date('2028-03-09T16:05:10.789Z'),adaptiveMode:'none'});
   const post=async(path,body,signal)=>{const r=await fetch(endpoint+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),signal});if(!r.ok)throw Error('HTTP '+r.status);return r.json()};
   const ds=new x.DataSource({pageSize:8,read:async(q,signal)=>{const r=await post('/read',q,signal);return {...r,data:r.data.map(v=>({...v,stamp:new Date(v.stamp)}))}}});
   const grid=x.createGrid(add('a221grid'),{dataSource:ds,columns:[{field:'name',title:'Tên',width:90},{field:'stamp',title:'Thời điểm',type:'datetime',width:260,required:true,dateFilter:{format:'yyyy-MM-dd',timeFormat:'H.mm.ss'},dateEditor:{format:'yyyy-MM-dd H.mm.ss',timeFormat:"tt h 'h' m"}}],height:320,filterable:{mode:'both'},editable:{mode:'popup',save:(row,previous,signal,context)=>post('/write',{row,previous,context},signal)}});
   window.a221={w,modern,changes,grid,ds};
  },api.url);
  const tap=l=>mobile?l.tap():l.click(),main=p.locator('#a221clock input').first();assert.equal(await main.inputValue(),'2028-02-29 16.05.06');await tap(main);await main.press('Enter');assert.equal(await p.evaluate(()=>a221.w.value().toISOString()),'2028-02-29T16:05:06.789Z');assert.deepEqual(await p.evaluate(()=>a221.changes),[]);
  await tap(p.locator('#a221clock button[aria-label="Chọn giờ"]'));let time=p.locator('.xv-time:visible input');assert.equal(await time.inputValue(),'PM 4 h 5');assert.equal(await p.locator('.xv-date-time-slot:visible[data-minute="990"]').textContent(),'PM 4 h 30');await tap(p.locator('.xv-date-time-slot:visible[data-minute="990"]'));assert.equal(await main.inputValue(),'2028-02-29 16.30.00');
  await tap(p.locator('#a221clock button[aria-label="Chọn giờ"]'));time=p.locator('.xv-time:visible input');await time.fill('PM 4 h 60');await tap(p.locator('.xv-time:visible').getByRole('button',{name:'Xong'}));assert.equal(await time.evaluate(e=>e.validity.valid),false);assert.equal(await p.evaluate(()=>a221.w.value().toISOString()),'2028-02-29T16:30:00.000Z');await time.fill('PM 4 h 31');await tap(p.locator('.xv-time:visible').getByRole('button',{name:'Xong'}));assert.equal(await main.inputValue(),'2028-02-29 16.31.00');
  await tap(p.locator('#a221modern button[aria-label="Chọn giờ"]'));time=p.locator('.xv-time-seconds:visible input');assert.equal(await time.inputValue(),'4 h 5 min 10 sec P');await time.fill('5 h 10 min 15 sec P');await tap(p.locator('.xv-time-seconds:visible').getByRole('button',{name:'Xong'}));assert.equal(await p.evaluate(()=>a221.modern.value().toISOString()),'2028-03-09T17:10:15.000Z');
  await p.waitForFunction(()=>a221.ds.snapshot.settled&&a221.grid.items().length===2);const filter=p.getByRole('textbox',{name:'Lọc Thời điểm',exact:true});await filter.fill('2028-03-01 16.60.06');await filter.press('Enter');assert.equal(await filter.getAttribute('aria-invalid'),'true');assert.equal(api.reads.length,1);await filter.fill('2028-03-01 16.05.06');await filter.press('Enter');await p.waitForFunction(()=>a221.ds.snapshot.settled&&a221.ds.total()===1);assert.equal(api.reads[1].filter.filters[0].value,'2028-03-01T16:05:06.000Z');
  await p.evaluate(()=>a221.grid.setColumnFilter('stamp',null));await p.waitForFunction(()=>a221.ds.snapshot.settled&&a221.grid.items().length===2);await tap(p.getByRole('button',{name:'Sửa bản ghi',exact:true}).first());const dialog=p.locator('dialog[open]'),stamp=dialog.getByRole('textbox',{name:'Thời điểm',exact:true});await stamp.waitFor();assert.equal(await stamp.inputValue(),'2028-02-29 10.30.45');await stamp.fill('2028-03-01 25.01.02');await tap(dialog.getByRole('button',{name:'Lưu',exact:true}));assert.equal(await stamp.getAttribute('aria-invalid'),'true');assert.equal(api.writes.length,0);await stamp.fill('2028-03-01 12.01.02');await tap(dialog.getByRole('button',{name:'Lưu',exact:true}));await p.waitForFunction(()=>!a221.grid.getEditingState().active&&a221.ds.snapshot.settled);assert.equal(api.writes[0].row.stamp,'2028-03-01T12:01:02.000Z');assert.deepEqual(errors,[]);assert.deepEqual(api.errors,[]);await mkdir('artifacts',{recursive:true});await p.screenshot({path:'artifacts/a221-clock-'+(mobile?'touch':'desktop')+'.png'});await p.close();
 }}finally{await browser?.close();await new Promise(r=>server.close(r));await new Promise(r=>api.server.close(r))}
});

test('transactional native DatePicker setOptions value precedence, locale and popup options retain draft guards and actual HTTP on desktop touch',{timeout:120000},async()=>{
 const {server,url}=await startServer(),api=await dateAuthority();let browser;try{browser=await launch();for(const mobile of [false,true]){
  api.reset();const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile,timezoneId:'UTC'}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/date-localized.html');await ready(p);
  await p.evaluate(async endpoint=>{const x=await import('/dist/index.js');dateLocalizedDemo.grid.destroy();dateLocalizedDemo.ds.dispose();for(const id of ['vi','en','fr','mask'])dateLocalizedDemo[id].destroy();document.body.replaceChildren();const main=document.createElement('main');document.body.append(main);const add=id=>{const h=document.createElement('div');h.id=id;main.append(h);return h};
   const calls=[],w=x.createDateTimePicker(add('a222time'),{format:'D',culture:'en-US',timeFormat:'HH:mm:ss',dateInput:true,adaptiveMode:'none',autoCorrectParts:false,value:new Date('2028-02-29T16:05:06.789Z'),messages:{dateInput:{month:'Month',year:'Year'}},onOpening:()=>calls.push('opening'),onOpen:()=>calls.push('open'),onClose:()=>calls.push('close'),onChange:()=>calls.push('change')});
   const date=x.createDatePicker(add('a222none'),{format:'yyyy-MM-dd',adaptiveMode:'none'});date.setValue(new Date(2028,2,1));
   const post=async(path,body,signal)=>{const r=await fetch(endpoint+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),signal});if(!r.ok)throw Error('HTTP '+r.status);return r.json()};
   const ds=new x.DataSource({pageSize:8,read:async(q,signal)=>{const r=await post('/read',q,signal);return {...r,data:r.data.map(v=>({...v,stamp:new Date(v.stamp)}))}}});
   const grid=x.createGrid(add('a222grid'),{dataSource:ds,columns:[{field:'name',title:'Tên'},{field:'stamp',type:'datetime',title:'Thời điểm'}],height:280});
   const filter=x.createDateTimePicker(add('a222filter'),{format:'yyyy-MM-dd',timeFormat:'HH:mm:ss',adaptiveMode:'none',onChange:v=>void grid.setColumnFilter('stamp',v?{field:'stamp',operator:'eq',value:v}:null)});
   const input=w.input;window.a222={x,w,date,grid,ds,filter,input,calls};
  },api.url);
  const tap=l=>mobile?l.tap():l.click(),i=p.locator('#a222time input').first();assert.equal(await i.inputValue(),'Tuesday, February 29, 2028 16:05:06');
  let result=await p.evaluate(()=>{const {w,date,input,calls}=a222;w.setValue(new Date('2028-03-01T10:11:12.456Z'));w.setOptions({label:'Current'});const kept=w.value().toISOString();w.setOptions({label:'Reset'},{valueMode:'initial'});const reset=w.value().toISOString();w.setOptions({value:new Date('2028-03-09T16:05:06.789Z'),format:'d MMMM yyyy',culture:'fr-FR',timeFormat:'HH.mm.ss'},{valueMode:'initial'});date.setOptions({culture:'fr-FR',format:'D'},{valueMode:'initial'});return [kept,reset,w.value().toISOString(),w.input===input,w.input.value,date.input.value,calls]});
  assert.deepEqual(result,['2028-03-01T10:11:12.456Z','2028-02-29T16:05:06.789Z','2028-03-09T16:05:06.789Z',true,'9 mars 2028 16.05.06','mercredi 1 mars 2028',[]]);
  await tap(i);await i.press('Home');await i.press('ArrowRight');await i.press('Delete');const before=await i.evaluate(e=>[e.value,e.selectionStart,e.selectionEnd]);assert.match(before[0],/Month/);
  result=await p.evaluate(()=>{const {w}=a222;let rejected=0,reads=0;for(const patch of [{format:'yyyy-MM-dd',label:'bad'},{min:new Date(2028,3,1),size:'large'},{parseFormats:[,'yyyy-MM-dd']},{get format(){reads++;return 'D'}},{disableDates:()=>{w.setValue(new Date(2028,0,1));return false}}])try{w.setOptions(patch)}catch{rejected++}return [rejected,reads,w.input.getAttribute('aria-label'),w.value().toISOString(),w.input.value,w.input.selectionStart,w.input.selectionEnd]});assert.deepEqual(result,[5,0,'Reset','2028-03-09T16:05:06.789Z',...before]);
  await p.evaluate(()=>a222.w.setOptions({messages:{dateInput:{month:'Mois en cours'}}}));assert.match(await i.inputValue(),/Mois en cours/);assert.equal(await i.evaluate(e=>e.value.slice(e.selectionStart,e.selectionEnd)),'Mois en cours');
  await i.press('0');await i.press('3');await i.press('Enter');assert.equal(await p.evaluate(()=>a222.w.value().toISOString()),'2028-03-09T16:05:06.789Z');assert.deepEqual(await p.evaluate(()=>a222.calls),[]);
  await tap(p.locator('#a222time button[aria-label="Chọn ngày giờ"]'));const cal=p.locator('.xv-calendar:visible');await cal.waitFor();assert.equal(await p.evaluate(()=>a222.w.isOpen('date')),true);
  result=await p.evaluate(()=>{const {w,input}=a222;let reject=false;try{w.setOptions({popup:{width:10},label:'bad'})}catch{reject=true}w.setOptions({culture:'de-DE',format:'D',dateInput:false,autoCorrectParts:null,weekNumber:true,start:'month',depth:'month',messages:{calendar:'Kalender'}});return [reject,w.input===input,w.value().toISOString(),w.input.value,w.isOpen('date'),a222.calls]});
  assert.deepEqual(result,[true,true,'2028-03-09T16:05:06.789Z','Donnerstag, 9. März 2028 16.05.06',true,['opening','open']]);assert.equal(await cal.getAttribute('aria-label'),'Kalender');assert.equal(await cal.locator('.xv-week-number').count(),6);
  await p.evaluate(()=>{const {w}=a222;const oldPopup=document.querySelector('.xv-calendar:not([hidden])'),oldDay=oldPopup.querySelector('.xv-day[data-date="2028-03-10"]');let rejected=false;try{w.setOptions({popup:{appendTo:oldPopup},label:'invalid target'})}catch{rejected=true}if(!rejected||!w.isOpen())throw Error('Old overlay target accepted');const popup={width:320};w.setOptions({adaptiveMode:'always',adaptiveTitle:'Zeit wählen',popup,componentType:'modern',interval:{hour:1,minute:10,second:5},timeFormat:"h 'h' m 'min' s 'sec' t",startTime:new Date(2000,0,1,8),endTime:new Date(2000,0,1,18),onOpen:()=>a222.calls.push('new-open')});popup.width=9999;if(w.isOpen()||oldPopup.isConnected)throw Error('Retired popup still active');oldDay.click();if(w.value().toISOString()!=='2028-03-09T16:05:06.789Z')throw Error('Stale calendar action');w.open('time')});
  const popup=p.locator('dialog[open]');await popup.waitFor();assert.equal(await popup.locator('.xv-adaptive-title').textContent(),'Zeit wählen');assert.equal(await popup.locator('.xv-time-seconds input').inputValue(),'4 h 5 min 6 sec P');assert.equal(await p.evaluate(()=>a222.w.input===a222.input),true);
  await popup.locator('.xv-time-seconds input').fill('5 h 10 min 15 sec P');await tap(popup.locator('.xv-time-seconds').getByRole('button',{name:'Xong'}));assert.equal(await p.evaluate(()=>a222.w.value().toISOString()),'2028-03-09T17:10:15.000Z');assert.deepEqual(await p.evaluate(()=>a222.calls),['opening','open','close','opening','new-open','change','close']);
  await p.waitForFunction(()=>a222.ds.snapshot.settled&&a222.grid.items().length===2);assert.equal(api.reads.length,1);
  result=await p.evaluate(()=>{const {date,filter,x}=a222;const h=document.createElement('div');document.body.append(h);const initial=x.createDatePicker(h,{value:new Date(2028,0,10),adaptiveMode:'none'});initial.setValue(new Date(2028,0,20));initial.setOptions({format:'yyyy-MM-dd'},{valueMode:'initial'});const reset=initial.input.value;initial.setOptions({value:null});const empty=initial.value();initial.destroy();h.remove();date.open();const oldDatePopup=document.querySelector('.xv-calendar:not([hidden])');date.setOptions({popup:{width:310}});const retired=!oldDatePopup.isConnected&&!date.isOpen();filter.open('time');const oldSlot=document.querySelector('.xv-date-time-slot[data-minute="480"]');filter.setOptions({popup:{width:300}});oldSlot.click();return [reset,empty,retired,filter.value(),filter.isOpen()]});assert.deepEqual(result,['2028-01-10',null,true,null,false]);assert.equal(api.reads.length,1);
  await p.evaluate(()=>a222.filter.setOptions({format:'yyyy-MM-dd H.mm.ss',timeFormat:'hh:mm tt',culture:'en-US',dateInput:true,autoCorrectParts:false}));assert.equal(api.reads.length,1);
  const f=p.locator('#a222filter input').first();await f.fill('2028-03-01 16.60.06');await f.press('Enter');assert.equal(await f.getAttribute('aria-invalid'),'true');assert.equal(api.reads.length,1);
  await f.fill('2028-03-01 16.05.06');await f.press('Enter');await p.waitForFunction(()=>a222.ds.snapshot.settled&&a222.ds.total()===1);assert.equal(api.reads.length,2);assert.deepEqual(api.reads[1].filter.filters.map(v=>[v.field,v.operator,v.value]),[['stamp','eq','2028-03-01T16:05:06.000Z']]);assert.deepEqual(api.errors,[]);assert.deepEqual(errors,[]);
  await mkdir('artifacts',{recursive:true});await p.screenshot({path:'artifacts/a222-options-'+(mobile?'touch':'desktop')+'.png'});await p.close();
 }}finally{await browser?.close();await new Promise(r=>server.close(r));await new Promise(r=>api.server.close(r))}
});
