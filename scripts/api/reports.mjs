import {parseDeclarations,matching,splitMembers} from './declarations.mjs';
// Only add to an edition whose optional reporting entrypoint and Grid bridge
// have passed integration verification; not part of alpha.1 or legacy.
const descriptors=new Map();
function add(scope,lines){
 for(const line of lines.trim().split('\n')){
  const [key,description,defaultValue,example,...remark]=line.split('¦');
  descriptors.set(scope+'.'+key,{description,defaultValue:defaultValue||undefined,example:example||undefined,remark:remark.join('¦')||undefined});
 }
}
add('ReportColumn',`
headerPath¦Đường dẫn nhóm cột dùng khi groupedHeaders bật; tối đa năm tầng, ID và tiêu đề phải nhất quán.¦Không có¦headerPath:[{id:'customer',title:'Khách hàng'}]
field¦Đường dẫn dữ liệu cần xuất; không dùng render DOM của Grid.¦Bắt buộc¦field:'amount'
title¦Tiêu đề cột trong báo cáo.¦field¦title:'Số tiền'
hidden¦Cột ẩn không xuất theo mặc định.¦false¦hidden:false
width¦Chiều rộng chung, có thể dùng riêng excelWidth/pdfWidth.¦¦width:180
exportable¦Bật/tắt xuất cột hoặc theo định dạng.¦true với cột hiện¦exportable:{excel:true,pdf:false}
format¦Format số/ngày phổ biến của report engine.¦¦format:'{0:n0}'
excelFormat¦Mã định dạng số/ngày Excel; ưu tiên format.¦¦excelFormat:'#,##0'
excelWidth¦Chiều rộng Excel theo ký tự.¦¦excelWidth:20
pdfWidth¦Chiều rộng cột PDF, pt.¦¦pdfWidth:100
wrapText¦Bật xuống dòng ô Excel.¦¦wrapText:true
excelAlign¦Căn trái/giữa/phải trong XLSX.¦¦excelAlign:'right'
pdfAlign¦Căn trái/giữa/phải trong PDF.¦¦pdfAlign:'right'
exportValue¦Tính giá trị dữ liệu xuất riêng, không gọi template DOM.¦¦exportValue:row=>row.amount
pdfValue¦Tính giá trị riêng cho PDF.¦¦pdfValue:row=>String(row.amount)+' ₫'
`);
add('CommonReportOptions',`
fileName¦Tên file khi lưu/download; create* trả bytes.¦Grid.xlsx hoặc Grid.pdf¦fileName:'orders.xlsx'
title¦Tiêu đề báo cáo tùy chọn.¦Không có¦title:'Báo cáo đơn hàng'
culture¦Culture định dạng số/ngày.¦vi-VN khi không có culture khác¦culture:'vi-VN'
currency¦Mã tiền tệ định dạng.¦Theo culture¦currency:'VND'
author¦Metadata tác giả của tài liệu.¦¦author:'Bộ phận kế toán'
creator¦Metadata ứng dụng tạo báo cáo.¦¦creator:'Xóm UI'
subject¦Metadata chủ đề.¦¦subject:'Đơn hàng'
download¦false trả bytes thay vì mở tải file khi dùng save/exportGrid.¦true khi save/exportGrid¦download:false
`);
add('ExcelOptions',`
sheetName¦Tên worksheet.¦Data¦sheetName:'Đơn hàng'
groupedHeaders¦Xuất Excel với các hàng nhóm cột mergeCells thực; filter/freeze dùng hàng tên cột cuối.¦false¦groupedHeaders:true
filterable¦Bật worksheet autofilter.¦true¦filterable:true
freezeHeader¦Cố định hàng tiêu đề.¦true¦freezeHeader:true
alternatingRows¦Màu hàng xen kẽ.¦true¦alternatingRows:true
rowHeight¦Chiều cao hàng pt.¦18¦rowHeight:18
dateMode¦local giữ giờ local hiển thị; utc dùng UTC. Excel không lưu timezone.¦local¦dateMode:'local'
`);
add('PdfOptions',`
groupedHeaders¦Xuất PDF với header nhiều tầng theo ID nhóm, cột lá nguyên vẹn.¦false¦groupedHeaders:true¦Khi có band thực, chỉ fit-page chiều ngang; horizontalPageBreak:true từ chối, lặp header theo chiều dọc.
paperSize¦Khổ giấy.¦a4¦paperSize:'A4'
orientation¦Hướng giấy portrait/landscape.¦portrait¦orientation:'landscape'
landscape¦Cờ hướng ngang.¦false¦landscape:true
margin¦Lề số pt, chuỗi đơn vị hoặc object theo cạnh.¦28 pt¦margin:'12mm'
fontSize¦Cỡ chữ pt, giới hạn 6–18.¦9¦fontSize:10
scale¦Hệ số scale.¦1¦scale:1
repeatHeaders¦Lặp header qua trang.¦true¦repeatHeaders:true
pageNumbers¦Hiện số trang.¦true¦pageNumbers:true
horizontalPageBreak¦Chia bảng phẳng rộng qua nhiều trang ngang.¦true cho PDF phẳng¦horizontalPageBreak:true¦Khi groupedHeaders có band thực, phải bỏ hoặc dùng false.
horizontalPageBreakRepeat¦Cột khóa lặp lại ở trang ngang; false, field/index hoặc mảng.¦0¦horizontalPageBreakRepeat:'id'
rowPageBreak¦auto hoặc avoid; avoid ưu tiên giữ hàng liền.¦auto¦rowPageBreak:'avoid'
missingGlyphPolicy¦error báo glyph thiếu; replace thay bằng '?'.¦error¦missingGlyphPolicy:'replace'
font¦TTF regular/bold có quyền nhúng; string Base64 hoặc bytes.¦Font Latin/Vietnamese nhúng sẵn¦font:{regular:fontTTF,bold:fontBoldTTF}¦Không cam kết CJK, RTL, complex shaping hoặc emoji.
`);
add('PdfOptions.margin',`
top¦Lề trên pt/đơn vị.¦28 pt¦top:'12mm'
right¦Lề phải pt/đơn vị.¦28 pt¦right:24
bottom¦Lề dưới pt/đơn vị.¦28 pt¦bottom:'10mm'
left¦Lề trái pt/đơn vị.¦28 pt¦left:24
`);
add('PdfOptions.font',`
regular¦Font TTF thường có quyền nhúng.¦¦regular:fontTTF
bold¦Font TTF đậm có quyền nhúng.¦¦bold:fontBoldTTF
`);
add('ReportColumn.exportable',`excel¦Có xuất cột trong XLSX hay không.¦Theo cột¦excel:true
pdf¦Có xuất cột trong PDF hay không.¦Theo cột¦pdf:false`);
add('DataReport',`
rows¦Mảng dữ liệu nguồn; không tự tải qua network.¦Bắt buộc¦rows:orders
columns¦Tên field, ReportColumn hoặc nhóm ReportColumnGroup lồng nhau.¦Bắt buộc¦columns:[{field:'id',title:'Mã'},{field:'amount',excelFormat:'#,##0'}]
`);
add('ExportGrid',`
getColumnGroups¦Metadata nhóm cột tùy chọn phục vụ groupedHeaders; không tự tải dữ liệu.
getExportData¦Grid bridge trả rows/columns của scope page hoặc all (all chỉ local). Promise.¦scope:page¦const data=await grid.getExportData({scope:'page'});¦Remote toàn bộ DB không được tự tải.
addToolbarAction¦Tùy chọn đăng ký nút toolbar trả function tháo nút; bắt buộc để attachGridReports.¦¦const detach=grid.addToolbarAction('Xuất',()=>exportGridExcel(grid));\ndetach();
`);
add('Functions',`
createExcel¦Tạo bytes XLSX thật từ DataReport và ExcelOptions, không mở download.¦¦const bytes=await createExcel({rows:orders,columns:['id','name','amount'],sheetName:'Đơn hàng'});¦XLSX giữ kiểu number/boolean/date; chuỗi formula không là công thức.
createPdf¦Tạo bytes PDF thật có text từ DataReport/PdfOptions, không mở download.¦¦const bytes=await createPdf({rows:orders,columns:['id',{title:'Khách',columns:['name','city']}],groupedHeaders:true,orientation:'landscape',title:'Báo cáo'});¦Font mặc định có tiếng Việt, lỗi glyph báo rõ nếu không replace.
saveExcel¦Tạo XLSX và download trong browser; download:false nhận bytes.¦¦await saveExcel({rows:orders,columns:['id','amount'],fileName:'orders.xlsx'});
savePdf¦Tạo PDF và download trong browser; download:false nhận bytes.¦¦await savePdf({rows:orders,columns:['id','amount'],fileName:'orders.pdf'});
exportGridExcel¦Hỗ trợ groupedHeaders:true cho header nhóm nhiều tầng. Xuất dữ liệu Grid qua getExportData; dùng field/title/width/hidden, không gọi DOM render.¦scope:page¦await exportGridExcel(grid,{scope:'page',groupedHeaders:true,fileName:'orders.xlsx'});¦scope:'all' với remote cần remoteAllLimit 1–10000 và nonvirtual record page đã xác minh; lớn hơn cần server job riêng.
exportGridPdf¦Xuất PDF của Grid, hỗ trợ groupedHeaders:true (fit-page); có thể truyền ReportColumn override.¦scope:page¦await exportGridPdf(grid,{scope:'page',groupedHeaders:true,fileName:'orders.pdf',landscape:true});¦scope:'all' remote cần cap explicit; horizontalPageBreak:true không hỗ trợ khi có band.
attachGridReports¦Đăng ký nút Excel/PDF qua grid.addToolbarAction; trả detach function, khóa chạy đồng thời một lần.¦Excel và PDF bật mặc định¦const detach=attachGridReports(grid,{excel:{scope:'page',fileName:'orders.xlsx'},pdf:false,onError:error=>console.error(error)});\n// Khi không cần:\ndetach();¦Grid phải có custom toolbar API, các thao tác cần permission backend như mọi export.
`);
add('attachGridReports.opts',`excel¦false để không gắn nút Excel, hoặc ExcelOptions + scope.¦{}¦excel:{scope:'page',fileName:'orders.xlsx'}
pdf¦false để không gắn nút PDF, hoặc PdfOptions + scope.¦{}¦pdf:false
onError¦Callback nhận lỗi export.¦¦onError:error=>console.error(error)`);
function nestedExample(scope,fragment,name){
 const pdf=scope.startsWith('PdfOptions'),fn=pdf?'createPdf':'createExcel';
 if(scope==='PdfOptions'&&name==='groupedHeaders')return "const bytes=await createPdf({rows:orders,columns:['id',{title:'Khách hàng',columns:['customer','city']}],groupedHeaders:true,orientation:'landscape'});";
 if(scope==='ExcelOptions'&&name==='groupedHeaders')return "const bytes=await createExcel({rows:orders,columns:['id',{title:'Khách hàng',columns:['customer','city']}],groupedHeaders:true});";
 if(scope==='ReportColumn'&&name==='headerPath')return `const bytes=await createExcel({rows:orders,columns:[{field:'customer',${fragment}}],groupedHeaders:true});`;
 if(scope==='ReportHeaderBand')return `const band={${name==='id'?"title:'Khách hàng'":"id:'customer'"},${fragment}};`;
 if(scope==='ReportColumnGroup')return `const columnGroup={${name==='title'?"columns:['customer','city']":name==='columns'?"title:'Khách hàng'":"title:'Khách hàng',columns:['customer','city']"},${fragment}};`;
 if(scope==='ReportColumn')return `const bytes=await createExcel({rows:orders,columns:[{${name==='field'?'':"field:'amount',"}${fragment}}]});`;
 if(scope==='ReportColumn.exportable')return `const bytes=await createExcel({rows:orders,columns:[{field:'amount',exportable:{${fragment}}}]});`;
 if(scope.startsWith('GridReport')||scope.startsWith('GridExcel')||scope.startsWith('GridPdf'))return `await grid.${scope.startsWith('GridPdf')?'saveAsPDF':'saveAsExcel'}({${fragment}});`;
 if(scope==='DataReport')return `// Một phần DataReport\nconst data={${fragment}};`;
 if(scope==='attachGridReports.opts')return `const detach=attachGridReports(grid,{${fragment}});`;
 let value=fragment;
 if(scope==='PdfOptions.margin')value='margin:{'+fragment+'}';
 if(scope==='PdfOptions.font')value='font:{'+fragment+'}';
 return `const bytes=await ${fn}({rows:orders,columns:['id','amount'],${value}});`;
}
export function reportsComponent(reportDeclaration,edition){
 const {declarations,functions}=parseDeclarations(reportDeclaration.replace(/^export declare /gm,'export '));
 const c={id:'reports',name:'Reports · Excel/PDF',family:'Báo cáo (opt-in)',summary:'Module XLSX/PDF độc lập, không import vào core. Scope all local hoặc bounded remote record pages; page/window remote hữu hạn. Các định dạng file thật và font Việt đã test.',docs:['native-reports','native-feature-matrix'],init:"const bytes=await createExcel({rows:orders,columns:['id','name','amount'],sheetName:'Đơn hàng'});",importPath:'@hao159/xom-ui-vanilla/reports',demoPath:'native-preview/grid-report-methods.html',members:[]};
 const seen=new Set();
 function addMember(source,m,category,key=m.name){
  const url=`${edition.edition}/reports/${category}/${key}.html`;if(seen.has(url))return;seen.add(url);
  const info=descriptors.get(source+'.'+m.name)||{};
  const example=info.example?(category==='configuration'&&source!=='ExportGrid'?nestedExample(source,info.example,m.name):info.example):undefined;
  c.members.push({url,key,title:key,name:m.name,source,category,signature:m.signature,description:info.description||m.comment||'Kiểu công khai của module report; xem hướng dẫn tích hợp.',defaultValue:info.defaultValue,example:example?.replaceAll('\\n','\n'),remark:info.remark,status:'Native '+edition.version+' · Reports opt-in',optional:m.optional,component:c.id,componentName:c.name});
  if(category==='configuration'&&m.kind==='options'){
   const colon=m.signature.indexOf(':'),i=m.signature.indexOf('{',colon);if(i>=0&&!m.signature.slice(colon,i).includes('(')){
    const close=matching(m.signature,i);if(close>i)for(const n of splitMembers(m.signature.slice(i+1,close)))addMember(source+'.'+m.name,n,category,key+'.'+n.name);
   }
  }
 }
 const summary={ReportHeaderBand:'ID ổn định và tiêu đề nhóm dùng trong XLSX/PDF bands.',ReportColumnGroup:'Nhóm ReportColumn lồng nhau; XLSX/PDF groupedHeaders là opt-in, PDF nhóm chỉ fit-page.',ReportExportPayload:'Snapshot rows/columns/options có thể chỉnh trước khi xuất.',ReportScope:'page cho trang/window hiện tại; all local hoặc remote có cap explicit; selection các hàng/cột đã chọn.',ReportColumn:'Cấu hình cột xuất độc lập với template DOM.',CommonReportOptions:'Các chọn lựa được Excel/PDF kế thừa.',ExcelOptions:'Option XLSX (kế thừa CommonReportOptions).',PdfOptions:'Option PDF (kế thừa CommonReportOptions).',DataReport:'Mảng rows và columns truyền cho create/save helpers.',GridReportConfig:'Phạm vi chung cho Grid XLSX/PDF và giới hạn remote all explicit.',GridExcelConfig:'ExcelOptions và GridReportConfig.',GridPdfConfig:'PdfOptions và GridReportConfig.',GridExcelExportOptions:'Cấu hình XLSX per-call cộng override cột.',GridPdfExportOptions:'Cấu hình PDF per-call cộng override cột.',GridReportReadOptions:'Phạm vi read đã chuẩn hóa và cap remote.',GridReportData:'Snapshot rows/cột tách rời đã xác minh.',GridReportProvider:'Bridge provider opt-in first-party, hai method và completion Promise.',ExportGrid:'Hợp đồng Grid bridge để module báo cáo gọi getExportData và toolbar.'};
 for(const name of Object.keys(summary)){
  const decl=declarations.get(name);if(!decl)throw Error('Reports declaration missing '+name);
  c.members.push({key:name,name,title:name,source:name,category:'types',url:`${edition.edition}/reports/types/${name}.html`,signature:decl.signature,description:summary[name],status:'Native '+edition.version+' · Reports opt-in',component:c.id,componentName:c.name});
  for(const m of decl.members)addMember(name,m,'configuration',name+'.'+m.name);
 }
 for(const name of ['createExcel','createPdf','saveExcel','savePdf','exportGridExcel','exportGridPdf','enableGridReports','attachGridReports']){
  const fn=functions.get(name);if(!fn)throw Error('Reports export missing '+name);addMember('Functions',fn,'functions');
 }
 for(const m of c.members)if(m.category==='types')m.related=c.members.filter(n=>n!==m&&n.source===m.name).map(n=>n.url);
 return c;
}

