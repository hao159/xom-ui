// Independent migration regressions from the public Grid compatibility audit.
// Run: npm run build && node --test tests/audit-grid.test.mjs
// The ephemeral HTTP server and synthetic records never touch real customer data.
import { test } from 'node:test';
import assert from 'node:assert/strict';
const selectFilter=(loc,value)=>loc.evaluate((node,v)=>{const widget=window.jQuery(node).data('kendoDropDownList');if(widget){widget.value(v);widget.trigger('change')}else{node.value=v;node.dispatchEvent(new Event('change',{bubbles:true}))}},value);
const filterSection=async page=>{const b=page.locator('[data-menu-section=filter]');if(await b.count())await b.click()};

import { chromium } from 'playwright-core';
import chromiumBinary from '@sparticuz/chromium';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const dist = new URL('../dist/', import.meta.url);
const html = '<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/grid.css"></head><body><div id="fixture"></div><script src="/jquery.js"></script><script src="/xom.js"></script></body></html>';
const files = new Map([
  ['/jquery.js', ['jquery.min.js', 'text/javascript']], ['/xom.js', ['xom-ui.min.js','text/javascript']], ['/grid.css', ['xom-grid.css','text/css']]
]);
const server = createServer(async (req,res) => {
  try {
    if(req.url === '/') { res.setHeader('Content-Type','text/html; charset=utf-8'); res.end(html); return; }
    if(!files.has(req.url)) { res.writeHead(404); res.end(); return; }
    const [name,type] = files.get(req.url);
    res.setHeader('Content-Type', type); res.end(await readFile(new URL(name,dist)));
  } catch(e) { res.writeHead(500); res.end('Run npm run build first: '+e.message); }
});
const delay = ms => new Promise(resolve=>setTimeout(resolve,ms));

