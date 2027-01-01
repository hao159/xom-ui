import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';

test('native static and interactive choice headers survive bounded reads, portal and adaptive touch', {timeout:180000},async()=>{
 const {server,url}=await startServer();let browser;
 try{
  browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
  for(const mobile of [false,true]){
   const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:850},isMobile:mobile,hasTouch:mobile});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/choices.html');
   for(let index=0;index<4;index++){
    await p.evaluate(async({index,mobile})=>{
     const x=await import('/dist/index.js'),create=[x.createDropDownList,x.createMultiSelect,x.createComboBox,x.createAutoComplete][index];
     const host=document.createElement('section');host.id='header-fixture';Object.assign(host.style,{position:'fixed',top:'80px',left:'20px',width:mobile?'300px':'360px',zIndex:9000});document.body.append(host);
     const portal=document.createElement('div');portal.id='header-portal';document.body.append(portal);
     const log={factory:0,argumentCount:-1,sameWidget:false,clicks:0,submits:0,reads:[],veto:true};let owned,widget;
     const form=document.createElement('form');form.addEventListener('submit',e=>{e.preventDefault();log.submits++});host.append(form);
     widget=create(form,{adaptiveMode:mobile?'auto':'none',popup:{appendTo:portal},onOpening:()=>!log.veto,headerTemplate:function(){
      log.factory++;log.argumentCount=arguments.length;log.sameWidget=this===widget;
      const fragment=document.createDocumentFragment(),label=document.createElement('strong'),button=document.createElement('button'),counter=document.createElement('output');
      label.textContent='Điều khiển danh sách';button.className='xv-button';button.textContent='Thao tác riêng';counter.textContent='0';button.addEventListener('click',()=>{counter.textContent=String(++log.clicks);this.setValue(index===0?1:index===1?[1]:'Giá trị riêng')});fragment.append(label,button,counter);owned=button;return fragment;
     },paged:{pageSize:20,scroll:{itemHeight:40,maxHeight:160,overscan:3,maxPages:4},read:async(q,signal)=>{
      log.reads.push({term:q.term,take:q.take,offset:q.offset});const params=new URLSearchParams({term:q.term,offset:q.offset,take:q.take,filter:q.filter,ignoreCase:q.ignoreCase});const response=await fetch('/api/choices?'+params,{signal});if(!response.ok)throw Error('HTTP '+response.status);return response.json()
     }}});
     window.headerCase={widget,host,portal,log,owned:()=>owned};widget.open();
    },{index,mobile});
    assert.deepEqual(await p.evaluate(()=>({factory:headerCase.log.factory,expanded:headerCase.widget.input.getAttribute('aria-expanded'),reads:headerCase.log.reads})),{factory:0,expanded:'false',reads:[]});
    await p.evaluate(()=>{headerCase.log.veto=false;headerCase.widget.open()});
    const header=p.locator('.xv-choice-header').filter({hasText:'Điều khiển danh sách'});
    await header.waitFor({state:'visible'});await p.waitForFunction(()=>headerCase.widget.getRangeState().settled);
    const action=header.getByRole('button',{name:'Thao tác riêng'});assert.equal(await action.getAttribute('type'),'button');
    assert.equal(await p.evaluate(()=>headerCase.owned()===document.querySelector('.xv-choice-header button')),true);
    assert.equal(await p.evaluate(()=>headerCase.log.sameWidget&&headerCase.log.argumentCount===0&&headerCase.log.factory===1),true);
    assert.equal(await header.evaluate((node,mobile)=>mobile?!!node.closest('dialog[open]'):!!node.closest('#header-portal'),mobile),true);
    if(mobile){await action.tap()}else{await p.locator('#header-fixture .xv-input').press('Tab');assert.equal(await action.evaluate(e=>document.activeElement===e),true);await action.press('Enter')}
    assert.equal(await header.locator('output').innerText(),'1');assert.deepEqual(await p.evaluate(()=>headerCase.widget.value()),index===0?1:index===1?[1]:'Giá trị riêng');
    await p.evaluate(()=>headerCase.widget.scrollToIndex(90000));await p.waitForFunction(()=>{const s=headerCase.widget.getRangeState();return s.settled&&s.first>89000});
    assert.equal(await header.locator('output').innerText(),'1');assert.equal(await p.evaluate(()=>headerCase.owned()===document.querySelector('.xv-choice-header button')),true);
    await p.evaluate(()=>headerCase.widget.search('09999'));await p.waitForFunction(()=>headerCase.widget.getRangeState().settled);assert.equal(await header.locator('output').innerText(),'1');
    if(mobile)await action.tap();else await action.click();
    assert.equal(await header.locator('output').innerText(),'2');assert.equal(await p.evaluate(()=>headerCase.log.submits),0);
    await action.press('Escape');await header.waitFor({state:'hidden'});assert.equal(await p.evaluate(()=>document.activeElement===headerCase.widget.input),true);
    await p.evaluate(()=>headerCase.widget.open());await header.waitFor({state:'visible'});assert.equal(await header.locator('output').innerText(),'2');
    if(!mobile){await p.locator('#header-fixture .xv-input').press('Tab');await action.press('Shift+Tab');assert.equal(await p.evaluate(()=>document.activeElement===headerCase.widget.input),true);await p.locator('#header-fixture .xv-input').press('Tab');await action.press('Tab');await header.waitFor({state:'hidden'});await p.evaluate(()=>headerCase.widget.open());await header.waitFor({state:'visible'})}
    const proof=await p.evaluate(()=>{const {widget,host,portal,log,owned}=headerCase;widget.setReadonly(true);const closed=widget.input.getAttribute('aria-expanded')==='false';widget.destroy();const removed=!owned().isConnected&&!portal.querySelector('.xv-choice-header');host.remove();portal.remove();return {...log,closed,removed}});
    assert.equal(proof.factory,1);assert.equal(proof.clicks,2);assert.equal(proof.submits,0);assert.equal(proof.closed,true);assert.equal(proof.removed,true);assert.ok(proof.reads.some(r=>r.offset>89000));assert.ok(proof.reads.every(r=>r.take===20));assert.ok(proof.reads.length<20);
   }
   const safe=await p.evaluate(async()=>{
    const x=await import('/dist/index.js'),host=()=>{const h=document.createElement('div');document.body.append(h);return h},logs=[];
    const local=[];
    for(const create of [x.createDropDownList,x.createMultiSelect,x.createComboBox,x.createAutoComplete]){
     let calls=0,clicks=0,owned;const nodeHost=host(),widget=create(nodeHost,{items:[{value:1,label:'One'},{value:2,label:'Two'}],headerTemplate(){calls++;owned=document.createElement('button');owned.textContent='Local';owned.addEventListener('click',()=>clicks++);return owned}});widget.open();owned.click();await widget.search('Two');owned.click();widget.close();widget.open();local.push({calls,clicks,mounted:owned===nodeHost.querySelector('.xv-choice-header button'),items:widget.getItems().length});widget.destroy();nodeHost.remove()
    }

    const connected=document.createElement('button');connected.textContent='Original';document.body.append(connected);
    const plain=x.createDropDownList(host(),{headerTemplate:connected,items:[]});connected.textContent='Changed';plain.open();const clone=plain.element.querySelector('.xv-choice-header').textContent==='Original'&&connected.isConnected;plain.destroy();
    const text=x.createMultiSelect(host(),{headerTemplate:()=>'<script>bad()</script>',items:[]});text.open();const literal=text.element.querySelector('.xv-choice-header').textContent==='<script>bad()</script>'&&!text.element.querySelector('.xv-choice-header script');text.destroy();
    const foreignDocument=document.implementation.createHTMLDocument();
    for(const factory of [()=>connected,()=>document.createElement('script'),()=>foreignDocument.createElement('span'),()=>{const a=document.createElement('a');a.href='javascript:alert(1)';return a},()=>{const b=document.createElement('button');b.type='submit';return b},()=>{throw Error('boom')}]){const w=x.createComboBox(host(),{headerTemplate:factory,items:[{value:1,label:'One'}],onError:e=>logs.push(e.message)});w.open();if(w.element.querySelector('.xv-choice-header').childNodes.length)throw Error('Invalid factory mounted');w.destroy()}
    connected.remove();return {clone,literal,logs,local};
   });
   assert.equal(safe.clone,true);assert.equal(safe.literal,true);assert.equal(safe.logs.length,6);assert.deepEqual(safe.local,Array.from({length:4},()=>({calls:1,clicks:2,mounted:true,items:2})));assert.deepEqual(errors,[]);await p.close();
  }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});

