import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright-core';
import chrome from '@sparticuz/chromium';
import {getThemePresets,normalizeTheme,themeContrast} from '../src/theme-tokens.js';
import {getThemePresets as publicPresets,getTheme,setTheme} from '../src/theme.js';
const ids=['xom','shadcn','heroui','material','antd','fluent','bootstrap','daisyui'];
const modeNames=['light','dark'];
const rgb=(hex)=>'rgb('+[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)).join(', ')+')';
const hex=(css)=>'#'+css.match(/\d+/g).slice(0,3).map(v=>Number(v).toString(16).padStart(2,'0')).join('');
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));

test('Eight independent profiles: valid light/dark defaults, custom overrides and SSR discovery',()=>{
 const discovered=publicPresets();
 assert.deepEqual(discovered.map(x=>x.id),ids);
 assert.equal(discovered,getThemePresets());assert(Object.isFrozen(discovered));assert(Object.isFrozen(discovered[0].light));
 assert.equal(getTheme(),null);assert.throws(()=>setTheme({preset:'material'}),/browser/);
 for(const preset of ids){
  const all=normalizeTheme({preset,mode:'system'});
  const custom=normalizeTheme({preset,mode:'system',tokens:{accent:'#f7c438',fontSize:16,radius:0,density:'compact'},dark:{accent:'#ccaaff'}});
  for(const mode of modeNames){
   const p=all.palettes[mode],c=custom.palettes[mode];
   assert.equal(c.radius,0);assert.equal(c.controlRadius,0);assert.equal(c.buttonRadius,0);assert.equal(c.fontSize,16);assert.equal(c.density,'compact');
   assert.equal(c.accent,mode==='dark'?'#ccaaff':'#f7c438');
   for(const x of [p,c]){
    for(const bg of [x.surface,x.surfaceAlt,x.headerSurface,x.panelSurface,x.stripeSurface,x.inputSurface,x.pickerSurface,x.chipSurface,x.hover,x.selected,x.selectedHover,x.dangerSurface,x.warningSurface]){
     assert(themeContrast(x.text,bg)>=4.5,preset+' '+mode+' foreground '+bg);assert(themeContrast(x.muted,bg)>=4.5,preset+' '+mode+' muted '+bg)
    }
    for(const bg of [x.accent,x.accentHover,x.accentActive])assert(themeContrast(x.onAccent,bg)>=4.5,preset+' '+mode+' button');
    for(const bg of [x.surface,x.surfaceAlt])assert(themeContrast(x.controlBorder,bg)>=3,preset+' '+mode+' border');
   }
  }
 }
 assert.throws(()=>normalizeTheme({preset:'unknown'}),/Unknown theme preset/);
 assert.throws(()=>normalizeTheme({preset:'constructor'}),/Unknown theme preset/);
 assert.throws(()=>normalizeTheme({preset:'material',mode:'light',tokens:{text:'#fff'}}),/contrast/);
});

