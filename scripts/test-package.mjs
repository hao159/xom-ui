/** Test the installable tarball from a clean npm consumer, not source aliases. */
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import chrome from '@sparticuz/chromium';
import {mkdtemp,writeFile,readFile,rm,mkdir} from 'node:fs/promises';
import {join,resolve,extname} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createServer} from 'node:http';
import assert from 'node:assert/strict';

const exec=promisify(execFile);
const root=fileURLToPath(new URL('../',import.meta.url));
const tmp=await mkdtemp(join(tmpdir(),'xom-ui-consumer-'));
const env={...process.env,npm_config_cache:process.env.npm_config_cache||join(tmpdir(),'xom-ui-npm-cache')};
const npm=process.env.npm_execpath?process.execPath:(process.platform==='win32'?'npm.cmd':'npm');
const npmPrefix=process.env.npm_execpath?[process.env.npm_execpath]:[];
let server,browser;
try {
  const consumer=join(tmp,'app');
  await mkdir(consumer);
  let tar=process.argv[2] && resolve(process.argv[2]);
  if(!tar){
    const {stdout}=await exec(npm,[...npmPrefix,'pack','--ignore-scripts','--pack-destination',tmp,'--json'],{cwd:root,env});
    tar=join(tmp,JSON.parse(stdout)[0].filename);
  }
  await writeFile(join(consumer,'package.json'),JSON.stringify({name:'xom-ui-isolated-consumer',private:true,type:'module'}));
  const install=await exec(npm,[...npmPrefix,'install',tar,'jquery@3.6.4','--ignore-scripts','--no-audit','--no-fund','--prefer-offline'],{cwd:consumer,env,timeout:180000});
  console.log(install.stdout.trim());
  const cjs=await exec(process.execPath,['-e',`const assert=require('node:assert/strict'); const p=require('@hao159/xom-ui'); assert.equal(p.version,'0.5.0'); assert.equal(p.kendo,undefined); assert.equal(typeof p.install,'function'); assert.equal(p.getTheme(),null); assert.equal(p.getThemePresets().length,8); assert.equal(p.iconNames.length,52); assert.equal(typeof p.createEmptyState,'function'); assert.ok(p.getThemePresets().some(p=>p.id==='shadcn')); assert.throws(()=>p.setTheme('dark'), /browser document/); assert.throws(()=>p.getRuntime(),/not initialized/); console.log("CJS SSR-safe import OK")`],{cwd:consumer,env});
  console.log(cjs.stdout.trim());
  const esm=await exec(process.execPath,['--input-type=module','-e',`import assert from 'node:assert/strict'; import {install,Grid,kendo,setTheme,getTheme,getThemePresets,resetTheme} from '@hao159/xom-ui'; import ready from '@hao159/xom-ui/jquery'; assert.equal(typeof install,'function'); assert.equal(typeof Grid,'function'); assert.equal(kendo,undefined); assert.equal(ready,null); assert.equal(getTheme(),null); assert.equal(resetTheme(),null); assert.equal(getThemePresets().length,8); assert.throws(()=>setTheme('dark'),/browser document/); console.log("ESM SSR-safe import OK")`],{cwd:consumer,env});
  console.log(esm.stdout.trim());
  const packageDir=join(consumer,'node_modules','@hao159','xom-ui');
  const license=await readFile(join(packageDir,'dist','THIRD_PARTY_LICENSES.txt'),'utf8');
  for(const name of ['kendo-ui-core','kendo-theme-default','jquery','fflate','jspdf','jspdf-autotable'])assert.ok(license.includes(name),`Bundled notice ${name}`);
  await writeFile(join(consumer,'types.ts'), `
    import $ from 'jquery';
    import { install, setTheme, getTheme, getThemePresets, createGrid, createDatePicker, createAutoComplete, createComboBox, createIcon, createEmptyState, type GridOptions, type ThemeOptions, type ThemePreset } from '@hao159/xom-ui';
    const options:GridOptions<{name:string}>={dataSource:[{name:'Hảo'}],columns:[{field:'name'}]};
    async function smoke(){const theme:ThemeOptions={preset:'antd',mode:'dark',tokens:{density:'compact',radius:10}};const h=await install($,{theme});setTheme('system');h.setTheme(theme);void getTheme()?.tokens.fontSize;const preset:ThemePreset=getThemePresets()[0].id;void preset;$('#grid').xomGrid(options);createGrid('#grid',options);createDatePicker('#date',{format:'dd/MM/yyyy'});createAutoComplete('#ac',{dataSource:['A']});createComboBox('#combo',{dataSource:['B'],filter:'contains'});const icon:SVGSVGElement=createIcon('refresh');const em:HTMLDivElement=createEmptyState({title:'Empty'});void [icon,em];}
    void smoke;
  `);
  const check=await exec(process.execPath,[join(root,'node_modules','typescript','bin','tsc'),'--noEmit','--strict','--module','NodeNext','--moduleResolution','NodeNext','--target','ES2022','--esModuleInterop','types.ts'],{cwd:consumer,env});
  console.log('Installed package TypeScript declarations OK');
  await writeFile(join(consumer,'explicit.js'),`
    import $ from 'jquery';
    import {install,createGrid,createDataSource,createDatePicker,createDateTimePicker,createDropDownList,createMultiSelect,createAutoComplete,createComboBox,setTheme,getTheme,getThemePresets,resetTheme,createIcon,createEmptyState,iconNames} from '@hao159/xom-ui';
    import '@hao159/xom-ui/style.css';
    window.complete=(async()=>{
      const h=await install($,{culture:'vi-VN',theme:{preset:'shadcn',mode:'dark'}});
      const h2=await install($);
      const ds=createDataSource({data:[{id:1,name:'Hảo'},{id:2,name:'Huế'}]});
      const g=createGrid('#grid',{dataSource:ds,columns:['name']});
      const d=createDatePicker('#date',{value:new Date(2024,1,29),format:'dd/MM/yyyy'});
      const dt=createDateTimePicker('#dt',{value:new Date(2024,1,29,15,30),format:'dd/MM/yyyy HH:mm'});
      const dd=createDropDownList('#dd',{dataSource:[{id:1,name:'Hà Nội'}],dataTextField:'name',dataValueField:'id',value:1});
      const ms=createMultiSelect('#ms',{dataSource:['A','B'],value:['B']});
      const ac=createAutoComplete('#ac',{dataSource:['A','B'],value:'A',filter:'contains'});
      const cb=createComboBox('#cb',{dataSource:[{id:1,text:'C'}],dataTextField:'text',dataValueField:'id',value:1,filter:'contains'});
      return {culture:h.kendo.culture().name,registry:h.$===$&&window.jQuery===$,kendoRegistry:h.kendo.jQuery===$||Object.prototype.isPrototypeOf.call($.fn,h.kendo.jQuery.fn),runtime:h===h2,alias:$.fn.xomGrid===$.fn.kendoGrid,grid:$('#grid').data('kendoGrid')===g,rows:g.dataSource.total(),date:d.value().getDate(),time:dt.value().getHours()+':'+dt.value().getMinutes(),drop:dd.text(),multi:ms.value(),auto:ac.value(),combo:cb.text(),theme:getTheme().resolvedMode,preset:getTheme().preset,presetCount:getThemePresets().length,themeColor:getComputedStyle(g.element[0]).backgroundColor,themeRuntime:h.setTheme===setTheme,icon: createIcon('refresh').localName, iconCount:iconNames.length, empty: createEmptyState({title:'Empty'}).textContent.includes('Empty')};
    })();
  `);
  await writeFile(join(consumer,'convenience.js'),`
    import $ from 'jquery';
    import ready, {setTheme,getTheme} from '@hao159/xom-ui/jquery';
    import '@hao159/xom-ui/style.css';
    window.complete=(async()=>{const runtime=await ready;setTheme({preset:'heroui',mode:'light',tokens:{accent:'#abc',radius:16}});$('#date').kendoDatePicker({value:new Date(2024,1,29)});return {same:runtime.$===$,date:$('#date').data('kendoDatePicker').value().getDate(),accent:getTheme().tokens.accent,preset:getTheme().preset,radius:getComputedStyle($('#date').data('kendoDatePicker').wrapper[0]).borderTopLeftRadius};})();
  `);
  await writeFile(join(consumer,'commonjs.cjs'),`
    const $=require('jquery');
    const p=require('@hao159/xom-ui');
    window.complete=(async()=>{const h=await p.install($,{theme:{preset:'material',mode:'dark'}});return {same:h.$===$,registered:typeof $.fn.kendoGrid==='function',date:typeof h.DatePicker,theme:p.getTheme().mode,preset:p.getTheme().preset,reset:p.resetTheme()};})();
  `);
  const out=join(consumer,'dist');
  await build({absWorkingDir:consumer,entryPoints:['explicit.js','convenience.js','commonjs.cjs'],bundle:true,platform:'browser',format:'esm',outdir:out,splitting:true,logLevel:'warning'});
  if(process.env.SKIP_BROWSER==='1') {
    console.log('Consumer bundle compilation OK, browser NOT RUN (SKIP_BROWSER=1).');
  }else{
    server=createServer(async(req,res)=>{
      const url=new URL(req.url,'http://localhost');
      if(url.pathname==='/'){
        const entry=url.searchParams.get('entry')||'explicit';
        res.setHeader('Content-Type','text/html; charset=utf-8');
        res.end(`<!doctype html><meta charset="utf-8">${entry==="commonjs"?"":`<link rel="stylesheet" href="/${entry}.css">`}<div id="grid"></div><input id="date"><input id="dt"><select id="dd"></select><select id="ms"></select><input id="ac"><input id="cb"><script type="module" src="/${entry}.js"></script>`);
        return;
      }
      const path=resolve(out,url.pathname.slice(1));
      if(!path.startsWith(out+'/')){res.writeHead(403).end();return;}
      try{res.setHeader('Content-Type',extname(path)==='.js'?'text/javascript':'text/css');res.end(await readFile(path));}catch{res.writeHead(404).end();}
    });
    await new Promise(r=>server.listen(0,'127.0.0.1',r));
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||await chrome.executablePath(),args:process.env.CHROMIUM_PATH?['--no-sandbox','--disable-dev-shm-usage']:chrome.args,headless:true});
    const page=await browser.newPage({viewport:{width:1200,height:800},timezoneId:'Asia/Ho_Chi_Minh'});
    let errors=[];page.on('pageerror',e=>errors.push(e.message));
    for(const [entry,expected] of Object.entries({
      explicit:{culture:'vi-VN',registry:true,kendoRegistry:true,runtime:true,alias:true,grid:true,rows:2,date:29,time:'15:30',drop:'Hà Nội',multi:['B'],auto:'A',combo:'C',theme:'dark',preset:'shadcn',presetCount:8,themeColor:'rgb(25, 25, 28)',themeRuntime:true,icon:'svg',iconCount:52,empty:true},
      convenience:{same:true,date:29,accent:'#aabbcc',preset:'heroui',radius:'13px'},
      commonjs:{same:true,registered:true,date:'function',theme:'dark',preset:'material',reset:null}
    })){
      errors=[];await page.goto('http://127.0.0.1:'+server.address().port+'/?entry='+entry);
      await page.waitForFunction(()=>window.complete!==undefined,null,{timeout:10000});
      assert.deepEqual(await page.evaluate(()=>window.complete),expected);
      if(entry==='explicit'){
        const field=page.locator('#dt');
        await field.fill('31/02/2024 26:70');
        await page.locator('#grid').click();
        assert.deepEqual(await page.evaluate(()=>({text:document.querySelector('#dt').value,invalid:document.querySelector('#dt').validity.customError})),{text:'29/02/2024 15:30',invalid:true});
        await field.fill('01/03/2024 18:45');await field.press('Enter');
        assert.deepEqual(await page.evaluate(()=>({text:document.querySelector('#dt').value,invalid:document.querySelector('#dt').validity.customError,value:window.jQuery('#dt').data('kendoDateTimePicker').value().getHours()})),{text:'01/03/2024 18:45',invalid:false,value:18});
      }
      assert.deepEqual(errors,[]);
      console.log(entry+' browser import/registry/widget smoke OK');
    }
  }
  console.log('Isolated npm tarball consumer passed.');
}finally{
  await browser?.close();
  if(server) await new Promise(r=>server.close(r));
  await rm(tmp,{recursive:true,force:true});
}