test('shared explicit safe HTML templates cover all ten Choice slots and native adornments, preserve literal defaults and block unsafe markup',{timeout:180000},async()=>{
 const {server,url}=await startServer();let browser;
 try{
  browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
  for(const mobile of [false,true]){
   const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1200,height:850},isMobile:mobile,hasTouch:mobile});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/choices.html');
   for(const kind of ['dropdown','multi','combo','auto']){
    await p.evaluate(async({kind,mobile})=>{
     const x=await import('/dist/index.js');document.body.replaceChildren();const host=document.createElement('div');host.style.cssText='max-width:350px;margin:24px auto';document.body.append(host);
     const create={dropdown:x.createDropDownList,multi:x.createMultiSelect,combo:x.createComboBox,auto:x.createAutoComplete}[kind];
     const config={items:[{value:1,label:'<img src=x onerror=alert(1)>',group:'Một'},{value:2,label:'Bình thường',group:'Hai'}],adaptiveMode:mobile?'auto':'none',prefixOptions:{htmlTemplate:'<strong class="prefix-proof">PRE</strong>'},suffixOptions:{htmlTemplate:'<em class="suffix-proof">SUF</em>'},htmlTemplates:{
       [kind==='multi'?'itemTemplate':'template']:'<b class="item-proof" title="#: label #">#: label #</b>',
       headerTemplate:'<strong class="header-proof">Tiêu đề</strong>',footerTemplate:'<small class="footer-proof">#: status # / #: total #</small>',
       groupTemplate:'<em class="group-proof">#: group #</em>',fixedGroupTemplate:'<strong class="fixed-proof">#: group #</strong>',
       noDataTemplate:'<small class="empty-proof">Không thấy</small>',...(kind==='multi'?{tagTemplate:'<b class="tag-proof">#: label #</b>'}:{}),
       ...(kind==='dropdown'?{optionLabelTemplate:'<small class="null-proof">#: label #</small>',valueTemplate:'<b class="value-proof">#: label #</b>'}:{})},
       ...(kind==='dropdown'?{optionLabel:'Chọn món',value:null}:kind==='multi'?{value:[1]}:{value:''})};
     window.templateCase={widget:create(host,config),config};templateCase.widget.open();
    },{kind,mobile});
    const header=p.locator('.header-proof');await header.waitFor({state:'visible'});assert.equal(await header.innerText(),'Tiêu đề');
    assert.equal(await p.locator('.prefix-proof').innerText(),'PRE');assert.equal(await p.locator('.suffix-proof').innerText(),'SUF');
    assert.deepEqual(await p.locator('.item-proof').allTextContents(),['<img src=x onerror=alert(1)>','Bình thường']);
    assert.equal(await p.locator('.item-proof').first().getAttribute('title'),'<img src=x onerror=alert(1)>');assert.equal(await p.locator('.item-proof img').count(),0);
    assert.deepEqual(await p.locator('.group-proof').allTextContents(),['Một','Hai']);assert.equal(await p.locator('.fixed-proof').innerText(),'Một');assert.equal(await p.locator('.footer-proof').innerText(),'ready / 2');
    if(kind==='multi')assert.equal(await p.locator('.tag-proof').innerText(),'<img src=x onerror=alert(1)>');
    if(kind==='dropdown'){
     assert.equal(await p.locator('.null-proof').first().innerText(),'Chọn món');
     await p.evaluate(()=>templateCase.widget.setValue(2));assert.equal(await p.locator('.value-proof').innerText(),'Bình thường');
    }
    await p.evaluate(()=>templateCase.widget.search('unavailable'));
    assert.equal(await p.locator('.empty-proof').innerText(),'Không thấy');
    await p.evaluate(()=>templateCase.widget.destroy());
   }
   await p.evaluate(async()=>{
    const x=await import('/dist/index.js'),host=document.createElement('div');document.body.replaceChildren(host);const reads=[];
    const widget=x.createDropDownList(host,{paged:{pageSize:40,scroll:{itemHeight:40,maxHeight:240,maxPages:4},read:async(q,signal)=>{reads.push(q);const params=new URLSearchParams({term:q.term,offset:q.offset,take:q.take,filter:q.filter,ignoreCase:q.ignoreCase});const page=await (await fetch('/api/choices?'+params,{signal})).json();return {...page,items:page.items.map(item=>({...item,group:'Số '+Math.floor((item.value-1)/1000)}))}}},htmlTemplates:{template:'<b class="remote-proof">#: label #</b>',fixedGroupTemplate:'<em class="remote-fixed">#: group #</em>',headerTemplate:'<b class="remote-head">Danh sách</b>',footerTemplate:'<small class="remote-foot">#: total #</small>'}});window.remoteTemplate={widget,reads};widget.open();
   });
   await p.waitForFunction(()=>remoteTemplate.widget.getRangeState().settled);assert.equal(await p.locator('.remote-foot').innerText(),'100000');assert.equal(await p.locator('.remote-head').innerText(),'Danh sách');
   await p.evaluate(()=>remoteTemplate.widget.scrollToIndex(90000));await p.waitForFunction(()=>remoteTemplate.widget.getRangeState().settled&&remoteTemplate.widget.dataItem(90000)?.value===90001);assert.equal(await p.locator('[aria-posinset="90001"] .remote-proof').innerText(),'Mặt hàng 090001');
   assert.equal(await p.locator('.remote-fixed').innerText(),'Số 90');assert.ok(await p.evaluate(()=>remoteTemplate.reads.every(q=>q.take===40)&&remoteTemplate.reads.length<20));
   await p.evaluate(()=>remoteTemplate.widget.destroy());
   const security=await p.evaluate(async()=>{
    const x=await import('/dist/index.js');let executed=0;
    const malicious=['<script>alert(1)</script>','<img src="https://invalid.invalid/a">','<span onclick="alert(1)">bad</span>','<span style="background:url(https://invalid.invalid/a)">bad</span>','<a href="javascript:alert(1)">bad</a>','<input name="evil">','<svg><script/></svg>','<span>#: constructor.constructor #</span>','<span>#: a + b #</span>','<span>#: broken</span>','<span class="#: label #">bad</span>'];
    const rejected=malicious.map(markup=>{try{x.safeHtmlTemplate(markup);return false}catch{return true}});
    const render=x.safeHtmlTemplate('<span class="detached">#: label # / #: record.name # / #: bad #</span>');
    const model={label:'<script>alert(1)</script>',get bad(){executed++;return 'wrong'}},ctx={record:{name:'Tên thật'}};
    const a=render(model,ctx),b=render(model,ctx),fresh=a.firstChild!==b.firstChild;
    const h=document.createElement('div');document.body.append(h);h.append(a);const text=h.textContent;
    const local=x.createDropDownList(document.createElement('div'),{items:[{value:1,label:'A'}],headerTemplate:'<b>legacy</b>'});document.body.append(local.element);local.open();const literal=local.element.querySelector('.xv-choice-header').textContent;local.destroy();
    const number=x.createNumericTextBox(h,{value:42,prefixOptions:{htmlTemplate:'<b class="num-prefix">VNĐ</b>'},suffixOptions:{htmlTemplate:'<em class="num-suffix">/kg</em>'}});
    const num=[number.value(),h.querySelector('.num-prefix').textContent,h.querySelector('.num-suffix').textContent];number.destroy();
    const conflicts=[{template:'legacy',htmlTemplates:{template:'<b>A</b>'}},{htmlTemplates:{tagTemplate:'<b>A</b>'}},{htmlTemplates:{headerTemplate:'<script>alert(1)</script>'}},{htmlTemplates:{unknown:'<b>A</b>'}},{prefixOptions:{text:'legacy',htmlTemplate:'<b>A</b>'}}].map(options=>{const target=document.createElement('div');try{x.createDropDownList(target,{items:[],...options});return false}catch{return !target.children.length}});
    return {rejected,conflicts,executed,fresh,text,literal,num}
   });
   assert.ok(security.rejected.every(Boolean));assert.ok(security.conflicts.every(Boolean));assert.equal(security.executed,0);assert.equal(security.fresh,true);assert.equal(security.text,'<script>alert(1)</script> / Tên thật / ');assert.equal(security.literal,'<b>legacy</b>');assert.deepEqual(security.num,[42,'VNĐ','/kg']);assert.deepEqual(errors,[]);await p.close();
  }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
