import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';
import executable from '@sparticuz/chromium';
import {normalizeTheme,themeContrast} from '../src/theme-tokens.js';
import {getTheme,resetTheme,setTheme} from '../src/theme.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const light='rgb(255, 255, 255)',dark='rgb(24, 36, 52)',darkText='rgb(237, 243, 250)';
const fixture='<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/dist/xom-ui.css"><body style="background:#f0ece7;color:#353025"><main id="host"><input id="date"><input id="dt"><select id="dd"></select><select id="ms"></select><div id="grid"></div></main><script src="/dist/jquery.min.js"></script><script src="/dist/xom-ui.min.js"></script>';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const palettes=()=>[normalizeTheme('light').palettes.light,normalizeTheme('dark').palettes.dark,
  normalizeTheme({mode:'system',tokens:{accent:'#fff'}}).palettes.light,
  normalizeTheme({mode:'dark',tokens:{accent:'#1800c0',surface:'#101923',surfaceAlt:'#222c38'}}).palettes.dark];
test('theme palette validation, explicit WCAG contrast pairs and SSR safety',()=>{
 assert.equal(getTheme(),null);assert.equal(resetTheme(),null);assert.throws(()=>setTheme('dark'),/browser document/);
 for(const p of palettes()){
  assert(themeContrast(p.accent,p.onAccent)>=4.5);
  assert(themeContrast(p.accentHover,p.onAccent)>=4.5);
  assert(themeContrast(p.accentActive,p.onAccent)>=4.5);
  for(const bg of [p.surface,p.surfaceAlt,p.hover,p.selected,p.selectedHover,p.warningSurface,p.dangerSurface]) {
    assert(themeContrast(p.text,bg)>=4.5);assert(themeContrast(p.muted,bg)>=4.5);
  }
  for(const bg of [p.surface,p.surfaceAlt,p.selected,p.selectedHover])assert(themeContrast(p.accentText,bg)>=4.5);
  for(const bg of [p.surface,p.surfaceAlt])assert(themeContrast(p.controlBorder,bg)>=3);
 }
 for(const cfg of ['neon',{tokens:{accent:'url(https://invalid)'}},{tokens:{fontFamily:'Arial; color:red'}},{tokens:{text:'#fff'}},{mode:'system',tokens:{surface:'#000'}},{tokens:{radius:500}},{tokens:{density:['compact']}},{tokens:{density:'condensed'}},{tokens:{fontSize:11}},{tokens:{unexpected:true}}])assert.throws(()=>normalizeTheme(cfg));
 assert.equal(normalizeTheme({mode:'dark',tokens:{accent:'#FFF',density:'compact',radius:0}}).palettes.dark.accent,'#ffffff');
});

