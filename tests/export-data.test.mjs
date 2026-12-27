import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp,writeFile,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync,execFileSync } from 'node:child_process';
import { unzipSync,strFromU8 } from 'fflate';
import {getExportColumns,readExportValue,createExcel,createPdf,createCsv,saveExcel,savePdf,saveCsv} from '../src/grid-export.js';

const columns=[
  {field:'name',title:'Nhân viên'},
  {title:'Chi tiết',columns:[
    {field:'money',title:'Số tiền',format:'{0:n2}'},
    {field:'date',title:'Ngày',format:'{0:dd/MM/yyyy HH:mm:ss}'},
    {field:'active',title:'Hoạt động'},
  ]},
  {field:'hidden',hidden:true},
  {field:'explicit',hidden:true,exportable:true},
  {field:'omit',exportable:false},
  {field:'formula',title:'Chuỗi công thức'},
  {field:'large',title:'Mã dài'},
  {field:'onlyExcel',exportable:{excel:true,pdf:false}},
  {command:'edit'},
];
const rows=[
  {name:' Nguyễn Hảo <&> ',money:1234.5,date:new Date(2026,11,27,0,1,2),active:true,hidden:'HIDDEN',
   explicit:'Hiện',omit:'OMIT',formula:'=HYPERLINK("https://example.invalid","x")',large:1234567890123456,onlyExcel:'EXCEL'},
  {name:'Lê Thị Hạnh',money:-10,date:new Date(2026,11,28,13,0,1),active:false,
   explicit:'Dòng 2\r\nDòng 3',formula:{formula:'2+2'},large:123456789012345678901n,onlyExcel:'EXCEL2'},
];

function unzipXml(bytes) {
  assert.deepEqual(Array.from(bytes.slice(0,4)),[80,75,3,4]);
  return Object.fromEntries(Object.entries(unzipSync(bytes)).map(([path,data])=>[path,strFromU8(data)]));
}
function hasCommand(name,args) {
  const result=spawnSync(name,args,{encoding:'utf8'});
  return !result.error && result.status===0;
}
const hasOpenpyxl=hasCommand('python',['-c','import openpyxl']);
const hasPdftotext=hasCommand('pdftotext',['-v']);

async function withTemp(fn) {
  const dir=await mkdtemp(join(tmpdir(),'xom-export-'));
  try { return await fn(dir); } finally { await rm(dir,{recursive:true,force:true}); }
}

test('export column flags, nested fields and explicit export callbacks',()=>{
  assert.deepEqual(getExportColumns(columns,'excel').map(c=>c.field),
    ['name','money','date','active','explicit','formula','large','onlyExcel']);
  assert.deepEqual(getExportColumns(columns,'pdf').map(c=>c.field),
    ['name','money','date','active','explicit','formula','large']);
  assert.equal(readExportValue({arr:[{x:42}]},{field:'arr[0].x'}),42);
  assert.equal(readExportValue({x:{'a.b':7}},{field:"x['a.b']"}),7);
  assert.equal(readExportValue({get:key=>'model:'+key},{field:'missing'}),'model:missing');
  assert.equal(readExportValue({get(){throw Error('should not invoke');}},{field:'__proto__.constructor'}),undefined);
  assert.equal(readExportValue({id:3},{title:'Computed',exportValue:r=>r.id+1}),4);
  assert.deepEqual(getExportColumns([{hidden:true,columns:[{field:'a'},{field:'b',exportable:true}]}]).map(c=>c.field),['b']);
});

