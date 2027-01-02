// Native CSV settings and encoder, shared independently of Grid rendering.
import {getField,type Path} from './data.js';

export type CsvLineSeparator='\r\n'|'\n'|'\r';
export type CsvLimitMode='reject'|'truncate';
export interface CsvFormatOptions {
 delimiter?:string;
 lineSeparator?:CsvLineSeparator;
 includeUTF8BOM?:boolean;
 /** Legacy alias, affects data cells. Prefer preventFormulaInjection. */
 sanitizeFormulas?:boolean;
 preventFormulaInjection?:boolean;
 maxCellLength?:number;
 maxColumns?:number;
 maxRows?:number;
 /** Default reject. Explicit truncate reports what is omitted. */
 limitMode?:CsvLimitMode;
}
export interface GridCsvConfig {
 delimiter?:CsvFormatOptions['delimiter'];
 lineSeparator?:CsvLineSeparator;
 includeUTF8BOM?:boolean;
 preventFormulaInjection?:boolean;
 maxCellLength?:number;
 maxColumns?:number;
 maxRows?:number;
 limitMode?:CsvLimitMode;
 allPages?:boolean;
 fileName?:string;
 /** Explicit opt-in bound for one verified independent remote read. 1–10000. */
 remoteAllLimit?:number;
}
export type GridCsvScope='page'|'all'|'selection';
export interface GridCsvOptions {
 delimiter?:string;
 lineSeparator?:CsvLineSeparator;
 includeUTF8BOM?:boolean;
 preventFormulaInjection?:boolean;
 maxCellLength?:number;
 maxColumns?:number;
 maxRows?:number;
 limitMode?:CsvLimitMode;
 allPages?:boolean;
 fileName?:string;
 remoteAllLimit?:number;
 scope?:GridCsvScope;
 sanitizeFormulas?:boolean;
 download?:boolean;
}
export interface CsvLimitReport {
 readonly totalRows:number;
 readonly totalColumns:number;
 readonly exportedRows:number;
 readonly exportedColumns:number;
 readonly omittedRows:number;
 readonly omittedColumns:number;
 readonly truncatedCells:number;
}
export interface CsvResult{csv:string;limits:Readonly<CsvLimitReport>}
export interface CsvColumn<T>{field:Path<T>;title?:string;hidden?:boolean}
export interface NormalizedCsvFormat {
 delimiter:string;lineSeparator:CsvLineSeparator;includeUTF8BOM:boolean;safeRows:boolean;safeHeaders:boolean;
 maxCellLength?:number;maxColumns?:number;maxRows?:number;limitMode:CsvLimitMode
}
export interface NormalizedGridCsv {format:NormalizedCsvFormat;scope:GridCsvScope;fileName:string;download:boolean;remoteAllLimit?:number}

