import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import sp from '@sparticuz/chromium';
import {startServer} from '../demo/server.mjs';

test('Grid inline distinct autocomplete preserves live filtering, exact HTTP context, stale abort, selection and clear on desktop/touch',async()=>{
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
    const state={ds:null,grid:null,lookups:[],reads:[],aborts:[],finished:[],filterEvents:[],veto:false};
    const base={field:'id',operator:'lte',value:60};
    const post=async(path,q,signal)=>{const r=await fetch(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(q),signal});if(!r.ok)throw Error('HTTP '+r.status);return r.json()};
    state.mount=({remote=true,withProvider=true,explicit=false,mode='row'}={})=>{state.grid?.destroy();state.ds?.dispose();state.lookups=[];state.reads=[];state.aborts=[];state.finished=[];state.filterEvents=[];state.veto=false;
     const distinct=async(q,signal)=>{state.lookups.push(structuredClone(q));signal.addEventListener('abort',()=>state.aborts.push(q.term),{once:true});const delayed=q.term==='Tr';const result=await post('/api/distinct?delay='+(delayed?700:0),q,delayed?undefined:signal);state.finished.push(q.term);return result};
     state.ds=new DataSource({...(remote?{read:(q,s)=>{state.reads.push(structuredClone(q));return post('/api/orders',q,s)}}:{data:orders(60)}),filter:base,pageSize:2});
     state.grid=new Grid(host,{dataSource:state.ds,columns:[{field:'customer',title:'Khách',width:170,...(withProvider?{distinct:remote?distinct:true}:{}),...(explicit?{items:[{value:'manual',label:'Manual'}]}:{})},{field:'status',title:'Trạng thái',width:130},{field:'id',title:'Mã',type:'number',width:90}],height:290,adaptiveMode:'auto',debounceMs:200,filterable:{mode:'both',distinctSuggestions:{...(mode==='default'?{}:{mode}),minLength:2,take:5},operators:{string:{contains:'Chứa',eq:'Bằng'}}},onFilter:e=>{state.filterEvents.push(structuredClone(e.filter));return !state.veto}})
    };window.rowSuggest=state;
   });
   const press=l=>mobile?l.tap():l.click(),settled=()=>p.waitForFunction(()=>{const s=rowSuggest.ds.snapshot;return s.settled&&!s.loading});
   const value=()=>p.locator('input[aria-label="Lọc Khách"]'),option=name=>p.getByRole('option',{name,exact:true}),waitFilter=async raw=>{await p.waitForFunction(raw=>{const query=rowSuggest.ds.query.filter;const f=query?.filters?.find(x=>x.field==='customer');return raw===null?!f:f?.value===raw&&f.operator==='contains'},raw);await settled()};
   const closeChoice=async()=>{if(mobile){const dialog=p.locator('dialog[open].xv-adaptive').last();if(await dialog.isVisible())await press(dialog.getByRole('button',{name:'Đóng',exact:true}))}else if(await value().getAttribute('aria-expanded')==='true')await value().press('Escape');assert.equal(await value().getAttribute('aria-expanded'),'false')};
   const ctx={logic:'and',filters:[{field:'id',operator:'lte',value:60},{field:'status',operator:'eq',value:'Mới'}]};
   for(const remote of [false,true]){
    await p.evaluate(remote=>rowSuggest.mount({remote}),remote);await settled();
    await p.evaluate(()=>rowSuggest.grid.setColumnFilter('status',{field:'status',operator:'eq',value:'Mới'}));await settled();
    await p.evaluate(()=>rowSuggest.ds.page(2));await settled();
    const reads=await p.evaluate(()=>rowSuggest.reads.length),events=await p.evaluate(()=>rowSuggest.filterEvents.length);
    assert.equal(await value().getAttribute('role'),'combobox');
    // Dispatch the burst in one browser task: separate CDP commands can
    // legitimately exceed the debounce interval on a loaded CI machine.
    await value().evaluate(input=>{input.focus();for(const term of ['N','Ng','Ngu','Ng']){input.value=term;input.dispatchEvent(new InputEvent('input',{bubbles:true,data:term,inputType:'insertText'}))}});await option('Nguyễn Hảo').waitFor();await waitFilter('Ng');
    assert.equal(await p.evaluate(()=>rowSuggest.ds.page()),1);assert.equal(await p.evaluate(()=>rowSuggest.reads.length),reads+(remote?1:0));assert.equal(await p.evaluate(()=>rowSuggest.filterEvents.length),events+1);
    if(remote){
     assert.deepEqual(await p.evaluate(()=>rowSuggest.lookups),[{field:'customer',term:'Ng',offset:0,take:5,filter:ctx}]);
     const lookupCount=await p.evaluate(()=>rowSuggest.lookups.length);
     await value().fill('Tr');await p.waitForFunction(()=>rowSuggest.lookups.some(q=>q.term==='Tr'));
     await value().fill('Ng');await option('Nguyễn Hảo').waitFor();await p.waitForFunction(()=>rowSuggest.finished.includes('Tr'));await waitFilter('Ng');
     assert(await option('Nguyễn Hảo').isVisible());assert.equal(await option('Trần Mai').count(),0);assert(await p.evaluate(()=>rowSuggest.aborts.includes('Tr')));assert.equal(await p.evaluate(()=>rowSuggest.lookups.length),lookupCount+2);
     assert((await p.evaluate(()=>rowSuggest.lookups)).every(q=>q.take===5&&q.offset===0&&JSON.stringify(q.filter)===JSON.stringify(ctx)));
    }
    const beforeSelect=await p.evaluate(()=>rowSuggest.reads.length),beforeEvents=await p.evaluate(()=>rowSuggest.filterEvents.length);
    await press(option('Nguyễn Hảo'));await waitFilter('Nguyễn Hảo');
    assert.equal(await value().inputValue(),'Nguyễn Hảo');assert.equal(await p.evaluate(()=>rowSuggest.reads.length),beforeSelect+(remote?1:0));assert.equal(await p.evaluate(()=>rowSuggest.filterEvents.length),beforeEvents+1);
    // Same previously-selected option must replace a new live term, even if the
    // widget's committed value itself does not change.
    await value().fill('Ng');await option('Nguyễn Hảo').waitFor();await waitFilter('Ng');
    const repeat=await p.evaluate(()=>rowSuggest.reads.length);await press(option('Nguyễn Hảo'));await waitFilter('Nguyễn Hảo');assert.equal(await value().inputValue(),'Nguyễn Hảo');assert.equal(await p.evaluate(()=>rowSuggest.reads.length),repeat+(remote?1:0));
    // Arbitrary input is legal without a matching suggestion. Closing the
    // list does not revert the currently typed/committed live filter.
    await value().fill('Không có khách này');await waitFilter('Không có khách này');await closeChoice();assert.equal(await value().inputValue(),'Không có khách này');
    const vetoReads=await p.evaluate(()=>rowSuggest.reads.length);await p.evaluate(()=>rowSuggest.veto=true);await value().fill('Tr');await p.waitForFunction(()=>rowSuggest.filterEvents.at(-1)?.value==='Tr');assert.equal(await p.evaluate(()=>rowSuggest.reads.length),vetoReads);assert.equal(await p.evaluate(()=>rowSuggest.ds.query.filter.filters.at(-1).value),'Không có khách này');
    await closeChoice();await p.evaluate(()=>rowSuggest.veto=false);await press(p.getByRole('button',{name:'Xóa lựa chọn',exact:true}));await waitFilter(null);assert.equal(await value().inputValue(),'');assert.deepEqual(await p.evaluate(()=>rowSuggest.ds.query.filter),ctx);
    if(remote){
     // IME composition never sends partial syllables; one committed term
     // triggers one bounded lookup and one live query.
     const start=await p.evaluate(()=>({lookups:rowSuggest.lookups.length,reads:rowSuggest.reads.length}));
     await value().evaluate(input=>{input.focus();input.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true,data:'N'}));input.value='N';input.dispatchEvent(new InputEvent('input',{bubbles:true,data:'N',isComposing:true,inputType:'insertCompositionText'}))});
     await p.waitForTimeout(300);assert.deepEqual(await p.evaluate(()=>({lookups:rowSuggest.lookups.length,reads:rowSuggest.reads.length})),start);
     await value().evaluate(input=>{input.value='Ng';input.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:'Ng'}))});
     await option('Nguyễn Hảo').waitFor();await waitFilter('Ng');assert.deepEqual(await p.evaluate(()=>({lookups:rowSuggest.lookups.length,reads:rowSuggest.reads.length})),{lookups:start.lookups+1,reads:start.reads+1});
     // A completed list can become stale before a selection when another
     // filter changes programmatically. The old choice must not apply.
     await p.evaluate(()=>rowSuggest.grid.setColumnFilter('status',{field:'status',operator:'eq',value:'Hoàn tất'}));await settled();
     const staleReads=await p.evaluate(()=>rowSuggest.reads.length);await press(option('Nguyễn Hảo'));await p.waitForFunction(()=>document.querySelector('input[aria-label="Lọc Khách"]').getAttribute('aria-expanded')==='false');
     await p.waitForTimeout(300);assert.equal(await p.evaluate(()=>rowSuggest.reads.length),staleReads);assert.equal(await p.evaluate(()=>rowSuggest.ds.query.filter.filters.find(x=>x.field==='customer').value),'Ng');assert.equal(await value().inputValue(),'Ng');
     await value().fill('Ngu');await option('Nguyễn Hảo').waitFor();await waitFilter('Ngu');const newContext=await p.evaluate(()=>rowSuggest.lookups.at(-1).filter);assert.deepEqual(newContext,{logic:'and',filters:[{field:'id',operator:'lte',value:60},{field:'status',operator:'eq',value:'Hoàn tất'}]});await closeChoice()
    }
   }
   // Default remains menu-only; row suggestions do not silently enable for an
   // unconfigured server column, and explicit items retain precedence.
   for(const mode of ['default','menu']){
    await p.evaluate(mode=>rowSuggest.mount({mode}),mode);await settled();assert.equal(await value().getAttribute('role'),null)
   }
   await p.evaluate(()=>rowSuggest.mount({withProvider:false}));await settled();assert.equal(await value().getAttribute('role'),null);await value().fill('Ng');await waitFilter('Ng');assert.equal(await p.evaluate(()=>rowSuggest.lookups.length),0);
   await p.evaluate(()=>rowSuggest.mount({explicit:true,mode:'both'}));await settled();await value().fill('Man');await option('Manual').waitFor();assert.equal(await p.evaluate(()=>rowSuggest.lookups.length),0);
   // Mode row alone must not auto-enable menu suggestions; mode both does.
   for(const mode of ['row','both']){
    await p.evaluate(mode=>rowSuggest.mount({mode}),mode);await settled();
    await press(p.getByRole('button',{name:'Menu Khách',exact:true}));await press(p.getByText('Bộ lọc ›',{exact:true}));
    const input=p.locator('input[aria-label="Giá trị lọc"]');await input.waitFor();assert.equal(await input.getAttribute('role'),mode==='both'?'combobox':null);
   }
   // A replacement while an ignored-abort HTTP lookup is in flight must
   // never render the previous Grid's options or enqueue a delayed filter.
   await p.evaluate(()=>rowSuggest.mount({mode:'row'}));await settled();await value().fill('Tr');await p.waitForFunction(()=>rowSuggest.lookups.some(q=>q.term==='Tr'));await p.evaluate(()=>{const old=rowSuggest;old.grid.destroy();old.ds.dispose();window.destroyedLookup=old});await p.waitForFunction(()=>destroyedLookup.aborts.includes('Tr'));await p.waitForFunction(()=>destroyedLookup.finished.includes('Tr'));assert.equal(await option('Trần Mai').count(),0);
   assert(await p.evaluate(async()=>{const {Grid}=await import('/dist/index.js');return [{mode:'none'},{mode:null},{mode:true},{mode:'other'},{take:51}].every(v=>{try{new Grid(document.createElement('div'),{dataSource:[],columns:[{field:'x'}],filterable:{distinctSuggestions:v}});return false}catch{return true}})}));
   assert.deepEqual(errors,[]);await p.close()
  }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
});