test('static Choice header HTML renders native headings in all widgets and retains header through actual reopen', {timeout:120000},async()=>{
 const {server,url}=await startServer();let b;try{b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
 for(const touch of [false,true]){
 const p=await b.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:900},hasTouch:touch,isMobile:touch});const errors=[],calls=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url().includes('/api/choices'))calls.push(r.url())});await p.goto(url);
 await p.evaluate(async()=>{const x=await import('/dist/index.js');document.body.replaceChildren();let accessed=0,invalid=0;const host=document.createElement('div');document.body.append(host);const source={html:'<div><h2 class="section-title">Danh sách món</h2><hr><p>Chọn món</p></div>'};const create=[x.createDropDownList,x.createMultiSelect,x.createAutoComplete,x.createComboBox];const make=i=>{const target=document.createElement('div');host.append(target);return create[i](target,{headerTemplate:source,adaptiveMode:'auto',items:[{value:1,label:'Cơm'}]})};const widgets=create.map((_,i)=>make(i));source.html='<h2>Mutated</h2>';for(const headerTemplate of [{get html(){accessed++;return '<h2>bad</h2>'}},{html:'<img src="/unexpected">'},{html:'<h2>ok</h2>',extra:true}]){const target=document.createElement('div');try{x.createDropDownList(target,{headerTemplate})}catch{if(!target.children.length)invalid++}}window.headings={widgets,invalid,accessed}});
 assert.deepEqual(await p.evaluate(()=>[headings.invalid,headings.accessed]),[3,0]);
 for(let i=0;i<4;i++){await p.evaluate(i=>headings.widgets[i].open(),i);const heading=p.getByRole('heading',{name:'Danh sách món',exact:true});await heading.waitFor();assert.equal(await heading.evaluate(n=>n.tagName),'H2');assert.equal(await p.locator('.xv-choice-header:visible hr').count(),1);await p.evaluate(()=>window.oldHeading=[...document.querySelectorAll('.section-title')].find(n=>n.getClientRects().length));await p.evaluate(i=>headings.widgets[i].close(),i);await p.evaluate(i=>headings.widgets[i].open(),i);await heading.waitFor();assert(await heading.evaluate(n=>n===window.oldHeading));await p.evaluate(i=>headings.widgets[i].destroy(),i)}
 assert.deepEqual(calls,[]);assert.deepEqual(errors,[]);await p.close()
 }
 }finally{await b?.close();await new Promise(r=>server.close(r))}
});

