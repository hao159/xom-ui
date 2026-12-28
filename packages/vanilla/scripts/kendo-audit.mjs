// Maps published API identifiers to independent native behavior, not proprietary code.
// No automatic name-matching is used to award coverage.
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const inv=JSON.parse(await readFile(root+'docs/KENDO-API-INVENTORY.json','utf8'));
const evidence={grid:'tests/browser.test.mjs, tests/phase3.browser.mjs, tests/parity.test.mjs, tests/remote-batch.test.mjs, tests/cells.test.mjs, tests/fill.test.mjs, tests/detail.test.mjs, tests/layout.test.mjs, tests/distinct.test.mjs',datasource:'tests/unit.test.mjs, tests/parity.test.mjs, tests/browser.test.mjs, tests/remote-batch.test.mjs, tests/datasource.test.mjs, tests/schema.test.mjs',date:'tests/widgets3.test.mjs, tests/parity.test.mjs',choice:'tests/widgets3.test.mjs, tests/parity.test.mjs, tests/choice-paging.test.mjs, tests/choice-range.test.mjs',numeric:'tests/widgets3.test.mjs'};
const C=(native,why='Đã có hành vi native; không cam kết kiểu tham số jQuery.')=>({status:'native',native,why});
const P=(native,why)=>({status:'partial',native,why});
const N=(why)=>({status:'not-applicable',native:'',why});
const rules={};
function put(component,kind,status,list,why){for(const name of list.split(/\s+/).filter(Boolean))rules[[component,kind,name].join('.')]=status(name,why)}
function map(component,kind,entries){for(const [key,value] of Object.entries(entries))rules[[component,kind,key].join('.')]=value}
put('grid','configuration',C,'height persistSelection search sortable');
map('grid','configuration',{columns:P('columns','Cột đơn và template callback; nested header chưa.'),groupable:P('groupable','Nhóm từ menu; chưa kéo vào group panel.'),reorderable:P('reorderable / rowReorderable','Pointer và keyboard cột/hàng local; remote row order và nested config còn thiếu.'),resizable:P('resizable','Resize cột/hàng nonvirtual, chưa mọi nested options.'),pageable:P('pageable','Numeric/first/last/size/jump/info/refresh; chưa toàn bộ tùy chọn.'),selectable:P('selectable','Chọn hàng theo ID hoặc vùng ô; phạm vi cell là page phẳng settled, chưa virtual/grouped.')});
map('grid','configuration',{
 dataSource:P('dataSource','DataSource native hoặc mảng; không nhận Kendo DataSource/observable.'),
 filterable:P('filterMode / setColumnFilter','Menu, row, debounce và checkbox distinct local/server provider; chưa mọi nested options.'),
 columnMenu:P('Menu native','Sort, condition/checkbox filter, columns, group, pin, auto-fit; chưa toàn bộ nested options.'),
 editable:P('editable','Popup/inline/incell, local và remote paged transaction; remote virtual batch và nested tùy chọn còn thiếu.'),
 scrollable:P('virtual','Cuộn local/remote flat/grouped; chưa mọi hành vi scrollable của Kendo.'),
 csv:P('exportCsv','Xuất page/all local, remote window/page; chưa tùy chọn đầy đủ.'),
 excel:P('reports.exportGridExcel','Reports tải riêng; chưa mọi tùy chọn workbook.'),
 pdf:P('reports.exportGridPdf','Reports tải riêng; chưa mọi tùy chọn PDF.'),
 toolbar:P('toolbar / addToolbarAction','Toolbar có nút mặc định và custom action, không dùng template jQuery.'),
 noRecords:P('emptyText','Thông báo empty/error/loading; không có toàn bộ template.'),
 navigatable:P('keyboard navigation','Điều hướng hàng, ô, Shift+mũi tên và edit; chưa toàn bộ phím.'),
 size:P('setTheme density','Compact/normal, không cùng tên và mọi kích thước.'),
 width:P('CSS host','Kích thước qua DOM host, chưa option width.'),
 mobile:P('responsive CSS','Viewport responsive, chưa chế độ mobile chuyên biệt.')
});
put('grid','methods',C,'clearSelection destroy hideColumn lockColumn refresh resizeColumn showColumn unlockColumn');
map('grid','methods',{
 items:P('items()','Trả DOM rows đã render, không jQuery.'),autoFitColumn:C('autoFitColumn(field)','Đo cột đang render.'),autoFitColumns:C('autoFitColumns(fields?)','Batch autofit các cột chỉ định hoặc visible.'),
 dataItem:P('dataItem(id)','Theo ID ổn định / record đang tải, thay vì DOM/jQuery row.'),
 editCell:P('editCell(id, field)','ID + field, nonvirtual, không DOM jQuery.'),editRow:P('editRow(id)','ID ổn định, row đã tải.'),
 reorderColumn:P('reorderColumn(field,index)','Trật tự tham số native.'),select:P('getSelection / setSelection / selectCells','Chọn hàng hoặc ô theo ID + field, page phẳng.'),
 selectedKeyNames:C('selectedKeyNames()','Stable ID của selection, typed native; cell mode trả unique row IDs.'),getOptions:P('getLayout','Chỉ layout cột JSON-safe, không full options.'),
 setOptions:P('restoreLayout','Chỉ layout cột, không thay đổi mọi option lúc chạy.'),
 cancelChanges:C('cancelChanges()','Hủy lô local/remote có kết quả rõ; không bỏ giao dịch chưa xác nhận.'),saveChanges:C('saveChanges()','Commit lô local hoặc remote callback transaction; editor đang mở phải hoàn tất.'),
 cancelRow:P('cancelEdit','Hủy editor đang hoạt động.'),closeCell:P('cancelEdit','Hủy editor, chưa tương đương toàn bộ commit semantics.'),
 saveAsCSV:P('exportCsv','Trả CSV; toolbar tải xuống.'),saveAsExcel:P('reports.exportGridExcel','Module riêng.'),saveAsPDF:P('reports.exportGridPdf','Module riêng.'),
 scrollToItem:P('scrollToIndex','Chỉ index virtual.'),expandGroup:C('expandGroup(path)','Typed group path conventional local/paged remote hoặc logical grouping.'),collapseGroup:C('collapseGroup(path)','Typed group path conventional local/paged remote hoặc logical grouping.'),
 addRow:C('addRow()','Mở editor create nếu cấu hình hợp lệ.'),removeRow:C('removeRow(id)','Xác nhận xóa bản ghi đã tải theo stable ID.')
});
map('grid','configuration',{allowCopy:P('allowCopy','Sao chép TSV một vùng liên tục đã tải, bảo vệ formula strings; chưa tất cả option Kendo.'),allowPaste:P('allowPaste','Dán atomic local/remote batch; chỉ page phẳng, chưa paste mode và virtual.')});
map('grid','methods',{cellIndex:C('cellIndex(cell)','Index cột hiển thị theo ID + field; DOM/jQuery không cần thiết.'),current:P('currentCell()','Getter ô hiện hành; setter qua selectCells, chưa full keyboard navigation.'),getSelectedData:P('getSelectedData() / getSelectedCellData()','Trả full records + selected column metadata, typed cells riêng; khác signature Kendo, không fetch bản ghi chưa tải.'),copySelectionToClipboard:P('copySelectionToClipboard()','Ghi TSV vùng liên tục, từ thao tác rõ ràng; chưa copy header/row modes.')});
map('grid','methods',{exportSelectedToCSV:C('exportSelectedToCSV()','CSV vùng liên tục hoặc rows đã chọn, chỉ cột được chọn, reject dữ liệu remote chưa tải.'),exportSelectedToExcel:C('reports.exportGridExcel({scope:selection})','XLSX qua optional Reports với cột chọn, không fetch dữ liệu chưa tải.'),disableEditing:C('disableEditing()','Tắt editor đã cấu hình; giữ staged drafts.'),enableEditing:C('enableEditing()','Mở lại editor đã cấu hình, không bỏ validation.')});
map('grid','events',{paste:P('onPaste','Callback nhận IDs/fields đã validate và có thể veto trước atomic stage.')});
map('grid','configuration',{detailTemplate:C('detailTemplate','Nonvirtual detail callback trả text/Node hoặc async disposable content, nested Grid được hỗ trợ.')});
map('grid','methods',{expandRow:C('expandRow(id)','Expand detail stable ID đã tải/hiển thị.'),collapseRow:C('collapseRow(id)','Collapse và hủy/release child detail.')});
map('grid','events',{detailInit:C('onDetailInit','Callback khi content current đã được render, gồm ID/row/host.'),detailExpand:C('onDetailExpand','Callback khi state mở theo ID thay đổi.'),detailCollapse:C('onDetailCollapse','Callback sau explicit collapse.'),groupExpand:P('onGroupExpand','Typed path sau đổi expansion; không event veto.'),groupCollapse:P('onGroupCollapse','Typed path sau đổi expansion; không event veto.')});
map('grid','configuration',{pinnable:P('pinnable','Ghim top/bottom hàng đã tải ở page phẳng nonvirtual, không nhân bản; pinned row template và virtual còn thiếu.')});
map('grid','methods',{pinRows:C('pinRows(ids,side)','Ghim theo stable IDs top/bottom tại current page.'),unpinRows:C('unpinRows(ids)','Bỏ ghim stable IDs.'),stickColumn:P('stickColumn(field,side)','Native sticky pin dùng chung pin model; không phân biệt Telerik locked/sticky internals.'),unstickColumn:P('unstickColumn(field)','Bỏ sticky pin, model native thống nhất.')});
map('grid','events',{rowPin:C('onRowPin','Callback IDs và side khi explicit pin.'),rowUnpin:C('onRowUnpin','Callback IDs khi explicit unpin.'),rowReorder:P('onRowReorder','Actual local source row order change, flat unsorted/unfiltered nonbatch.'),rowResize:C('onRowResize','Height và stable row ID sau resize.'),columnReorder:C('onColumnReorder','Field + old/new canonical indexes.'),columnResize:P('onColumnResize','Field + old/new widths sau thay đổi, pointer move có thể nhiều callbacks.'),columnHide:C('onColumnHide','Field khi explicit hide.'),columnShow:C('onColumnShow','Field khi explicit show.'),columnLock:P('onColumnLock','Explicit lockColumn, native pin left.'),columnUnlock:P('onColumnUnlock','Explicit unlockColumn.'),columnStick:P('onColumnStick','Explicit stickColumn/menu sticky pin.'),columnUnstick:P('onColumnUnstick','Explicit unstickColumn/menu.')});
map('grid','events',{filter:C('onFilter','Typed field/filter callback, false veto trước apply.'),columnMenuInit:C('onColumnMenuInit','Callback first menu render sau tạo host.'),columnMenuOpen:C('onColumnMenuOpen','Callback khi menu mở.'),filterMenuInit:C('onFilterMenuInit','Callback sau xây controls mỗi submenu mount.'),filterMenuOpen:C('onFilterMenuOpen','Callback sau mở condition/distinct panel.')});
map('grid','fields',{columns:P('getColumns','Bản sao metadata.'),dataSource:C('dataSource'),table:N('DOM internal; không expose jQuery private wrappers.'),tbody:N('Dùng items() hoặc DOM được render.'),thead:N('DOM internal.'),lockedHeader:N('Native sticky columns, không có bảng locked riêng.'),lockedTable:N('Native sticky columns, không có bảng locked riêng.'),lockedContent:N('Native sticky columns, không có bảng locked riêng.')});
map('grid','events',{change:P('onSelectionChange','IDs, không event object Kendo.')});
put('datasource','configuration',C,'data aggregate filter group pageSize sort');
map('datasource','configuration',{batch:P('batch:true + commitBatch','Local staged hoặc remote paged atomic contract; virtual / legacy Model chưa tương đương.'),transport:P('transport.read | read callback','GET/POST JSON, URLSearchParams, parameterMap, headers, abort; mutation vẫn commitBatch contract hoặc callbacks, chưa toàn bộ CRUD config.'),serverPaging:P('read callback + Query','Server tự xử lý offset/take.'),serverSorting:P('read callback + Query','Server tự sort.'),serverFiltering:P('read callback + Query','Server tự filter.'),serverGrouping:P('read + groupedRead','Contract typed, logical range riêng.'),serverAggregates:P('read response aggregates','Server tính toàn tập đã lọc.'),schema:P('DataSchema + RecordSchema','Response parse/selectors, typed scalar model, defaults/required/nullable/readonly/validation/ID; chưa observable model và logical groups schema.'),page:C('page / page(n)','Initial page và typed getter/setter.')});
put('datasource','methods',C,'aggregate filter group page pageSize read sort total totalPages');
map('datasource','methods',{at:P('at(index)','Local source hoặc remote page đã tải.'),get:P('get(id)','Local source hoặc remote page đã tải, không fetch toàn DB.'),indexOf:P('indexOf(id)','Theo stable ID thay vì observable Model.'),view:P('view()','Snapshot page hoặc group tree; scope group local khác Kendo.')});
map('datasource','methods',{add:C('add(row)','Stable ID local hoặc staged remote batch.'),insert:P('insert(row) / insert(index,row)','Local indexed/append, remote append stage; không observable model.'),remove:P('remove(id)','Stable ID local hoặc staged remote batch.'),data:P('data() / data(rows)','Local source clone and replacement; remote loaded page only.'),fetch:C('fetch(callback?)','Dùng settled hoặc in-flight page, callback snapshot sau verified read.'),query:P('query getter / setQuery','Typed descriptor, không method Kendo.'),aggregates:C('aggregates()','Cloned aggregate metadata của verified snapshot.'),hasChanges:C('hasChanges','Kiểm tra cả lô local hoặc remote staged.'),cancelChanges:C('cancelChanges','Hủy lô local/remote có kết quả rõ; chặn khi uncertain.'),sync:C('sync','Local commit hoặc một remote atomic request, giữ requestId bất biến.'),skip:C('skip()','Offset descriptor hiện tại.')});
map('datasource','class-methods',{create:C('DataSource.create','Array/options/existing native DataSource factory.')});
map('datasource','methods',{pushCreate:P('pushCreate(rows)','Atomic external local insert, no draft; remote refresh separate.'),pushUpdate:P('pushUpdate(rows)','Atomic update existing local ID; remote not guessed.'),pushDestroy:P('pushDestroy(ids)','Atomic local remove by stable ID.'),pushInsert:P('pushInsert(index,row)','Local indexed push without dirty draft.'),pushMove:P('pushMove(id,index)','Local stable-ID move; no remote state guess.')});
map('datasource','events',{change:C('on(change)','Typed action + cloned snapshot.'),error:C('on(error)','Request kind/id and error.'),requestStart:C('on(requestStart)','Cancellable remote logical request, no provider on veto.'),requestEnd:C('on(requestEnd)','Paired success/error/abort/cancel/uncertain outcome.'),sync:C('on(sync)','Committed local batch or verified remote receipt; no uncertain success.'),push:P('on(push)','Atomic external local update event, remote refresh not push event.')});
for(const n of ['datepicker','datetimepicker']){
 put(n,'configuration',C,'readonly disableDates min max label');map(n,'configuration',{culture:P('culture','Locale calendar; chưa full locale parse.'),format:P('format','3 pattern ngày; datetime HH:mm.'),value:P('value / setValue','Date|null typed.')});
 if(n==='datetimepicker')map(n,'configuration',{interval:P('timeInterval','Bước điều chỉnh phút; chưa time-list API đầy đủ.')});
 put(n,'methods',C,'close destroy enable readonly min max open');
 map(n,'methods',{value:P('value() / setValue(value)','Getter và setter tách riêng.'),setOptions:P('setBounds / enable / setReadonly','Chưa dynamic mọi option.')});
 if(n==='datetimepicker')map(n,'methods',{toggle:C('toggle')});
 map(n,'events',{change:P('onChange','Date|null payload.'),close:P('onClose','Callback native không có event veto.'),open:P('onOpen','Callback native không có event veto.')});
 map(n,'fields',{options:N('Không expose option object private.')});
}
for(const n of ['dropdownlist','multiselect','autocomplete','combobox']){
 put(n,'configuration',C,'label placeholder minLength readonly');
 map(n,'configuration',{dataSource:P('items / dataSource / read / paged','Native mapped records, lookup callback hoặc bounded page provider; chưa native DataSource instance/observable.'),dataTextField:C('dataTextField','Own-property path cho native record source hoặc mapChoices().'),dataValueField:C('dataValueField','Own-property path với stable typed IDs.'),delay:P('debounceMs','Delay gõ text.'),enable:P('disabled / enable()','Native option tên khác.'),value:P('value / setValue','Kiểu khác tùy widget.'),virtual:P('virtual / paged.scroll','Local DOM windowing, revision-checked remote logical scroll, bounded range cache + selected label resolver. Kendo index valueMapper/reposition selected value chưa tương đương.'),filter:P('filter + ignoreCase','Local contains/startswith/endswith/eq, paged query chuyển operator/case; chưa filter:none UI.'),ignoreCase:C('ignoreCase','Native local matching và explicit paged query flag.'),height:P('virtual.maxHeight','Giới hạn list virtual; chưa option height chung.'),size:P('setTheme density','Compact/normal.')});
 if(n==='multiselect')map(n,'configuration',{maxSelectedItems:P('maxSelected','Giới hạn số IDs native.')});
 put(n,'methods',C,'close destroy enable focus open readonly search toggle');
 map(n,'methods',{dataItem:P('dataItem(index?)','Choice typed, loaded list.'),dataItems:P('dataItems / resolveSelection','Selected known choices, off-page resolver; chưa raw original record.'),items:P('getItems','Rows/choices đã tải, không trả jQuery list nodes.'),select:P('select(index,emit)','Chỉ index loaded, setter không phát change mặc định.'),text:P('text()','Getter label, không setter.'),value:P('value()/setValue()','Getter setter riêng.'),refresh:P('refresh()','Reload current accepted term/page then resolve missing selected labels.'),setDataSource:C('setDataSource','Atomic source switch local records/choices/lookup/paged, abort stale reads and selection resolves.')});
 map(n,'events',{change:P('onChange','Native typed value.'),close:P('onClose','Callback native không có event veto.'),open:P('onOpen','Callback native không có event veto.'),dataBound:P('onDataBound','Verified current page/list sau lookup.'),select:P('onSelect','Choice callback có thể veto UI bằng false.'),filtering:C('onFiltering','Cancellable query before new search/debounce, no request on veto.')});
 for(const name of ['options','list','ul','tagList','span','filterInput'])map(n,'fields',{[name]:N('DOM native, không expose jQuery internals.')});
 map(n,'fields',{input:C('input')});
}
put('numerictextbox','configuration',C,'culture decimals label max min placeholder step value');
map('numerictextbox','configuration',{restrictDecimals:P('strict parser','Reject phần thập phân không hợp lệ, không mô phỏng Kendo input restrictions.'),round:P('rounding half-away-from-zero','Luôn normalize theo decimals.'),size:P('theme density','Compact/normal.')});
put('numerictextbox','methods',C,'destroy enable');
map('numerictextbox','methods',{readonly:P('setReadonly','Tên native.'),value:P('value()/setValue()','Getter/setter riêng.')});
map('numerictextbox','events',{change:P('onChange','Native number|null.')});
const labels={native:'Có (native)',partial:'Một phần / chuyển đổi',gap:'Chưa có', 'not-applicable':'Không áp dụng'};
const rows=[];for(const [component,{source,members}] of Object.entries(inv.components)){
 const ids=new Set();for(const m of members){const key=component+'.'+m.kind+'.'+m.name;if(ids.has(key))throw Error('Duplicate API '+key);ids.add(key);
 const r=rules[key]??{status:'gap',native:'',why:'Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận.'};rows.push({...m,component,...r,evidence:r.status==='native'||r.status==='partial'?evidence[component]??(component.includes('date')?evidence.date:evidence.choice):''});}
}
const counts=Object.fromEntries(Object.keys(labels).map(k=>[k,rows.filter(x=>x.status===k).length]));
const esc=v=>String(v).replaceAll('|','\\|').replaceAll('\n',' ');
let md='# Ma trận API Kendo → Xóm UI Vanilla (Alpha.13)\n\nĐối chiếu **'+rows.length+' mục API cấp đầu** tại các API index chính thức của Kendo UI for jQuery ngày '+inv.retrieved+'. Đây chỉ là danh mục định danh và link tham chiếu, không sao chép mã hay tài liệu triển khai Telerik. Các API của Kendo có thể có nhiều cấu hình lồng nhau; cần audit tiếp từng nhánh.\n\n';
md+='Không phải drop-in jQuery compatibility. **Có (native)** = hành vi chính đã có đường kiểm thử trong component, **Một phần** = cần adapter hoặc giới hạn, **Chưa** = chưa xác nhận, **Không áp dụng** = internals jQuery/khác kiến trúc. Không tính tỉ lệ "full parity" từ số API cấp đầu.\n\n';
md+='| Component | Có (native) | Một phần/chuyển đổi | Chưa | Không áp dụng | Tổng |\n|---|---:|---:|---:|---:|---:|\n';
for(const c of Object.keys(inv.components)){const rr=rows.filter(r=>r.component===c);md+='| '+c+' | '+Object.keys(labels).map(k=>rr.filter(x=>x.status===k).length).join(' | ')+' | '+rr.length+' |\n'}
md+='| **Tổng** | '+Object.keys(labels).map(k=>counts[k]).join(' | ')+' | '+rows.length+' |\n\n';
for(const [component,info] of Object.entries(inv.components)){md+='## '+component+'\n\n[Nguồn API index chính thức]('+info.source+').\n\n| Nhóm API | API Kendo | Trạng thái | Xóm UI / giới hạn |\n|---|---|---|---|\n';for(const row of rows.filter(r=>r.component===component))md+='| '+esc(row.kind)+' | ['+esc(row.name)+']('+row.source+') | '+labels[row.status]+' | '+esc((row.native?row.native+' · ':'')+row.why)+' |\n';md+='\n'}
md+='## Các đợt triển khai tiếp theo\n\n1. Remote batch transaction đã có pha Alpha.4 cho paged Grid; còn virtual batch, nested transport/model contract và production integration.\n2. Advanced Grid: cell range/copy/paste/drag-fill, detail/hierarchy, row pin/reorder, drag column group, events cancellable, menu checkbox distinct.\n3. Widgets: Alpha.12 bounded remote option pages/value resolver, mapping/source reset; Alpha.13 logical remote choice scroll with revisions. Tiếp theo index value mapper/cascading/templates/masks/locale/accessibility.\n4. DataSource schema/HTTP read đã có Alpha.11; mở rộng model lifecycle/CRUD, offline, state query lưu có version và validation; không tự tạo SQL từ field client.\n5. Firefox/WebKit, bàn phím, screen reader và thiết bị thật. Phải có test hồi quy trước khi đánh dấu hỗ trợ.\n';
const output=JSON.stringify({retrieved:inv.retrieved,scope:inv.scope,counts,rows},null,2)+'\n';
if(process.argv.includes('--check')){if(await readFile(root+'docs/KENDO-API-AUDIT.json','utf8')!==output||await readFile(root+'docs/KENDO-API-AUDIT.md','utf8')!==md)throw Error('Kendo parity catalogue stale');}
else{await writeFile(root+'docs/KENDO-API-AUDIT.json',output);await writeFile(root+'docs/KENDO-API-AUDIT.md',md)}
console.log('Kendo top-level audit:',rows.length,counts);
