// Explicit nested method-option pages. Never infer options from return types or
// arbitrary function arguments: each entry requires its actual public
// declaration to include the exact option and expected signature.
const members=[
 ['datasource','methods','setQuery','read','read?: boolean','true','read:false đổi descriptor, hủy read cũ và xóa data/total/groups/aggregates để tránh stale. Consumer phải read/readWindow lại; không coi snapshot trống (settled:false) này là zero-results đã xác minh.','await ds.setQuery({filter:{field:"name",operator:"contains",value:"An"}},{read:false});'],
 ['datasource','methods','WindowStore.constructor','pageSize','pageSize?: number','100','Số record mỗi cache page.','const cache=new WindowStore(ds,()=>{}, {pageSize:100});'],
 ['datasource','methods','WindowStore.constructor','maxPages','maxPages?: number','5','Số page tối đa giữ trong cache.','const cache=new WindowStore(ds,()=>{}, {maxPages:5});'],
 ['datasource','methods','WindowStore.constructor','maxInFlight','maxInFlight?: number','2','Số range requests đồng thời, provider cần tôn trọng AbortSignal.','const cache=new WindowStore(ds,()=>{}, {maxInFlight:2});'],
 ['grid','methods','GroupedWindowStore.reset','keepExpansion','keepExpansion?: boolean','false','Cho giữ paths group đã mở khi reset cache.','groupedWindow.reset({keepExpansion:true});'],
 ['grid','methods','GroupedWindowStore.reset','keepRevision','keepRevision?: boolean','false','Giữ revision khi reset rõ ràng; nếu backend đã đổi dữ liệu, refresh để lấy revision mới.','groupedWindow.reset({keepExpansion:true,keepRevision:true});'],
 ['grid','methods','getExportData','scope',"scope?: 'page' | 'all'",'page','page cho trang hoặc visible virtual records; all chỉ local. Remote all bị từ chối.','const result=await grid.getExportData({scope:"page"});'],
 ['grid','methods','exportCsv','scope',"scope?: GridCsvScope",'legacy page; theo GridCsvConfig nếu đã khai báo','Chọn page/window đã xác minh, local all, selection hoặc remote all có giới hạn rõ ràng.','const csv=await grid.exportCsv({scope:"all"});'],
 ['grid','methods','exportCsv','delimiter','delimiter?: string',',','Một ký tự in được hoặc tab, không dùng quote/ký tự xuống dòng/điều khiển.','const csv=await grid.exportCsv({delimiter:";"});'],
 ['grid','methods','exportCsv','sanitizeFormulas','sanitizeFormulas?: boolean','true','Alias cũ chỉ áp dụng cho ô dữ liệu; dùng preventFormulaInjection để cấu hình cả header lẫn dữ liệu.','const csv=await grid.exportCsv({sanitizeFormulas:true});'],
 ['grid','functions','toCsv','delimiter','delimiter?: string',',','Ký tự phân tách cột.','const csv=toCsv(orders,["id","name"],{delimiter:";"});'],
 ['grid','functions','toCsv','sanitizeFormulas','sanitizeFormulas?: boolean','true','Prefix chuỗi bắt đầu ký tự công thức.','const csv=toCsv(orders,["id","name"],{sanitizeFormulas:true});'],
 ['reports','functions','attachGridReports','excel','excel?: false | GridExcelExportOptions<T>','{}','false không gắn nút Excel; object cấu hình xlsx và scope.','const detach=attachGridReports(grid,{excel:{scope:"page",fileName:"orders.xlsx"}});'],
 ['reports','functions','attachGridReports','pdf','pdf?: false | GridPdfExportOptions<T>','{}','false không gắn nút PDF; object cấu hình PDF và scope.','const detach=attachGridReports(grid,{pdf:false});'],
 ['reports','functions','attachGridReports','onError','onError?: (error: Error) => void','Không có','Callback nhận lỗi optional report actions.','const detach=attachGridReports(grid,{onError:error=>console.error(error)});'],
 ['reports','functions','exportGridExcel','scope','scope?: ReportScope','page','Scope page/window hoặc local all, selection, bounded remote all.','await exportGridExcel(grid,{scope:"page"});'],
 ['reports','functions','exportGridExcel','columns','columns?: ReportColumn<T>[]','Cột từ Grid','Override danh sách cột xuất với report descriptors.','await exportGridExcel(grid,{columns:[{field:"amount",excelFormat:"#,##0"}]});'],
 ['reports','functions','exportGridPdf','scope','scope?: ReportScope','page','Scope page/window hoặc local all, selection, bounded remote all.','await exportGridPdf(grid,{scope:"page"});'],
 ['reports','functions','exportGridPdf','columns','columns?: ReportColumn<T>[]','Cột từ Grid','Override danh sách ReportColumn cho PDF.','await exportGridPdf(grid,{columns:[{field:"amount",pdfAlign:"right"}]});'],
 ...['exportGridExcel','exportGridPdf'].flatMap(method=>[
  ['reports','functions',method,'allPages','allPages?: boolean','false','True chọn tất cả bản ghi của query; remote chỉ khi explicit bounded nonvirtual.','await '+method+'(grid,{allPages:true,remoteAllLimit:500});'],
  ['reports','functions',method,'remoteAllLimit','remoteAllLimit?: number','undefined','Explicit remote row limit 1–10000; 250000 cells, no virtual/logical all.','await '+method+'(grid,{scope:"all",remoteAllLimit:500});']
 ]),
 ...['saveAsExcel','saveAsPDF'].flatMap(method=>[
  ['grid','methods',method,'scope','scope?: ReportScope','page','Page, local all hoặc selection; full remote explicit bounded only.','await grid.'+method+'({scope:"page"});'],
  ['grid','methods',method,'allPages','allPages?: boolean','false','True chọn tất cả bản ghi của query; remote chỉ khi explicit bounded nonvirtual.','await grid.'+method+'({allPages:true,remoteAllLimit:500});'],
  ['grid','methods',method,'remoteAllLimit','remoteAllLimit?: number','undefined','Explicit remote row limit 1–10000; 250000 cells, no virtual/logical all.','await grid.'+method+'({scope:"all",remoteAllLimit:500});']
 ])
];
export function appendMethodOptionPages(edition) {
 let count=0;
 for(const [component,cat,parentKey,name,signature,defaultValue,description,example] of members){
  const c=edition.components.find(x=>x.id===component),parent=c?.members.find(m=>m.category===cat&&m.key===parentKey);
  if(!parent)throw Error('Method option parent not found: '+component+'.'+parentKey);
  // Some declarations reuse a named options interface rather than inline
  // fields. Only accept an explicit verified type member for these public
  // parents; preserve their previous discoverable method-option URLs.
  const named=component==='grid'&&parentKey==='exportCsv'?'GridCsvOptions':component==='grid'&&parentKey==='toCsv'?'CsvFormatOptions':null;
  const reportType=(component==='reports'&&['exportGridExcel','exportGridPdf'].includes(parentKey)||component==='grid'&&['saveAsExcel','saveAsPDF'].includes(parentKey))?(parentKey.toLowerCase().includes('excel')?'GridExcelExportOptions':'GridPdfExportOptions'):null;
  const reportScope=reportType&&parent.signature.includes('options?: '+reportType)&&edition.components.find(x=>x.id==='reports')?.members.find(m=>m.category==='configuration'&&m.source===(name==='columns'?reportType:'GridReportConfig')&&m.name===name);
  const typed=reportScope||named&&parent.signature.includes('options?: '+named)&&c.members.find(m=>m.category==='configuration'&&m.source===named&&m.name===name);
  if(!parent.signature.includes(name+'?')&&!(typed&&typed.optional))throw Error('Method option signature missing: '+parentKey+'.'+name);
  const key=parentKey+'.'+name,url=`${edition.edition}/${component}/configuration/${key}.html`;
  const entry={key,title:key,name,source:parentKey+' options',category:'configuration',url,signature:typed?typed.signature:signature,description,defaultValue,example,optional:true,status:'Native '+edition.version,component,componentName:c.name,related:[parent.url]};
  if(c.members.some(m=>m.url===url))throw Error('Duplicate nested method option '+url);
  c.members.push(entry);parent.related=[...(parent.related||[]),url];count++;
 }
 return count;
}
