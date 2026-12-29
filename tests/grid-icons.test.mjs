import test from 'node:test';
import assert from 'node:assert/strict';
const selectFilter=(loc,value)=>loc.evaluate((node,v)=>{const widget=window.jQuery(node).data('kendoDropDownList');if(widget){widget.value(v);widget.trigger('change')}else{node.value=v;node.dispatchEvent(new Event('change',{bubbles:true}))}},value);
const filterSection=async page=>{const b=page.locator('[data-menu-section=filter]');if(await b.count())await b.click()};

import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import executable from '@sparticuz/chromium';
import {iconNames,hasIcon,createIcon,buildCoreIconsCSS} from '../src/icons.js';

const root=fileURLToPath(new URL('../',import.meta.url));
test('52 closed original SVG names, SSR-safe discovery and fixed generated CSS',()=>{
  assert.equal(iconNames.length,52);
  assert.equal(new Set(iconNames).size,52);
  assert(Object.isFrozen(iconNames));
  for(const name of iconNames)assert(hasIcon(name));
  assert(!hasIcon('__proto__'));assert(!hasIcon('https://example.com/icon.svg'));
  assert.throws(()=>createIcon('search'),/browser document/);
  assert.throws(()=>createIcon('not-allowed'),/Unknown/);
  const css=buildCoreIconsCSS();
  assert.match(css,/data-xom-core-icons/);assert.match(css,/forced-colors/);assert(!css.includes('https://'));
});

