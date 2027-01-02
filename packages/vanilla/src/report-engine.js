/**
 * Original, data-only Grid exporters. No commercial Kendo implementation.
 * Dependencies are MIT; the bundled PDF font is OFL-1.1 (see docs).
 * Browser and Node generation are deliberately separate from download I/O.
 */

const own = (object, key) => object != null &&
  Object.prototype.hasOwnProperty.call(object, key);
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const XLSX_MAX_ROWS = 1_048_576;
const XLSX_MAX_COLS = 16_384;
const XLSX_MAX_TEXT = 32_767;

function rowArray(rows) {
  if (rows == null) return [];
  if (typeof rows === 'string' || typeof rows !== 'object') {
    throw new TypeError('Export rows must be an array, iterable or array-like object.');
  }
  if (typeof rows[Symbol.iterator] !== 'function' &&
      (!Number.isSafeInteger(rows.length) || rows.length < 0)) {
    throw new TypeError('Export rows must be iterable or array-like.');
  }
  return Array.from(rows);
}

function flattenRows(rows, grouped) {
  const array = rowArray(rows);
  if (!grouped) return array;
  const flat = [];
  const visit = (nodes) => {
    for (const item of rowArray(nodes)) {
      if (!item || typeof item.field !== 'string' || !('items' in item)) {
        throw new TypeError('Expected grouped data source items (field, items, hasSubgroups).');
      }
      if (item.hasSubgroups) visit(item.items);
      else for (const row of rowArray(item.items)) flat.push(row);
    }
  };
  visit(array);
  return flat;
}

function flagFor(column, format) {
  const rule = column.exportable;
  if (rule && typeof rule === 'object') return rule[format];
  return rule;
}

/** Resolve exportable leaf columns. Explicit true overrides hidden; false
 * excludes a leaf or a group. Templates are never executed implicitly.
 */
export function getExportColumns(columns, format = 'excel', includeGroups = false) {
  const result = [];let groupId=0;const active=new Set();
  function visit(list, parentHidden = false, path=[]) {
    if (!Array.isArray(list)||active.has(list)) throw new TypeError('Invalid export columns.');
    active.add(list);try{for (const entry of list) {
      const column = typeof entry === 'string' ? { field: entry } : entry;
      if (!column || typeof column !== 'object') continue;
      const rule = flagFor(column, format);
      if (rule === false) continue;
      const hidden = (parentHidden || column.hidden === true) && rule !== true;
      if(includeGroups&&own(column,'columns')&&(!Array.isArray(column.columns)||!column.columns.length))throw new TypeError('Invalid report column group.');
      if (Array.isArray(column.columns)) {
        if(includeGroups&&path.length>=5)throw new Error('Too many report header levels.');
        visit(column.columns, hidden, includeGroups?[...path,{id:'xom-direct:'+ (++groupId),title:String(column.title??'')}]:[]);
        continue;
      }
      if (hidden || (!column.field && typeof column.exportValue !== 'function')) continue;
      if(includeGroups&&column.headerPath!==undefined&&(path.length||Array.isArray(column.headerPath)&&column.headerPath.some(b=>typeof b?.id==='string'&&b.id.startsWith('xom-direct:'))))throw new Error('Ambiguous report header path.');
      result.push({ ...column, title: String(column.title ?? column.field ?? ''),...(includeGroups&&path.length?{headerPath:path}:{}) });
    }}finally{active.delete(list)}
  }
  visit(columns ?? []);
  return result;
}