test('XLSX ZIP is fixed layout, typed, filterable and inert for formula-shaped values',async ()=>{
  const options={columns,rows,title:'Báo cáo tháng 12',sheetName:'A/B',culture:'vi-VN'};
  const bytes=await saveExcel({...options,download:false});
  const zip=unzipXml(bytes);
  assert.deepEqual(Object.keys(zip).sort(),[
    '[Content_Types].xml','_rels/.rels','docProps/app.xml','docProps/core.xml',
    'xl/_rels/workbook.xml.rels','xl/styles.xml','xl/workbook.xml','xl/worksheets/sheet1.xml',
  ].sort());
  const sheet=zip['xl/worksheets/sheet1.xml'];
  assert.match(sheet,/<mergeCell ref="A1:H1"/);
  assert.match(sheet,/<autoFilter ref="A2:H4"/);
  assert.match(sheet,/ySplit="2"/);
  assert.match(sheet,/<c r="B3" s="\d+" t="n"><v>1234\.5<\/v>/);
  assert.match(sheet,/<c r="D3" s="\d+" t="b"><v>1<\/v>/);
  assert.match(sheet,/<c r="F3" s="\d+" t="inlineStr"><is><t xml:space="preserve">=HYPERLINK/);
  assert.match(sheet,/formula&quot;:&quot;2\+2/);
  assert.match(sheet,/123456789012345678901/);
  assert.match(sheet,/Dòng 2&#13;&#10;Dòng 3/);
  assert.doesNotMatch(sheet,/<f(?:>|\s)|hyperlink|HIDDEN|OMIT|command/);
  assert.match(zip['xl/workbook.xml'],/name="A_B"/);
  assert.match(zip['xl/styles.xml'],/formatCode="#,##0\.00"/);
  assert.match(zip['xl/styles.xml'],/formatCode="dd\/mm\/yyyy hh:mm:ss"/);
});

test('XLSX independent openpyxl round-trip, strings/amounts/local midnight', {skip:!hasOpenpyxl}, async()=>{
  await withTemp(async dir=>{
    const path=join(dir,'test.xlsx');
    await writeFile(path,await createExcel({columns,rows,title:'Báo cáo tháng 12',sheetName:'A/B'}));
    const script=`
from openpyxl import load_workbook
from datetime import datetime
from zipfile import ZipFile
import sys
path=sys.argv[1]
with ZipFile(path) as z: assert z.testzip() is None
w=load_workbook(path,data_only=False)
s=w.active
assert s.title=='A_B' and s.dimensions=='A1:H4'
assert s.freeze_panes=='A3' and s.auto_filter.ref=='A2:H4'
assert str(next(iter(s.merged_cells.ranges)))=='A1:H1'
assert s['A3'].value==' Nguyễn Hảo <&> '
assert s['B3'].value==1234.5 and s['B3'].data_type=='n'
assert s['C3'].value==datetime(2026,12,27,0,1,2) and s['C3'].data_type=='d'
assert s['D3'].value is True and s['D4'].value is False
assert s['E4'].value=='Dòng 2\\r\\nDòng 3'
assert s['F3'].data_type=='s' and s['F3'].value.startswith('=HYPERLINK')
assert s['F4'].data_type=='s' and s['F4'].value=='{"formula":"2+2"}'
assert s['G3'].value=='1234567890123456' and s['G3'].data_type=='s'
assert s['G4'].value=='123456789012345678901' and s['G4'].data_type=='s'
assert s['B3'].number_format=='#,##0.00' and s['B4'].fill.fgColor.rgb=='FFF2F6FA'
assert s['H4'].value=='EXCEL2'
print('openpyxl round-trip OK')
`;
    const output=execFileSync('python',['-c',script,path],{encoding:'utf8'});
    assert.match(output,/round-trip OK/);
  });
});

test('XLSX preserves order in explicitly grouped data and handles UTC dates, zero rows',async()=>{
  const grouped=[{field:'region',value:'A',hasSubgroups:true,items:[
    {field:'branch',value:'A1',hasSubgroups:false,items:[{id:2},{id:1}]}
  ]},{field:'region',value:'B',hasSubgroups:false,items:[{id:3}]}];
  let xml=unzipXml(await createExcel({columns:['id'],rows:grouped,grouped:true}))['xl/worksheets/sheet1.xml'];
  assert.match(xml,/r="A2"[^>]+><v>2<\/v>/);
  assert.match(xml,/r="A3"[^>]+><v>1<\/v>/);
  assert.match(xml,/r="A4"[^>]+><v>3<\/v>/);
  xml=unzipXml(await createExcel({columns:['x'],rows:[]}))['xl/worksheets/sheet1.xml'];
  assert.match(xml,/ref="A1:A1"/);
  xml=unzipXml(await createExcel({columns:['date'],rows:[{date:new Date('2020-01-02T07:00:00Z')}],dateMode:'utc'}))['xl/worksheets/sheet1.xml'];
  const serial=Number(xml.match(/<v>([\d.]+)<\/v>/)[1]);
  assert(Math.abs(serial-43832.2916666667)<1e-7);
});

test('XLSX rejects corrupting inputs rather than silently losing data',async()=>{
  await assert.rejects(createExcel({columns:['x'],rows:[{x:'a\u0000b'}]}),/represented in XML/);
  await assert.rejects(createExcel({columns:['x'],rows:[{x:'\ud800'}]}),/represented in XML/);
  await assert.rejects(createExcel({columns:['x'],rows:[{x:'a'.repeat(32768)}]}),/32,767/);
  await assert.rejects(createExcel({columns:['x'],rows:[{x:new Date(NaN)}]}),/invalid Date/);
  await assert.rejects(createExcel({columns:[{field:'x',hidden:true}],rows:[{x:1}]}),/No exportable/);
  const xml=unzipXml(await createExcel({columns:['x'],rows:[{x:'_x0041_'}]}))['xl/worksheets/sheet1.xml'];
  assert.match(xml,/_x005F_x0041_/);
});

test('PDF is real, embedded-font table with Vietnamese text and visible pagination',async()=>{
  await withTemp(async dir=>{
    const pdfRows=Array.from({length:75},(_,i)=>({...rows[i%2],name:'Nhân viên '+i+' Nguyễn Hảo'}));
    const bytes=await savePdf({columns,rows:pdfRows,title:'Báo cáo tháng 12',culture:'vi-VN',
      download:false,pdf:{landscape:true,paperSize:'a4',repeatHeaders:true}});
    const header=new TextDecoder().decode(bytes.slice(0,8));
    assert.match(header,/^%PDF-/);
    const p=join(dir,'file.pdf');await writeFile(p,bytes);
    const raw=new TextDecoder().decode(bytes);
    assert.match(raw,/\/Count [2-9]|\/Count \d{2,}/);
    assert.match(raw,/XomPDFSans/);
    if(hasPdftotext) {
      const text=execFileSync('pdftotext',['-layout',p,'-'],{encoding:'utf8'});
      assert.match(text,/Báo cáo tháng 12/);
      assert.match(text,/Nhân viên 74 Nguyễn Hảo/);
      assert.match(text,/1\.234,50/);
      assert.doesNotMatch(text,/HIDDEN|OMIT|EXCEL2/);
      assert(text.split('Nhân viên').length>70);
    }
  });
});

test('PDF wide-table repeating ID does not clip oversized columns',{skip:!hasPdftotext},async()=>{
  await withTemp(async dir=>{
    const bytes=await createPdf({columns:[{field:'id',pdfWidth:2000},{field:'a',pdfWidth:2000},{field:'b',pdfWidth:2000}],
      rows:[{id:'Mã 7',a:'Dữ liệu cột thứ hai đầy đủ',b:'Dữ liệu cột cuối đầy đủ'}]});
    const p=join(dir,'wide.pdf');await writeFile(p,bytes);
    const text=execFileSync('pdftotext',['-layout',p,'-'],{encoding:'utf8'}).replace(/\s+/g,' ');
    assert.match(text,/Dữ liệu cột thứ hai đầy đủ/);
    assert.match(text,/Dữ liệu cột cuối đầy đủ/);
    assert((text.match(/Mã 7/g)||[]).length>=2);
  });
});

test('PDF unsupported glyph policy explicit; callbacks called once per cell',async()=>{
  await assert.rejects(createPdf({columns:['x'],rows:[{x:'中文'}]}),/lacks characters/);
  let calls=0;
  const bytes=await createPdf({columns:[{field:'x',exportValue:row=>{calls++;return row.x}}],
    rows:[{x:'中文'}],pdf:{missingGlyphPolicy:'replace'}});
  assert.equal(calls,1);
  assert.equal(new TextDecoder().decode(bytes.slice(0,5)),'%PDF-');
});

test('CSV remains separate and protects spreadsheet formula injection, UTF-8 BOM',async()=>{
  const bytes=createCsv({columns:['x','y','z'],rows:[
    {x:'=1+1',y:'  @SUM(A1:A2)',z:-123},
    {x:'+1',y:'-001',z:'Dòng 1, "Dòng 2"'}
  ]});
  assert.deepEqual(Array.from(bytes.slice(0,3)),[239,187,191]);
  const text=new TextDecoder().decode(bytes);
  assert.match(text,/"'=1\+1","'  @SUM\(A1:A2\)","-123"/);
  assert.match(text,/"'\+1","'-001","Dòng 1, ""Dòng 2"""/);
  assert.deepEqual(await saveCsv({columns:['x'],rows:[],download:false,delimiter:';',bom:false}),new TextEncoder().encode('"x"\r\n'));
  assert.throws(()=>createCsv({columns:['x'],rows:[],delimiter:'"'}),/delimiter/);
});
