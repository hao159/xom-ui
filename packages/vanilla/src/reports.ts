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
export interface ReportExportPayload<T extends object,O>{readonly scope:ReportScope;rows:T[];columns:ReportColumn<T>[];options:O}
export interface ExportGrid<T extends object> {
  prepareReportExport?(kind:'excel',payload:ReportExportPayload<T,ExcelOptions>):boolean;
  prepareReportExport?(kind:'pdf',payload:ReportExportPayload<T,PdfOptions>):boolean;
  getColumnGroups?():GridColumnGroupState<T>[];
  getExportData(options?:{scope?:ReportScope}):Promise<{rows:T[];columns:GridColumn<T>[]}>;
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
export async function exportGridExcel<T extends object>(grid:ExportGrid<T>, options:ExcelOptions&{scope?:ReportScope;columns?:ReportColumn<T>[]}={}):Promise<Uint8Array>{
  const {scope='page',columns:override,...rest}=options;
  const groups=rest.groupedHeaders===true?grid.getColumnGroups?.()??[]:[];
  const data=await grid.getExportData({scope});
  const paths=columnGroupPaths(groups,data.columns);
  if(scope==='selection'&&override?.some(c=>!data.columns.some(s=>s.field===c.field)))throw Error('Selected report columns must be selected');
  const payload:ReportExportPayload<T,ExcelOptions>={scope,rows:structuredClone(data.rows),columns:(override??reportColumns(data.columns)).map(c=>({...c,exportable:typeof c.exportable==='object'?{...c.exportable}:c.exportable,...(c.headerPath||paths.has(c.field)?{headerPath:(c.headerPath??paths.get(c.field)!).map(b=>({...b}))}:{})})),options:structuredClone(rest)};
  const allowed=grid.prepareReportExport?.('excel',payload)!==false;
  return saveExcel({...payload.options,rows:payload.rows,columns:payload.columns,download:allowed&&rest.download!==false&&payload.options.download!==false});
}
export async function exportGridPdf<T extends object>(grid:ExportGrid<T>, options:PdfOptions&{scope?:ReportScope;columns?:ReportColumn<T>[]}={}):Promise<Uint8Array>{
  const {scope='page',columns:override,...rest}=options;
  const groups=rest.groupedHeaders===true?grid.getColumnGroups?.()??[]:[];
  const data=await grid.getExportData({scope});
  const paths=columnGroupPaths(groups,data.columns);
  if(scope==='selection'&&override?.some(c=>!data.columns.some(s=>s.field===c.field)))throw Error('Selected report columns must be selected');
  const payload:ReportExportPayload<T,PdfOptions>={scope,rows:structuredClone(data.rows),columns:(override??reportColumns(data.columns)).map(c=>({...c,exportable:typeof c.exportable==='object'?{...c.exportable}:c.exportable,...(c.headerPath||paths.has(c.field)?{headerPath:(c.headerPath??paths.get(c.field)!).map(b=>({...b}))}:{})})),options:structuredClone(rest)};
  const allowed=grid.prepareReportExport?.('pdf',payload)!==false;
  return savePdf({...payload.options,rows:payload.rows,columns:payload.columns,download:allowed&&rest.download!==false&&payload.options.download!==false});
}
/** Register optional report actions with a grid that supports custom toolbar actions. */
export function attachGridReports<T extends object>(grid:ExportGrid<T>,opts:{excel?:false|ExcelOptions&{scope?:ReportScope};pdf?:false|PdfOptions&{scope?:ReportScope};onError?:(error:Error)=>void}={}):()=>void{
  if(!grid.addToolbarAction)throw new Error('Grid toolbar actions are unavailable; use exportGridExcel or exportGridPdf directly.');
  let busy=false;const dispose:(()=>void)[]=[];
  const run=async (fn:()=>Promise<Uint8Array>)=>{if(busy)return;busy=true;try{await fn()}catch(error){const e=error instanceof Error?error:new Error(String(error));if(opts.onError)opts.onError(e);else throw e}finally{busy=false}};
  if(opts.excel!==false)dispose.push(grid.addToolbarAction('Excel',()=>run(()=>exportGridExcel(grid,opts.excel||{}))));
  if(opts.pdf!==false)dispose.push(grid.addToolbarAction('PDF',()=>run(()=>exportGridPdf(grid,opts.pdf||{}))));
  return()=>dispose.splice(0).forEach(f=>f());
}