test('Actual Grid and six official Core controls: SVG, pointer, keyboard, theme, mobile and lifecycle',{timeout:120000},async t=>{
  const external=await build({absWorkingDir:root,entryPoints:['src/core-widgets.js'],bundle:true,format:'iife',platform:'browser',target:'es2020',write:false,define:{'$':'window.jQuery'},logLevel:'warning'});
  const fixture=(isExternal=false)=>`<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/dist/xom-ui.css"><body><input id="date"><div id="grid"></div><script src="/dist/jquery.min.js"></script>${isExternal?'<script src="/external.js"></script>':''}<script src="/dist/xom-ui.min.js"></script>`;
  const server=createServer(async(req,res)=>{
    const url=new URL(req.url,'http://localhost');
    if(url.pathname==='/external'){res.setHeader('Content-Type','text/html');res.end(fixture(true));return}
    if(url.pathname==='/fixture'){res.setHeader('Content-Type','text/html');res.end(fixture());return}
    if(url.pathname==='/external.js'){res.setHeader('Content-Type','text/javascript');res.end(external.outputFiles[0].contents);return}
    if(!/^\/(dist|demo)\/[a-zA-Z0-9._/-]+$/.test(url.pathname)){res.writeHead(404).end();return}
    try{const file=resolve(root,url.pathname.slice(1));if(!file.startsWith(resolve(root)+'/'))throw Error('outside');res.setHeader('Content-Type',{'.js':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8'}[extname(file)]||'application/octet-stream');res.end(await readFile(file))}catch{res.writeHead(404).end()}
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base='http://127.0.0.1:'+server.address().port;
  let browser;
  try{
    browser=await chromium.launch({executablePath:await executable.executablePath(),args:[...executable.args,'--no-sandbox'],headless:true});
    const page=await browser.newPage({viewport:{width:1280,height:960}});page.setDefaultTimeout(5000);
    const errors=[],foreign=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith('data:'))foreign.push(r.url())});
    const wait=async()=>page.waitForTimeout(100);
    const create=async()=>{
      await page.goto(base+'/fixture');
      await page.evaluate(()=>{
        const data=Array.from({length:12},(_,i)=>({id:i+1,name:'Item '+String(i+1).padStart(2,'0'),group:i%2?'North':'South',value:(i+1)*10}));
        window.customClicks=0;
        window.g=XomUI.createGrid('#grid',{
          dataSource:{data,pageSize:5,schema:{model:{id:'id',fields:{id:{type:'number',editable:false},name:{type:'string'},group:{type:'string'},value:{type:'number'}}}}},
          toolbar:['create','excel','pdf','csv','search',{name:'custom',text:'Preferences',icon:'settings',iconOnly:true,click(){customClicks++}},{name:'noicon',text:'Plain',icon:false}],
          columns:[{selectable:true,width:45},{field:'id',width:90},{field:'name',width:150},{field:'group',width:150},{field:'value',width:110},{command:['edit',{name:'destroy',iconOnly:true}],width:160}],
          sortable:true,filterable:{mode:'menu,row',autocomplete:false},groupable:true,columnMenu:true,
          detailTemplate:'Details #: name #',pageable:{refresh:true},selectable:'multiple,row',editable:'inline',reorderable:true,resizable:{columns:true,rows:true}
        });
      });
    };
    const iconName=async sel=>page.locator(sel).locator('svg').first().getAttribute('data-xom-icon');
    await t.test('factory returns closed geometry, unique labels, non-executable text',async()=>{
      await create();
      assert.equal(await page.evaluate(()=>{
        const h=XomUI,n=h.iconNames;
        const s=n.map(name=>h.createIcon(name));return s.length===52&&new Set(s.map(e=>e.outerHTML)).size===52&&s.every(e=>e.namespaceURI==='http://www.w3.org/2000/svg'&&e.getAttribute('viewBox')==='0 0 24 24'&&e.getAttribute('aria-hidden')==='true'&&e.getAttribute('stroke')==='currentColor'&&e.getAttribute('width')==='24'&&!e.querySelector('use,image,script,foreignObject'));
      }),true);
      assert.deepEqual(await page.evaluate(()=>{
        const label='"><script>bad()</script>';
        const i=XomUI.createIcon('search',{size:32,label,className:'valid x"><script>evil()'});
        let throws=0;for(const x of ['__proto__','unknown'])try{XomUI.createIcon(x)}catch{throws++}
        try{XomUI.createIcon('check',{size:NaN})}catch{throws++}
        return [i.getAttribute('aria-label'),i.getAttribute('role'),i.querySelectorAll('script').length,i.classList.contains('valid'),throws];
      }),['"><script>bad()</script>','img',0,true,3]);
    });
    await t.test('accessible labels, sort, menu, create/edit, selection and paging remain live',async()=>{
      assert.equal(await iconName('[data-action="toolbar:create"]'),'plus');
      assert.equal(await iconName('[data-action="toolbar:excel"]'),'file-excel');
      assert.equal(await iconName('[data-action="toolbar:pdf"]'),'file-pdf');
      assert.equal(await iconName('[data-action="toolbar:csv"]'),'file-csv');
      assert.equal(await page.locator('[data-action="toolbar:noicon"] svg').count(),0);
      await page.getByRole('button',{name:'Preferences'}).press('Enter');
      assert.equal(await page.evaluate(()=>customClicks),1);
      const sort=page.locator('[data-action=sort]').filter({hasText:'name'});await sort.press('Enter');
      assert.equal(await iconName('[data-action=sort]:has-text("name")'),'arrow-up');
      assert.equal(await page.evaluate(()=>g.dataSource.sort()[0].dir),'asc');
      await page.locator('tbody [data-action=checkRow]').first().check();
      assert.equal(await page.locator('[data-action=selectAll]').evaluate(x=>x.indeterminate),true);
      assert.deepEqual(await page.evaluate(()=>g.selectedKeyNames()),[1]);
      // SVG artwork is non-interactive. Disabled page buttons retain semantics.
      assert(await page.getByRole('button',{name:'First page',exact:true}).isDisabled());
      assert.equal(await page.getByRole('button',{name:'Next page',exact:true}).locator('svg').evaluate(x=>getComputedStyle(x).pointerEvents),'none');
      await page.getByRole('button',{name:'Next page',exact:true}).click();assert.equal(await page.evaluate(()=>g.dataSource.page()),2);
      await page.getByRole('button',{name:'First page',exact:true}).press('Enter');assert.equal(await page.evaluate(()=>g.dataSource.page()),1);
      await page.locator('[data-action=toggleDetail]').first().click();
      assert.equal(await iconName('[data-action=toggleDetail]'),'chevron-down');
      assert.equal(await page.locator('.xom-grid-detail-row').count(),1);
      await page.locator('[data-action=toggleDetail]').first().click();
      assert.equal(await iconName('[data-action=toggleDetail]'),'chevron-right');
      await page.locator('[data-action="command:edit"]').first().click();
      await page.locator('tbody input[name=name]').fill('Updated');
      assert.equal(await iconName('[data-action=editSave]'),'check');
      await page.locator('[data-action=editSave]').first().click();assert.equal(await page.evaluate(()=>g.dataSource.get(1).name),'Updated');
      await page.getByRole('button',{name:'Filter: group',exact:true}).click();await page.locator('[data-menu-section=sort]').click();
      assert.equal(await page.getByRole('button',{name:'Sort ascending',exact:true}).locator('svg').getAttribute('data-xom-icon'),'sort-asc');
      await page.locator('[data-menu-section=group]').click();await page.getByRole('button',{name:'Group by',exact:true}).click();
      const toggle=page.locator('[data-action=toggleGroup]').first();
      assert.equal(await toggle.locator('svg').getAttribute('data-xom-icon'),'chevron-down');
      await toggle.press('Enter');assert.equal(await toggle.locator('svg').getAttribute('data-xom-icon'),'chevron-right');
      await toggle.press('Enter');assert.equal(await toggle.locator('svg').getAttribute('data-xom-icon'),'chevron-down');
      await page.locator('[data-action=ungroup]').click();assert.equal(await page.locator('[data-action=toggleGroup]').count(),0);
      await page.getByRole('button',{name:'Filter: value',exact:true}).click();await filterSection(page);
      await selectFilter(page.locator('.xom-grid-popover select[aria-label="Filter operator"]'),'gt');
      await page.locator('.xom-grid-popover input[aria-label="Filter value"]').fill('30');
      await page.getByRole('button',{name:'Apply',exact:true}).click();assert.equal(await page.evaluate(()=>g.dataSource.total()),9);
      assert.equal(await iconName('[aria-label="Filter: value"]'),'filter');
      await page.getByRole('button',{name:'Clear value',exact:true}).click();assert.equal(await page.evaluate(()=>g.dataSource.total()),12);
    });
    await t.test('theme color inheritance, RTL direction, native checkbox fallback, no page overflow on touch-sized mobile',async()=>{
      await page.evaluate(()=>XomUI.setTheme({mode:'dark',tokens:{accent:'#b9cee9'}}));
      const colors=await page.locator('[data-action="toolbar:create"]').evaluate(b=>[getComputedStyle(b).color,getComputedStyle(b.querySelector('svg')).stroke]);
      assert.equal(colors[0],colors[1]);
      await page.evaluate(()=>document.documentElement.dir='rtl');
      assert.match(await page.locator('[data-xom-icon="first-page"]').evaluate(s=>getComputedStyle(s).transform),/matrix\(-1/);
      assert.equal(await page.locator('[data-xom-icon="plus"]').evaluate(s=>getComputedStyle(s).transform),'none');
      await page.evaluate(()=>document.documentElement.dir='ltr');
      await page.emulateMedia({forcedColors:'active'});
      assert.equal(await page.locator('[data-action=selectAll]').evaluate(e=>getComputedStyle(e).appearance),'auto');
      await page.emulateMedia({forcedColors:'none'});
      await page.evaluate(()=>document.documentElement.dataset.xomNativeCheckboxes='true');
      assert.equal(await page.locator('[data-action=selectAll]').evaluate(e=>getComputedStyle(e).appearance),'auto');
      await page.evaluate(()=>document.documentElement.removeAttribute('data-xom-native-checkboxes'));
      const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
      mobile.on('pageerror',e=>errors.push(e.message));
      await mobile.goto(base+'/demo/icons.html');await mobile.waitForFunction(()=>window.iconGrid);
      assert.deepEqual(await mobile.evaluate(()=>[innerWidth,document.documentElement.scrollWidth]),[390,390]);
      await mobile.getByRole('button',{name:'Tối',exact:true}).tap();
      assert.equal(await mobile.evaluate(()=>XomUI.getTheme().resolvedMode),'dark');
      await mobile.getByRole('button',{name:'Trang sau',exact:true}).tap();
      assert.equal(await mobile.evaluate(()=>iconGrid.dataSource.page()),2);
      await mobile.close();
    });
    await t.test('all six Core controls inherit masks, lazy popups render, clearing and re-init remain functional',async()=>{
      await page.goto(base+'/demo/icons.html');await page.waitForFunction(()=>window.iconGrid);
      assert.equal(await page.evaluate(()=>document.documentElement.dataset.xomCoreIcons),'true');
      const inspect=async selector=>page.locator(selector).first().evaluate(e=>({
        mask:getComputedStyle(e,'::after').maskImage,
        opacity:getComputedStyle(e.querySelector('svg')).opacity,
        pointer:getComputedStyle(e,'::after').pointerEvents,
        width:e.getBoundingClientRect().width
      }));
      const names=['.k-datepicker .k-svg-i-calendar','.k-datetimepicker .k-svg-i-clock','.k-dropdownlist .k-svg-i-chevron-down','.k-multiselect .k-svg-i-x-circle','.k-autocomplete .k-svg-i-x','.k-combobox .k-svg-i-chevron-down'];
      for(const selector of names){
        const x=await inspect(selector);assert.match(x.mask,/data:image\/svg\+xml/,selector);assert.equal(x.opacity,'0',selector);assert.equal(x.pointer,'none');assert(x.width>0,selector);
      }
      // Core intentionally dismisses an open popup on window/ancestor scroll.
      // Scroll the anchor first, await actual stable layout and native activation,
      // rather than clicking moving elements after a fixed 100ms sleep.
      const settledAnchor=locator=>locator.evaluate(node=>new Promise((resolve,reject)=>{
        let last=performance.now(),previous='',stable=0,frame=0,finished=false;
        const cleanup=()=>{window.removeEventListener('scroll',onScroll,true);cancelAnimationFrame(frame);clearTimeout(timeout)};
        const done=error=>{if(finished)return;finished=true;cleanup();error?reject(error):resolve()};
        const onScroll=()=>{last=performance.now();stable=0};
        window.addEventListener('scroll',onScroll,true);
        const timeout=setTimeout(()=>done(Error('Anchor scroll did not settle: '+JSON.stringify({rect:node.getBoundingClientRect().toJSON(),scrollX,scrollY,stable,elapsed:performance.now()-last}))),5000);
        node.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
        const poll=()=>{const r=node.getBoundingClientRect(),key=[scrollX,scrollY,r.x,r.y,r.width,r.height].map(v=>Math.round(v*2)).join('/');
          if(key!==previous){last=performance.now();stable=0;previous=key}else stable++;
          const visible=r.width>0&&r.height>0&&r.top>=-1&&r.bottom<=innerHeight+1&&r.left>=-1&&r.right<=innerWidth+1;
          if(visible&&stable>=4&&performance.now()-last>=100)done();else{if(!visible&&r.width>0&&r.height>0&&stable>=2){node.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});onScroll()}frame=requestAnimationFrame(poll)}};
        frame=requestAnimationFrame(poll)
      }));
      const dateButton=page.locator('.k-datepicker .k-input-button');await settledAnchor(dateButton);await dateButton.click();
      await page.waitForFunction(()=>{const pop=$('#icon-date').data('kendoDatePicker').dateView.popup;return pop.visible()&&pop.wrapper.hasClass('k-animation-container-shown')});
      assert.match((await inspect('.k-calendar .k-svg-i-chevron-left')).mask,/data:image\/svg\+xml/);
      const oldMonth=await page.evaluate(()=>$('#icon-date').data('kendoDatePicker').dateView.calendar.current().getTime());
      await page.locator('.k-calendar .k-svg-i-chevron-right').click();
      await page.waitForFunction(old=>$('#icon-date').data('kendoDatePicker').dateView.calendar.current().getTime()!==old,oldMonth);
      await page.evaluate(()=>$('#icon-date').data('kendoDatePicker').close());
      await page.waitForFunction(()=>!$('#icon-date').data('kendoDatePicker').dateView.popup.visible());
      const branch=page.locator('.k-dropdownlist .k-input-button');await settledAnchor(branch);await branch.click();
      await page.waitForFunction(()=>{const w=$('#icon-branch').data('kendoDropDownList');return w.popup.visible()&&w.popup.wrapper.hasClass('k-animation-container-shown')&&document.activeElement===w.filterInput[0]});
      assert.match((await inspect('.k-animation-container-shown .k-list-container .k-svg-i-search')).mask,/data:image\/svg\+xml/);
      const choice=page.locator('.k-animation-container-shown .k-list-container').getByRole('option',{name:'Hà Nội',exact:true});await choice.waitFor({state:'visible'});await choice.click();assert.equal(await page.evaluate(()=>$('#icon-branch').data('kendoDropDownList').value()),'Hà Nội');
      await page.locator('.k-multiselect .k-svg-i-x-circle').first().click();assert.deepEqual(await page.evaluate(()=>$('#icon-multi').data('kendoMultiSelect').value()),['VIP']);
      await page.evaluate(()=>{const w=$('#icon-date').data('kendoDatePicker');w.setOptions({format:'dd-MM-yyyy'});});
      assert.match((await inspect('.k-datepicker .k-svg-i-calendar')).mask,/data:image\/svg\+xml/);
      // Scope/opt-out: native icon DOM never removed and is immediately visible.
      await page.evaluate(()=>XomUI.applyCoreIcons(false));assert.equal((await inspect('.k-datepicker .k-svg-i-calendar')).opacity,'1');
      await page.evaluate(()=>XomUI.applyCoreIcons());assert.equal((await inspect('.k-datepicker .k-svg-i-calendar')).opacity,'0');
      await page.evaluate(()=>{kendo.destroy(document.getElementById('widget-example'));});
      await wait();assert.equal(await page.locator('.k-calendar-container:visible,.k-list-container:visible').count(),0);
    });
    await t.test('previously loaded external Core is not altered unless explicitly requested',async()=>{
      await page.goto(base+'/external');
      await page.evaluate(()=>$('#date').kendoDatePicker({value:new Date()}));
      const icon=page.locator('.k-datepicker .k-svg-i-calendar');
      assert.equal(await page.evaluate(()=>document.documentElement.hasAttribute('data-xom-core-icons')),false);
      assert.equal(await icon.locator('svg').evaluate(e=>getComputedStyle(e).opacity),'1');
      await page.evaluate(()=>XomUI.install(undefined,{coreIcons:true}));
      assert.equal(await icon.locator('svg').evaluate(e=>getComputedStyle(e).opacity),'0');
      await page.evaluate(()=>XomUI.install(undefined,{coreIcons:false}));
      assert.equal(await icon.locator('svg').evaluate(e=>getComputedStyle(e).opacity),'1');
    });
    assert.deepEqual(errors,[]);assert.deepEqual(foreign,[]);
  }finally{
    if(browser)await browser.close();await new Promise(r=>server.close(r));
  }
});