test('classic theme demo and API: live Light/Dark/System, all portal states, theme customization, responsive layout', {timeout:150000},async t=>{
 const baseDir=resolve(root);
 let browser,server;
 try{
  server=createServer(async(req,res)=>{
   const url=new URL(req.url,'http://127.0.0.1');
   if(url.pathname==='/fixture'){res.setHeader('content-type','text/html; charset=utf-8');res.end(fixture);return}
   if(!/^\/(dist|demo)\/[a-zA-Z0-9._/-]+$/.test(url.pathname)){res.writeHead(404).end();return}
   const path=resolve(root,url.pathname.slice(1));
   if(!path.startsWith(baseDir+'/')){res.writeHead(403).end();return}
   const type=extname(path)==='.css'?'text/css':extname(path)==='.js'?'text/javascript':extname(path)==='.html'?'text/html':'application/octet-stream';
   try{res.setHeader('Content-Type',type+'; charset=utf-8');res.end(await readFile(path))}catch{res.writeHead(404).end()}
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const url='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||await executable.executablePath(),args:process.env.CHROMIUM_PATH?['--no-sandbox','--disable-dev-shm-usage']:executable.args,headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:1000},colorScheme:'light',timezoneId:'Asia/Ho_Chi_Minh'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const css=(selector,key)=>page.locator(selector).first().evaluate((n,k)=>getComputedStyle(n)[k],key);
  const waitColor=async(selector,value)=>page.waitForFunction(({selector,value})=>getComputedStyle(document.querySelector(selector)).backgroundColor===value,{selector,value});
  await page.goto(url+'/demo/theme.html');
  await page.waitForFunction(()=>window.xomThemeDemo && xomThemeDemo.grid.dataSource.total()===48);
  await t.test('Demo theme toggle keeps original Grid/DataSource and Core selection',async()=>{
   assert.equal(await css('#theme-orders','backgroundColor'),light);
   await page.evaluate(()=>window.beforeTheme={grid:xomThemeDemo.grid,date:$('#theme-date').data('kendoDatePicker'),dateValue:$('#theme-date').val(),multi:$('#theme-status-select').data('kendoMultiSelect').value()});
   await page.locator('[data-mode=dark]').click();await waitColor('#theme-orders',dark);
   assert.equal(await css('#theme-orders','color'),darkText);
   await page.waitForTimeout(250); 
   const widgets=await page.evaluate(()=>['kendoDatePicker','kendoDateTimePicker','kendoDropDownList','kendoMultiSelect'].map((w,i)=>{
    const node=document.querySelector('#'+['theme-date','theme-datetime','theme-branch','theme-status-select'][i]);const wrap=$(node).data(w).wrapper[0],s=getComputedStyle(wrap);return [s.backgroundColor,s.color,s.colorScheme]
   }));
   assert.deepEqual(widgets,[[dark,darkText,'dark'],[dark,darkText,'dark'],['rgb(34, 50, 71)',darkText,'dark'],[dark,darkText,'dark']]);
   assert(await page.evaluate(()=>beforeTheme.grid===xomThemeDemo.grid&&beforeTheme.date===$('#theme-date').data('kendoDatePicker')&&beforeTheme.dateValue===$('#theme-date').val()&&JSON.stringify(beforeTheme.multi)===JSON.stringify($('#theme-status-select').data('kendoMultiSelect').value())));
   const b=await page.locator('.xom-grid-primary').first().evaluate(n=>[getComputedStyle(n).backgroundColor,getComputedStyle(n).color]);
   assert.deepEqual(b,['rgb(101, 215, 195)','rgb(0, 0, 0)']);
  });
  await t.test('All four Core popup varieties, grid menu/editor and validation states follow theme',async()=>{
   const cases=[['theme-date','kendoDatePicker',null],['theme-datetime','kendoDateTimePicker','date'],['theme-datetime','kendoDateTimePicker','time'],['theme-branch','kendoDropDownList',null],['theme-status-select','kendoMultiSelect',null]];
   for(const [id,name,view] of cases){
    const colors=await page.evaluate(([id,name,view])=>{const w=$('#'+id).data(name);w.open(view??undefined);
     const visible=[...document.querySelectorAll('.k-popup')].filter(n=>n.getBoundingClientRect().width>0&&n.getBoundingClientRect().height>0&&getComputedStyle(n).visibility!=='hidden');
     return visible.map(n=>[getComputedStyle(n).backgroundColor,getComputedStyle(n).color,!!n.closest('body')]);
    },[id,name,view]);
    assert.ok(colors.length>=1,name+' '+view);assert.ok(colors.every(([bg,fg,body])=>bg===dark&&fg===darkText&&body),JSON.stringify(colors));
    if(name==='kendoDatePicker'){
      const selected=await page.locator('.k-calendar-td.k-selected .k-link').first().evaluate(n=>[getComputedStyle(n).backgroundColor,getComputedStyle(n).color]);
      assert.deepEqual(selected,['rgb(101, 215, 195)','rgb(0, 0, 0)']);
    }
    await page.evaluate(([id,name,view])=>$('#'+id).data(name).close(view??undefined),[id,name,view]);
   }
   await page.locator('.xom-grid-menu-button').first().click();assert.equal(await css('.xom-grid-popover','backgroundColor'),dark);assert.equal(await css('.xom-grid-popover','color'),darkText);
   await page.keyboard.press('Escape');
   await page.evaluate(()=>xomThemeDemo.grid.editRow(xomThemeDemo.grid.items().first()));
   assert.equal(await css('.xom-grid-editor-dialog','backgroundColor'),dark);assert.equal(await css('.xom-grid-editing-row td','backgroundColor'),'rgb(57, 60, 61)');
   await page.locator('.xom-grid-editor-dialog input[name=name]').fill('');
   await page.locator('.xom-grid-editor-dialog button[data-action=editSave]').click();
   assert.equal(await page.locator('.xom-grid-editor-dialog input[name=name]').getAttribute('aria-invalid'),'true');
   assert.equal(await css('.xom-grid-editor-dialog input[name=name]','borderTopColor'),'rgb(255, 158, 175)');
   await page.locator('.xom-grid-editor-dialog button[data-action=editCancel]').click();
   await page.locator('.state-demo summary').click();
   assert.equal(await css('.state-demo .k-invalid','borderTopColor'),'rgb(255, 158, 175)');
   assert.equal(await page.locator('#theme-disabled').isDisabled(),true);
   await page.locator('.state-demo summary').click();
  });
  await t.test('Additional licensed text pickers share the theme when bundled',async sub=>{
   // The 0.2.0 baseline has four Core widgets; the combined release also adds
   // AutoComplete/ComboBox. Test actual portals once that integration is present.
   const availability=await page.evaluate(()=>[!!$.fn.kendoAutoComplete,!!$.fn.kendoComboBox]);
   if(!availability.some(Boolean)){sub.skip('AutoComplete and ComboBox are not present in this pre-integration build');return}
   assert.deepEqual(availability,[true,true]);
   for(const [widget,id] of [['kendoAutoComplete','ac-theme-test'],['kendoComboBox','combo-theme-test']]){
    const visible=await page.evaluate(([widget,id])=>{
      const node=document.createElement('input');node.id=id;document.body.append(node);
      $(node)[widget]({dataSource:['Alpha','Beta','Gamma'],filter:'contains',animation:false});
      const control=$(node).data(widget);control.search('a');
      if(widget==='kendoComboBox')control.open();
      return [getComputedStyle(control.wrapper[0]).color,getComputedStyle(control.wrapper[0]).backgroundColor];
    },[widget,id]);
    assert.equal(visible[0],darkText);
    assert.ok([dark,'rgb(34, 50, 71)'].includes(visible[1]));
    await page.waitForFunction(()=>[...document.querySelectorAll('.k-popup')].some(n=>n.clientWidth&&n.clientHeight&&getComputedStyle(n).backgroundColor==='rgb(24, 36, 52)'));
    await page.evaluate(([widget,id])=>{const node=document.getElementById(id),control=$(node).data(widget);control.close();const wrapper=control.wrapper[0];control.destroy();wrapper.remove();node.remove()},[widget,id]);
   }
  });
  await t.test('Customized contrast, font, radius and density preserve virtual slots',async()=>{
   await page.evaluate(()=>XomUI.setTheme({mode:'dark',tokens:{accent:'#f8df80',fontFamily:'Georgia, serif',fontSize:16,radius:18,density:'spacious'}}));
   await page.waitForTimeout(250);
   assert.equal(await css('#theme-orders','borderTopLeftRadius'),'18px');
   assert.equal(await css('#theme-orders','fontSize'),'16px');
   assert.match(await css('#theme-orders','fontFamily'),/Georgia/);assert.match(await css('.k-datepicker','fontFamily'),/Georgia/);
   assert.equal(await css('.xom-grid-primary','backgroundColor'),'rgb(248, 223, 128)');
   assert.equal(await css('.xom-grid-primary','color'),'rgb(0, 0, 0)');
   assert.equal(await css('.k-datepicker','minHeight'),'38px');
   const heights=await page.evaluate(()=>{
     const host=document.createElement('div');document.body.append(host);
     $(host).xomGrid({dataSource:Array.from({length:500},(_,i)=>({id:i,name:'Row '+i})),columns:['id','name'],height:350,scrollable:{virtual:{enabled:true,rowHeight:36}}});
     const g=$(host).data('xomGrid');
     const measure=()=>g.items().first()[0].getBoundingClientRect().height;
     const spacious=measure();XomUI.setTheme({mode:'dark',tokens:{density:'compact'}});const compact=measure();
     const dataCount=g.dataSource.total();g.destroy();host.remove();
     return [spacious,compact,dataCount];
   });
   assert.deepEqual(heights,[36,36,500]);
   // An actual selection and editing lifecycle still works after restyling.
   await page.evaluate(()=>xomThemeDemo.grid.select(xomThemeDemo.grid.items().first()));
   assert.equal(await page.locator('.xom-grid-selected-row').count(),1);
  });
  await t.test('System mode changes in place, including an already-open popup',async()=>{
   await page.evaluate(()=>{XomUI.setTheme({mode:'system',light:{accent:'#245bb7'},dark:{accent:'#f8df80'}});$('#theme-date').data('kendoDatePicker').open();});
   await waitColor('#theme-orders',light);
   assert.equal(await page.evaluate(()=>XomUI.getTheme().resolvedMode),'light');
   await page.emulateMedia({colorScheme:'dark'});await waitColor('#theme-orders',dark);
   assert.equal(await page.evaluate(()=>XomUI.getTheme().resolvedMode),'dark');
   assert.equal(await page.locator('.k-popup:visible').first().evaluate(n=>getComputedStyle(n).backgroundColor),dark);
   await page.evaluate(()=>$('#theme-date').data('kendoDatePicker').close());
  });
  await t.test('Global opt-in is explicit, reset restores app declarations, invalid configs are atomic',async()=>{
   await page.goto(url+'/fixture');await page.waitForFunction(()=>window.XomUI);
   const state=await page.evaluate(()=>{
    const root=document.documentElement;
    const before=[XomUI.getTheme(),root.hasAttribute('data-xom-ui-theme'),root.getAttribute('style'),getComputedStyle(document.body).backgroundColor];
    root.setAttribute('data-xom-ui-theme','dark');root.style.setProperty('--xom-ui-config-dark-accent','#123456','important');
    XomUI.install(jQuery,{theme:{mode:'light',tokens:{accent:'#4444ff'}}});
    const applied=root.getAttribute('style');let failed=false;
    try{XomUI.setTheme({mode:'dark',tokens:{text:'#182434'}})}catch{failed=true}
    const unchanged=applied===root.getAttribute('style')&&XomUI.getTheme()?.mode==='light';
    const hostBg=getComputedStyle(document.body).backgroundColor;XomUI.resetTheme();
    return {before,failed,unchanged,hostBg,attr:root.getAttribute('data-xom-ui-theme'),color:root.style.getPropertyValue('--xom-ui-config-dark-accent'),priority:root.style.getPropertyPriority('--xom-ui-config-dark-accent'),other:root.style.getPropertyValue('--xom-ui-config-light-accent')};
   });
   assert.deepEqual(state.before,[null,false,null,'rgb(240, 236, 231)']);
   assert.equal(state.failed,true);assert.equal(state.unchanged,true);assert.equal(state.hostBg,'rgb(240, 236, 231)');
   assert.equal(state.attr,'dark');assert.equal(state.color,'#123456');assert.equal(state.priority,'important');assert.equal(state.other,'');
   await page.evaluate(()=>{document.documentElement.removeAttribute('data-xom-ui-theme');XomUI.setTheme('light');XomUI.resetTheme()});
   assert.equal(await page.evaluate(()=>XomUI.getTheme()),null);
  });
  await t.test('390px mobile demo: dark, live custom colors, accessible control size and no page overflow',async()=>{
   const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});const issues=[];
   mobile.on('pageerror',e=>issues.push(e.message));await mobile.goto(url+'/demo/theme.html');await mobile.waitForFunction(()=>window.xomThemeDemo);
   await mobile.locator('[data-mode=dark]').click();await mobile.waitForTimeout(300);
   await mobile.locator('[data-accent="#7c3aed"]').click();
   await mobile.waitForTimeout(300);
   const result=await mobile.evaluate(()=>({width:document.documentElement.scrollWidth,viewport:innerWidth,dateHeight:$('#theme-date').data('kendoDatePicker').wrapper[0].getBoundingClientRect().height,theme:XomUI.getTheme().tokens.accent,grid:getComputedStyle(document.querySelector('#theme-orders')).backgroundColor}));
   assert.equal(result.width,result.viewport);assert.ok(result.dateHeight>=44);assert.equal(result.theme,'#7c3aed');assert.equal(result.grid,dark);
   assert.deepEqual(issues,[]);await mobile.close();
  });
  assert.deepEqual(errors,[]);
 }finally{await browser?.close();if(server)await new Promise(r=>server.close(r))}
});
