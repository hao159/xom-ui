import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';

test('Grid bounded distinct condition autocomplete preserves filter drafts, debounce, stale abort, exact HTTP and desktop/touch',async()=>{
 const {server,url}=await startServer();let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.XOM_TEST_CHROMIUM||await sp.executablePath(),args:[...sp.args,'--no-sandbox'],headless:true});
  const viewport=process.env.XOM_TEST_FILTER_VIEWPORT;assert([undefined,'desktop','mobile'].includes(viewport),'Invalid test viewport override');
  for(const mobile of viewport==='desktop'?[false]:viewport==='mobile'?[true]:[false,true]){
   const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:860},isMobile:mobile,hasTouch:mobile}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url+'/demo/distinct.html');await p.waitForFunction(()=>window.distinctDemo?.ds.snapshot.settled);
   await p.evaluate(async()=>{
    const {DataSource,Grid}=await import('/dist/index.js');const {orders}=await import('/demo/fixture.mjs');
    distinctDemo.grid.destroy();distinctDemo.ds.dispose();document.body.replaceChildren();
    const host=document.createElement('main');host.style.maxWidth='850px';host.style.margin='10px auto';document.body.append(host);
    const state={ds:null,grid:null,lookups:[],reads:[],aborts:[],finished:[],veto:false};
    const base={field:'id',operator:'lte',value:60};
    const post=async(path,q,signal)=>{const r=await fetch(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(q),signal});if(!r.ok)throw Error('HTTP '+r.status);return r.json()};
    state.mount=(remote,withProvider=true,explicit=false)=>{state.grid?.destroy();state.ds?.dispose();state.lookups=[];state.reads=[];state.aborts=[];state.finished=[];state.veto=false;
     const distinct=async(q,signal)=>{state.lookups.push(structuredClone(q));signal.addEventListener('abort',()=>state.aborts.push(q.term),{once:true});const delayed=q.term==='Tr';const result=await post('/api/distinct?delay='+(delayed?700:0),q,delayed?undefined:signal);state.finished.push(q.term);return result};
     state.ds=new DataSource({...(remote?{read:(q,s)=>{state.reads.push(structuredClone(q));return post('/api/orders',q,s)}}:{data:orders(60)}),filter:base,pageSize:2});
     state.grid=new Grid(host,{dataSource:state.ds,columns:[{field:'customer',title:'Khách',width:160,...(withProvider?{distinct:remote?distinct:true}:{}),...(explicit?{items:[{value:'manual',label:'Manual'}]}:{})},{field:'status',title:'Trạng thái',width:130},{field:'id',title:'Mã',type:'number',width:90}],height:290,adaptiveMode:'auto',debounceMs:150,filterable:{extra:true,distinctSuggestions:{minLength:2,take:5},operators:{string:{eq:'Bằng',contains:'Chứa',isnull:'Trống'}}},onFilter:()=>!state.veto})
    };window.suggestDemo=state;
   });
   const press=l=>mobile?l.tap():l.click(),settled=()=>p.waitForFunction(()=>{const s=suggestDemo.ds.snapshot;return s.settled&&!s.loading});
   const menu=p.locator('.xv-menu-filter:visible'),value=()=>p.locator('input[aria-label="Giá trị lọc"]'),option=name=>p.getByRole('option',{name,exact:true}),open=async()=>{await press(p.getByRole('button',{name:'Menu Khách',exact:true}));await press(p.getByText('Bộ lọc ›',{exact:true}));await value().waitFor()};
   const closeChoice=async(input)=>{
    if(await input.getAttribute('aria-expanded')==='true'){
     if(mobile){
      // The column menu is itself an adaptive dialog. Close the actual
      // owning choice dialog, not whichever top-level dialog happened to
      // be last in DOM order during relocation.
      const owner=await input.evaluate(node=>node.closest('dialog[open].xv-adaptive')?.getAttribute('aria-labelledby'));assert(owner);
      const dialog=p.locator('dialog[open].xv-adaptive[aria-labelledby="'+owner+'"]');assert.equal(await dialog.getAttribute('data-xv-choice-mode'),'autocomplete');
      await press(dialog.locator(':scope > header.xv-adaptive-header').getByRole('button',{name:'Đóng',exact:true}))
     }else await input.press('Escape')
    }
    const label=await input.getAttribute('aria-label');await p.waitForFunction(label=>[...document.querySelectorAll('input[aria-label]')].some(node=>node.getAttribute('aria-label')===label&&node.getAttribute('aria-expanded')==='false'),label);
    assert.equal(await input.getAttribute('aria-expanded'),'false');assert(await menu.isVisible())
   };
   for(const remote of [false,true]){
    await p.evaluate(remote=>suggestDemo.mount(remote),remote);await settled();
    await p.evaluate(()=>suggestDemo.grid.setColumnFilter('status',{field:'status',operator:'eq',value:'Mới'}));await settled();
    await p.evaluate(()=>suggestDemo.grid.setColumnFilter('customer',{field:'customer',operator:'eq',value:'Trần Mai'}));await settled();
    const readCount=await p.evaluate(()=>suggestDemo.reads.length);
    await open();assert.equal(await value().inputValue(),'Trần Mai');assert.equal(await p.evaluate(()=>suggestDemo.lookups.length),0);
    await value().fill('N');assert.equal(await p.evaluate(()=>suggestDemo.lookups.length),0);
    // Simulate a single fast native input burst, not slow separate CDP
    // commands whose round trips can exceed the debounce interval.
    await value().evaluate(input=>{for(const term of ['Ng','Ngu','Ng']){input.value=term;input.dispatchEvent(new InputEvent('input',{bubbles:true,data:term,inputType:'insertText'}))}});await option('Nguyễn Hảo').waitFor();
    if(remote){
     const q=await p.evaluate(()=>suggestDemo.lookups);assert.deepEqual(q,[{field:'customer',term:'Ng',offset:0,take:5,filter:{logic:'and',filters:[{field:'id',operator:'lte',value:60},{field:'status',operator:'eq',value:'Mới'}]}}]);
     // Actual HTTP old response is allowed to finish despite abort; it must never replace newer options.
     await value().fill('Tr');await p.waitForFunction(()=>suggestDemo.lookups.some(q=>q.term==='Tr'));
     await value().fill('Ng');await option('Nguyễn Hảo').waitFor();await p.waitForFunction(()=>suggestDemo.finished.includes('Tr'));
     assert(await option('Nguyễn Hảo').isVisible());assert.equal(await option('Trần Mai').count(),0);assert(await p.evaluate(()=>suggestDemo.aborts.includes('Tr')))
    }
    assert.equal(await p.evaluate(()=>suggestDemo.reads.length),readCount);
    await press(option('Nguyễn Hảo'));assert.equal(await value().inputValue(),'Nguyễn Hảo');
    await menu.getByLabel('Thêm điều kiện').check();
    const second=p.locator('input[aria-label="Giá trị thứ hai"]');
    await second.fill('Một tên không có');await closeChoice(second);assert.equal(await second.inputValue(),'Một tên không có');
    // Free text is valid even when the suggestion list returns no match; selecting is not required.
    await p.evaluate(()=>suggestDemo.veto=true);await press(menu.getByRole('button',{name:'Áp dụng',exact:true}));assert.equal(await p.evaluate(()=>suggestDemo.reads.length),readCount);assert(await menu.isVisible());
    await p.evaluate(()=>suggestDemo.veto=false);await press(menu.getByRole('button',{name:'Áp dụng',exact:true}));await settled();
    const actual=await p.evaluate(()=>suggestDemo.ds.query.filter);
    assert.deepEqual(actual,{logic:'and',filters:[{field:'id',operator:'lte',value:60},{field:'status',operator:'eq',value:'Mới'},{logic:'and',filters:[{field:'customer',operator:'eq',value:'Nguyễn Hảo'},{field:'customer',operator:'eq',value:'Một tên không có'}]}]});
    assert.equal(await p.evaluate(()=>suggestDemo.reads.length),readCount+(remote?1:0));
    if(remote){
     await open();await value().fill('Tr');await p.waitForFunction(()=>suggestDemo.lookups.filter(q=>q.term==='Tr').length===2);
     await closeChoice(value());await p.keyboard.press('Escape');
     await p.waitForFunction(()=>suggestDemo.aborts.filter(t=>t==='Tr').length===2);
     assert.equal(await p.evaluate(()=>suggestDemo.reads.length),readCount+1);
    }
   }
   await p.evaluate(()=>suggestDemo.mount(true,false));await settled();await open();
   assert.equal(await value().getAttribute('role'),null);await value().fill('Ng');assert.equal(await p.evaluate(()=>suggestDemo.lookups.length),0);
   await p.evaluate(()=>suggestDemo.mount(true,true,true));await settled();await open();await value().fill('Man');await option('Manual').waitFor();assert.equal(await p.evaluate(()=>suggestDemo.lookups.length),0);
   assert(await p.evaluate(async()=>{const {Grid}=await import('/dist/index.js');return [{take:51},{minLength:0},{take:null},{unknown:true},null,true].every(v=>{try{new Grid(document.createElement('div'),{dataSource:[],columns:[{field:'x'}],filterable:{distinctSuggestions:v}});return false}catch{return true}})}));
   assert.deepEqual(errors,[]);await p.close()
  }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