test('Classic browser: all presets in both modes, all six editors and live portals, state and size preserved', {timeout:180000},async t=>{
 const port=17917,base='http://127.0.0.1:'+port,out=process.env.XOM_THEME_SCREENSHOTS;
 if(out)await mkdir(out,{recursive:true});
 const child=spawn(process.execPath,['demo/server.mjs'],{env:{...process.env,PORT:String(port)},stdio:'ignore'});
 let browser;
 try{
  let ready=false;
  for(let i=0;i<80;i++){try{if((await fetch(base+'/demo/theme.html')).ok){ready=true;break}}catch{}await pause(100)}
  assert(ready,'demo server started');
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||await chrome.executablePath(),args:process.env.CHROMIUM_PATH?['--no-sandbox','--disable-dev-shm-usage']:chrome.args,headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:1080},colorScheme:'light',reducedMotion:'reduce',timezoneId:'Asia/Ho_Chi_Minh'});
  let errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'/demo/theme.html');await page.waitForFunction(()=>window.xomThemeDemo);
  assert.deepEqual(await page.evaluate(()=>XomUI.getThemePresets().map(p=>p.id)),ids);
  const controls=[['theme-date','kendoDatePicker','date'],['theme-datetime','kendoDateTimePicker','date'],['theme-datetime','kendoDateTimePicker','time'],['theme-branch','kendoDropDownList'],['theme-status-select','kendoMultiSelect'],['theme-auto','kendoAutoComplete'],['theme-combo','kendoComboBox']];
  const signature=new Map();
  await page.evaluate(()=>{window.startGrid=xomThemeDemo.grid;window.startWidgets=['kendoDatePicker','kendoDateTimePicker','kendoDropDownList','kendoMultiSelect','kendoAutoComplete','kendoComboBox'].map((w,i)=>$('#'+['theme-date','theme-datetime','theme-branch','theme-status-select','theme-auto','theme-combo'][i]).data(w));});
  for(const preset of ids)await t.test(preset+' light/dark: surfaces, shape, field popup and contrast',async()=>{
   await page.locator('[data-preset="'+preset+'"]').click();
   for(const mode of modeNames){
    await page.locator('[data-mode="'+mode+'"]').click();
    const expected=normalizeTheme({preset,mode}).palettes[mode];
    await page.waitForFunction(({color,preset,mode})=>getComputedStyle(document.querySelector('#theme-orders')).backgroundColor===color&&XomUI.getTheme()?.preset===preset&&XomUI.getTheme()?.resolvedMode===mode,{color:rgb(expected.surface),preset,mode});
    await page.waitForTimeout(190);
    const visible=await page.evaluate(()=>{const css=n=>getComputedStyle(n),grid=document.getElementById('theme-orders'),row=grid.querySelector('.xom-grid-data-row'),head=grid.querySelector('thead th'),button=grid.querySelector('.xom-grid-primary'),widgets=window.startWidgets;return {
      same:window.startGrid===xomThemeDemo.grid,
      preserved:widgets.every((w,i)=>w===$('#'+['theme-date','theme-datetime','theme-branch','theme-status-select','theme-auto','theme-combo'][i]).data(['kendoDatePicker','kendoDateTimePicker','kendoDropDownList','kendoMultiSelect','kendoAutoComplete','kendoComboBox'][i])),
      count:xomThemeDemo.grid.dataSource.total(),page:xomThemeDemo.grid.dataSource.page(),root:css(grid).backgroundColor,text:css(grid).color,
      primary:[css(button).backgroundColor,css(button).color],
      borderRadius:css(grid).borderTopLeftRadius,buttonRadius:css(button).borderTopLeftRadius,
      shape:[css(grid).borderTopLeftRadius,css(head).borderRightWidth,css(button).borderTopLeftRadius,css(button).fontWeight,css(row).height,css(grid).boxShadow,css(widgets[0].wrapper[0]).minHeight],
      fields:widgets.map(w=>{const c=css(w.wrapper[0]);return [c.backgroundColor,c.color,c.borderTopLeftRadius]})
    }});
    assert.equal(visible.same,true);assert.equal(visible.preserved,true);assert.equal(visible.count,48);assert.equal(visible.page,1);
    assert.equal(visible.root,rgb(expected.surface));assert.equal(visible.text,rgb(expected.text));assert.deepEqual(visible.primary,[rgb(expected.accent),rgb(expected.onAccent)]);
    assert.equal(visible.borderRadius,expected.radius+'px');assert.equal(visible.buttonRadius,expected.buttonRadius+'px');
    for(const [bg,fg] of visible.fields){assert.match(bg,/^rgb\(/);assert(themeContrast(hex(bg),hex(fg))>=4.5,preset+' '+mode+' widget '+bg+' / '+fg)}
    if(mode==='light')signature.set(preset,JSON.stringify(visible.shape));
    for(const [id,widget,view] of controls){
      await page.evaluate(([id,widget,view])=>{
       const w=$('#'+id).data(widget);
       if(widget==='kendoAutoComplete'){w.search('Nguyễn');}
       else w.open(view==='time'?'time':view==='date'&&widget==='kendoDateTimePicker'?'date':undefined);
      },[id,widget,view]);
      await page.waitForFunction(()=>[...document.querySelectorAll('.k-popup')].some(n=>n.clientWidth>0&&n.clientHeight>0&&getComputedStyle(n).visibility!=='hidden'),null,{timeout:3500});
      const pop=await page.evaluate(()=>[...document.querySelectorAll('.k-popup')].filter(n=>n.clientWidth>0&&n.clientHeight>0&&getComputedStyle(n).visibility!=='hidden').map(n=>[getComputedStyle(n).backgroundColor,getComputedStyle(n).color]));
      assert.ok(pop.length);assert.ok(pop.every(([bg,fg])=>bg===rgb(expected.surface)&&fg===rgb(expected.text)),preset+' '+mode+' '+widget+' '+JSON.stringify(pop));
      await page.evaluate(([id,widget,view])=>{const w=$('#'+id).data(widget);w.close(view==='time'?'time':view==='date'&&widget==='kendoDateTimePicker'?'date':undefined);if(widget==='kendoAutoComplete')w.value('')},[id,widget,view]);
      await page.waitForFunction(()=>![...document.querySelectorAll('.k-popup')].some(n=>n.clientWidth>0&&n.clientHeight>0&&getComputedStyle(n).visibility!=='hidden'),null,{timeout:3500});
    }
    if(out)await page.screenshot({path:join(out,preset+'-'+mode+'.png'),fullPage:true});
   }
  });
  await t.test('Profiles have distinct non-color geometry and leave virtual row slots intact',async()=>{
   assert.equal(new Set(signature.values()).size,ids.length,JSON.stringify([...signature]));
   const sizes=await page.evaluate(ids=>{
     const host=document.createElement('div');document.body.append(host);
     $(host).xomGrid({dataSource:Array.from({length:500},(_,i)=>({id:i,name:'Row '+i})),columns:['id','name'],height:350,scrollable:{virtual:{enabled:true,rowHeight:36}}});
     const g=$(host).data('xomGrid'),heights=[];
     for(const preset of ids){XomUI.setTheme({preset,mode:'dark'});heights.push(g.items().first()[0].getBoundingClientRect().height)}
     g.destroy();host.remove();return heights;
   },ids);
   assert.deepEqual(sizes,ids.map(()=>36));
  });
  await t.test('Preset switch preserves a currently-open calendar, custom radius/accent and System media',async()=>{
   await page.evaluate(()=>{XomUI.setTheme({preset:'material',mode:'system',tokens:{accent:'#4baeb0',radius:12,density:'compact'},dark:{accent:'#e3baff'}});$('#theme-date').data('kendoDatePicker').open()});
   await page.waitForFunction(()=>XomUI.getTheme().resolvedMode==='light'&&document.querySelector('.k-calendar-container.k-popup')?.clientHeight>0);
   await page.emulateMedia({colorScheme:'dark'});
   await page.waitForFunction(()=>XomUI.getTheme().resolvedMode==='dark'&&getComputedStyle(document.querySelector('.k-calendar-container.k-popup')).backgroundColor==='rgb(37, 31, 44)');
   assert.equal(await page.evaluate(()=>XomUI.getTheme().tokens.accent),'#e3baff');
   await page.evaluate(()=>XomUI.setTheme({preset:'shadcn',mode:'dark',tokens:{radius:0,density:'spacious',accent:'#e8d63b'}}));
   await page.waitForFunction(()=>getComputedStyle(document.querySelector('.k-calendar-container.k-popup')).backgroundColor==='rgb(25, 25, 28)');
   const state=await page.evaluate(()=>({radius:getComputedStyle(document.getElementById('theme-orders')).borderTopLeftRadius,token:XomUI.getTheme().tokens.accent,selected:$('#theme-date').val()}));
   assert.deepEqual(state,{radius:'0px',token:'#e8d63b',selected:'14/12/2026'});
   await page.evaluate(()=>$('#theme-date').data('kendoDatePicker').close());
  });
  await t.test('Declarative CSS-only style and API reset preserve both prior attributes',async()=>{
    await page.evaluate(()=>XomUI.resetTheme());
    const result=await page.evaluate(()=>{
      const el=document.documentElement;
      el.setAttribute('data-xom-ui-theme','light');el.setAttribute('data-xom-ui-preset','antd');
      const before=XomUI.getTheme(),bg=getComputedStyle(document.getElementById('theme-orders')).backgroundColor;
      XomUI.setTheme({preset:'fluent',mode:'dark',tokens:{radius:9}});
      let invalid=false;try{XomUI.setTheme({preset:'bad-preset'})}catch{invalid=true}
      const retained=XomUI.getTheme().preset;
      const reset=XomUI.resetTheme();
      return {before:before.preset,bg,invalid,retained,after:reset.preset,mode:reset.mode,attr:el.getAttribute('data-xom-ui-preset'),rootStyle:el.style.getPropertyValue('--xom-ui-config-light-accent')};
    });
    assert.deepEqual(result,{before:'antd',bg:'rgb(255, 255, 255)',invalid:true,retained:'fluent',after:'antd',mode:'light',attr:'antd',rootStyle:''});
  });
  const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'});
  await t.test('390px touch: preset gallery, six editors and no page overflow',async()=>{
    await mobile.goto(base+'/demo/theme.html');await mobile.waitForFunction(()=>window.xomThemeDemo);
    await mobile.locator('[data-preset="heroui"]').click();await mobile.locator('[data-mode=dark]').click();await mobile.waitForTimeout(300);
    const observed=await mobile.evaluate(()=>({width:document.documentElement.scrollWidth,viewport:innerWidth,preset:XomUI.getTheme().preset,dateHeight:$('#theme-datetime').data('kendoDateTimePicker').wrapper[0].getBoundingClientRect().height,all:[...document.querySelectorAll('.preset-button')].length}));
    assert.equal(observed.width,observed.viewport);assert.equal(observed.preset,'heroui');assert(observed.dateHeight>=44);assert.equal(observed.all,8);
    if(out){await mobile.locator('#widgets-heading').evaluate(n=>n.scrollIntoView({block:'start'}));await mobile.screenshot({path:join(out,'heroui-mobile-dark.png')})}
  });
  assert.deepEqual(errors,[]);
 }finally{await browser?.close();child.kill()}
});
