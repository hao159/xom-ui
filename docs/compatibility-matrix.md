# Ma trận tương thích và nghiệm thu — Hao UI

Tài liệu nghiên cứu các hành vi được mô tả công khai của Kendo UI for jQuery. Mục tiêu là giảm công chuyển ứng dụng, không phải tái phân phối Kendo Grid thương mại. Đây là checklist kỹ thuật, viết độc lập từ yêu cầu hành vi; không phải bản sao tài liệu hoặc mã nguồn Telerik. Bản Hao UI sử dụng tên API riêng cho Grid; widget Core dùng lại bản Apache-2.0 chính thức. Không khẳng định tương thích toàn bộ hay chứng nhận của Progress/Telerik.

**Trạng thái:** `C` yêu cầu lõi thực tế; `A` nâng cao; `S` chuyên biệt. `Có` = có nguồn cụ thể được kiểm tra, chưa đồng nghĩa mọi tổ hợp đạt; `Đạt` = test cụ thể đã chạy thực tế; `Chưa kiểm` = cần chạy test; `Thiếu` = chưa có hoặc chỉ mô phỏng; `Ngoài phạm vi` = có chủ ý chưa cung cấp. Các trạng thái sẽ đối chiếu mã nguồn ở cuối; bảng yêu cầu dưới đây không tự xác nhận tính năng đã hoạt động.

## 1. Nguồn công khai và giới hạn cấp phép