add('ReportHeaderBand',`id¦ID nhóm khác nhau; tiền tố xom-direct: dành cho nhóm tự sinh.¦¦id:'customer'
title¦Tiêu đề nhóm literal.¦¦title:'Khách hàng'`);
add('ReportColumnGroup',`title¦Tiêu đề nhóm.¦¦title:'Khách hàng'
columns¦Các cột con/nested group.¦¦columns:['customer','city']
hidden¦Ẩn nhóm trừ khi cột con explicit exportable.¦false¦hidden:false
exportable¦Bật hoặc tắt theo format.¦¦exportable:{excel:true,pdf:false}`);
add('ReportExportPayload',`scope¦Scope đã kiểm tra: page, local all, bounded remote all hoặc selection.
rows¦Rows tách khỏi dữ liệu Grid thật.
columns¦Cột lá tách biệt với headerPath tùy chọn.
options¦Options báo cáo tách biệt.
promise¦Native PDF event có chính completion Promise được trả từ grid.saveAsPDF.`);

add('Functions',`enableGridReports¦Đăng ký provider first-party cho grid.saveAsExcel / grid.saveAsPDF, không gắn toolbar. Trả hàm detach độc lập; lần cuối hủy report pending.¦¦const detach=enableGridReports(grid); await grid.saveAsExcel(); detach();¦Import từ @hao159/xom-ui-vanilla/reports hoặc classic XomUIVanillaReports. Core không tự nạp report.`);
add('GridReportConfig',`scope¦page mặc định, all hoặc selection; không mâu thuẫn với allPages.¦page¦scope:'page'
allPages¦True chọn toàn bộ query, local hoặc cap remote explicit.¦false¦allPages:true
remoteAllLimit¦Số hàng giới hạn cho một independent verified remote record read; 1–10000, tối đa 250000 ô, nonvirtual.¦undefined¦remoteAllLimit:500`);
add('GridExcelExportOptions',`columns¦Override explicit cột xuất, giữ an toàn dữ liệu theo app.¦Cột hiển thị¦columns:[{field:'amount',excelFormat:'#,##0'}]`);
add('GridPdfExportOptions',`columns¦Override explicit cột PDF, giữ quyền dữ liệu của app.¦Cột hiển thị¦columns:[{field:'amount',pdfAlign:'right'}]`);