const own=(o:object,k:string)=>Object.prototype.hasOwnProperty.call(o,k);
const formatKeys=['delimiter','lineSeparator','includeUTF8BOM','sanitizeFormulas','preventFormulaInjection','maxCellLength','maxColumns','maxRows','limitMode'] as const;
const configKeys=[...formatKeys.filter(k=>k!=='sanitizeFormulas'),'allPages','fileName','remoteAllLimit'] as const;
const optionKeys=[...configKeys,'scope','sanitizeFormulas','download'] as const;
const read=(raw:unknown,allowed:readonly string[]):Record<string,unknown>=>{
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||(Object.getPrototypeOf(raw)!==Object.prototype&&Object.getPrototypeOf(raw)!==null))throw TypeError('Invalid CSV options');
 const out:Record<string,unknown>=Object.create(null);
 for(const key of Reflect.ownKeys(raw)){
  const d=Object.getOwnPropertyDescriptor(raw,key);
  if(typeof key!=='string'||!allowed.includes(key)||!d||!('value' in d))throw TypeError('Invalid CSV option');
  if(d.value!==undefined)out[key]=d.value;
 }return out
};
const bool=(v:unknown,fall:boolean,name:string):boolean=>v===undefined?fall:typeof v==='boolean'?v:invalid(name);
function invalid(name:string):never{throw RangeError('Invalid CSV '+name)}
function integer(v:unknown,max:number,name:string):number|undefined{return v===undefined?undefined:typeof v==='number'&&Number.isSafeInteger(v)&&v>=1&&v<=max?v:invalid(name)}
export function validateCsvFileName(v:unknown):string{if(typeof v!=='string'||!v.trim()||v.length>200||/[\x00-\x1f\x7f\\/:*?"<>|]/.test(v)||v==='.'||v==='..')throw Error('Invalid CSV file name');return v}
function format(o:Record<string,unknown>,configured:boolean):NormalizedCsvFormat{
 const delimiter=o.delimiter===undefined?',':o.delimiter,lineSeparator=o.lineSeparator===undefined?'\r\n':o.lineSeparator,limitMode=o.limitMode===undefined?'reject':o.limitMode;
 if(typeof delimiter!=='string'||Array.from(delimiter).length!==1||delimiter==='"'||delimiter!=='\t'&&/[\p{C}\r\n\u2028\u2029]/u.test(delimiter))throw Error('Unsupported delimiter');
 if(lineSeparator!=='\r\n'&&lineSeparator!=='\n'&&lineSeparator!=='\r')return invalid('lineSeparator');
 if(limitMode!=='reject'&&limitMode!=='truncate')return invalid('limitMode');
 const legacy=bool(o.sanitizeFormulas,true,'sanitizeFormulas'),safe=bool(o.preventFormulaInjection,true,'preventFormulaInjection');
 if(own(o,'sanitizeFormulas')&&own(o,'preventFormulaInjection')&&legacy!==safe)throw Error('Conflicting CSV formula protection options');
 return {delimiter,lineSeparator,includeUTF8BOM:bool(o.includeUTF8BOM,!configured,'includeUTF8BOM'),safeRows:own(o,'preventFormulaInjection')?safe:legacy,safeHeaders:safe,maxCellLength:integer(o.maxCellLength,1_000_000,'maxCellLength')??(configured?32767:undefined),maxColumns:integer(o.maxColumns,10000,'maxColumns')??(configured?1000:undefined),maxRows:integer(o.maxRows,1_000_000,'maxRows')??(configured?1_000_000:undefined),limitMode}
}
/** Snapshot every own key before mounting a Grid. No proxy URL or executable config. */
export function snapshotGridCsvConfig(raw:GridCsvConfig|undefined):Readonly<GridCsvConfig>|undefined{
 if(raw===undefined)return undefined;const o=read(raw,configKeys);format(o,true);bool(o.allPages,false,'allPages');if(o.fileName!==undefined)validateCsvFileName(o.fileName);integer(o.remoteAllLimit,10000,'remoteAllLimit');return Object.freeze({...o}) as Readonly<GridCsvConfig>
}
export function resolveGridCsv(config:Readonly<GridCsvConfig>|undefined,raw:GridCsvOptions,legacyScope:GridCsvScope,forceScope?:GridCsvScope):NormalizedGridCsv{
 const overrides=read(raw,optionKeys),base=config?read(config,configKeys):{},merged={...base,...overrides};
 // One call's legacy alias can explicitly override the configured row protection
 // without disabling the previous protection for headers.
 if(own(overrides,'sanitizeFormulas')&&!own(overrides,'preventFormulaInjection'))delete merged.preventFormulaInjection;
 const fmt=format(merged,config!==undefined),allPages=bool(merged.allPages,false,'allPages'),download=bool(merged.download,true,'download');
 const scope=forceScope??(merged.scope!==undefined?merged.scope:config!==undefined||own(overrides,'allPages')?allPages?'all':'page':legacyScope);
 if(scope!=='page'&&scope!=='all'&&scope!=='selection')throw Error('Invalid export scope');
 if(merged.scope!==undefined&&merged.scope!=='page'&&merged.scope!=='all'&&merged.scope!=='selection')throw Error('Invalid export scope');
 return {format:fmt,scope,fileName:validateCsvFileName(merged.fileName===undefined?(config===undefined?'xom-ui.csv':'Export.csv'):merged.fileName),download,remoteAllLimit:integer(merged.remoteAllLimit,10000,'remoteAllLimit')}
}
const maxCsvBytes=32*1024*1024;
export function validateCsvBytes(csv:string):void{
 if(typeof csv!=='string'||csv.length>maxCsvBytes||new TextEncoder().encode(csv).byteLength>maxCsvBytes)throw Error('CSV output exceeds 32 MiB limit; export a smaller range on the server');
}
function clip(value:string,length:number):string{
 let end=Math.max(0,length);if(end<value.length&&end>0){const code=value.charCodeAt(end-1);if(code>=0xd800&&code<=0xdbff)end--}return value.slice(0,end)
}
function dangerous(x:string):boolean{
 // A leading tab/newline/control + whitespace, ordinary and fullwidth formula
 // markers are treated as text. Actual numeric negatives remain numeric.
 return /^[\s\p{Cc}\p{Cf}]*[=+\-@＝＋－＠]/u.test(x)||/^[\s\p{Cc}\p{Cf}]*[\t\r\n]/u.test(x)
}
function sizeLimit(count:number,max:number|undefined,name:string,mode:CsvLimitMode):number{
 if(max===undefined||count<=max)return count;
 if(mode==='reject')throw Error('CSV '+name+' limit exceeded; increase limit or explicitly set limitMode: truncate');
 return max
}
export function encodeCsv<T extends object>(rows:readonly T[],columns:readonly CsvColumn<T>[],o:NormalizedCsvFormat):CsvResult{
 const visible=columns.filter(c=>!c.hidden),rowCount=sizeLimit(rows.length,o.maxRows,'rows',o.limitMode),columnCount=sizeLimit(visible.length,o.maxColumns,'columns',o.limitMode),cols=visible.slice(0,columnCount);
 let truncatedCells=0,bytes=0;
 const cell=(v:unknown,header:boolean):string=>{
  let x=v instanceof Date?v.toISOString():v==null?'':String(v);
  const protectedText=(header?o.safeHeaders:o.safeRows)&&typeof v!=='number'&&typeof v!=='boolean'&&!(v instanceof Date)&&dangerous(x);
  // Length bound includes the protective quote; prefix can never be removed by clipping.
  const max=o.maxCellLength;if(max!==undefined&&x.length+(protectedText?1:0)>max){
   if(o.limitMode==='reject')throw Error('CSV cell length limit exceeded; increase limit or explicitly set limitMode: truncate');
   x=clip(x,max-(protectedText?1:0));truncatedCells++
  }
  if(protectedText)x="'"+x;
  if(x.length>maxCsvBytes)throw Error('CSV output exceeds 32 MiB limit; export a smaller range on the server');
  return '"'+x.replace(/"/g,'""')+'"'
 };
 const textEncoder=new TextEncoder(),parts:string[]=[];
 const add=(line:string)=>{if(line.length>maxCsvBytes||bytes+line.length>maxCsvBytes)throw Error('CSV output exceeds 32 MiB limit; export a smaller range on the server');bytes+=textEncoder.encode(line).byteLength;if(bytes>maxCsvBytes)throw Error('CSV output exceeds 32 MiB limit; export a smaller range on the server');parts.push(line)};
 if(o.includeUTF8BOM)add('\uFEFF');
 // Bound per-cell and per-line assembly, including hostile long strings and lots of columns.
 function line(values:(column:CsvColumn<T>)=>unknown,header:boolean){let count=0;const cells:string[]=[];for(const c of cols){const value=cell(values(c),header);count+=value.length+o.delimiter.length;if(count>maxCsvBytes)throw Error('CSV output exceeds 32 MiB limit; export a smaller range on the server');cells.push(value)}return cells.join(o.delimiter)}
 add(line(c=>c.title??c.field,true));
 for(let i=0;i<rowCount;i++){add(o.lineSeparator);add(line(c=>getField(rows[i],c.field),false))}
 return {csv:parts.join(''),limits:Object.freeze({totalRows:rows.length,totalColumns:visible.length,exportedRows:rowCount,exportedColumns:columnCount,omittedRows:rows.length-rowCount,omittedColumns:visible.length-columnCount,truncatedCells})}
}
/** Reusable native CSV encoder with explicit limit report. No DOM, transport or downloads. */
export function toCsvWithReport<T extends object>(rows:readonly T[],columns:readonly (CsvColumn<T>|Path<T>)[],options:CsvFormatOptions={}):CsvResult{
 const o=format(read(options,formatKeys),false);return encodeCsv(rows,columns.map(c=>typeof c==='string'?{field:c,title:c}:c),o)
}