* [Kendo UI for jQuery — Grid API](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid): tra cấu hình, trường công khai, phương thức, sự kiện.
* [Grid overview](https://www.telerik.com/kendo-jquery-ui/documentation/controls/grid/overview) và [Grid demos](https://demos.telerik.com/kendo-ui/grid/index): hành vi trực quan và tình huống sử dụng.
* [DataSource API](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource): mô hình dữ liệu, transport, query, schema và CRUD.
* [Kendo UI Core GitHub — danh mục thành phần](https://github.com/telerik/kendo-ui-core#features-of-kendo-ui-core), [Core FAQ](https://www.telerik.com/kendo-ui/core-faq): Kendo UI Core là Apache-2.0, gồm DatePicker, DateTimePicker, DropDownList, MultiSelect và DataSource; Grid thương mại không nằm trong Core. Phải giữ LICENSE và NOTICE theo phân phối thực tế của dependency, không nhập bundle thương mại, giao diện/theme hoặc mã Grid có bản quyền thương mại. Việc đối chiếu tài liệu API không cấp quyền sao chép triển khai của Telerik. Tên sản phẩm chỉ nhằm mô tả khả năng di chuyển.
* [Persist selection](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/persistselection), [Virtual scrolling](https://www.telerik.com/kendo-jquery-ui/documentation/controls/grid/scrolling/virtual-scrolling), [Locked columns](https://www.telerik.com/kendo-jquery-ui/documentation/controls/grid/columns/locked-columns), [Group paging](https://www.telerik.com/kendo-jquery-ui/documentation/controls/grid/grouping/group-paging), [Excel export](https://www.telerik.com/kendo-jquery-ui/documentation/controls/grid/export/excel-export), [PDF export](https://www.telerik.com/kendo-jquery-ui/documentation/controls/grid/export/pdf-export): tính năng có điều kiện và không thể suy ra chỉ từ tên tùy chọn.

## 2. Ma trận hành vi Grid

|ID|Mức|Hành vi cần có, tiêu chí thực tế|Cấu hình/điểm tương thích tham chiếu|
|---|---|---|---|
|G01|C|Khởi tạo trên element jQuery; lấy widget instance, gắn handler cấu hình hoặc bind/unbind; destroy giải phóng toàn bộ listener và widget con.|autoBind, dataSource, height, width, getOptions, setOptions, destroy|
|G02|C|Mảng cục bộ, cấu hình DataSource hoặc DataSource có sẵn. Không làm mất instance gốc, không fetch hai lần; hỗ trợ datasource thay mới.|dataSource, autoBind, setDataSource, refresh, dataBinding, dataBound|
|G03|C|Remote read qua HTTP, parameterMap, transport tùy biến; schema.data/total/model/errors; loading, rỗng, lỗi, retry; chỉ phản ánh kết quả từ yêu cầu mới nhất.|DataSource.read/query, requestStart/requestEnd/error/change, schema|
|G04|C|Server paging/sorting/filtering/grouping/aggregating là các chế độ độc lập. Không lọc/sắp xếp lại một trang đã do server xử lý; tổng record là tổng toàn tập.|serverPaging, serverSorting, serverFiltering, serverGrouping, serverAggregates|
|G05|C|Cột khai báo field/title/width/hidden/attributes/headerAttributes; hiển thị kiểu format số, tiền, ngày, boolean; dữ liệu lồng; encoding mặc định chống XSS.|columns, columns.field, format, template, encoded, attributes, headerTemplate, encodeTitles|
|G06|C|Cho callback template và mẫu template an toàn; action/command tùy biến (đọc đúng model); tab trong cell, aria tên nút; không biến dữ liệu thô thành HTML thực thi.|columns.template, columns.command, columns.headerTemplate, columns.editor|
|G07|C|Sắp xếp đơn, đa cột, bật/tắt từng cột, trực quan thứ tự/chiều; số thực sắp xếp số, Date theo thời gian, không so chuỗi; null nhất quán.|sortable, allowUnsort, columns.sortable, sort|
|G08|C|Lọc theo kiểu string/number/date/bool; phân biệt null/rỗng/0. Operator tương ứng kiểu, clear; hai điều kiện AND/OR và biểu thức lồng; nhiều cột giao nhau.|filterable, filterable.extra, operators, columns.filterable, filter|
|G09|C|Chế độ lọc hàng/ô, menu, multi-checkbox danh sách unique; remote cần API distinct hoặc dataset đủ, không tự suy từ trang đang xem.|filterable.mode, columns.filterable.cell, multi, search, filterMenuInit/Open|
|G10|C|Phân trang đầu/trước/sau/cuối, số trang, page size; thông tin tổng, input/refresh, responsive; trang hiện hành hợp lệ sau delete/filter.|pageable, pageSizes, buttonCount, messages, page|
|G11|C|Search toolbar qua field chọn trước, không mất bộ lọc người dùng; dữ liệu remote search gửi biểu thức server hợp lệ; debounce theo nhu cầu.|search.fields, toolbar search, DataSource.filter|
|G12|C|Chọn hàng đơn/đa, click checkbox, Ctrl/Cmd và Shift, clear; chọn chỉ thay đổi selection chứ không sửa dữ liệu; tránh edit/click command làm mất chọn ngoài ý muốn.|selectable, columns.selectable, select, clearSelection, change, changing|
|G13|C|Nhớ lựa chọn khi đổi trang/sort/filter với ID ổn định; checkbox header phản ánh đúng 'tất cả trang hiện tại', mixed state rõ ràng; ID số và chuỗi không lẫn.|persistSelection, schema.model.id, selectedKeyNames, getSelectedData|
|G14|C|Editor inline, popup và in-cell; text/number/date/bool, editor callback; validate required/range/custom; commit và cancel rõ ràng; giữ bản gốc khi edit thất bại.|editable, columns.editor, columns.editable, editRow, editCell, closeCell, saveRow, cancelRow|
|G15|C|Tạo/sửa/xóa qua DataSource với schema/model và ID server. Hủy create/update/delete đúng; hiện lỗi server, giữ dirty state cho retry; không báo thành công trước khi server xác nhận.|addRow, removeRow, saveChanges, cancelChanges, DataSource.sync/cancelChanges, edit/save/remove|
|G16|C|Batch in-cell, commit hết draft, cancel cả nhóm, không reset thay đổi khi di chuyển trang; session popup/inline có nút save/cancel; dùng đúng DataSource model.|editable mode incell, DataSource.batch, toolbar save/cancel, cellClose, saveChanges|
|G17|C|KGroup một/nhiều field, group panel kéo/bỏ, group header/footer, collapse/expand đúng nhóm; toggle không làm mất dirty record/selection.|groupable, DataSource.group, columns.groupHeaderTemplate/groupFooterTemplate, collapseGroup/expandGroup|
|G18|C|Aggregate count/sum/min/max/average cho toàn tập đã lọc, không chỉ page trừ khi chỉ định. Group aggregate qua từng nhóm, footer, format và null đúng.|DataSource.aggregate, columns.aggregates/footerTemplate, group aggregates|
|G19|C|Resize cột min/max hợp lý, auto-fit nội dung có giới hạn; reorder drag và keyboard; hide/show toggle; lưu lại cấu hình thứ tự/kích thước.|resizable, reorderable, hideColumn/showColumn, resizeColumn, reorderColumn, autoFitColumn(s)|
|G20|C|Header phân tầng/nested columns; colspan/rowspan khớp body, không lệch khi hide/reorder; columnMenu và chooser; giữ aria labels.|columns.columns, columnMenu, columnMenuInit/Open|
|G21|A|Cột cố định/frozen hoặc sticky, không chồng khi horizontal scroll; đầu/cột trái-phải khớp body, phân chiều rộng thực tế; điều kiện frozen phải được tài liệu hóa.|columns.locked, lockColumn/unlockColumn, lockedHeader/lockedTable/lockedContent, sticky/stickColumn|
|G22|C|Height cố định/tự co, vertical/horizontal scroll và header/footer thẳng; kiểm tra khi scrollbar ẩn/hiện; không scroll trang chủ ngoài ý muốn.|scrollable, height, size, columns.width|
|G23|A|Cho chọn cell/khối, copy TSV/CSV và paste dữ liệu tabular phù hợp kiểu; clipboard chỉ theo thao tác người dùng, preview validation, không inject công thức/HTML.|selectable, allowCopy, allowPaste, current, cellIndex, copySelectionToClipboard, paste|
|G24|A|Detail row/child grid mở/đóng đúng record; kích hoạt detailInit theo lifecycle; hủy nested widget khi row/main destroy; giữ edit state hợp lý.|detailTemplate, detailInit/Expand/Collapse, expandRow/collapseRow|
|G25|C|Toolbar button/template/action; thông điệp tiếng Việt và i18n; trạng thái no-records, loading và lỗi không lẫn; tránh DOM query theo nhãn dịch.|toolbar, messages, noRecords, loaderType, statusBarTemplate|
|G26|C|Bàn phím: focus rõ, duyệt cell/hàng, enter edit, Esc cancel, Ctrl/Shift select; screen reader hiểu cột sort, multi-select, input lỗi. Focus ổn định sau render.|navigatable, current, navigate, kendoKeydown, aria-sort, aria-selected|
|G27|C|Xuất CSV có UTF-8 BOM tùy chọn, escape dấu ngoặc kép/dấu phân cách/xuống dòng, formula injection phòng mặc định, header dùng title; chọn row/page/all theo tùy chọn.|csv, saveAsCSV, csvExport, exportSelectedToCSV, columns.exportable|
|G28|C|Xuất XLSX thật (không chỉ đổi extension), giá trị number/date/bool có kiểu thích hợp. Header, tên file/sheet, nhiều cột, hidden/exportable, sự kiện cho custom workbook.|excel, saveAsExcel, excelExport, exportSelectedToExcel|
|G29|A|Xuất PDF thật, font Việt, Unicode, lặp header/trang, khổ/lề/orientation, nội dung dài không bị cắt; phân biệt in trang hiện với allPages.|pdf, saveAsPDF, pdfExport, columns.exportable|
|G30|A|All-pages export không chỉ xuất page đang cache; fetch/stream đầy đủ, giữ sort/filter và trạng thái grid; từ chối rõ khi không thể lấy toàn bộ; áp trần dung lượng/memory.|excel.allPages, csv.allPages, pdf.allPages, dataSource.total, remote export|
|G31|A|Virtual row có chiều cao nhất quán, viewport buffering, cache hợp lý, loading và xử lý request tranh thứ tự; Không tên gọi virtualization nếu vẫn tạo DOM cho mọi record.|scrollable.virtual, scrollToItem, dataSource.range|
|G32|A|Virtual column chỉ render phần cần nhìn; điều kiện kích thước cố định và phối hợp frozen/resize/nested header phải kiểm chứng riêng.|scrollable.virtual mode columns/rows, columns.width|
|G33|A|Endless scrolling tải trang kế tiếp, tránh duplicate/phần tử biến mất; phân biệt endless với virtual recycling.|scrollable.endless, remote paging|
|G34|A|Group paging dữ liệu remote đúng group counts, aggregate, paging group/collapse; không lấy group nửa chừng rồi tự tổng.|groupable, DataSource groupPaging, serverGrouping/serverPaging|
|G35|A|Responsive/mobile adaptive editor/filter, giảm kích thước/navigatable touch; các nút không tràn khung; kiểm tra điện thoại thật sau giả lập.|adaptiveMode, mobile, dataLayoutMode, stackedLayoutSettings|
|G36|A|Row template/alternating template và cell custom; xác định constraint uid để map row, xử lý detail/group/select/edit không hỏng.|rowTemplate, altRowTemplate, dataItem|
|G37|A|Context menu row/cell/column đúng đối tượng, vị trí, điều hướng/đóng bằng bàn phím; menu không bị cắt ngoài viewport.|contextMenu|
|G38|A|Column menu nhiều chức năng sort/filter/visibility/lock; không có menu khi disable; callback nhận element và field tương đương.|columnMenu, columnMenuInit/Open|
|G39|A|Row drag đổi thứ tự model với chỉ số và filter/page giải thích rõ; resize row/pin hàng không phá selection/aggregate/export; không chỉ visual DOM reorder.|rowReorder, rowResize, pinnable, rowPin/Unpin, pinRows/unpinRows, pinnedRowTemplate|
|G40|A|Save/restore state (columns, filter/sort/group/page/selection tùy chọn), tái tạo callback/transport theo code, version cấu hình; không chạy code từ JSON tùy ý.|getOptions/setOptions, DataSource.query|
|G41|A|Highlight cell/value, tìm mục theo ID, chọn theo element hoặc selector; highlight không đổi source data.|highlight/clearHighlight, scrollToItem, dataItem, items|
|G42|S|Các tính năng AI/smart search yêu cầu dịch vụ, schema, quyền và consent; không gửi dữ liệu doanh nghiệp đến bên thứ ba mặc định, không dựng API giả.|ai, smartBox, handleAIResponse, getAIRequest|
|G43|S|Các kết hợp hàng khóa/pin, nested/detail, virtualization, server groups, batch editing và allPages cần test tích hợp riêng; nếu chưa hỗ trợ thì fail rõ thay vì hiển thị sai.|Các tổ hợp các cấu hình trên|

## 3. Giao diện lập trình Grid: phương thức và trường

Bảng này ghi tên để đối chiếu hợp đồng tích hợp, không hàm ý alias tương thích hoàn toàn. Phương thức chưa có không nên stub im lặng. Không nên âm thầm ghi đè plugin thương mại đang tồn tại trên trang.

|Nhóm|Các điểm công khai phải đối chiếu|Mức ưu tiên|
|---|---|---|
|Vòng đời|destroy, getOptions, setOptions, setDataSource, refresh|C|
|DOM/model|dataItem, items, cellIndex, current; columns, dataSource, table, tbody, thead, content, footer, pager|C|
|Chọn/navigate|select, clearSelection, selectedKeyNames, getSelectedData, current, scrollToItem|C/A|
|CRUD|addRow, removeRow, editRow, editCell, closeCell, saveRow, cancelRow, saveChanges, cancelChanges|C|
|Khóa edit|disableEditing, enableEditing|A|
|Cột|hideColumn, showColumn, reorderColumn, resizeColumn, autoFitColumn, autoFitColumns|C|
|Frozen/sticky|lockColumn, unlockColumn, stickColumn, unstickColumn; lockedHeader, lockedTable, lockedContent|A|
|Group/detail|collapseGroup, expandGroup, collapseRow, expandRow|C/A|
|Xuất|saveAsCSV, saveAsExcel, saveAsPDF, exportSelectedToCSV, exportSelectedToExcel|C/A|
|Clipboard|copySelectionToClipboard|A|
|Row pin/highlight|pinRows, unpinRows, highlight, clearHighlight|A|
|AI|getAIRequest, handleAIResponse|S|

Kiểm tra kiểu đối số là ID, field name, number index, DOM element, jQuery object hoặc selector **cho từng** phương thức, không suy ra chung. Kiểm tra đối tượng trả về (jQuery collection, model, array, promise, void) và chainability trước khi thay thư viện ở ứng dụng có plugin sâu.

## 4. Các sự kiện Grid cần được kiểm thử

|Nhóm|Tên sự kiện tham chiếu|Nghiệm thu hành vi|
|---|---|---|
|Vòng đời|dataBinding, dataBound|Không double bind; hủy trước render chỉ ở những event có hợp đồng hủy; dataBound chỉ sau DOM cập nhật.|
|CRUD|beforeEdit, edit, save, saveChanges, cancel, cellClose, remove|payload có model, container/row phù hợp và values nếu có; cancelable events thực sự ngăn thao tác; server lỗi không giả save success.|
|Selection|changing, change|Changing có thể chặn user selection theo hợp đồng, change chỉ khi selection thay đổi do người dùng; programmatic select không được giả phát event nếu contract khác.|
|Sort/filter/page/group|sort, filter, page, group, groupCollapse, groupExpand, filterMenuInit, filterMenuOpen|Gửi descriptor và field/page/group đúng; preventDefault không thay trạng thái; không gọi remote hai lần; filter menu events đúng lifecycle.|
|Cột|columnHide, columnShow, columnResize, columnReorder, columnMenuInit, columnMenuOpen, columnLock, columnUnlock, columnStick, columnUnstick|payload cột/index/width cũ-mới chính xác; resize/reorder không mất edit; không phát hai lần.|
|Child row|detailInit, detailExpand, detailCollapse|dataItem và detail/master row đúng; lifecycle dự đoán được.|
|Bàn phím/clipboard|navigate, kendoKeydown, paste|event mang cell/keyboard context phù hợp; clipboard chỉ khi hành động người dùng, validation trước commit.|
|Export|csvExport, excelExport, pdfExport|payload cho phép can thiệp theo hợp đồng, format thật được sinh; callback lỗi hoặc preventDefault không download nhầm.|
|Hàng|rowReorder, rowResize, rowPin, rowUnpin|ID/indices đúng, event sau khi kết quả nhất quán hoặc trước ở cancelable event theo API.|

Không mặc định mọi sự kiện đều cancelable. Nên chỉ tuyên bố hỗ trợ hủy tại các sự kiện đã có hợp đồng và test riêng, không gọi callback với object rỗng để tạo cảm giác tương thích.

## 5. Bốn input dùng Kendo UI Core chính thức

Core cung cấp trực tiếp các plugin sau. Nên tái sử dụng thay vì tạo bản clone kém hơn; version CSS và JS cùng nhau, một instance jQuery duy nhất, dependency pin/peer tương thích, công khai LICENSE/NOTICE của bản phân phối.

|Widget|Nguồn API chính thức|Tình huống di chuyển phải chạy|
|---|---|---|
|DatePicker|[API](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker)|format/parseFormats/culture, min/max, disableDates, value, enable/readonly, open/close/change; đầu tháng/năm nhuận/ngày ngoài range; giá trị Date chứ không parse tùy tiện theo UTC.|
|DateTimePicker|[API](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker)|Date và giờ trong cùng value, time interval, min/max cả date-time, giờ 00:00/23:59/DST, format/parseFormats, enable/readonly, open/close/change.|
|DropDownList|[API](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist)|dataTextField/dataValueField/valuePrimitive, optionLabel, template, search/filter, autoBind, deferred value, remote DS, cascadeFrom, select/change/dataBound, open/close, item lookup, virtualization nếu package cung cấp.|
|MultiSelect|[API](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect)|array of values, valuePrimitive, autoClose, maxSelectedItems, tag mode/template, placeholder, filtering, remote value mapping/virtualization nếu package cung cấp, select/deselect/change, readonly/enable, keyboard/tag remove.|

**Điều kiện:** Widget Core có API tùy phiên bản. Việc là thành phần miễn phí không xác nhận wrapper đã tải đúng module, theme/culture được nạp hay trường advanced đã được nghiệm thu. Kiểm thử cả npm import (ESM/CJS nếu công bố), JS/CSS trong HTML jQuery trực tiếp, cùng một trang với Hao Grid và trên mobile. Đừng buộc người dùng nâng cấp Kendo thương mại chỉ để dùng bốn input này.

## 6. DataSource local/remote và những bẫy dễ sai

* Mảng truyền thẳng phải có hành vi xác định đối với việc thay đổi dữ liệu và refresh; DataSource là nguồn chân lý, không lưu bản sao độc lập làm mất model UID/change events/dirty state.
* Với serverPaging, total phải từ server; page không thể dùng data.length (chỉ là số phần tử hiện tại). Filter/sort/group/aggregate có thể kết hợp local hoặc server độc lập. Tổ hợp không thể cho kết quả đúng với một page phải được cảnh báo hoặc tài liệu hóa.
* Dùng schema.model.id ổn định cho persistSelection. Row UID có thể đổi khi đọc lại; không dùng index hay data text làm ID và không để lựa chọn lẫn khi datasource thay thế. ID trùng phải được phát hiện; string '01' không mặc nhiên là number 1.
* `transport.read/create/update/destroy`, `parameterMap`, `schema.parse/data/total/errors/model`, `batch`, `autoSync`, `sync`, `cancelChanges`: thử cả custom transport function và HTTP. `requestStart/requestEnd/error/change` đúng thứ tự; rollback/dirty state phục vụ retry khi lỗi. Kiểm tra chính xác các mutation có tác dụng thật; đừng chỉ cập nhật DOM.
* Lọc nhiều điều kiện và nhiều field: không ghi đè filter người dùng khi search toolbar thay đổi. `null`, rỗng, số 0, false và Date cần test khác nhau. Với Date: format culture chỉ hiển thị, không đổi logic kiểu.
* Export: API chính thức Excel mặc định current page; allPages cần lấy đủ dữ liệu phù hợp query. Đừng silently lấy page đang xem khi user chọn all pages. Không suy ra mọi export đều dùng chung tùy chọn; phải ghi rõ contract từng định dạng. Aggregate toàn tập phải do server tính nếu không giữ dataset đầy đủ.
* Remote filter thường không thể biết mọi distinct value từ một page. Nếu UI multi checkboxes hoặc autocomplete dựa trên distinct, cấu hình endpoint riêng hoặc công bố chỉ là lựa chọn của trang hiện tại.
* Khi nhiều truy vấn bất đồng bộ, bỏ kết quả cũ bằng token/sequence (abort nếu có thể). Không mở phiên GET dư do cho cùng event gọi read hai lần. Sau reset/swap datasource không nhận event nguồn cũ.
* Hợp đồng virtualization đòi hỏi chiều cao và kích thước dòng ổn định; official locked columns có ràng buộc chiều cao cố định và độ rộng explicit. Không tuyên bố mọi kết hợp grouping, detail, edit, pin và lock hỗ trợ chỉ vì demo đơn giản chạy.

## 7. An toàn dữ liệu, vận hành và accessibility

1. Render mặc định bằng textContent/HTML escaping; chỉ render raw HTML template khi nhà phát triển bật rõ ràng và ràng buộc trust. Filter/field path không được eval. Chặn prototype pollution (`__proto__`, `prototype`, `constructor`), đặc biệt khi merge config, truy cập nested field và import state.
2. Các CRUD endpoint vẫn cần xác thực, phân quyền record/tenant, bảo vệ CSRF phù hợp, verify input/server business rules; UI không phải security boundary. Không đưa credentials/token ra export/log. Nếu export endpoint tồn tại, áp authorization và row limit; không gọi API ngoài tùy ý.
3. Phòng CSV/Excel formula injection với cell người dùng bắt đầu bằng các ký tự công thức (kể cả whitespace/control leading) nhưng giữ số âm có kiểu number đúng; XLSX cell phải được biểu diễn đúng kiểu dữ liệu. Hỗ trợ escape quote, delimiter, newline và Unicode.
4. Template callback là mã ứng dụng đáng tin, không nhận string code từ server/untrusted JSON; dependency audit, CSP strict, tránh `unsafe-eval` mặc định nếu có thể; Nếu Core template compiler/phiên bản cần CSP concession phải ghi rõ. Không hứa CSP strict khi chưa test.
5. Nút, dialog, menu có nhãn; table header semantic/ARIA, sort status, selection status, focus order, Esc, keyboard edit/cancel, màn lỗi live region; popup không che input/đóng bằng bàn phím; 44px touch target khi có thể, không chỉ rely on màu sắc.
6. Giữ focus sau đổi page/select/edit hoặc chuyển popup; destroy giải phóng DataSource subscriptions, global events, clipboard listener, timers, observer và widget con; fetch/load state không bị treo với lỗi mạng.
7. Adapter browser/global không ghi đè Kendo thương mại đang chạy; alias opt-in có cảnh báo. Client timezone, server UTC/RFC3339 và locale phải được phân biệt. Không tự tải thư viện từ bên ngoài khi chưa cấu hình; CSP/CORS/ngôn ngữ cần document.

## 8. Nghiệm thu migration: bộ test chấp nhận (phải chạy trên bản đóng gói)

Mỗi test có mã để đối chiếu kết quả. Không đánh dấu đạt chỉ vì có phương thức cùng tên hoặc unit test mock toàn bộ logic. Chạy trên một fixture local và một API remote có kiểm soát; lưu SHA/version, browser/OS, log lỗi và test report. API ở cột dưới phải được ánh xạ theo tên thật trong package.

|ID|Kịch bản|Điều phải xác nhận|
|---|---|---|
|T01|npm pack/install trong dự án trống, import JS/CSS; khởi tạo lặp, CDN/HTML script local|Không dependency thương mại; grid và 4 widget hiện thật, cùng 1 jQuery; destroy/init lại không listener dư.|
|T02|Local 137 hàng, page sizes 10/25; sort number/date/string|14 page ban đầu, chuyển size đúng tổng, numeric không lexicographic, clear sort; rows map model.|
|T03|String.contains + number.gte/lte + bool false + Date range; clear một cột/search|AND/OR chính xác, criteria khác giữ lại, 0/false/null không lẫn, trang reset hợp lý.|
|T04|Remote 137 rows, 2 request lệch latency, server flags; distinct filtering|Page/total đúng; network query đúng descriptor; chỉ kết quả mới nhất, không local xử lý lại; lỗi/401/500 có phản hồi và retry.|
|T05|Selection đơn/đa, Ctrl/Shift, checkbox header, chuyển trang, filter bỏ selected rows|ID ổn định, mixed/all states đúng, event đúng số lần, restore khi quay lại; clear thật.|
|T06|In-cell edit sản phẩm (giá number, ngày, bool) + custom editor|Đúng kiểu model; error state và focus; Esc restore, Enter commit; change/save đúng.|
|T07|Inline/popup add/edit/delete với validation required/min/max|Save chỉ khi valid; cancel không đổi record; create ID server đúng; remove xác nhận hoặc preventDefault đúng hợp đồng.|
|T08|Remote batch nhiều edits + new + delete; server từ chối update rồi retry|No duplicate CRUD, không drop dirty state khi fail, sync only once; reset/cancel khôi phục source; error không bị nuốt.|
|T09|Custom transport read/create/update/destroy và schema.errors|Truyền query/model đúng contract; adapter không giả dùng HTTP; error event và loading release.|
|T10|Group 2 field, collapse/expand, filtered total + count/sum/avg/min/max|Group header, repeated groups và footer đúng; aggregate toàn tập không sai khi page 10.|
|T11|Columns resize/reorder, hide/show/column menu, nested headers|Body/header/footer align; toolbars/keyboard focus không bị mất; API getter cho options hợp lý.|
|T12|Horizontal scroll + locked hoặc sticky columns, responsive 390px|Visible frozen column không trùng/mất cell; disable cấu hình không hỗ trợ có thông báo.|
|T13|Detail row child grid, đổi page/destroy/rebuild|Không leak subscriptions/widget; đúng record khi expand; không chạy detailInit khi chưa expand.|
|T14|Save/restore grid options có callback và datasource remote|Query + columns phục hồi, không execute JSON code, không làm mất datasource; unsupported options rõ.|
|T15|CSV Unicode/quotes/newline/formula cells, selected/current/all, hidden/exportable|Đọc lại CSV bằng parser độc lập; phòng formula injection, header và dữ liệu chính xác; không coi file tải xong là đủ.|
|T16|XLSX Unicode numeric/date/boolean + hidden/selection/all remote|Mở workbook bằng thư viện đọc độc lập; header/tên sheet/type/style cơ bản, số dòng/fetch đúng; XLSX thật.|
|T17|PDF nhiều trang, tiếng Việt, dài text và orientation|PDF parse text/font/view render; không mất chữ, trang/header đúng; PDF thật.|
|T18|Remote all-pages 1001 rows, stale query và export bị lỗi|Đủ hàng phù hợp filter/sort; UI vẫn cùng page; giới hạn memory và báo lỗi/cancel, không file partial nhầm.|
|T19|10k rows local + 100k fake remote, viewport scroll/resize nếu công bố virtualization|Đếm DOM rows thay vì chỉ đo thời gian; request bounds, no stale rows; ghi FPS/lượng bộ nhớ thực đo.|
|T20|DatePicker/DateTimePicker với culture vi-VN hoặc vi, leap/min/max, nhập sai|Value và input format đúng; không tự đổi ngày do timezone; change đúng; popup keyboard.|
|T21|DropDownList remote autoBind, valuePrimitive, cascade, search, optionLabel|Đúng text/value, không chọn nhầm ID; lỗi remote; single jQuery instance.|
|T22|MultiSelect remote tag, max, set/clear values, remove, filtering|Array giá trị đúng; change không trùng; keyboard/tag accessibility, không bị cắt popup.|
|T23|Security fixtures: innocuous HTML/text, dangerous keys/URL, formula export|Text không script chạy; không pollute prototype; CSV không mở công thức ngoài ý muốn; safe CSS/DOM.|
|T24|Bàn phím/screen reader semantics, focus, 390×844 và desktop|Có thể thao tác chỉ bàn phím và touch; tab order hợp lý, no overflow trang, aria states đúng.|
|T25|Lifecycle repeat 50 lần, swapping DS, rapid query, rejected event|Không memory/account/listener leak; event cancelable thực sự dừng thao tác, không vô hạn fetch.|

## 9. Hướng dẫn chuyển từng ứng dụng

- Ghi phiên bản Kendo hiện dùng, danh mục các cấu hình grid, template, custom transport, API/events và CSS selectors riêng đang sử dụng. Đối chiếu G/T mã tương ứng, không thay tất cả một lúc.
- Giữ bốn plugin Core chính thức khi không dùng biến thể thương mại. Chuyển một màn CRUD ít rủi ro trước; giữ test server và dataset local. Adapter API là tùy chọn, không yêu cầu thay tất cả selector nếu chưa chứng minh đúng.
- Với màn dữ liệu lớn hoặc báo cáo tài chính, chạy đối chiếu số row, group/aggregate, tín hiệu filter, selection/export và dữ liệu đọc độc lập. Rà soát riêng các rule server và quyền truy cập.
- Sau đó chuyển các màn nhiều cột/locked, popup/detail, batch, export lớn. Đưa lên staging, thử mobile/bàn phím, so kết quả DB. Chỉ bỏ Kendo thương mại sau khi từng màn pass và không còn phụ thuộc commercial components.

## 10. Bảng xác minh implementation/progress

Đang chờ source hoàn tất. Bảng tính năng phía trên là yêu cầu mục tiêu; mọi test T01–T25 chưa tự xác nhận trong tài liệu này, trừ các bằng chứng bổ sung sau đây. Phần dưới sẽ cập nhật phạm vi có thật và các khoảng cách còn lại; không dùng số lượng feature marketing để thay cho kiểm thử.

### 10.1. Kết quả rà soát ban đầu — source Grid ngày 27/12/2026

Kiểm tra độc lập bằng Chromium headless (Linux cloud, viewport 1200 × 800, jQuery + bản Core cài từ npm). Fixture là 4 record giả và transport giả lập; chưa phải hệ thống thật của người dùng. Bundled riêng từ đúng Grid source để phát hiện lỗi trước khi build toàn package. Vì các nhóm đang hoàn thiện song song, kết quả ban đầu dưới đây là lịch sử kiểm thử; trạng thái cuối phải đối chiếu kết quả cập nhật tại 10.3 và báo cáo suite cuối.

|ID|Quan sát từ source ban đầu|Trạng thái đầu|
|---|---|---|
|G01–G04|Khởi tạo và teardown, source instance chính thức, bind/unbind request/change, retry, server flags delegate Core.|Có, chưa kiểm đầy đủ|
|G05–G06|Field/title/format, template interpolation không eval, sanitizer HTML mặc định, custom command/editor callback. Callback trả Node/jQuery được tin cậy; không tương đương toàn bộ Kendo template.|Có một phần, chưa kiểm hết|
|G07|Sort descriptors theo single/multiple/mixed, DataSource áp dụng kiểu.|Có; test tích hợp đầy đủ chờ suite|
|G08–G11|Menu 2 điều kiện/row filter, pager và search toolbar; menu multi-checkbox distinct và nhiều controls filter đặc thù chưa có; kiểm thử kết hợp search+filter phát hiện stale search leaf.|Một phần; lỗi ban đầu (T03)|
|G12–G13|Chọn hàng/cell, Ctrl/Shift, checkbox, persisted ID map; programmatic select/clear. Sự kiện changing thiếu ở bản đầu; cần header chọn toàn trang khi windowing và sort/filter re-render test.|Một phần; lỗi ban đầu (T05)|
|G14–G16|Inline/popup/incell, editor Core, validation, CRUD qua DataSource, sync/cancel. beforeEdit chưa chạy; autoSync báo save thành công trước response lỗi server và gửi nhiều update.|Một phần; lỗi nghiêm trọng ban đầu (T06–T09)|
|G17–G18|Render group/nested, group aggregate và footer template; kết quả số dựa trên ds.aggregates. Collapse phải kiểm với edits/details.|Có một phần; chưa kiểm tổng|
|G19–G20|Resize, reorder, autoFit single, nested header, hide/show và column menu. getOptions/setOptions làm mất cấu trúc nested đã xác nhận.|Một phần; lỗi ban đầu (T11,T14)|
|G21–G22|CSS sticky thay vì hai bảng locked riêng, scroll. Không có đầy đủ API lockedHeader/lockedTable/lockedContent.|Một phần, chưa kiểm phối hợp|
|G23|Cell selection, chưa có copy/paste clipboard contract.|Thiếu clipboard|
|G24–G26|Detail row, toolbar, noRecords, keyboard/ARIA; cần test child lifecycle và focus, nhãn, locale.|Có một phần, chưa kiểm hết|
|G27|Grid CSV toolbar/entry point không có ở source ban đầu (module export có thể độc lập).|Thiếu Grid integration|
|G28–G30|Excel/PDF dynamic import thực, allPages remote copy DS. Stable fixture (4 record) trả đủ 4; khi server đổi total 2 → 3, xuất 2 hàng mà không báo lỗi. Workbook mutation payload chưa tương thích Kendo.|Một phần; export cơ chế có, lỗi allPages ban đầu|
|G31|Windowing chỉ các row đã load, yêu cầu height; disable đối với group/detail/edit; không phải remote virtual scroll xuyên mọi page.|Có giới hạn|
|G32–G34|Không có column virtualization, endless, group paging đúng đầy đủ.|Thiếu/ngoài phạm vi|
|G35|Responsive CSS và controls, không chứng minh adaptive/stacked layout hoặc mobile riêng.|Một phần, chưa kiểm thiết bị thật|
|G36–G39|Không có row/altRow template hoặc context menu; column menu cơ bản có, row reorder/resize/pin chưa có.|Một phần/thiếu|
|G40|get/set options tồn tại; flatten mất nested path và cần tránh config JSON chứa mã.|Một phần; lỗi ban đầu|
|G41|DataItem/items/select/current có, chưa có highlight/scrollToItem ở bản đầu.|Một phần|
|G42–G43|Không triển khai AI/smartBox; tổ hợp enterprise chưa có bằng chứng.|Ngoài phạm vi|

### 10.2. Các kịch bản tái hiện độc lập (kết quả ban đầu)

|Kịch bản|Số liệu thực nghiệm|Kết luận đầu|
|---|---|---|
|Search + filter cùng field + clear search|Search Alpha = 2, Beta = 1; cột name = Alphabet + clear search vẫn total 0, đúng ra 1. Filter sót flag contains Beta.|FAIL — giữ các descriptor toolbar và column tách biệt|
|beforeEdit và selection changing|beforeEdit callback 0; changing callback 0, change 1, ID 1 vẫn được chọn dù đã preventDefault.|FAIL — hợp đồng sự kiện|
|Create + edit handler hủy|4 record trước và sau, hasChanges false.|PASS phạm vi hẹp; không chứng minh editor throw/no entries|
|Popup autoSync, sửa 2 field, server từ chối update HTTP giả 500|2 update gọi; saveRow trả true, editor đóng, hasChanges true và status lỗi sau đó.|FAIL — không được đóng editor hoặc báo commit thành công khi server reject|
|Remote all-pages ổn định, pageSize 1, total 4|Lấy đủ 4 rows qua transport custom.|PASS lấy dữ liệu (chưa parse file Excel/PDF)|
|Remote all-pages trong lúc total đổi 2 → 3|Grid lấy 2 rows và trả success; server total mới là 3.|FAIL — không phát file partial dưới danh nghĩa toàn bộ|
|Nested headers getOptions → setOptions|2 dòng header trở thành 1.|FAIL — roundtrip làm mất cấu trúc|
|Custom editor ném lỗi trong create|4 → 5 record, hasChanges true, addRow trả false.|FAIL — draft mồ côi|
|saveChanges preventDefault trong popup đang sửa|Phương thức trả false nhưng transport update đã được gọi 1 lần.|FAIL — event cần chạy trước commit|
|autoSync true + addRow|Transport nhận CREATE {id:0,name:'',amount:0,flag:false} trước khi điền form, dirty false trong khi editor còn mở.|FAIL nghiêm trọng — Grid không được cho tự sync create trước xác thực của người dùng|

### 10.3. Kiểm thử lại sau khi sửa — PASS các lỗi tái hiện ban đầu

Ngày 27/12/2026, 17:51–17:53 (UTC+7). Grid đã được sửa theo các phát hiện 10.2. Chạy lại với bundle độc lập từ source, sau đó chạy suite độc lập trên **bundle classic chung của package** (không mock DOM):

    npm run build
    node --test tests/audit-grid.test.mjs

Bundle classic được kiểm thử có SHA-256 `061381030b2313bbfea144e64235cb7e53d7ef5c36a1dc5c4b589d854576495d` (build 17:51:29). Kết quả Node test runner: **10/10 PASS, 0 FAIL**, trong đó 9 kịch bản nghiệp vụ và 1 test cha, thời lượng 13,99 giây. Linux cloud, Chromium headless, viewport 1200 × 800, dữ liệu giả; không phải kết quả đo trên điện thoại thật, backend khách hàng, hoặc benchmark WAN.

|Kịch bản|Sau sửa|Phạm vi PASS|
|---|---|---|
|Search Beta + filter name + clear search|total 1, đúng ID 3; chỉ còn column filter.|T03 phần search/menu cùng field|
|changing / beforeEdit|changing 1, change 0, zero selected; beforeEdit được gọi và ngăn edit/add.|T05/T07 cancelable hooks|
|Create bị hủy hoặc editor throw|4 record, dirty false.|T07 không orphan|
|saveChanges bị preventDefault|0 transport update, trả false.|T09 không commit khi user event ngăn|
|autoSync create và update lỗi|Không gửi blank create trước Save; update 2 field chỉ gọi 1 transport, server reject giữ popup và dirty, trả false.|T08 một lỗi remote, chưa test đủ partial batch/concurrent external writes|
|AllPages stable/growing total|4/4 record khi ổn định; báo lỗi khi 2/3, không download; trang hiện hành giữ nguyên.|T18 với custom read synthetic; chưa parse file ở test này|
|Options nested roundtrip|2 dòng header vẫn là 2 và tên nhóm còn nguyên.|T14 cấu trúc nhóm header; không khẳng định mọi query/selection state|

Các hàng FAIL lịch sử tại 10.2 đã được xử lý **trong nhóm kịch bản trên**. Chưa có kết luận mọi biến thể autoSync/remote/CRUD/multi-filter đều hoàn chỉnh. Bằng chứng kiểm thử rộng các tính năng khác xem test suite và báo cáo nghiệm thu đi kèm.

### 10.4. Các khoảng cách ưu tiên trước khi thay toàn bộ Kendo Grid ở ứng dụng thật

1. Lọc multi-checkbox theo distinct và trải nghiệm filter-row/menu với custom widget/advanced operators; hỗ trợ remote distinct có tham số và giới hạn rõ (G09).
2. Hoàn thiện API xuất dữ liệu và kiểm tra selected/current/all/hidden cùng workbook-event mutation. XLSX/PDF/CSV module phải kiểm đọc độc lập; riêng việc lấy đủ rows ở 10.3 không chứng minh binary định dạng hoặc event mutation tương thích (G27–G30).
3. Đối chiếu default edit mode và click workflow; thường Kendo in-cell thao tác trên click, còn bản này có trải nghiệm riêng. Các method phổ biến còn cần kiểm chứng như cellIndex, autoFitColumns, getSelectedData, scrollToItem; CSS sticky không có các DOM field của bảng locked tách riêng. Không nên dùng lại code phụ thuộc các chi tiết này trước khi có test (G14,G19,G21,G41).
4. Tối ưu remote virtualization xuyên page, column virtualization và endless scrolling không thể suy ra từ row-windowing trên bản dữ liệu đã tải. Các báo cáo hàng chục nghìn dòng cần test hiệu năng riêng và server-side pagination (G31–G34).
5. Kiểm thử lifecycle detail nested/custom templates/context menu, keyboard, touch, screen reader, state restore các query runtime, tổ hợp group + batch + export. Các hàng dùng API/event chưa listed trong tài liệu coverage phải được coi là chưa hỗ trợ, không phải 100% tương thích (G24,G26,G35–G43).

Các tính năng AI/smartBox, pin/resize/reorder row, group paging đặc thù và adaptive layout không nên coi là thiết yếu cho bản chuyển CRUD thông thường nếu chưa có phụ thuộc cụ thể. Khi người dùng cần chúng, thêm test acceptance đúng backend/tình huống thực tế, rồi triển khai mở rộng theo thứ tự ưu tiên.

### 10.5. Cập nhật bản preview cuối — sau checkpoint 10.3/10.4

Grid source suite cuối đã đạt 9/9 Chromium (dữ liệu và transport HTTP giả, không phải backend khách hàng). Các mục ưu tiên ở 10.4.1–3 được mở rộng như sau; đây là thay đổi có kiểm thử, không còn là khoảng trống toàn bộ chức năng:

- Multi-checkbox distinct, tìm kiếm danh sách, cấu hình operator/row filter. Với server chỉ có distinct của trang hiện tải nếu không cấp endpoint riêng; không giả danh là distinct toàn kho.
- Xuất CSV riêng, selected/current/all-pages, từ chối thiếu selected row hoặc response all-pages không đầy đủ. Writer XLSX và PDF đã kiểm đọc độc lập, nhưng workbook/drawing mutation thương mại vẫn không tương thích.
- Bổ sung `cellIndex`, `autoFitColumns`, `getSelectedData`, `scrollToItem` (dòng đã tải), chỉnh incell mặc định, query/search/nested headers state restore. Không cung cấp DOM ABI locked-table tách riêng.
- AutoSync create/delete đúng một request sau thao tác xác nhận, editor đang mở không bị thay DataSource, draft create được dọn khi destroy. Không khẳng định server partial batch có rollback giao dịch.

Đọc `docs/grid-coverage.md` và báo cáo nghiệm thu cuối để biết phiên bản và giới hạn. Ở thời điểm 0.1.0, các phần remote virtualization xuyên page, row/column virtualization nâng cao, native clipboard/paste, MVVM/Grid template và workbook API đặc thù vẫn cần triển khai hoặc migration riêng. Mục 10.6 cập nhật riêng bản 0.2.0.


### 10.6. Cập nhật 0.2.0 — server-row virtualization đọc dữ liệu theo cửa sổ

|ID|Thay đổi 0.2.0|Phạm vi/giới hạn|
|---|---|---|
|G03–G04|Remote range đọc theo paging/sorting/filtering chính thức của Core DataSource, mỗi generation kiểm tra đúng query và response metadata.|Phải có server flags, `schema.model.id` ổn định và `schema.total`; server phản hồi đủ row trong range và echo `skip`/`take`. Không tự bảo đảm snapshot nhất quán nếu backend không cung cấp revision đúng.|
|G09|Multi-checkbox vẫn hỗ trợ nhưng danh sách server mặc định chỉ lấy giá trị trong vùng đang tải.|Muốn distinct toàn bộ phải dùng endpoint riêng.|
|G10,G12–G13,G26,G41|Pager nhảy qua range, selection theo ID, keyboard liên trang, `scrollToIndex` và `virtualState`.|Không tải toàn bộ để chọn; getSelectedData chỉ row đã cache, Shift không chọn bừa vùng chưa tải; chỉ số từ 0, jump có thể còn chờ dữ liệu.|
|G27–G30|Xuất trang virtual đang xem hoặc các row chọn còn cache.|Không tự fetch all-pages virtual hoặc xuất thiếu selected chưa cache; cần endpoint export riêng.|
|G31|Có thêm server-row virtualization xuyên page: fixed-height, placeholder, overscan, giới hạn cache/concurrency, loại stale response khi filter/sort thay đổi; offset/take/total/snapshot/ID lỗi làm mất hiệu lực cả range.|Chế độ explicit `scrollable.virtual.remote:true`, read-only, yêu cầu Grid height hữu hạn. pageSize 20–500, rowHeight 24–100, tối đa chiều cao virtual 12.000.000 px. Với custom transport timeout có thể chưa hủy được request đang chạy nên giữ slot tới khi settle. Test 100k fixture trong `tests/grid-remote-virtual.test.mjs`; không suy ra million-row/WAN/memory benchmark.|
|G32–G34,G43|Column virtualization, group paging, variable-height/detail/edit virtual và tổ hợp enterprise chưa thuộc phạm vi mới.|Để sửa hoặc group, dùng Grid thường; cấu hình không phù hợp bị từ chối rõ, không hiển thị bản dữ liệu thiếu.|

Bộ test mới bao gồm jump/pager/row DOM/cache/concurrency, sort & filter race, malformed offset/partial/duplicate/snapshot/total, zero/short result, timeout/retry, selection & keyboard, giới hạn export, state restore và chiều cao row. Trạng thái PASS cuối cùng phải ghi theo lần chạy thực tế của bản 0.2.0; không dùng test của 0.1.0 làm chứng nhận. Xem [release notes và hợp đồng backend](release-0.2.0.md).

### 10.7. Cập nhật 0.3.0 — nhóm server, theme và Excel-style resizing

|Hạng mục|Phạm vi hỗ trợ 0.3.0|Giới hạn|
|---|---|---|
|Server group & aggregate|Nhóm nhiều cấp, lọc/sort/paging record, tổng từng nhóm và toàn bộ query, kiểm tra dữ liệu báo cáo.|Backend phải cung cấp aggregates đầy đủ, không lấy page làm tổng. Native groupPaging bị từ chối.|
|Grouped virtual|Hợp đồng groupedRead logical rows, expand/collapse, tổng quãng dữ liệu, group/global aggregates, bounded cache.|Read-only; không phải wire protocol native Kendo.|
|Sizing|Cột/hàng opt-in, pointer/touch, keyboard, double click fit, state restore.|Virtual fixed-height, auto-fit theo mẫu đã render.|
|Suggestions|Core AutoComplete/ComboBox, gợi ý chuỗi lọc row/menu, local hoặc dedicated datasource.|Remote cần serverFiltering:true và endpoint riêng.|
|Theme|Light/Dark/System và custom tokens; cả Grid và các widget Core.|Không khẳng định WCAG toàn diện.|