// Sequential cases share one Chromium process but each initializes an isolated page.
test('Independent migration audit: destructive regression guards', { timeout: 180000 }, async t => {
  await new Promise(r => server.listen(0,'127.0.0.1',r));
  let browser;
  try {
    browser=await chromium.launch({executablePath:await chromiumBinary.executablePath(),args:chromiumBinary.args,headless:true});
    async function pageWithFixture() {
      const page=await browser.newPage({viewport:{width:1200,height:800}});
      await page.goto('http://127.0.0.1:'+server.address().port);
      await page.waitForFunction(()=>typeof window.jQuery?.fn?.xomGrid==='function');
      await page.evaluate(()=>{
        window.fixtureRows=[{id:1,name:'Alpha',city:'Huế',amount:0,flag:false},{id:2,name:'Beta',city:'HCM',amount:4,flag:true},{id:3,name:'Alphabet',city:'Đà Nẵng',amount:10,flag:false},{id:4,name:'Gamma',city:'HCM',amount:8,flag:true}];
        window.fixtureSchema={model:{id:'id',fields:{id:{type:'number',editable:false},name:{type:'string',validation:{required:true}},city:{type:'string'},amount:{type:'number'},flag:{type:'boolean'}}}};
        window.fixtureColumns=[{field:'name'},{field:'city'},{field:'amount'},{field:'flag'}];
        window.makeFixture=(opts={})=>{
          const n=jQuery('#fixture');n.xomGrid({dataSource:{data:fixtureRows,schema:fixtureSchema},columns:fixtureColumns,...opts});return n.data('xomGrid');
        };
      });
      return page;
    }
    async function withPage(fn){const p=await pageWithFixture();try{await fn(p)}finally{await p.close()}}

    await t.test('Toolbar search and same-column filter are independent; clearing search retains column filter',async()=>withPage(async p=>{
      await p.evaluate(()=>window.grid=makeFixture({toolbar:['search'],filterable:true,search:{fields:['name','city'],delay:10}}));
      const search=p.locator('input[data-role=grid-search]');await search.fill('Alpha');
      await p.waitForFunction(()=>grid.dataSource.total()===2);await search.fill('Beta');await p.waitForFunction(()=>grid.dataSource.total()===1);
      await p.locator('th').filter({hasText:'name'}).locator('[data-action=columnMenu]').click();await filterSection(p);
      await selectFilter(p.locator('select[aria-label="Filter operator"]'),'eq');await p.getByLabel('Filter value',{exact:true}).fill('Alphabet');
      await p.locator('.xom-grid-popover button[type=submit]').click();await p.waitForFunction(()=>grid.dataSource.total()===0);
      await search.fill('');await p.waitForFunction(()=>grid.dataSource.total()===1,{},{timeout:3000});
      assert.equal(await p.evaluate(()=>grid.dataSource.view()[0].id),3);
    }));

    await t.test('changing is cancelable and does not emit change on rejected row selection',async()=>withPage(async p=>{
      const r=await p.evaluate(()=>{let changing=0,change=0;let g=makeFixture({selectable:'multiple,row',changing(e){changing++;e.preventDefault()},change(){change++}});g.tbody.find('td').first()[0].click();return{changing,change,keys:g.selectedKeyNames()}});
      assert.deepEqual(r,{changing:1,change:0,keys:[]});
    }));

    await t.test('beforeEdit can reject adding a row without leaving a dirty orphan',async()=>withPage(async p=>{
      const r=await p.evaluate(()=>{let before=0;let g=makeFixture({editable:'popup',beforeEdit(e){before++;e.preventDefault()}});g.addRow();return{before,count:g.dataSource.data().length,dirty:g.dataSource.hasChanges(),edit:!!document.querySelector('.xom-grid-editor-dialog')}});
      assert.deepEqual(r,{before:1,count:4,dirty:false,edit:false});
    }));

    await t.test('Custom editor failure during addRow cannot leave a dirty orphan',async()=>withPage(async p=>{
      const r=await p.evaluate(()=>{let g=makeFixture({editable:'popup',columns:[{field:'name',editor(){throw Error('synthetic editor failure')}}]});try{g.addRow()}catch{}return{rows:g.dataSource.data().length,dirty:g.dataSource.hasChanges(),editor:!!document.querySelector('.xom-grid-editor-dialog')}});
      assert.deepEqual(r,{rows:4,dirty:false,editor:false});
    }));

    await t.test('Rejecting saveChanges while popup edit is open never sends a commit',async()=>withPage(async p=>{
      const r=await p.evaluate(async()=>{let commits=0;const ds=new kendo.data.DataSource({schema:{...fixtureSchema,data:'data',total:'total'},serverPaging:true,pageSize:1,transport:{read(o){o.success({data:[fixtureRows[0]],total:1})},update(o){commits++;o.success({data:[o.data],total:1})}}});let g=makeFixture({dataSource:ds,editable:'popup',saveChanges(e){e.preventDefault()}});g.editRow(g.items()[0]);document.querySelector('[name=name]').value='XYZ';let res=await g.saveChanges();return{reported:res,commits}});
      assert.equal(r.commits,0);assert.equal(r.reported,false);
    }));

    await t.test('autoSync cannot send a blank CREATE before validation and explicit Save',async()=>withPage(async p=>{
      const r=await p.evaluate(async()=>{let creates=[];const ds=new kendo.data.DataSource({schema:{...fixtureSchema,data:'data',total:'total'},serverPaging:true,pageSize:1,autoSync:true,transport:{read(o){o.success({data:[fixtureRows[0]],total:1})},create(o){creates.push(o.data);o.success({data:[{...o.data,id:17}],total:2})}}});try{let g=makeFixture({dataSource:ds,editable:'popup'});g.addRow();await new Promise(r=>setTimeout(r,40));return{creates,explicitlyUnsupported:false}}catch(e){return{creates,explicitlyUnsupported:/auto.?sync/i.test(String(e.message))}}});
      assert.deepEqual(r.creates,[]); // Both explicit unsupported config and safe staged edit are acceptable.
    }));

    await t.test('Rejected autoSync update cannot close editor or report save success (or explicitly reject unsupported autoSync)',async()=>withPage(async p=>{
      const r=await p.evaluate(async()=>{let calls=0;const ds=new kendo.data.DataSource({schema:{...fixtureSchema,data:'data',total:'total'},serverPaging:true,pageSize:1,autoSync:true,transport:{read(o){o.success({data:[fixtureRows[0]],total:1})},update(o){calls++;setTimeout(()=>o.error({status:500,responseJSON:{message:'synthetic error'}},'error','fail'),10)}}});let g;try{g=makeFixture({dataSource:ds,editable:'popup'})}catch(e){return{unsupported:/auto.?sync/i.test(String(e.message)),calls}}g.editRow(g.items()[0]);document.querySelector('input[name=name]').value='DEF';document.querySelector('input[name=amount]').value='9';let ok;try{ok=await g.saveRow()}catch{ok=false}await new Promise(r=>setTimeout(r,75));return{reportedSave:ok,dirty:ds.hasChanges(),calls,editor:!!document.querySelector('.xom-grid-editor-dialog')}});
      if(r.unsupported){assert.equal(r.calls,0);return}assert.notEqual(r.reportedSave,true);assert.ok(r.editor,'failed save must preserve popup');assert.ok(r.calls<=1,'two fields must not send independent sync requests');
    }));

    await t.test('All-pages export handles stable remote total and rejects partial growing total',async()=>withPage(async p=>{
      const results=await p.evaluate(async()=>{
        async function scenario(growth){let count=0,eventRows=null;const ds=new kendo.data.DataSource({schema:{...fixtureSchema,data:'data',total:'total'},serverPaging:true,pageSize:1,transport:{read(o){count++;const total=growth?(count===1?2:3):4;const take=o.data?.take??1,start=o.data?.skip??0;o.success({data:fixtureRows.slice(0,total).slice(start,start+take),total})}}});
          let g=makeFixture({dataSource:ds,pageable:true,excel:{allPages:true},excelExport(e){eventRows=e.data?.length??null;e.preventDefault()}});let err=null;try{await g.saveAsExcel()}catch(e){err=String(e.message)}const result={eventRows,err,count,page:ds.page()};g.destroy();return result;}
        return{stable:await scenario(false),growth:await scenario(true)};
      });
      assert.deepEqual(results.stable,{eventRows:4,err:null,count:2,page:1});
      assert.ok(results.growth.err||results.growth.eventRows===3,'all-pages must return every row or fail clearly, never silently export 2/3');
    }));

    await t.test('Nested header structure survives getOptions and setOptions round trip',async()=>withPage(async p=>{
      const r=await p.evaluate(()=>{let g=makeFixture({columns:[{title:'Identity',columns:[{field:'name'},{field:'city'}]},{field:'amount'}]});const before=g.thead[0].rows.length;g.setOptions(g.getOptions());return{before,after:g.thead[0].rows.length,title:g.thead[0].textContent}});
      assert.equal(r.before,2);assert.equal(r.after,2);assert.match(r.title,/Identity/);
    }));
  }finally{await browser?.close();server.close()}
});
