/**
 * Optional standalone XLSX/PDF reporting module.
 * This module is intentionally not imported by the lightweight core entrypoint.
 * Report dependencies are bundled in this opt-in module, not required by consumers.
 */
import {createExcel as excel,createPdf as pdf,saveExcel as downloadExcel,savePdf as downloadPdf} from './report-engine.js';
import type {GridColumn,GridColumnGroupState} from './grid.js';

export type ReportScope = 'page'|'all'|'selection';
export interface ReportHeaderBand {id:string;title:string}
export interface ReportColumn<T extends object> {
  /** Optional explicit path for grouped Excel/PDF headers. */
  headerPath?:readonly ReportHeaderBand[];
  field:string; title?:string; hidden?:boolean; width?:number|string;
  exportable?:boolean|{excel?:boolean;pdf?:boolean};
  format?:string; excelFormat?:string; excelWidth?:number; pdfWidth?:number;
  wrapText?:boolean; excelAlign?:'left'|'center'|'right'; pdfAlign?:'left'|'center'|'right';
  exportValue?:(row:T,column:ReportColumn<T>)=>unknown; pdfValue?:(row:T,column:ReportColumn<T>)=>unknown;
}
export interface ReportColumnGroup<T extends object>{title:string;columns:readonly (ReportColumn<T>|ReportColumnGroup<T>|string)[];hidden?:boolean;exportable?:boolean|{excel?:boolean;pdf?:boolean}}
export interface CommonReportOptions {
  fileName?:string; title?:string; culture?:string; currency?:string;
  author?:string; creator?:string; subject?:string; download?:boolean;
}
export interface ExcelOptions extends CommonReportOptions {
  sheetName?:string; groupedHeaders?:boolean; filterable?:boolean; freezeHeader?:boolean; alternatingRows?:boolean;
  rowHeight?:number; dateMode?:'local'|'utc';
}
export interface PdfOptions extends CommonReportOptions {
  /** Opt-in group header rows; fit-page mode only (vertical pagination). */
  groupedHeaders?:boolean;
  paperSize?:string; orientation?:'portrait'|'landscape'; landscape?:boolean;
  margin?:string|number|{top?:string|number;right?:string|number;bottom?:string|number;left?:string|number};
  fontSize?:number; scale?:number; repeatHeaders?:boolean;pageNumbers?:boolean;
  horizontalPageBreak?:boolean; horizontalPageBreakRepeat?:false|string|number|(string|number)[];
  rowPageBreak?:'auto'|'avoid'; missingGlyphPolicy?:'replace'|'error';
  font?:{regular:string|Uint8Array|ArrayBuffer;bold?:string|Uint8Array|ArrayBuffer};
}
export interface DataReport<T extends object> { rows:readonly T[]; columns:readonly (ReportColumn<T>|ReportColumnGroup<T>|string)[]; }
/** allPages is opt-in. An independent complete remote record read requires an explicit cap. */
export interface GridReportConfig {scope?:ReportScope;allPages?:boolean;remoteAllLimit?:number}
export type GridExcelConfig = ExcelOptions & GridReportConfig;
export type GridPdfConfig = PdfOptions & GridReportConfig;
export type GridExcelExportOptions<T extends object> = GridExcelConfig & {columns?:ReportColumn<T>[]};
export type GridPdfExportOptions<T extends object> = GridPdfConfig & {columns?:ReportColumn<T>[]};
export interface GridReportReadOptions {scope:ReportScope;remoteAllLimit?:number}
export interface GridReportData<T extends object> {rows:T[];columns:GridColumn<T>[]}
export interface GridReportProvider<T extends object>{excel:(options:GridExcelExportOptions<T>)=>Promise<Uint8Array>;pdf:(options:GridPdfExportOptions<T>)=>Promise<Uint8Array>}
export interface ReportExportPayload<T extends object,O>{readonly scope:ReportScope;rows:T[];columns:ReportColumn<T>[];options:O;/** Same completion promise for the native PDF operation. */readonly promise?:Promise<Uint8Array>}
export interface ExportGrid<T extends object> {
  prepareReportExport?(kind:'excel',payload:ReportExportPayload<T,ExcelOptions>):boolean;
  prepareReportExport?(kind:'pdf',payload:ReportExportPayload<T,PdfOptions>):boolean;
  getColumnGroups?():GridColumnGroupState<T>[];
  getExportData(options?:{scope?:ReportScope}):Promise<GridReportData<T>>;
  withReportData?<R>(request:GridReportReadOptions,consume:(data:GridReportData<T>,current:()=>void)=>Promise<R>):Promise<R>;
  registerReportExports?(provider:GridReportProvider<T>):()=>void;
  saveAsExcel?(options?:GridExcelExportOptions<T>):Promise<Uint8Array>;
  saveAsPDF?(options?:GridPdfExportOptions<T>):Promise<Uint8Array>;
  addToolbarAction?(label:string,handler:()=>void|Promise<void>):()=>void;
}
export function createExcel<T extends object>(data:DataReport<T>&ExcelOptions):Promise<Uint8Array>{return excel(data)}
export function createPdf<T extends object>(data:DataReport<T>&PdfOptions):Promise<Uint8Array>{return pdf(data)}
export function saveExcel<T extends object>(data:DataReport<T>&ExcelOptions):Promise<Uint8Array>{return downloadExcel(data)}
export function savePdf<T extends object>(data:DataReport<T>&PdfOptions):Promise<Uint8Array>{return downloadPdf(data)}
function reportColumns<T extends object>(columns:readonly GridColumn<T>[]):ReportColumn<T>[] {
  // Native column formats are display callbacks; never implicitly execute arbitrary DOM templates or formatted cells.
  return columns.map(column=>({field:column.field,title:column.title,width:column.width,hidden:column.hidden}));
}
function columnGroupPaths<T extends object>(groups:readonly GridColumnGroupState<T>[],columns:readonly GridColumn<T>[]):Map<string,ReportHeaderBand[]>{
 const result=new Map<string,ReportHeaderBand[]>(),byId=new Map(groups.map(g=>[g.id,g]));
 for(const c of columns){const candidates=groups.filter(g=>g.visibleFields.includes(c.field));if(!candidates.length)continue;
  const leaf=candidates.find(g=>!candidates.some(child=>child.parentId===g.id));if(!leaf)throw Error('Invalid report header groups');
  const chain:ReportHeaderBand[]=[],seen=new Set<number>();let g:GridColumnGroupState<T>|undefined=leaf;
  while(g){if(seen.has(g.id)||!g.visibleFields.includes(c.field)||chain.length>=5)throw Error('Invalid report header groups');seen.add(g.id);chain.unshift({id:'grid-'+g.id,title:g.title});if(g.parentId===null)break;g=byId.get(g.parentId);if(!g)throw Error('Invalid report header groups')}
  if(chain.length!==candidates.length)throw Error('Invalid report header groups');result.set(c.field,chain);
 }
 return result;
}
/** Keep the two public spellings consistent and reject conflicting intent. */
function reportScope(options:GridReportConfig):GridReportReadOptions {
 const {scope,allPages,remoteAllLimit}=options;
 if(scope!==undefined&&!['page','all','selection'].includes(scope)||allPages!==undefined&&typeof allPages!=='boolean'||scope!==undefined&&allPages!==undefined&&(scope==='all')!==allPages||remoteAllLimit!==undefined&&(!Number.isSafeInteger(remoteAllLimit)||remoteAllLimit<1||remoteAllLimit>10000))throw RangeError('Invalid report scope or remoteAllLimit');
 return {scope:scope??(allPages?'all':'page'),remoteAllLimit}
}
function runReport<T extends object,R>(grid:ExportGrid<T>,request:GridReportReadOptions,consume:(data:GridReportData<T>,current:()=>void)=>Promise<R>):Promise<R>{
 if(grid.withReportData)return grid.withReportData(request,consume);
 if(request.remoteAllLimit!==undefined&&request.scope==='all')return Promise.reject(Error('Bounded remote report requires native Grid'));
 return Promise.resolve().then(()=>grid.getExportData({scope:request.scope})).then(data=>consume(data,()=>{}))
}
function snapshotReportColumns<T extends object>(columns:ReportColumn<T>[]|undefined):ReportColumn<T>[]|undefined{if(columns===undefined)return;if(!Array.isArray(columns))throw TypeError('Invalid report columns');return columns.map(c=>({...c,exportable:typeof c.exportable==='object'?{...c.exportable}:c.exportable,...(c.headerPath?{headerPath:c.headerPath.map(b=>({...b}))}:{})}))}
function reportPayload<T extends object,O extends ExcelOptions|PdfOptions>(grid:ExportGrid<T>,data:GridReportData<T>,scope:ReportScope,override:ReportColumn<T>[]|undefined,rest:O):ReportExportPayload<T,O>{
 const groups=rest.groupedHeaders===true?grid.getColumnGroups?.()??[]:[],paths=columnGroupPaths(groups,data.columns);
 if(scope==='selection'&&override?.some(c=>!data.columns.some(s=>s.field===c.field)))throw Error('Selected report columns must be selected');
 return {scope,rows:structuredClone(data.rows),columns:(override??reportColumns(data.columns)).map(c=>({...c,exportable:typeof c.exportable==='object'?{...c.exportable}:c.exportable,...(c.headerPath||paths.has(c.field)?{headerPath:(c.headerPath??paths.get(c.field)!).map(b=>({...b}))}:{})})),options:structuredClone(rest)}
}
function validateReportPayload<T extends object>(request:GridReportReadOptions,payload:ReportExportPayload<T,ExcelOptions|PdfOptions>){
 if(request.scope==='all'&&request.remoteAllLimit!==undefined&&(!Array.isArray(payload.rows)||!Array.isArray(payload.columns)||payload.rows.length>request.remoteAllLimit||payload.rows.length*payload.columns.length>250000))throw RangeError('Bounded report exceeds explicit row or 250,000 cell limit')
}
export function exportGridExcel<T extends object>(grid:ExportGrid<T>, options:GridExcelExportOptions<T>={}):Promise<Uint8Array>{
 try{
  const request=reportScope(options),{scope:_scope,allPages:_all,remoteAllLimit:_cap,columns,...raw}=options,override=snapshotReportColumns(columns),rest=structuredClone(raw);
  return runReport(grid,request,async(data,current)=>{
   current();const payload=reportPayload(grid,data,request.scope,override,rest);
   const allowed=grid.prepareReportExport?.('excel',payload)!==false;
   current();validateReportPayload(request,payload);
   return downloadExcel({...payload.options,rows:payload.rows,columns:payload.columns,download:allowed&&rest.download!==false&&payload.options.download!==false,excel:undefined,pdf:undefined},current)
  })
 }catch(error){return Promise.reject(error)}
}
export function exportGridPdf<T extends object>(grid:ExportGrid<T>, options:GridPdfExportOptions<T>={}):Promise<Uint8Array>{
 try{
  const request=reportScope(options),{scope:_scope,allPages:_all,remoteAllLimit:_cap,columns,...raw}=options,override=snapshotReportColumns(columns),rest=structuredClone(raw);
  // Construct the promise before starting provider I/O. The first-party PDF
  // callback can observe this exact completion promise, not a progress proxy.
  let resolve!:(bytes:Uint8Array)=>void,reject!:(error:unknown)=>void;
  const completion=new Promise<Uint8Array>((yes,no)=>{resolve=yes;reject=no});
  void runReport(grid,request,async(data,current)=>{
   current();const payload={...reportPayload(grid,data,request.scope,override,rest),promise:completion};
   const allowed=grid.prepareReportExport?.('pdf',payload)!==false;
   current();validateReportPayload(request,payload);
   return downloadPdf({...payload.options,rows:payload.rows,columns:payload.columns,download:allowed&&rest.download!==false&&payload.options.download!==false,excel:undefined,pdf:undefined},current)
  }).then(resolve,reject);return completion
 }catch(error){return Promise.reject(error)}
}
/** Register the first-party optional native report methods without adding toolbar UI. */
const enabled=new WeakMap<object,{refs:number;dispose:()=>void}>();
export function enableGridReports<T extends object>(grid:ExportGrid<T>):()=>void{
 if(!grid.registerReportExports)throw Error('Native Grid report registration unavailable');
 let binding=enabled.get(grid);if(!binding){binding={refs:0,dispose:grid.registerReportExports({excel:opts=>exportGridExcel(grid,opts),pdf:opts=>exportGridPdf(grid,opts)})};enabled.set(grid,binding)}
 binding.refs++;let closed=false;
 return()=>{if(closed)return;closed=true;if(!--binding!.refs){enabled.delete(grid);binding!.dispose()}}
}
/** Register optional report actions with a grid that supports custom toolbar actions. */
export function attachGridReports<T extends object>(grid:ExportGrid<T>,opts:{excel?:false|GridExcelExportOptions<T>;pdf?:false|GridPdfExportOptions<T>;onError?:(error:Error)=>void}={}):()=>void{
 if(!grid.addToolbarAction)throw new Error('Grid toolbar actions are unavailable; use exportGridExcel or exportGridPdf directly.');
 let busy=false;const dispose:(()=>void)[]=[];
 const run=async (fn:()=>Promise<Uint8Array>)=>{if(busy)return;busy=true;try{await fn()}catch(error){const e=error instanceof Error?error:new Error(String(error));if(opts.onError)opts.onError(e);else throw e}finally{busy=false}};
 try{
  if(grid.registerReportExports)dispose.push(enableGridReports(grid));
  if(opts.excel!==false)dispose.push(grid.addToolbarAction('Excel',()=>run(()=>grid.saveAsExcel?grid.saveAsExcel(opts.excel||{}):exportGridExcel(grid,opts.excel||{}))));
  if(opts.pdf!==false)dispose.push(grid.addToolbarAction('PDF',()=>run(()=>grid.saveAsPDF?grid.saveAsPDF(opts.pdf||{}):exportGridPdf(grid,opts.pdf||{}))));
 }catch(error){dispose.reverse().forEach(f=>f());throw error}
 return()=>dispose.splice(0).reverse().forEach(f=>f());
}