function safePath(field) {
  if (typeof field !== 'string' || !field) return null;
  // Accept dotted and simple bracket paths (including numeric array indices).
  // A quoted bracket key can itself contain a dot. No evaluator is used.
  const head = field.match(/^[^.[\]]+/);
  if (!head) return null;
  const keys = [head[0]];
  let remaining = field.slice(head[0].length);
  while (remaining) {
    const dot = remaining.match(/^\.([^.[\]]+)/);
    const bracket = remaining.match(/^\[(?:(\d+)|(["'])([^"'\]]+)\2)\]/);
    if (dot) { keys.push(dot[1]); remaining = remaining.slice(dot[0].length); }
    else if (bracket) { keys.push(bracket[1] ?? bracket[3]); remaining = remaining.slice(bracket[0].length); }
    else return null;
  }
  return keys.every(key => key && !DANGEROUS_KEYS.has(key)) ? keys : null;
}

/** Supports ordinary records and Kendo observable models without evaluating code. */
export function readExportValue(row, column) {
  if (typeof column.exportValue === 'function') return column.exportValue(row, column);
  const field = column.field;
  const keys = safePath(field);
  if (!keys || row == null) return undefined;
  if (own(row, field)) return row[field];
  // Kendo Model fields are generally own properties. Some custom model getters
  // exist only through the documented .get API; use it only with a safe path.
  let value = row;
  for (const key of keys) {
    if (!own(value, key)) {
      return typeof row.get === 'function' ? row.get(field) : undefined;
    }
    value = value[key];
  }
  return value;
}

function inferredColumns(rows) {
  const first = rows.find(item => item && typeof item === 'object');
  if (!first) return [];
  const record = typeof first.toJSON === 'function' ? first.toJSON() : first;
  return Object.keys(record).filter(key =>
    !DANGEROUS_KEYS.has(key) && !key.startsWith('_') &&
    !['uid', 'dirty', 'dirtyFields'].includes(key))
    .map(field => ({ field }));
}

function prepare(options, format) {
  if (!options || typeof options !== 'object') throw new TypeError('Export options are required.');
  const opts = { ...options, ...(options[format] && typeof options[format] === 'object' ? options[format] : {}) };
  const rows = flattenRows(options.rows, options.grouped);
  if((format==='excel'||format==='pdf')&&opts.groupedHeaders!==undefined&&typeof opts.groupedHeaders!=='boolean')throw new TypeError('Invalid groupedHeaders option.');
  const columns = getExportColumns(options.columns ?? inferredColumns(rows), format,(format==='excel'||format==='pdf')&&opts.groupedHeaders===true);
  if (!columns.length) throw new Error('No exportable columns. Include one data column or an exportValue callback.');
  return { rows, columns, opts };
}

function validDate(value) {
  return value instanceof Date && Number.isFinite(value.getTime());
}
function safeString(value) {
  if (value == null) return '';
  if (typeof value === 'object') {
    // In particular, ExcelJS formula/hyperlink objects from application data
    // must never be assigned directly to a worksheet cell.
    try {
      const json = JSON.stringify(value, (_key, item) => typeof item === 'bigint' ? item.toString() : item);
      if (json !== undefined) return json;
    } catch { /* circular values fall back to the normal string form */ }
  }
  return String(value);
}

function normalizeFilename(value, extension, fallback) {
  let file = String(value || fallback).split(/[\\/]/).at(-1)
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim();
  if (!file || file === '.' || file === '..') file = fallback;
  if (!file.toLowerCase().endsWith(extension)) file += extension;
  return file;
}
function sheetName(value) {
  let name=String(value || 'Data').replace(/[\\/*?:\[\]\x00-\x1f]/g, '_').trim();
  // Excel counts UTF-16 units; stop before slicing an astral character, and
  // strip boundary apostrophes after truncation as well as before.
  name=name.replace(/^'+|'+$/g,'').slice(0,31).replace(/[\ud800-\udbff]$/,'').trim().replace(/^'+|'+$/g,'').trim();
  if(!name) return 'Data';
  return /^history$/i.test(name)?'History_':name;
}
function widthPx(width) {
  if (Number.isFinite(width) && width > 0) return width;
  if (typeof width === 'string' && /^\s*\d+(\.\d+)?(px)?\s*$/.test(width)) {
    const value = parseFloat(width);
    return value > 0 ? value : null;
  }
  return null;
}
function clamp(number, min, max) { return Math.max(min, Math.min(max, number)); }
function decimalCount(raw, fallback = 2) {
  return raw === '' ? fallback : clamp(Number(raw), 0, 20);
}
function parseFormat(format) {
  const f = typeof format === 'string' ? format.trim() : '';
  return (f.match(/^\{0:(.*)\}$/)?.[1] ?? f);
}
function cultureOf(opts) {
  let culture = opts.culture;
  if (typeof culture === 'function') culture = culture();
  if (culture && typeof culture === 'object') culture = culture.name;
  try { return Intl.getCanonicalLocales(culture || 'vi-VN')[0] || 'vi-VN'; }
  catch { return 'vi-VN'; }
}
function currencyOf(opts, locale) {
  if (typeof opts.currency === 'string' && /^[A-Za-z]{3}$/.test(opts.currency)) return opts.currency.toUpperCase();
  if (/^vi\b/i.test(locale)) return 'VND';
  if (/^en-GB\b/i.test(locale)) return 'GBP';
  if (/^ja\b/i.test(locale)) return 'JPY';
  if (/^zh-CN\b/i.test(locale)) return 'CNY';
  if (/^(de|fr|it|es|nl|pt)\b/i.test(locale)) return 'EUR';
  return 'USD';
}
function currencySymbol(currency, locale) {
  try {
    return new Intl.NumberFormat(locale, {style:'currency', currency})
      .formatToParts(1).find(part => part.type === 'currency')?.value || currency;
  } catch { return currency; }
}
function simpleDateExcelFormat(format) {
  const presets = {
    d:'yyyy-mm-dd', D:'dddd, dd mmmm yyyy', g:'yyyy-mm-dd hh:mm',
    G:'yyyy-mm-dd hh:mm:ss', t:'hh:mm', T:'hh:mm:ss',
  };
  if (presets[format]) return presets[format];
  // Preserve quoted literals while mapping Kendo hour/month/millisecond
  // symbols. Excel distinguishes months/minutes by their format context.
  return format.replace(/'[^']*'|"[^"]*"|\\.|tt|f{1,3}|H+|M+/g, token => {
    if (token.startsWith("'")) return '"' + token.slice(1,-1).replace(/"/g,'""') + '"';
    if (token.startsWith('"') || token.startsWith('\\')) return token;
    if (token === 'tt') return 'AM/PM';
    if (token.startsWith('f')) return '0'.repeat(token.length);
    return token.toLowerCase();
  });
}

function excelNumberFormat(column, value, opts, locale) {
  if (typeof column.excelFormat === 'string') return column.excelFormat;
  if (typeof column.excel?.format === 'string') return column.excel.format;
  const f = parseFormat(column.format);
  if (validDate(value)) return f ? simpleDateExcelFormat(f) : 'yyyy-mm-dd hh:mm:ss';
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  const m = f.match(/^([nNfFcCpPeEdD])(\d{0,2})$/);
  if (!m) return f && /^[#0.,% \-+;()"€$₫]+$/.test(f) ? f : undefined;
  const type = m[1].toLowerCase();
  const d = decimalCount(m[2], type === 'd' ? 1 : 2);
  const decimals = d ? '.' + '0'.repeat(d) : '';
  switch (type) {
    case 'n': return '#,##0' + decimals;
    case 'f': return '0' + decimals;
    case 'p': return '0' + decimals + '%';
    case 'c': return '#,##0' + decimals + ' "' +
      currencySymbol(currencyOf(opts, locale), locale).replace(/"/g,'""') + '"';
    case 'e': return '0' + decimals + 'E+00';
    case 'd': return '0'.repeat(Math.max(1,d));
    default: return undefined;
  }
}
function excelCellValue(value, opts) {
  if (value == null) return null;
  if (value instanceof Date) {
    if (!validDate(value)) throw new TypeError('Cannot export an invalid Date.');
    if (opts.dateMode === 'utc') return new Date(value.getTime());
    // An Excel cell has no time zone. Preserve what the user saw in the
    // local-time Kendo date field, rather than shifting midnight to yesterday.
    const date = new Date(0);
    date.setUTCFullYear(value.getFullYear(),value.getMonth(),value.getDate());
    date.setUTCHours(value.getHours(),value.getMinutes(),value.getSeconds(),value.getMilliseconds());
    return date;
  }
  if (typeof value === 'string') {
    if (value.length > XLSX_MAX_TEXT) throw new RangeError('Excel cell text exceeds the 32,767-character limit.');
    // ExcelJS/XML would silently discard illegal code points. Fail clearly
    // rather than claiming successful lossless export of invalid text.
    for (const c of value) {
      const cp=c.codePointAt(0);
      if ((cp<32 && ![9,10,13].includes(cp)) ||
          cp===0xfffe || cp===0xffff || cp>=0xd800 && cp<=0xdfff) {
        throw new TypeError('Excel cell contains a character that cannot be represented in XML.');
      }
    }
    return value;
  }
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number' && Number.isFinite(value)) {
    // Excel stores at most 15 significant decimal digits. Do not silently turn
    // large integer identifiers into rounded numbers.
    return Number.isInteger(value) && Math.abs(value) >= 1e15 ? String(value) : value;
  }
  return excelCellValue(safeString(value), opts);
}

function cloneBytes(value) {
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength).slice();
  return Uint8Array.from(value);
}

const XML_DECL = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const SHEET_NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PKG_REL_NS = 'http://schemas.openxmlformats.org/package/2006/relationships';

function xmlEscape(value) {
  const text=String(value);
  for(const c of text) {
    const cp=c.codePointAt(0);
    if ((cp<32 && ![9,10,13].includes(cp)) ||
        cp===0xfffe || cp===0xffff || cp>=0xd800 && cp<=0xdfff) {
      throw new TypeError('Export contains a character that cannot be represented in XML.');
    }
  }
  return text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&apos;').replace(/\r/g,'&#13;').replace(/\n/g,'&#10;').replace(/\t/g,'&#9;');
}
// SpreadsheetML ST_Xstring uses _xHHHH_ escapes. Escape the initiating
// underscore of a literal escape-looking sequence, so Excel cannot decode it.
function xstring(value) {
  return xmlEscape(String(value).replace(/_x[0-9a-fA-F]{4}_/g, match=>'_x005F_'+match.slice(1)));
}
function columnLetter(index) {
  let name='';
  for(let n=index;n>0;n=Math.floor((n-1)/26)) name=String.fromCharCode(65+(n-1)%26)+name;
  return name;
}
function serialDate(date) {
  const instant=date.getTime(), epoch=Date.UTC(1899,11,30);
  const day=(instant-epoch)/86_400_000;
  // Match the Excel 1900 date system (including its historical leap-day bug).
  return instant<Date.UTC(1900,2,1)?day-1:day;
}
function excelStyles() {
  const formats=new Map(), styles=[];
  const keys=new Map();
  const add=(kind,fmt,banded=false,align='left',wrap=false)=>{
    const alignment=['left','right','center','fill','justify','centerContinuous','distributed'].includes(align)?align:'left';
    const key=JSON.stringify([kind,fmt||'',banded,alignment,!!wrap]);
    if(keys.has(key)) return keys.get(key);
    if(styles.length>=65_490) throw new RangeError('Too many unique Excel cell styles.');
    let numFmtId=0;
    if(fmt) {
      if(!formats.has(fmt)) {
        if(formats.size>=65_000) throw new RangeError('Too many unique Excel number formats.');
        formats.set(fmt,164+formats.size);
      }
      numFmtId=formats.get(fmt);
    }
    const i=styles.length;
    styles.push({numFmtId,fontId:kind==='header'?1:kind==='title'?2:0,
      fillId:kind==='header'?2:banded?3:0,alignment,wrap:!!wrap});
    keys.set(key,i);
    return i;
  };
  add('data',undefined); // style zero: workbook default
  function xml() {
    const nums=Array.from(formats,([fmt,id])=>'<numFmt numFmtId="'+id+'" formatCode="'+xmlEscape(fmt)+'"/>').join('');
    const font=(sz,bold,color)=>'<font>'+(bold?'<b/>':'')+'<sz val="'+sz+'"/><color rgb="'+color+'"/><name val="Calibri"/><family val="2"/></font>';
    const fill=(rgb)=>'<fill><patternFill patternType="solid"><fgColor rgb="'+rgb+'"/><bgColor indexed="64"/></patternFill></fill>';
    const xfs=styles.map(s=>'<xf numFmtId="'+s.numFmtId+'" fontId="'+s.fontId+'" fillId="'+s.fillId+
      '" borderId="0" xfId="0" applyAlignment="1"'+(s.fontId?' applyFont="1"':'')+(s.fillId?' applyFill="1"':'')+
      (s.numFmtId?' applyNumberFormat="1"':'')+'><alignment vertical="center" horizontal="'+s.alignment+'"'+
      (s.wrap?' wrapText="1"':'')+'/></xf>').join('');
    return XML_DECL+'<styleSheet xmlns="'+SHEET_NS+'">'+
      (formats.size?'<numFmts count="'+formats.size+'">'+nums+'</numFmts>':'')+
      '<fonts count="3">'+font(11,false,'FF233047')+font(11,true,'FFFFFFFF')+font(15,true,'FF233047')+'</fonts>'+
      '<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'+
      fill('FF244766')+fill('FFF2F6FA')+'</fills>'+
      '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'+
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'+
      '<cellXfs count="'+styles.length+'">'+xfs+'</cellXfs>'+
      '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>'+
      '<dxfs count="0"/></styleSheet>';
  }
  return {add,xml};
}
function cellXml(ref,value,style) {
  const start='<c r="'+ref+'" s="'+style+'"';
  if(value==null) return start+'/>';
  if(typeof value==='number') return start+' t="n"><v>'+String(value)+'</v></c>';
  if(typeof value==='boolean') return start+' t="b"><v>'+(value?'1':'0')+'</v></c>';
  if(validDate(value)) return start+' t="n"><v>'+serialDate(value)+'</v></c>';
  // Inline strings never become formulas (there is no <f> element), even when
  // they start with =, +, -, @ or look like Excel formula objects.
  return start+' t="inlineStr"><is><t xml:space="preserve">'+xstring(value)+'</t></is></c>';
}
function workbookParts({sheetName:sheet,worksheet,styles,creator}) {
  const now=new Date().toISOString();
  const types=XML_DECL+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'+
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'+
    '<Default Extension="xml" ContentType="application/xml"/>'+
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+
    '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'+
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+
    '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>'+
    '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>';
  const pkgRels=XML_DECL+'<Relationships xmlns="'+PKG_REL_NS+'">'+
    '<Relationship Id="rId1" Type="'+REL_NS+'/officeDocument" Target="xl/workbook.xml"/>'+
    '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>'+
    '<Relationship Id="rId3" Type="'+REL_NS+'/extended-properties" Target="docProps/app.xml"/></Relationships>';
  const wbRels=XML_DECL+'<Relationships xmlns="'+PKG_REL_NS+'">'+
    '<Relationship Id="rId1" Type="'+REL_NS+'/worksheet" Target="worksheets/sheet1.xml"/>'+
    '<Relationship Id="rId2" Type="'+REL_NS+'/styles" Target="styles.xml"/></Relationships>';
  const wb=XML_DECL+'<workbook xmlns="'+SHEET_NS+'" xmlns:r="'+REL_NS+'">'+
    '<workbookPr date1904="0"/><bookViews><workbookView activeTab="0"/></bookViews>'+
    '<sheets><sheet name="'+xstring(sheet)+'" sheetId="1" r:id="rId1"/></sheets></workbook>';
  const core=XML_DECL+'<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" '+
    'xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" '+
    'xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:creator>'+xmlEscape(creator)+'</dc:creator>'+
    '<dcterms:created xsi:type="dcterms:W3CDTF">'+now+'</dcterms:created></cp:coreProperties>';
  const app=XML_DECL+'<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">'+
    '<Application>Xóm UI</Application></Properties>';
  return {'[Content_Types].xml':types,'_rels/.rels':pkgRels,'xl/workbook.xml':wb,
    'xl/_rels/workbook.xml.rels':wbRels,'xl/styles.xml':styles,'xl/worksheets/sheet1.xml':worksheet,
    'docProps/core.xml':core,'docProps/app.xml':app};
}

function reportHeaderBands(columns,enabled){
 if(!enabled)return {depth:0,paths:[]};
 const known=new Map(),paths=columns.map(c=>{
  const path=c.headerPath??[];if(!Array.isArray(path)||path.length>5)throw new TypeError('Invalid report header path.');
  let parent='';const seen=new Set();
  return path.map(b=>{if(!b||typeof b!=='object'||Array.isArray(b)||typeof b.id!=='string'||!b.id||b.id.length>128||typeof b.title!=='string'||!b.title.trim()||b.title.length>32767||seen.has(b.id))throw new TypeError('Invalid report header band.');
   const old=known.get(b.id);if(old&&(old.parent!==parent||old.title!==b.title))throw new TypeError('Conflicting report header band.');
   known.set(b.id,{parent,title:b.title});seen.add(b.id);parent=b.id;return {id:b.id,title:b.title};
  })
 });
 return {depth:paths.reduce((d,p)=>Math.max(d,p.length),0),paths};
}

/** Real, write-only Office Open XML XLSX bytes. Uses a fixed ZIP layout
 * produced by this implementation; no untrusted ZIP extraction code.
 */
export async function createExcel(options) {
  const { rows, columns, opts } = prepare(options, 'excel');
  const bands=reportHeaderBands(columns,opts.groupedHeaders===true);
  const titleRows=opts.title?1:0,topRows=titleRows+bands.depth+1;
  const merges=[];
  if (columns.length > XLSX_MAX_COLS || rows.length + topRows > XLSX_MAX_ROWS) {
    throw new RangeError('Export exceeds the Excel worksheet size limit.');
  }
  const locale=cultureOf(opts);
  const styles=excelStyles();
  const headerStyle=styles.add('header',undefined,false,'left',true);
  const titleStyle=styles.add('title');
  const bandStyle=bands.depth?styles.add('header',undefined,false,'center',true):headerStyle;
  const columnWidths=columns.map(column=>{
    const px=widthPx(column.width),explicit=Number(column.excelWidth);
    return Number.isFinite(explicit)&&explicit>0?clamp(explicit,5,120):
      clamp(px?(px-5)/7:Math.max(14,column.title.length+2),8,80);
  });
  const letter=columns.map((_,i)=>columnLetter(i+1));
  const lastColumn=letter.at(-1);
  const headerRow=topRows,lastRow=rows.length+headerRow;
  const views=opts.freezeHeader!==false?
    '<sheetViews><sheetView workbookViewId="0"><pane ySplit="'+headerRow+'" topLeftCell="A'+
      (headerRow+1)+'" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A'+
      (headerRow+1)+'" sqref="A'+(headerRow+1)+'"/></sheetView></sheetViews>':
    '<sheetViews><sheetView workbookViewId="0"/></sheetViews>';
  const xml=[XML_DECL+'<worksheet xmlns="'+SHEET_NS+'"><dimension ref="A1:'+lastColumn+lastRow+'"/>'+
    views+'<sheetFormatPr defaultRowHeight="18"/><cols>'];
  for(let i=0;i<columns.length;i++) xml.push('<col min="'+(i+1)+'" max="'+(i+1)+
    '" width="'+columnWidths[i].toFixed(3)+'" customWidth="1"/>');
  xml.push('</cols><sheetData>');
  if(opts.title) xml.push('<row r="1" ht="26" customHeight="1">'+
    cellXml('A1',excelCellValue(safeString(opts.title),opts),titleStyle)+'</row>');
  if(opts.title&&columns.length>1)merges.push('A1:'+lastColumn+'1');
  // The leaf row remains complete and unmerged, so Excel AutoFilter always
  // targets real leaf names. Reordered or filtered reports only merge adjacent
  // exported leaves from the same group identity, not matching labels.
  for(let d=0;d<bands.depth;d++){
    const r=titleRows+d+1;xml.push('<row r="'+r+'" ht="24" customHeight="1">');
    for(let i=0;i<columns.length;){const band=bands.paths[i][d];let end=i;
      if(band)while(end+1<columns.length&&bands.paths[end+1][d]?.id===band.id)end++;
      xml.push(cellXml(letter[i]+r,excelCellValue(band?.title??'',opts),bandStyle));
      if(end>i){merges.push(letter[i]+r+':'+letter[end]+r);for(let k=i+1;k<=end;k++)xml.push(cellXml(letter[k]+r,'',bandStyle))}
      i=end+1;
    }xml.push('</row>');
  }
  xml.push('<row r="'+headerRow+'" ht="24" customHeight="1">');
  for(let i=0;i<columns.length;i++) xml.push(cellXml(letter[i]+headerRow,
    excelCellValue(columns[i].title,opts),headerStyle));
  xml.push('</row>');
  const rowHeight=Number.isFinite(opts.rowHeight)&&opts.rowHeight>0?clamp(opts.rowHeight,1,409):18;
  for(let r=0;r<rows.length;r++) {
    const rowNumber=headerRow+r+1;
    xml.push('<row r="'+rowNumber+'" ht="'+rowHeight+'" customHeight="1">');
    for(let i=0;i<columns.length;i++) {
      const column=columns[i],raw=readExportValue(rows[r],column);
      let value=excelCellValue(raw,opts);
      // Historical dates before Excel's fictitious 1900 leap day and years
      // beyond 9999 have incompatible display across Excel/Calc. Preserve text.
      if(validDate(value)&&(value.getTime()<Date.UTC(1900,2,1)||value.getUTCFullYear()>9999)) value=value.toISOString().replace(/Z$/,'');
      const numeric=typeof value==='number'||validDate(value);
      const fmt=numeric?excelNumberFormat(column,raw,opts,locale):undefined;
      const align=column.excelAlign||(typeof value==='number'?'right':'left');
      const style=styles.add('data',fmt,opts.alternatingRows!==false&&r%2===1,align,!!column.wrapText);
      xml.push(cellXml(letter[i]+rowNumber,value,style));
    }
    xml.push('</row>');
  }
  xml.push('</sheetData>');
  if(opts.filterable!==false) xml.push('<autoFilter ref="A'+headerRow+':'+lastColumn+lastRow+'"/>');
  if(merges.length)xml.push('<mergeCells count="'+merges.length+'">'+merges.map(ref=>'<mergeCell ref="'+ref+'"/>').join('')+'</mergeCells>');
  xml.push('</worksheet>');
  const parts=workbookParts({sheetName:sheetName(opts.sheetName),worksheet:xml.join(''),
    styles:styles.xml(),creator:safeString(opts.creator||'Xóm UI')});
  const {zipSync,strToU8}=await import('fflate');
  const archive={};
  for(const [path,content] of Object.entries(parts)) archive[path]=strToU8(content);
  return zipSync(archive,{level:6});
}

function pad(n, nDigits=2) { return String(n).padStart(nDigits,'0'); }
function dateDisplay(value, f, locale) {
  const presets = {
    d:{dateStyle:'short'}, D:{dateStyle:'full'},
    g:{dateStyle:'short',timeStyle:'short'}, G:{dateStyle:'short',timeStyle:'medium'},
    t:{timeStyle:'short'}, T:{timeStyle:'medium'},
  };
  if (!f) return new Intl.DateTimeFormat(locale,{
    dateStyle:'medium', ...(value.getHours()||value.getMinutes()||value.getSeconds()?{timeStyle:'short'}:{})
  }).format(value);
  if (presets[f]) return new Intl.DateTimeFormat(locale,presets[f]).format(value);
  const monthLabel = (length) => new Intl.DateTimeFormat(locale,{month:length}).format(value);
  const dayLabel = (length) => new Intl.DateTimeFormat(locale,{weekday:length}).format(value);
  const hour = value.getHours(), h = hour % 12 || 12;
  const meridiem = new Intl.DateTimeFormat(locale,{hour:'numeric',hour12:true})
    .formatToParts(value).find(x=>x.type==='dayPeriod')?.value || (hour < 12 ? 'AM' : 'PM');
  const tokens = {
    yyyy:pad(value.getFullYear(),4),yy:pad(value.getFullYear()%100),y:String(value.getFullYear()%100),
    MMMM:monthLabel('long'),MMM:monthLabel('short'),MM:pad(value.getMonth()+1),M:value.getMonth()+1,
    dddd:dayLabel('long'),ddd:dayLabel('short'),dd:pad(value.getDate()),d:value.getDate(),
    HH:pad(hour),H:hour,hh:pad(h),h,tt:meridiem,
    mm:pad(value.getMinutes()),m:value.getMinutes(),ss:pad(value.getSeconds()),s:value.getSeconds(),
    fff:pad(value.getMilliseconds(),3),ff:pad(value.getMilliseconds(),3).slice(0,2),f:pad(value.getMilliseconds(),3)[0],
  };
  return f.replace(/'[^']*'|"[^"]*"|\\.|yyyy|yy|y|MMMM|MMM|MM|M|dddd|ddd|dd|d|HH|H|hh|h|tt|mm|m|ss|s|fff|ff|f/g, token => {
    if (token.startsWith("'") || token.startsWith('"')) return token.slice(1,-1);
    if (token.startsWith('\\')) return token.slice(1);
    return String(tokens[token] ?? token);
  });
}
function displayValue(value, column, opts, locale, row) {
  if (typeof column.pdfValue === 'function') return safeString(column.pdfValue(row,column));
  if (value == null) return '';
  if (typeof opts.formatter === 'function' && column.format) {
    return safeString(opts.formatter(value,column.format,column,row));
  }
  const f = parseFormat(column.format);
  if (validDate(value)) return dateDisplay(value,f,locale);
  if (typeof value !== 'number' || !Number.isFinite(value) || !f) return safeString(value);
  const m=f.match(/^([nNfFcCpPeEdD])(\d{0,2})$/);
  if (!m) return safeString(value);
  const type=m[1].toLowerCase(), d=decimalCount(m[2], type === 'd' ? 1 : 2);
  if (type === 'e') return value.toExponential(d);
  if (type === 'd') return String(Math.trunc(value));
  const numberOptions={
    minimumFractionDigits:d,maximumFractionDigits:d,useGrouping:type!=='f',
    ...(type==='p'?{style:'percent'}:type==='c'?{style:'currency',currency:currencyOf(opts,locale)}:{})
  };
  return new Intl.NumberFormat(locale,numberOptions).format(value);
}

function points(value, fallback) {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) return value;
  if (typeof value === 'string') {
    const match=value.trim().match(/^(\d+(?:\.\d+)?)\s*(pt|mm|cm|in)?$/i);
    if (match) return Number(match[1])*({pt:1,mm:72/25.4,cm:72/2.54,in:72}[match[2]?.toLowerCase()||'pt']);
  }
  return fallback;
}
function margins(value) {
  const fallback=28;
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return {top:points(value.top,fallback),right:points(value.right,fallback),
      bottom:points(value.bottom,fallback),left:points(value.left,fallback)};
  }
  const n=points(value,fallback);
  return {top:n,right:n,bottom:n,left:n};
}
function fontBase64(value) {
  if (typeof value === 'string') {
    const v=value.replace(/^data:[^,]*;base64,/i,'').replace(/\s/g,'');
    if (!v || !/^[0-9A-Za-z+/]+={0,2}$/.test(v)) throw new TypeError('Expected base64 TTF font data.');
    return v;
  }
  if (value instanceof ArrayBuffer || ArrayBuffer.isView(value)) {
    const bytes=cloneBytes(value);
    let binary='';
    for (let i=0;i<bytes.length;i+=0x8000) binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
    return btoa(binary); // supported by modern browsers and Node 18+
  }
  throw new TypeError('Custom PDF font must be base64 TTF or a Uint8Array/ArrayBuffer.');
}
function covered(ranges, cp) {
  let low=0, high=ranges.length-1;
  while(low<=high) {
    const mid=(low+high)>>1, [start,end]=ranges[mid];
    if(cp<start) high=mid-1; else if(cp>end) low=mid+1; else return true;
  }
  return false;
}

/** Real paginated PDF table. Bundled OFL font covers Vietnamese/most Latin
 * European/Greek/Cyrillic text. Use custom TTF for other character sets.
 */
export async function createPdf(options) {
  const { rows, columns, opts } = prepare(options, 'pdf');
  const bands=reportHeaderBands(columns,opts.groupedHeaders===true);
  // AutoTable horizontal page sections do not preserve colSpan boundaries.
  // Fail explicitly rather than showing a misleading group on later pages.
  if(bands.depth&&opts.horizontalPageBreak===true)throw new Error('Grouped PDF headers require fit-page mode (horizontalPageBreak:false).');
  const [{jsPDF,default:defaultPdf}, autotable] = await Promise.all([
    import('jspdf'),import('jspdf-autotable')
  ]);
  const Pdf=jsPDF || defaultPdf?.jsPDF || defaultPdf;
  const autoTable=autotable.autoTable || autotable.default;
  if(typeof Pdf !== 'function' || typeof autoTable !== 'function') throw new Error('PDF engine could not be initialized.');
  const doc=new Pdf({
    orientation:opts.landscape || opts.orientation==='landscape' ? 'landscape' : 'portrait',
    unit:'pt',format:opts.paperSize||opts.format||'a4',
    compress:true,putOnlyUsedFonts:true,
  });
  const locale=cultureOf(opts);
  let fontName='XomPDFSans', defaultCoverage=null;
  if (opts.font && typeof opts.font === 'object' && opts.font.regular) {
    fontName='XomCustomFont';
    const regular=fontBase64(opts.font.regular);
    const bold=opts.font.bold ? fontBase64(opts.font.bold) : regular;
    doc.addFileToVFS('XomCustom-Regular.ttf',regular);
    doc.addFont('XomCustom-Regular.ttf',fontName,'normal');
    doc.addFileToVFS('XomCustom-Bold.ttf',bold);
    doc.addFont('XomCustom-Bold.ttf',fontName,'bold');
  } else {
    const {regular,bold,coverage}=await import('./export-font.js');
    defaultCoverage=coverage;
    doc.addFileToVFS('XomPDFSans-Regular.ttf',regular);
    doc.addFont('XomPDFSans-Regular.ttf',fontName,'normal');
    doc.addFileToVFS('XomPDFSans-Bold.ttf',bold);
    doc.addFont('XomPDFSans-Bold.ttf',fontName,'bold');
  }
  const unknown=new Set();
  const cleanText=(value)=>{
    const s=safeString(value).normalize('NFC').replace(/\r\n?/g,'\n').replace(/\t/g,'    ');
    if (!defaultCoverage) return s.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'');
    let clean='';
    for (const c of s) {
      const cp=c.codePointAt(0);
      if(cp===10 || covered(defaultCoverage,cp)) clean+=c;
      else {
        unknown.add('U+'+cp.toString(16).toUpperCase().padStart(4,'0'));
        clean+='?';
      }
    }
    return clean;
  };
  const leafHead=columns.map(column=>cleanText(column.title));
  const bandHead=[];
  for(let d=0;d<bands.depth;d++){
    const row=[];
    for(let i=0;i<columns.length;){
      const band=bands.paths[i][d];let end=i;
      if(band)while(end+1<columns.length&&bands.paths[end+1][d]?.id===band.id)end++;
      row.push({content:cleanText(band?.title??''),colSpan:end-i+1,styles:{halign:'center'}});
      i=end+1;
    }
    bandHead.push(row);
  }
  const rawRows=rows.map(row=>columns.map(column=>readExportValue(row,column)));
  const body=rawRows.map((values,r)=>values.map((value,i)=>
    cleanText(displayValue(value,columns[i],opts,locale,rows[r]))));
  const title=cleanText(opts.title||'');
  if(unknown.size && opts.missingGlyphPolicy!=='replace') {
    throw new Error('PDF default font lacks characters '+Array.from(unknown).slice(0,8).join(', ')+
      '. Provide a matching custom TrueType font (pdf.font) or set missingGlyphPolicy: "replace".');
  }
  if (title) doc.setProperties({title});
  if(opts.author || opts.subject || opts.creator) doc.setProperties({
    ...(opts.author?{author:safeString(opts.author)}:{}),
    ...(opts.subject?{subject:safeString(opts.subject)}:{}),
    ...(opts.creator?{creator:safeString(opts.creator)}:{}),
  });
  const margin=margins(opts.margin);
  const pageWidth=doc.internal.pageSize.getWidth(),pageHeight=doc.internal.pageSize.getHeight();
  if(margin.left+margin.right>=pageWidth-30 || margin.top+margin.bottom>=pageHeight-30) {
    throw new RangeError('PDF margins leave insufficient space for the table.');
  }
  let titleLines=[];
  if(title) {
    doc.setFont(fontName,'bold');doc.setFontSize(13);
    titleLines=doc.splitTextToSize(title,pageWidth-margin.left-margin.right);
    if(titleLines.length>3) titleLines=[...titleLines.slice(0,2),titleLines[2]+'...'];
  }
  const tableMargin={...margin};
  if (title) tableMargin.top+=titleLines.length*16+8;
  if (opts.pageNumbers !== false) tableMargin.bottom=Math.max(tableMargin.bottom,24);
  if(tableMargin.top+tableMargin.bottom>=pageHeight-30) {
    throw new RangeError('PDF title/margins leave insufficient space for the table.');
  }
  const scale=Number.isFinite(opts.scale) && opts.scale>0 ? opts.scale : 1;
  const fontSize=clamp((Number(opts.fontSize)||9)*scale,6,18);
  const columnStyles={};
  const availableWidth=pageWidth-margin.left-margin.right;
  const horizontalBreak=bands.depth===0&&opts.horizontalPageBreak!==false;
  const widths=columns.map((column,i)=>{
    const n=widthPx(column.width),pt=Number(column.pdfWidth);
    if(Number.isFinite(pt)&&pt>0 || n) return clamp(
      Number.isFinite(pt)&&pt>0?pt:n*.75,28,availableWidth);
    // Fixed, bounded widths make horizontal pagination predictable even
    // when a long field or repeated identifier would otherwise overshoot.
    const longest=body.reduce((max,row)=>Math.max(max,
      ...row[i].split('\n').slice(0,32).map(line=>Math.min(80,line.slice(0,160).length))),
      leafHead[i].length);
    return clamp(longest*fontSize*.57+18,70,240);
  });
  let repeat=[];
  if(horizontalBreak && columns.length>1 && opts.horizontalPageBreakRepeat!==false) {
    const configured=opts.horizontalPageBreakRepeat??0;
    repeat=[...new Set((Array.isArray(configured)?configured:[configured]).map(key=>{
      if(Number.isInteger(key)) return key;
      const index=columns.findIndex(column=>column.field===key);
      return index;
    }).filter(i=>i>=0&&i<columns.length))];
    if(repeat.length===columns.length) repeat=[];
  }
  const sum=widths.reduce((a,b)=>a+b,0);
  if(sum<=availableWidth) {
    // Fill the printable area for narrow tables.
    for(let i=0;i<widths.length;i++) widths[i]*=availableWidth/sum;
  } else if(!horizontalBreak) {
    if(columns.length*28>availableWidth) throw new RangeError(
      'Too many PDF columns for one page. Turn on horizontal pagination or use a larger paper size.');
    const rest=availableWidth-columns.length*28;
    const weighted=widths.reduce((sum,w)=>sum+Math.max(w-28,0),0);
    for(let i=0;i<widths.length;i++) widths[i]=28+(weighted?rest*(widths[i]-28)/weighted:rest/widths.length);
  } else {
    if(repeat.length) {
      const budget=Math.min(availableWidth*.48,availableWidth-30);
      if(repeat.length*28>budget) throw new RangeError(
        'Too many repeated PDF columns for the requested paper size.');
      const total=repeat.reduce((sum,i)=>sum+widths[i],0);
      if(total>budget) {
        const weighted=repeat.reduce((sum,i)=>sum+widths[i]-28,0);
        for(const i of repeat) widths[i]=28+(weighted?(budget-repeat.length*28)*(widths[i]-28)/weighted:0);
      }
    }
    const repeatedWidth=repeat.reduce((sum,i)=>sum+widths[i],0);
    for(let i=0;i<widths.length;i++) {
      if(!repeat.includes(i)) widths[i]=Math.min(widths[i],availableWidth-repeatedWidth-.1);
    }
  }
  // Explicit leaf header widths also cover an empty body: group labels must
  // not influence the table's leaf widths. Check repeated header height
  // conservatively before drawing; unbounded label wrapping must not clip
  // the page or leave no room for a data line.
  const head=bands.depth?[...bandHead,leafHead.map((content,i)=>({content,styles:{cellWidth:widths[i]}}))]:[leafHead];
  if(bands.depth){
    doc.setFont(fontName,'bold');doc.setFontSize(fontSize);
    const line=fontSize*doc.getLineHeightFactor(),rowLimit=pageHeight-tableMargin.top-tableMargin.bottom;
    let height=0;
    for(const row of head){
      let index=0,maxLines=1;
      for(const cell of row){
        const span=cell.colSpan??1,w=widths.slice(index,index+span).reduce((a,b)=>a+b,0);
        const lines=doc.splitTextToSize(cell.content.split('\n'),w-10,{fontSize});
        maxLines=Math.max(maxLines,lines.length);index+=span;
      }
      height+=maxLines*line+10;
    }
    if(height+line+12>rowLimit)throw new RangeError('Grouped PDF headers are too tall for one page. Use shorter titles or a larger paper size.');
  }
  columns.forEach((column,i)=>{
    const alignment=column.pdfAlign ||
      (rawRows.some(row=>typeof row[i]==='number')?'right':'left');
    columnStyles[i]={halign:['left','right','center','justify'].includes(alignment)?alignment:'left',
      cellWidth:widths[i]};
  });
  // AutoTable handles vertical page fragmentation and wraps long cell text.
  // Flat wide grids retain horizontal pagination. Multi-band tables use
  // fixed fit-page leaf widths and only vertical pagination.
  autoTable(doc,{
    head,body,theme:'striped',margin:tableMargin,showHead:opts.repeatHeaders===false?'firstPage':'everyPage',
    styles:{font:fontName,fontStyle:'normal',fontSize,cellPadding:5,overflow:'linebreak',
      textColor:[35,48,71],lineColor:[218,225,232],lineWidth:.3},
    headStyles:{font:fontName,fontStyle:'bold',fillColor:[36,71,102],textColor:[255,255,255]},
    alternateRowStyles:{fillColor:[242,246,250]},
    columnStyles,
    horizontalPageBreak:horizontalBreak,
    ...(repeat.length?{horizontalPageBreakRepeat:repeat}:{}),
    ...(opts.rowPageBreak==='avoid'?{rowPageBreak:'avoid'}:{}),
    willDrawPage:()=>{
      if(titleLines.length) {
        doc.setFont(fontName,'bold');doc.setFontSize(13);doc.setTextColor(35,48,71);
        doc.text(titleLines,margin.left,margin.top+10);
      }
    },
    didDrawPage:data=>{
      if(opts.pageNumbers !== false) {
        doc.setFont(fontName,'normal');doc.setFontSize(8);doc.setTextColor(83,96,110);
        const page=typeof doc.getCurrentPageInfo==='function'?doc.getCurrentPageInfo().pageNumber:data.pageNumber;
        doc.text('Trang '+page,pageWidth-margin.right,pageHeight-10,{align:'right'});
      }
    },
  });
  return cloneBytes(doc.output('arraybuffer'));
}

/** UTF-8 CSV with BOM, RFC-style escaping and spreadsheet injection defense.
 * CSV is not an XLSX substitute and has its own public export functions.
 */
export function createCsv(options) {
  const { rows, columns, opts }=prepare(options,'csv');
  const delimiter=opts.delimiter ?? ',';
  if(typeof delimiter!=='string'||delimiter.length!==1||/["\r\n]/.test(delimiter)) {
    throw new TypeError('CSV delimiter must be one non-quote, non-newline character.');
  }
  const quote=(value)=>{
    const isString=typeof value==='string'||typeof value==='object'&&!validDate(value);
    let s=validDate(value)?value.toISOString():safeString(value);
    if(isString && ( /^[\s\uFEFF]*[=+\-@]/.test(s) || /^[\r\n\t]/.test(s))) s="'"+s;
    return '"'+s.replace(/"/g,'""')+'"';
  };
  const lines=[columns.map(column=>quote(column.title)).join(delimiter)];
  for(const row of rows) lines.push(columns.map(column=>quote(readExportValue(row,column))).join(delimiter));
  return new TextEncoder().encode((opts.bom===false?'':'\uFEFF')+lines.join('\r\n')+'\r\n');
}

function downloadBytes(bytes,fileName,mime,options) {
  if(options.download===false || typeof document==='undefined' ||
     typeof URL==='undefined' || typeof URL.createObjectURL!=='function') return bytes;
  const blob=new Blob([bytes],{type:mime});
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.href=url;link.download=fileName;link.style.display='none';
  try {
    (document.body||document.documentElement).appendChild(link);
    link.click();
  } finally {
    link.remove();
    // Wait for the browser download handoff; revoke promptly thereafter.
    setTimeout(()=>URL.revokeObjectURL(url),30_000);
  }
  return bytes;
}
export async function saveExcel(options,assertCurrent) {
  const bytes=await createExcel(options),opts={...options,...options.excel};
  assertCurrent?.();
  return downloadBytes(bytes,normalizeFilename(opts.fileName,'.xlsx','Grid.xlsx'),
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',opts);
}
export async function savePdf(options,assertCurrent) {
  const bytes=await createPdf(options),opts={...options,...options.pdf};
  assertCurrent?.();
  return downloadBytes(bytes,normalizeFilename(opts.fileName,'.pdf','Grid.pdf'),'application/pdf',opts);
}
export async function saveCsv(options) {
  const bytes=createCsv(options),opts={...options,...options.csv};
  return downloadBytes(bytes,normalizeFilename(opts.fileName,'.csv','Grid.csv'),'text/csv;charset=utf-8',opts);
}