test('complete direct item templates use exact detached raw data across four choices desktop touch and real HTTP',{timeout:90000},async()=>{
 const {server,url}=await startServer();let browser;try{browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});for(const mobile of [false,true]){
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:850},isMobile:mobile,hasTouch:mobile});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/demo/layout.html');
 await p.evaluate(async()=>{const x=await import('/dist/index.js'),main=document.createElement('main');document.body.replaceChildren(main);const rows=[{id:1,name:'Numeric one',detail:'First <img src=x>',group:'G'},{id:'1',name:'String one',detail:'Second',group:'G'}],local={},remote={},records=[],requests=[],faults=[],host=id=>{const h=document.createElement('div');h.id=id;main.append(h);return h};const source=new x.DataSource({data:rows});const staticRaw={record:true,html:'<strong class="raw-item">#: name # / #: detail #</strong>'};const dynamicRaw={record:true,render(data,ctx){records.push([data.id,ctx.kind,ctx.index,ctx.data===data,ctx.record===data,Object.isFrozen(ctx)]);const span=document.createElement('strong');span.className='raw-item';span.textContent=data.name+' / '+data.detail;data.detail='callback mutated';return span}};
 for(const [id,create]of [['drop',x.createDropDownList],['multi',x.createMultiSelect],['auto',x.createAutoComplete],['combo',x.createComboBox]]){
  const key=id==='multi'?'itemTemplate':'template';local[id]=create(host(id),{dataSource:source,dataTextField:'name',dataValueField:'id',[key]:id==='drop'||id==='auto'?staticRaw:dynamicRaw,autoClose:true,onError:e=>faults.push(e.message)});
  const ds=new x.DataSource({read:async(q,signal)=>{requests.push({id,q});return (await fetch('/api/choice-adapter',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(q),signal})).json()}});
  remote[id]=create(host('remote-'+id),{dataSource:ds,dataTextField:'label',dataValueField:'id',dataDisabledField:'disabled',dataSourcePaging:{pageSize:20},[key]:{record:true,html:'<strong class="raw-item">#: label # / #: category # / #: active #</strong>'},autoClose:true,onError:e=>faults.push(e.message)});
 }
 staticRaw.html='<img src=x>';rows[0].detail='caller mutated';
 const plain=x.createDropDownList(host('plain'),{items:[{value:1,label:'One'}],template:{html:'<i class="projected-item">#: data.label # / #: context.index #</i>'}});const primitive=x.createAutoComplete(host('primitive'),{dataSource:['0',1],template:{record:true,render(data,ctx){const n=document.createElement('b');n.className='raw-item';n.textContent=typeof data+':'+data;return n}}});const literal=x.createComboBox(host('literal'),{items:[{value:1,label:'One'}],template:'<b>literal</b>'});const markup=x.createDropDownList(host('markup'),{items:[{value:1,label:'Payload <svg>'}],template:(item,ctx)=>({html:'<strong class="projected-item">#: data.label #</strong>'})});
 let getters=0;for(const opts of [{template:{record:true,html:'<img src=x>'}},{template:{record:true,get render(){getters++;return ()=>''}}},{template:{record:true,html:'<b>x</b>'},retainRecords:false},{template:{html:'<b>x</b>'},itemTemplate:()=>''},{template:{html:'<b>x</b>'},htmlTemplates:{template:'<i>x</i>'}}]){const h=host('invalid'+main.children.length);try{x.createDropDownList(h,{items:[{value:1,label:'One'}],...opts});throw Error('invalid item template accepted')}catch(e){if(e.message==='invalid item template accepted'||h.childElementCount)throw e}}if(getters)throw Error('getter invoked');
 window.directItems={local,remote,source,records,requests,faults,plain,primitive,literal,markup};
 });
 const click=l=>mobile?l.tap():l.click(),control=id=>p.locator('#'+id),open=id=>click(control(id).getByRole('button',{name:'Mở danh sách'}));
 for(const id of ['drop','multi','auto','combo']){await open(id);assert.deepEqual(await control(id).locator('.raw-item').allTextContents(),['Numeric one / First <img src=x>','String one / Second']);assert.equal(await control(id).locator('.raw-item img').count(),0);await click(control(id).getByRole('option',{name:'String one',exact:true}));assert.deepEqual(await p.evaluate(id=>directItems.local[id].value(),id),id==='drop'?'1':id==='multi'?['1']:'String one');assert.equal(await p.evaluate(id=>directItems.local[id].getRecord('1').detail,id),'Second')}
 assert.equal(await p.evaluate(()=>directItems.source.get(1).detail),'First <img src=x>');assert.equal(await p.evaluate(()=>directItems.records.some(x=>x[0]===1&&x[1]==='option'&&x[2]===0&&x[3]&&x[4]&&x[5])&&directItems.records.some(x=>x[0]==='1')),true);
 await open('plain');assert.equal(await control('plain').locator('.projected-item').textContent(),'One / 0');await control('plain').locator('input').press('Escape');await open('primitive');assert.deepEqual(await control('primitive').locator('.raw-item').allTextContents(),['string:0','number:1']);await control('primitive').locator('input').press('Escape');await open('literal');assert.equal(await control('literal').getByRole('option').textContent(),'<b>literal</b>');assert.equal(await control('literal').locator('.xv-option b').count(),0);await control('literal').locator('input').press('Escape');await open('markup');assert.equal(await control('markup').locator('.projected-item').textContent(),'Payload <svg>');assert.equal(await control('markup').locator('.projected-item svg').count(),0);await control('markup').locator('input').press('Escape');
 for(const id of ['drop','multi','auto','combo']){const target='remote-'+id;await open(target);await p.waitForFunction(id=>directItems.remote[id].getPageState().settled,id);await p.evaluate(id=>directItems.remote[id].search('Mặt hàng 099999'),id);await p.waitForFunction(id=>directItems.remote[id].getPageState().settled&&directItems.remote[id].getPageState().total===1,id);assert.equal(await control(target).locator('.raw-item').textContent(),'Mặt hàng 099999 / 0 / true');assert.equal(await p.evaluate(id=>directItems.remote[id].getRecord(99999).category,id),'0');await click(control(target).getByRole('option',{name:'Mặt hàng 099999',exact:true}));assert.deepEqual(await p.evaluate(id=>directItems.remote[id].value(),id),id==='drop'?99999:id==='multi'?[99999]:'Mặt hàng 099999')}
 assert.equal(await p.evaluate(()=>directItems.requests.every(x=>x.q.take<=20&&x.q.group.length===0)&&Object.values(directItems.remote).every(w=>!w.dataSource.snapshot.settled)),true);
 const rebound=await p.evaluate(async()=>{const w=directItems.local.drop,x=await import('/dist/index.js'),old=w.dataSource;let rejected=false;try{w.setDataSource({dataSource:[{id:'1',name:'Bad',detail:'bad'}],dataValueField:'id',dataTextField:'name',retainRecords:false})}catch{rejected=true}if(!rejected||w.dataSource!==old)return false;w.setDataSource({dataSource:[{id:'1',name:'New source',detail:'New detail'}],dataValueField:'id',dataTextField:'name'});return w.getRecord('1').detail==='New detail'});assert.equal(rebound,true);await open('drop');assert.equal(await control('drop').locator('.raw-item').textContent(),'New source / New detail');assert.deepEqual(await p.evaluate(()=>directItems.faults),[]);assert.deepEqual(errors,[]);if(process.env.DIRECT_ITEM_SHOTS)await p.screenshot({path:process.env.DIRECT_ITEM_SHOTS+'/alpha218-item-'+(mobile?'touch':'desktop')+'.png'});await p.close();
 }}finally{await browser?.close();await new Promise(r=>server.close(r))}
});
