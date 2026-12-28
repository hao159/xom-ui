# Ma trận API Kendo → Xóm UI Vanilla (Alpha.21)

Đối chiếu **616 mục API cấp đầu** tại các API index chính thức của Kendo UI for jQuery ngày 2026-12-28. Đây chỉ là danh mục định danh và link tham chiếu, không sao chép mã hay tài liệu triển khai Telerik. Các API của Kendo có thể có nhiều cấu hình lồng nhau; cần audit tiếp từng nhánh.

Không phải drop-in jQuery compatibility. **Có (native)** = hành vi chính đã có đường kiểm thử trong component, **Một phần** = cần adapter hoặc giới hạn, **Chưa** = chưa xác nhận, **Không áp dụng** = internals jQuery/khác kiến trúc. Không tính tỉ lệ "full parity" từ số API cấp đầu.

| Component | Có (native) | Một phần/chuyển đổi | Chưa | Không áp dụng | Tổng |
|---|---:|---:|---:|---:|---:|
| grid | 61 | 55 | 25 | 6 | 147 |
| datasource | 29 | 22 | 9 | 0 | 60 |
| datepicker | 23 | 16 | 5 | 1 | 45 |
| datetimepicker | 26 | 18 | 4 | 1 | 49 |
| dropdownlist | 33 | 29 | 3 | 5 | 70 |
| multiselect | 40 | 29 | 1 | 4 | 74 |
| autocomplete | 28 | 28 | 2 | 3 | 61 |
| combobox | 38 | 30 | 4 | 3 | 75 |
| numerictextbox | 27 | 8 | 0 | 0 | 35 |
| **Tổng** | 305 | 235 | 53 | 23 | 616 |

## grid

[Nguồn API index chính thức](https://www.telerik.com/kendo-jquery-ui/documentation/api/javascript/ui/grid).

| Nhóm API | API Kendo | Trạng thái | Xóm UI / giới hạn |
|---|---|---|---|
| fields | [columns](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/fields/columns) | Một phần / chuyển đổi | getColumns · Bản sao metadata. |
| fields | [dataSource](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/fields/datasource) | Có (native) | dataSource · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| fields | [footer](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/fields/footer) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| fields | [pager](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/fields/pager) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| fields | [table](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/fields/table) | Không áp dụng | DOM internal; không expose jQuery private wrappers. |
| fields | [tbody](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/fields/tbody) | Không áp dụng | Dùng items() hoặc DOM được render. |
| fields | [thead](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/fields/thead) | Không áp dụng | DOM internal. |
| fields | [content](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/fields/content) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| fields | [lockedHeader](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/fields/lockedheader) | Không áp dụng | Native sticky columns, không có bảng locked riêng. |
| fields | [lockedTable](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/fields/lockedtable) | Không áp dụng | Native sticky columns, không có bảng locked riêng. |
| fields | [lockedContent](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/fields/lockedcontent) | Không áp dụng | Native sticky columns, không có bảng locked riêng. |
| configuration | [adaptiveMode](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/adaptivemode) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [ai](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/ai) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [allowCopy](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/allowcopy) | Một phần / chuyển đổi | allowCopy · Sao chép TSV một vùng liên tục đã tải, bảo vệ formula strings; chưa tất cả option Kendo. |
| configuration | [allowPaste](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/allowpaste) | Một phần / chuyển đổi | allowPaste · Dán atomic local/remote batch; chỉ page phẳng, chưa paste mode và virtual. |
| configuration | [altRowTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/altrowtemplate) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [autoBind](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/autobind) | Có (native) | autoBind · Explicit deferred local/remote/virtual initial binding; read/refresh starts it. |
| configuration | [columnResizeHandleWidth](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/columnresizehandlewidth) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [columns](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/columns) | Một phần / chuyển đổi | columns · Cột đơn và template callback; nested header chưa. |
| configuration | [columnMenu](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/columnmenu) | Một phần / chuyển đổi | Menu native · Sort, condition/checkbox filter, columns, group, pin, auto-fit; chưa toàn bộ nested options. |
| configuration | [csv](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/csv) | Một phần / chuyển đổi | exportCsv · Xuất page/all local, remote window/page; chưa tùy chọn đầy đủ. |
| configuration | [contextMenu](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/contextmenu) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [dataSource](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/datasource) | Một phần / chuyển đổi | dataSource · DataSource native hoặc mảng; không nhận Kendo DataSource/observable. |
| configuration | [detailTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/detailtemplate) | Có (native) | detailTemplate · Nonvirtual detail callback trả text/Node hoặc async disposable content, nested Grid được hỗ trợ. |
| configuration | [editable](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/editable) | Một phần / chuyển đổi | editable · Popup/inline/incell, local và remote paged transaction; remote virtual batch và nested tùy chọn còn thiếu. |
| configuration | [encodeTitles](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/encodetitles) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [excel](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/excel) | Một phần / chuyển đổi | reports.exportGridExcel · Reports tải riêng; chưa mọi tùy chọn workbook. |
| configuration | [filterable](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/filterable) | Một phần / chuyển đổi | filterMode / setColumnFilter · Menu, row, debounce và checkbox distinct local/server provider; chưa mọi nested options. |
| configuration | [groupable](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/groupable) | Một phần / chuyển đổi | groupable · Nhóm từ menu; chưa kéo vào group panel. |
| configuration | [height](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/height) | Có (native) | height · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [loaderType](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/loadertype) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [messages](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/messages) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [mobile](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/mobile) | Một phần / chuyển đổi | responsive CSS · Viewport responsive, chưa chế độ mobile chuyên biệt. |
| configuration | [navigatable](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/navigatable) | Một phần / chuyển đổi | keyboard navigation · Điều hướng hàng, ô, Shift+mũi tên và edit; chưa toàn bộ phím. |
| configuration | [noRecords](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/norecords) | Một phần / chuyển đổi | emptyText · Thông báo empty/error/loading; không có toàn bộ template. |
| configuration | [pageable](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/pageable) | Một phần / chuyển đổi | pageable · Numeric/first/last/size/jump/info/refresh; chưa toàn bộ tùy chọn. |
| configuration | [pdf](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/pdf) | Một phần / chuyển đổi | reports.exportGridPdf · Reports tải riêng; chưa mọi tùy chọn PDF. |
| configuration | [pinnable](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/pinnable) | Một phần / chuyển đổi | pinnable · Ghim top/bottom hàng đã tải ở page phẳng nonvirtual, không nhân bản; pinned row template và virtual còn thiếu. |
| configuration | [pinnedRowTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/pinnedrowtemplate) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [persistSelection](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/persistselection) | Có (native) | persistSelection · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [reorderable](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/reorderable) | Một phần / chuyển đổi | reorderable / rowReorderable · Pointer và keyboard cột/hàng local; remote row order và nested config còn thiếu. |
| configuration | [resizable](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/resizable) | Một phần / chuyển đổi | resizable · Resize cột/hàng nonvirtual, chưa mọi nested options. |
| configuration | [rowTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/rowtemplate) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [scrollable](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/scrollable) | Một phần / chuyển đổi | virtual · Cuộn local/remote flat/grouped; chưa mọi hành vi scrollable của Kendo. |
| configuration | [search](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/search) | Có (native) | search · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [selectable](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/selectable) | Một phần / chuyển đổi | selectable · Chọn hàng theo ID hoặc vùng ô; phạm vi cell là page phẳng settled, chưa virtual/grouped. |
| configuration | [size](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/size) | Một phần / chuyển đổi | setTheme density · Compact/normal, không cùng tên và mọi kích thước. |
| configuration | [smartBox](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/smartbox) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [sortable](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/sortable) | Có (native) | sortable · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [dataLayoutMode](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/datalayoutmode) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [stackedLayoutSettings](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/stackedlayoutsettings) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [statusBarTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/statusbartemplate) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [toolbar](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/toolbar) | Một phần / chuyển đổi | toolbar / addToolbarAction · Toolbar có nút mặc định và custom action, không dùng template jQuery. |
| configuration | [width](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/width) | Một phần / chuyển đổi | CSS host · Kích thước qua DOM host, chưa option width. |
| methods | [addRow](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/addrow) | Có (native) | addRow() · Mở editor create nếu cấu hình hợp lệ. |
| methods | [autoFitColumn](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/autofitcolumn) | Có (native) | autoFitColumn(field) · Đo cột đang render. |
| methods | [autoFitColumns](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/autofitcolumns) | Có (native) | autoFitColumns(fields?) · Batch autofit các cột chỉ định hoặc visible. |
| methods | [cancelChanges](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/cancelchanges) | Có (native) | cancelChanges() · Hủy lô local/remote có kết quả rõ; không bỏ giao dịch chưa xác nhận. |
| methods | [cancelRow](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/cancelrow) | Một phần / chuyển đổi | cancelEdit · Hủy editor đang hoạt động. |
| methods | [cellIndex](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/cellindex) | Có (native) | cellIndex(cell) · Index cột hiển thị theo ID + field; DOM/jQuery không cần thiết. |
| methods | [clearSelection](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/clearselection) | Có (native) | clearSelection · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [closeCell](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/closecell) | Một phần / chuyển đổi | cancelEdit · Hủy editor, chưa tương đương toàn bộ commit semantics. |
| methods | [collapseGroup](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/collapsegroup) | Có (native) | collapseGroup(path) · Typed group path conventional local/paged remote hoặc logical grouping. |
| methods | [collapseRow](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/collapserow) | Có (native) | collapseRow(id) · Collapse và hủy/release child detail. |
| methods | [copySelectionToClipboard](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/copyselectiontoclipboard) | Một phần / chuyển đổi | copySelectionToClipboard() · Ghi TSV vùng liên tục, từ thao tác rõ ràng; chưa copy header/row modes. |
| methods | [current](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/current) | Một phần / chuyển đổi | currentCell() · Getter ô hiện hành; setter qua selectCells, chưa full keyboard navigation. |
| methods | [dataItem](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/dataitem) | Một phần / chuyển đổi | dataItem(id) · Theo ID ổn định / record đang tải, thay vì DOM/jQuery row. |
| methods | [destroy](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/destroy) | Có (native) | destroy · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [disableEditing](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/disableediting) | Có (native) | disableEditing() · Tắt editor đã cấu hình; giữ staged drafts. |
| methods | [editCell](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/editcell) | Một phần / chuyển đổi | editCell(id, field) · ID + field, nonvirtual, không DOM jQuery. |
| methods | [editRow](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/editrow) | Một phần / chuyển đổi | editRow(id) · ID ổn định, row đã tải. |
| methods | [enableEditing](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/enableediting) | Có (native) | enableEditing() · Mở lại editor đã cấu hình, không bỏ validation. |
| methods | [expandGroup](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/expandgroup) | Có (native) | expandGroup(path) · Typed group path conventional local/paged remote hoặc logical grouping. |
| methods | [expandRow](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/expandrow) | Có (native) | expandRow(id) · Expand detail stable ID đã tải/hiển thị. |
| methods | [exportSelectedToCSV](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/exportselectedtocsv) | Có (native) | exportSelectedToCSV() · CSV vùng liên tục hoặc rows đã chọn, chỉ cột được chọn, reject dữ liệu remote chưa tải. |
| methods | [exportSelectedToExcel](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/exportselectedtoexcel) | Có (native) | reports.exportGridExcel({scope:selection}) · XLSX qua optional Reports với cột chọn, không fetch dữ liệu chưa tải. |
| methods | [getOptions](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/getoptions) | Một phần / chuyển đổi | getOptions / getState · Versioned safe view state incl. typed filters, layout, query and selection; no executable or all runtime options. |
| methods | [getSelectedData](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/getselecteddata) | Một phần / chuyển đổi | getSelectedData() / getSelectedCellData() · Trả full records + selected column metadata, typed cells riêng; khác signature Kendo, không fetch bản ghi chưa tải. |
| methods | [handleAIResponse](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/handleairesponse) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| methods | [getAIRequest](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/getairequest) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| methods | [hideColumn](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/hidecolumn) | Có (native) | hideColumn · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [items](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/items) | Một phần / chuyển đổi | items() · Trả DOM rows đã render, không jQuery. |
| methods | [lockColumn](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/lockcolumn) | Có (native) | lockColumn · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [pinRows](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/pinrows) | Có (native) | pinRows(ids,side) · Ghim theo stable IDs top/bottom tại current page. |
| methods | [refresh](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/refresh) | Có (native) | refresh · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [removeRow](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/removerow) | Có (native) | removeRow(id) · Xác nhận xóa bản ghi đã tải theo stable ID. |
| methods | [reorderColumn](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/reordercolumn) | Một phần / chuyển đổi | reorderColumn(field,index) · Trật tự tham số native. |
| methods | [resizeColumn](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/resizecolumn) | Có (native) | resizeColumn · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [saveAsCSV](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/saveascsv) | Một phần / chuyển đổi | exportCsv · Trả CSV; toolbar tải xuống. |
| methods | [saveAsExcel](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/saveasexcel) | Một phần / chuyển đổi | reports.exportGridExcel · Module riêng. |
| methods | [saveAsPDF](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/saveaspdf) | Một phần / chuyển đổi | reports.exportGridPdf · Module riêng. |
| methods | [saveChanges](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/savechanges) | Có (native) | saveChanges() · Commit lô local hoặc remote callback transaction; editor đang mở phải hoàn tất. |
| methods | [saveRow](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/saverow) | Có (native) | saveRow · Active editor validated save, returns staged/confirmed boolean; no synthetic batch receipt. |
| methods | [scrollToItem](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/scrolltoitem) | Một phần / chuyển đổi | scrollToIndex · Chỉ index virtual. |
| methods | [select](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/select) | Một phần / chuyển đổi | getSelection / setSelection / selectCells · Chọn hàng hoặc ô theo ID + field, page phẳng. |
| methods | [selectedKeyNames](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/selectedkeynames) | Có (native) | selectedKeyNames() · Stable ID của selection, typed native; cell mode trả unique row IDs. |
| methods | [setDataSource](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/setdatasource) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| methods | [highlight](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/highlight) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| methods | [clearHighlight](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/clearhighlight) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| methods | [setOptions](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/setoptions) | Một phần / chuyển đổi | setOptions / restoreState · Validated view restore with one query, explicit shared source opt-in; not arbitrary runtime reconfiguration. |
| methods | [showColumn](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/showcolumn) | Có (native) | showColumn · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [stickColumn](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/stickcolumn) | Một phần / chuyển đổi | stickColumn(field,side) · Native sticky pin dùng chung pin model; không phân biệt Telerik locked/sticky internals. |
| methods | [unlockColumn](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/unlockcolumn) | Có (native) | unlockColumn · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [unpinRows](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/unpinrows) | Có (native) | unpinRows(ids) · Bỏ ghim stable IDs. |
| methods | [unstickColumn](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/unstickcolumn) | Một phần / chuyển đổi | unstickColumn(field) · Bỏ sticky pin, model native thống nhất. |
| events | [beforeEdit](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/beforeedit) | Có (native) | onBeforeEdit · Cancellable before editor creation; cloned row and fields. |
| events | [cancel](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/cancel) | Có (native) | onCancel · Explicit cancellable button, Escape or API; no fake destruction event. |
| events | [cellClose](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/cellclose) | Có (native) | onCellClose · Actual incell exit before teardown, staged/committed/discarded. |
| events | [change](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/change) | Một phần / chuyển đổi | onSelectionChange · IDs, không event object Kendo. |
| events | [changing](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/changing) | Có (native) | onChanging · Cancellable actual row/cell pointer, keyboard or drag selection, no synthetic programmatic veto events. |
| events | [columnHide](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/columnhide) | Có (native) | onColumnHide · Field khi explicit hide. |
| events | [columnLock](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/columnlock) | Một phần / chuyển đổi | onColumnLock · Explicit lockColumn, native pin left. |
| events | [columnMenuInit](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/columnmenuinit) | Có (native) | onColumnMenuInit · Callback first menu render sau tạo host. |
| events | [columnMenuOpen](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/columnmenuopen) | Có (native) | onColumnMenuOpen · Callback khi menu mở. |
| events | [columnReorder](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/columnreorder) | Có (native) | onColumnReorder · Field + old/new canonical indexes. |
| events | [columnResize](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/columnresize) | Một phần / chuyển đổi | onColumnResize · Field + old/new widths sau thay đổi, pointer move có thể nhiều callbacks. |
| events | [columnShow](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/columnshow) | Có (native) | onColumnShow · Field khi explicit show. |
| events | [columnStick](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/columnstick) | Một phần / chuyển đổi | onColumnStick · Explicit stickColumn/menu sticky pin. |
| events | [columnUnlock](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/columnunlock) | Một phần / chuyển đổi | onColumnUnlock · Explicit unlockColumn. |
| events | [columnUnstick](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/columnunstick) | Một phần / chuyển đổi | onColumnUnstick · Explicit unstickColumn/menu. |
| events | [csvExport](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/csvexport) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| events | [dataBinding](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/databinding) | Một phần / chuyển đổi | onDataBinding · Verified ordinary/local virtual page before render; veto safely suspends display (not stale interactive rows); remote window lifecycle not yet exposed. |
| events | [dataBound](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/databound) | Một phần / chuyển đổi | onDataBound · After actual ordinary/local virtual accepted render; empty handled, no placeholder/resize/scroll churn, remote window lifecycle not yet exposed. |
| events | [detailCollapse](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/detailcollapse) | Có (native) | onDetailCollapse · Callback sau explicit collapse. |
| events | [detailExpand](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/detailexpand) | Có (native) | onDetailExpand · Callback khi state mở theo ID thay đổi. |
| events | [detailInit](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/detailinit) | Có (native) | onDetailInit · Callback khi content current đã được render, gồm ID/row/host. |
| events | [edit](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/edit) | Có (native) | onEdit · Actual native mounted container and cloned row. |
| events | [excelExport](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/excelexport) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| events | [filter](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/filter) | Có (native) | onFilter · Typed field/filter callback, false veto trước apply. |
| events | [filterMenuInit](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/filtermenuinit) | Có (native) | onFilterMenuInit · Callback sau xây controls mỗi submenu mount. |
| events | [filterMenuOpen](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/filtermenuopen) | Có (native) | onFilterMenuOpen · Callback sau mở condition/distinct panel. |
| events | [group](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/group) | Có (native) | onGroup · Cancellable before Grid UI group add/remove, cloned descriptors. |
| events | [groupCollapse](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/groupcollapse) | Một phần / chuyển đổi | onGroupCollapse · Typed path sau đổi expansion; không event veto. |
| events | [groupExpand](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/groupexpand) | Một phần / chuyển đổi | onGroupExpand · Typed path sau đổi expansion; không event veto. |
| events | [navigate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/navigate) | Có (native) | onNavigate · Actual focus movement of rendered stable record row/cell, pointer and keyboard. |
| events | [page](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/page) | Có (native) | onPage · Cancellable before pager index/size change, no remote request on veto. |
| events | [paste](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/paste) | Một phần / chuyển đổi | onPaste · Callback nhận IDs/fields đã validate và có thể veto trước atomic stage. |
| events | [pdfExport](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/pdfexport) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| events | [remove](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/remove) | Có (native) | onRemove · Confirmed removal only, cancellable before mutation. |
| events | [rowReorder](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/rowreorder) | Một phần / chuyển đổi | onRowReorder · Actual local source row order change, flat unsorted/unfiltered nonbatch. |
| events | [rowResize](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/rowresize) | Có (native) | onRowResize · Height và stable row ID sau resize. |
| events | [rowPin](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/rowpin) | Có (native) | onRowPin · Callback IDs và side khi explicit pin. |
| events | [rowUnpin](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/rowunpin) | Có (native) | onRowUnpin · Callback IDs khi explicit unpin. |
| events | [save](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/save) | Có (native) | onSave · User save intent after field/UI validation, veto keeps editor; never claims committed. |
| events | [saveChanges](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/savechanges) | Có (native) | onSaveChanges · Batch sync intent, veto and exact retry state. |
| events | [sort](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/sort) | Có (native) | onSort · Cancellable before Grid user sort, cloned descriptors; no synthetic external source events. |
| events | [kendoKeydown](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/kendokeydown) | Có (native) | onKeyDown · Native synchronous keyboard veto before Grid body navigation/F2, skips editors and nested controls. |

## datasource

[Nguồn API index chính thức](https://www.telerik.com/kendo-jquery-ui/documentation/api/javascript/data/datasource).

| Nhóm API | API Kendo | Trạng thái | Xóm UI / giới hạn |
|---|---|---|---|
| class-methods | [create](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/class-methods/create) | Có (native) | DataSource.create · Array/options/existing native DataSource factory. |
| configuration | [accentFoldingFiltering](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/accentfoldingfiltering) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [aggregate](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/aggregate) | Có (native) | aggregate · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [autoSync](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/autosync) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [batch](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/batch) | Một phần / chuyển đổi | batch:true + commitBatch · Local staged hoặc remote paged atomic contract; virtual / legacy Model chưa tương đương. |
| configuration | [data](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/data) | Có (native) | data · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [filter](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/filter) | Có (native) | filter · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [group](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/group) | Có (native) | group · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [groupPaging](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/grouppaging) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [inPlaceSort](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/inplacesort) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [offlineStorage](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/offlinestorage) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [page](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/page) | Có (native) | page / page(n) · Initial page và typed getter/setter. |
| configuration | [pageSize](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/pagesize) | Có (native) | pageSize · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [schema](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/schema) | Một phần / chuyển đổi | DataSchema + RecordSchema · Response parse/selectors, typed scalar model, defaults/required/nullable/readonly/validation/ID; chưa observable model và logical groups schema. |
| configuration | [serverAggregates](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/serveraggregates) | Một phần / chuyển đổi | read response aggregates · Server tính toàn tập đã lọc. |
| configuration | [serverFiltering](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/serverfiltering) | Một phần / chuyển đổi | read callback + Query · Server tự filter. |
| configuration | [serverGrouping](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/servergrouping) | Một phần / chuyển đổi | read + groupedRead · Contract typed, logical range riêng. |
| configuration | [serverPaging](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/serverpaging) | Một phần / chuyển đổi | read callback + Query · Server tự xử lý offset/take. |
| configuration | [serverSorting](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/serversorting) | Một phần / chuyển đổi | read callback + Query · Server tự sort. |
| configuration | [sort](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/sort) | Có (native) | sort · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [transport](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/transport) | Một phần / chuyển đổi | transport.read \| read callback · GET/POST JSON, URLSearchParams, parameterMap, headers, abort; mutation vẫn commitBatch contract hoặc callbacks, chưa toàn bộ CRUD config. |
| configuration | [type](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/type) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| methods | [add](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/add) | Có (native) | add(row) · Stable ID local hoặc staged remote batch. |
| methods | [aggregate](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/aggregate) | Có (native) | aggregate · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [aggregates](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/aggregates) | Có (native) | aggregates() · Cloned aggregate metadata của verified snapshot. |
| methods | [at](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/at) | Một phần / chuyển đổi | at(index) · Local source hoặc remote page đã tải. |
| methods | [cancelChanges](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/cancelchanges) | Có (native) | cancelChanges · Hủy lô local/remote có kết quả rõ; chặn khi uncertain. |
| methods | [data](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/data) | Một phần / chuyển đổi | data() / data(rows) · Local source clone and replacement; remote loaded page only. |
| methods | [fetch](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/fetch) | Có (native) | fetch(callback?) · Dùng settled hoặc in-flight page, callback snapshot sau verified read. |
| methods | [filter](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/filter) | Có (native) | filter · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [get](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/get) | Một phần / chuyển đổi | get(id) · Local source hoặc remote page đã tải, không fetch toàn DB. |
| methods | [getByUid](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/getbyuid) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| methods | [group](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/group) | Có (native) | group · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [hasChanges](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/haschanges) | Có (native) | hasChanges · Kiểm tra cả lô local hoặc remote staged. |
| methods | [indexOf](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/indexof) | Một phần / chuyển đổi | indexOf(id) · Theo stable ID thay vì observable Model. |
| methods | [insert](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/insert) | Một phần / chuyển đổi | insert(row) / insert(index,row) · Local indexed/append, remote append stage; không observable model. |
| methods | [online](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/online) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| methods | [offlineData](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/offlinedata) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| methods | [page](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/page) | Có (native) | page · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [pageSize](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/pagesize) | Có (native) | pageSize · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [pushCreate](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/pushcreate) | Một phần / chuyển đổi | pushCreate(rows) · Atomic external local insert, no draft; remote refresh separate. |
| methods | [pushDestroy](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/pushdestroy) | Một phần / chuyển đổi | pushDestroy(ids) · Atomic local remove by stable ID. |
| methods | [pushInsert](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/pushinsert) | Một phần / chuyển đổi | pushInsert(index,row) · Local indexed push without dirty draft. |
| methods | [pushMove](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/pushmove) | Một phần / chuyển đổi | pushMove(id,index) · Local stable-ID move; no remote state guess. |
| methods | [pushUpdate](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/pushupdate) | Một phần / chuyển đổi | pushUpdate(rows) · Atomic update existing local ID; remote not guessed. |
| methods | [query](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/query) | Một phần / chuyển đổi | query getter / setQuery · Typed descriptor, không method Kendo. |
| methods | [read](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/read) | Có (native) | read · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [remove](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/remove) | Một phần / chuyển đổi | remove(id) · Stable ID local hoặc staged remote batch. |
| methods | [skip](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/skip) | Có (native) | skip() · Offset descriptor hiện tại. |
| methods | [sort](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/sort) | Có (native) | sort · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [sync](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/sync) | Có (native) | sync · Local commit hoặc một remote atomic request, giữ requestId bất biến. |
| methods | [total](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/total) | Có (native) | total · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [totalPages](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/totalpages) | Có (native) | totalPages · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [view](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/view) | Một phần / chuyển đổi | view() · Snapshot page hoặc group tree; scope group local khác Kendo. |
| events | [change](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/events/change) | Có (native) | on(change) · Typed action + cloned snapshot. |
| events | [error](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/events/error) | Có (native) | on(error) · Request kind/id and error. |
| events | [push](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/events/push) | Một phần / chuyển đổi | on(push) · Atomic external local update event, remote refresh not push event. |
| events | [requestEnd](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/events/requestend) | Có (native) | on(requestEnd) · Paired success/error/abort/cancel/uncertain outcome. |
| events | [requestStart](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/events/requeststart) | Có (native) | on(requestStart) · Cancellable remote logical request, no provider on veto. |
| events | [sync](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/events/sync) | Có (native) | on(sync) · Committed local batch or verified remote receipt; no uncertain success. |

## datepicker

[Nguồn API index chính thức](https://www.telerik.com/kendo-jquery-ui/documentation/api/javascript/ui/datepicker).

| Nhóm API | API Kendo | Trạng thái | Xóm UI / giới hạn |
|---|---|---|---|
| fields | [options](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/fields/options) | Không áp dụng | Không expose option object private. |
| configuration | [adaptiveMode](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/adaptivemode) | Một phần / chuyển đổi | adaptiveMode · Native auto bottom-sheet modal at <=768px (focus/click, real input, search, keyboard, backdrop, viewport resize); no full set of Kendo ActionSheet layouts and breakpoints. |
| configuration | [adaptiveTitle](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/adaptivetitle) | Có (native) | adaptiveTitle · Text title, accessible native dialog name. |
| configuration | [adaptiveSubtitle](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/adaptivesubtitle) | Có (native) | adaptiveSubtitle · Text subtitle, accessible dialog description. |
| configuration | [readonly](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/readonly) | Có (native) | readonly · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [animation](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/animation) | Một phần / chuyển đổi | animation · Native fade in/out and disabled/reduced motion; not arbitrary Kendo effects. |
| configuration | [ARIATemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/ariatemplate) | Có (native) | ARIATemplate · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [autoAdjust](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/autoadjust) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [autoCorrectParts](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/autocorrectparts) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [autoFill](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/autofill) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [componentType](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/componenttype) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [culture](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/culture) | Một phần / chuyển đổi | culture · Locale calendar; chưa full locale parse. |
| configuration | [dateInput](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/dateinput) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [dates](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/dates) | Có (native) | dates · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [depth](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/depth) | Có (native) | depth · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [disableDates](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/disabledates) | Có (native) | disableDates · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [footer](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/footer) | Một phần / chuyển đổi | footer · Hide or customize Today button in day view; no arbitrary calendar footer action. |
| configuration | [fillMode](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/fillmode) | Có (native) | fillMode · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [format](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/format) | Một phần / chuyển đổi | format · 6 fixed numeric patterns, DateTime 12h/24h; not arbitrary locale formats. |
| configuration | [inputMode](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/inputmode) | Có (native) | inputMode · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [label](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/label) | Có (native) | label · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [max](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/max) | Có (native) | max · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [messages](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/messages) | Một phần / chuyển đổi | messages · Localized native labels; not all Telerik message keys. |
| configuration | [min](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/min) | Có (native) | min · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [month](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/month) | Một phần / chuyển đổi | month.content / empty / weekNumber · Native cloned Node or text typed context; not proprietary template strings. |
| configuration | [popup](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/popup) | Một phần / chuyển đổi | popup.width/maxHeight/origin/position · Viewport fitting and point alignment; no arbitrary appendTo or configurable collision. |
| configuration | [weekNumber](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/weeknumber) | Có (native) | weekNumber · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [parseFormats](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/parseformats) | Một phần / chuyển đổi | parseFormats · Strict fixed whitelist, primary wins, conflicting alternative results rejected; not every Kendo date format. |
| configuration | [rounded](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/rounded) | Có (native) | rounded · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [size](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/size) | Có (native) | size · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [start](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/start) | Có (native) | start · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [value](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/value) | Một phần / chuyển đổi | value / setValue · Date\|null typed. |
| methods | [close](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/methods/close) | Có (native) | close · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [destroy](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/methods/destroy) | Có (native) | destroy · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [enable](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/methods/enable) | Có (native) | enable · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [readonly](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/methods/readonly) | Có (native) | readonly · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [max](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/methods/max) | Có (native) | max · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [min](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/methods/min) | Có (native) | min · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [open](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/methods/open) | Có (native) | open · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [setOptions](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/methods/setoptions) | Một phần / chuyển đổi | setBounds / enable / setReadonly · Chưa dynamic mọi option. |
| methods | [value](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/methods/value) | Một phần / chuyển đổi | value() / setValue(value) · Getter và setter tách riêng. |
| events | [change](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/events/change) | Một phần / chuyển đổi | onChange · Date\|null payload. |
| events | [close](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/events/close) | Một phần / chuyển đổi | onClose · Callback native không có event veto. |
| events | [open](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/events/open) | Một phần / chuyển đổi | onOpen · Callback native không có event veto. |
| events | [kendoKeydown](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/events/kendokeydown) | Một phần / chuyển đổi | onKeyDown · Cancellable text/date/time control key, IME ignored; not all keys in calendar views. |

## datetimepicker

[Nguồn API index chính thức](https://www.telerik.com/kendo-jquery-ui/documentation/api/javascript/ui/datetimepicker).

| Nhóm API | API Kendo | Trạng thái | Xóm UI / giới hạn |
|---|---|---|---|
| fields | [options](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/fields/options) | Không áp dụng | Không expose option object private. |
| configuration | [adaptiveMode](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/adaptivemode) | Một phần / chuyển đổi | adaptiveMode · Native auto bottom-sheet modal at <=768px (focus/click, real input, search, keyboard, backdrop, viewport resize); no full set of Kendo ActionSheet layouts and breakpoints. |
| configuration | [adaptiveTitle](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/adaptivetitle) | Có (native) | adaptiveTitle · Text title, accessible native dialog name. |
| configuration | [adaptiveSubtitle](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/adaptivesubtitle) | Có (native) | adaptiveSubtitle · Text subtitle, accessible dialog description. |
| configuration | [readonly](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/readonly) | Có (native) | readonly · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [animation](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/animation) | Một phần / chuyển đổi | animation · Native fade in/out and disabled/reduced motion; not arbitrary Kendo effects. |
| configuration | [ARIATemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/ariatemplate) | Có (native) | ARIATemplate · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [autoAdjust](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/autoadjust) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [autoCorrectParts](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/autocorrectparts) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [componentType](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/componenttype) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [culture](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/culture) | Một phần / chuyển đổi | culture · Locale calendar; chưa full locale parse. |
| configuration | [dateInput](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/dateinput) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [dates](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/dates) | Có (native) | dates · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [depth](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/depth) | Có (native) | depth · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [disableDates](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/disabledates) | Có (native) | disableDates · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [endTime](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/endtime) | Có (native) | endTime · Daily inclusive local minute, interactions with absolute bounds. |
| configuration | [fillMode](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/fillmode) | Có (native) | fillMode · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [footer](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/footer) | Một phần / chuyển đổi | footer · Hide or customize Today button in day view; no arbitrary calendar footer action. |
| configuration | [format](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/format) | Một phần / chuyển đổi | format · 6 fixed numeric patterns, DateTime 12h/24h; not arbitrary locale formats. |
| configuration | [inputMode](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/inputmode) | Có (native) | inputMode · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [label](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/label) | Có (native) | label · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [interval](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/interval) | Một phần / chuyển đổi | timeInterval · Bước điều chỉnh phút; chưa time-list API đầy đủ. |
| configuration | [max](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/max) | Có (native) | max · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [messages](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/messages) | Một phần / chuyển đổi | messages · Localized native labels; not all Telerik message keys. |
| configuration | [min](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/min) | Có (native) | min · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [month](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/month) | Một phần / chuyển đổi | month.content / empty / weekNumber · Native cloned Node or text typed context; not proprietary template strings. |
| configuration | [popup](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/popup) | Một phần / chuyển đổi | popup.width/maxHeight/origin/position · Viewport fitting and point alignment; no arbitrary appendTo or configurable collision. |
| configuration | [weekNumber](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/weeknumber) | Có (native) | weekNumber · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [parseFormats](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/parseformats) | Một phần / chuyển đổi | parseFormats · Strict fixed whitelist, primary wins, conflicting alternative results rejected; not every Kendo date format. |
| configuration | [rounded](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/rounded) | Có (native) | rounded · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [size](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/size) | Có (native) | size · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [start](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/start) | Có (native) | start · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [startTime](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/starttime) | Có (native) | startTime · Daily inclusive local minute, interactions with absolute bounds; overnight rejected. |
| configuration | [timeFormat](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/timeformat) | Một phần / chuyển đổi | timeFormat · Strict HH:mm / hh:mm tt / h:mm tt, main input and time editor; no seconds or arbitrary locale. |
| configuration | [value](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/value) | Một phần / chuyển đổi | value / setValue · Date\|null typed. |
| methods | [close](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/methods/close) | Có (native) | close · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [destroy](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/methods/destroy) | Có (native) | destroy · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [enable](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/methods/enable) | Có (native) | enable · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [readonly](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/methods/readonly) | Có (native) | readonly · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [max](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/methods/max) | Có (native) | max · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [min](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/methods/min) | Có (native) | min · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [open](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/methods/open) | Có (native) | open · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [setOptions](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/methods/setoptions) | Một phần / chuyển đổi | setBounds / enable / setReadonly · Chưa dynamic mọi option. |
| methods | [toggle](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/methods/toggle) | Có (native) | toggle · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [value](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/methods/value) | Một phần / chuyển đổi | value() / setValue(value) · Getter và setter tách riêng. |
| events | [change](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/events/change) | Một phần / chuyển đổi | onChange · Date\|null payload. |
| events | [close](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/events/close) | Một phần / chuyển đổi | onClose · Callback native không có event veto. |
| events | [open](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/events/open) | Một phần / chuyển đổi | onOpen · Callback native không có event veto. |
| events | [kendoKeydown](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/events/kendokeydown) | Một phần / chuyển đổi | onKeyDown · Cancellable text/date/time control key, IME ignored; not all keys in calendar views. |

## dropdownlist

[Nguồn API index chính thức](https://www.telerik.com/kendo-jquery-ui/documentation/api/javascript/ui/dropdownlist).

| Nhóm API | API Kendo | Trạng thái | Xóm UI / giới hạn |
|---|---|---|---|
| fields | [dataSource](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/fields/datasource) | Có (native) | getDataSource · Returns actual bound native DataSource instance, caller owns it; array/provider returns undefined. |
| fields | [span](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/fields/span) | Không áp dụng | DOM native, không expose jQuery internals. |
| fields | [filterInput](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/fields/filterinput) | Không áp dụng | DOM native, không expose jQuery internals. |
| fields | [options](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/fields/options) | Không áp dụng | DOM native, không expose jQuery internals. |
| fields | [list](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/fields/list) | Không áp dụng | DOM native, không expose jQuery internals. |
| fields | [ul](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/fields/ul) | Không áp dụng | DOM native, không expose jQuery internals. |
| configuration | [adaptiveMode](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/adaptivemode) | Một phần / chuyển đổi | adaptiveMode · Native auto bottom-sheet modal at <=768px (focus/click, real input, search, keyboard, backdrop, viewport resize); no full set of Kendo ActionSheet layouts and breakpoints. |
| configuration | [adaptiveTitle](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/adaptivetitle) | Có (native) | adaptiveTitle · Text title, accessible native dialog name. |
| configuration | [adaptiveSubtitle](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/adaptivesubtitle) | Có (native) | adaptiveSubtitle · Text subtitle, accessible dialog description. |
| configuration | [animation](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/animation) | Một phần / chuyển đổi | animation · Native fade in/out and disabled/reduced motion; not arbitrary Kendo effects. |
| configuration | [autoBind](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/autobind) | Một phần / chuyển đổi | autoBind · Explicit eager binding; open refreshes, native default false. |
| configuration | [autoWidth](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/autowidth) | Có (native) | autoWidth · Fit currently loaded nonvirtual options, capped viewport; not available on virtual list. |
| configuration | [cascadeFrom](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/cascadefrom) | Có (native) | cascadeFrom · Native parent widget link; typed parent key, programmatic changes, cancellation, clear/disable. |
| configuration | [cascadeFromField](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/cascadefromfield) | Có (native) | cascadeFromField · Own-property local relationship or explicit remote cascade descriptor. |
| configuration | [cascadeFromParentField](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/cascadefromparentfield) | Có (native) | cascadeFromParentField · Retained raw local parent field path; typed relation. |
| configuration | [dataSource](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/datasource) | Có (native) | dataSource / dataSourcePaging · Native array or DataSource instance; live local rows, bounded independent remote query, no shared Grid query mutation; external owner. Kendo observable/config objects not accepted. |
| configuration | [dataTextField](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/datatextfield) | Có (native) | dataTextField · Own-property path cho native record source hoặc mapChoices(). |
| configuration | [dataValueField](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/datavaluefield) | Có (native) | dataValueField · Own-property path với stable typed IDs. |
| configuration | [delay](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/delay) | Một phần / chuyển đổi | debounceMs · Delay gõ text. |
| configuration | [enable](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/enable) | Một phần / chuyển đổi | disabled / enable() · Native option tên khác. |
| configuration | [enforceMinLength](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/enforceminlength) | Có (native) | enforceMinLength · Explicit false permits empty search but not short nonempty terms; omitted preserves previous strict behavior. Bounded paged/range. |
| configuration | [fillMode](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/fillmode) | Có (native) | fillMode · Solid/outline/flat appearance. |
| configuration | [filter](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/filter) | Một phần / chuyển đổi | filter + ignoreCase · Local contains/startswith/endswith/eq, paged query chuyển operator/case; chưa filter:none UI. |
| configuration | [filterTitle](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/filtertitle) | Một phần / chuyển đổi | filterTitle · Title and accessible fallback label on actual searchable input, not distinct filterInput. |
| configuration | [fixedGroupTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/fixedgrouptemplate) | Có (native) | fixedGroupTemplate · Actual first visible loaded group value, safe text/Node callback, updates on scrolling and hides while loading/unknown/empty. |
| configuration | [footerTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/footertemplate) | Một phần / chuyển đổi | footerTemplate · Static safe Node/text or callback; no Kendo template context. |
| configuration | [label](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/label) | Có (native) | label · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [groupTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/grouptemplate) | Một phần / chuyển đổi | groupTemplate · Safe text/Node native callback with typed group value; normal grouped headers and fixed-height inline boundary markers; flat metadata, not nested Kendo DataSource groups. |
| configuration | [height](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/height) | Một phần / chuyển đổi | virtual.maxHeight · Giới hạn list virtual; chưa option height chung. |
| configuration | [ignoreCase](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/ignorecase) | Có (native) | ignoreCase · Native local matching và explicit paged query flag. |
| configuration | [index](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/index) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [messages](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/messages) | Một phần / chuyển đổi | messages · Custom Vietnamese/other labels for current native states; not all Kendo keys. |
| configuration | [minLength](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/minlength) | Có (native) | minLength · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [noDataTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/nodatatemplate) | Có (native) | noDataTemplate · Safe Node/text custom empty content. |
| configuration | [popup](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/popup) | Một phần / chuyển đổi | popup.width/maxHeight/origin/position · Viewport fitting and point alignment; no arbitrary appendTo or configurable collision. |
| configuration | [optionLabel](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/optionlabel) | Một phần / chuyển đổi | optionLabel · Fixed true null selection outside data indices, string or {label}; not Kendo arbitrary model. |
| configuration | [optionLabelTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/optionlabeltemplate) | Một phần / chuyển đổi | optionLabelTemplate · Native safe text or cloned Node in fixed null row/closed presentation. |
| configuration | [readonly](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/readonly) | Có (native) | readonly · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [rounded](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/rounded) | Có (native) | rounded · Control corner radius variant. |
| configuration | [size](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/size) | Có (native) | size · Widget size small/medium/large, responsive CSS. |
| configuration | [headerTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/headertemplate) | Một phần / chuyển đổi | headerTemplate · Static safe Node/text or callback; no Kendo template context. |
| configuration | [template](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/template) | Một phần / chuyển đổi | template / itemTemplate · Original safe Node/text per projected Choice, not raw record. |
| configuration | [valueTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/valuetemplate) | Một phần / chuyển đổi | valueTemplate · Safe text/Node callback of Choice; display while unfocused, real input when interacting. |
| configuration | [text](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/text) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [value](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/value) | Một phần / chuyển đổi | value / setValue · Kiểu khác tùy widget. |
| configuration | [valuePrimitive](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/valueprimitive) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [virtual](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/virtual) | Có (native) | virtual / paged.scroll + locateValue + resolveValues · Local and revision-checked remote logical range; index mapper verifies selected ID before highlight, data mapper resolves labels. |
| methods | [close](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/methods/close) | Có (native) | close · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [dataItem](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/methods/dataitem) | Một phần / chuyển đổi | dataItem(index?) / getRecord · Projected Choice, optional retained raw local record via getRecord; no remote raw model. |
| methods | [destroy](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/methods/destroy) | Có (native) | destroy · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [focus](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/methods/focus) | Có (native) | focus · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [items](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/methods/items) | Một phần / chuyển đổi | getItems · Rows/choices đã tải, không trả jQuery list nodes. |
| methods | [enable](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/methods/enable) | Có (native) | enable · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [open](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/methods/open) | Có (native) | open · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [readonly](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/methods/readonly) | Có (native) | readonly · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [refresh](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/methods/refresh) | Một phần / chuyển đổi | refresh() · Reload current accepted term/page then resolve missing selected labels. |
| methods | [search](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/methods/search) | Có (native) | search · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [select](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/methods/select) | Một phần / chuyển đổi | select(index,emit) · Chỉ index loaded, setter không phát change mặc định. |
| methods | [setDataSource](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/methods/setdatasource) | Có (native) | setDataSource · Atomic source switch local records/choices/lookup/paged/native DataSource, abort stale reads and unsubscribe. |
| methods | [text](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/methods/text) | Một phần / chuyển đổi | text() · Getter label, không setter. |
| methods | [toggle](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/methods/toggle) | Có (native) | toggle · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [value](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/methods/value) | Một phần / chuyển đổi | value()/setValue() · Getter setter riêng. |
| events | [change](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/events/change) | Một phần / chuyển đổi | onChange · Native typed value. |
| events | [close](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/events/close) | Một phần / chuyển đổi | onClose · Callback native không có event veto. |
| events | [dataBound](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/events/databound) | Một phần / chuyển đổi | onDataBound · Verified current page/list sau lookup. |
| events | [filtering](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/events/filtering) | Có (native) | onFiltering · Cancellable query before new search/debounce, no request on veto. |
| events | [open](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/events/open) | Một phần / chuyển đổi | onOpen · Callback native không có event veto. |
| events | [select](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/events/select) | Một phần / chuyển đổi | onSelect · Choice callback có thể veto UI bằng false. |
| events | [cascade](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/events/cascade) | Có (native) | onCascade · Typed event on bind/change/source/destroy; no fake change event. |
| events | [kendoKeydown](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/events/kendokeydown) | Có (native) | onKeyDown · Native key callback before handling and IME guard; return false/preventDefault veto. |

## multiselect

[Nguồn API index chính thức](https://www.telerik.com/kendo-jquery-ui/documentation/api/javascript/ui/multiselect).

| Nhóm API | API Kendo | Trạng thái | Xóm UI / giới hạn |
|---|---|---|---|
| fields | [dataSource](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/fields/datasource) | Có (native) | getDataSource · Returns actual bound native DataSource instance, caller owns it; array/provider returns undefined. |
| fields | [input](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/fields/input) | Có (native) | input · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| fields | [options](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/fields/options) | Không áp dụng | DOM native, không expose jQuery internals. |
| fields | [list](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/fields/list) | Không áp dụng | DOM native, không expose jQuery internals. |
| fields | [ul](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/fields/ul) | Không áp dụng | DOM native, không expose jQuery internals. |
| fields | [tagList](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/fields/taglist) | Không áp dụng | DOM native, không expose jQuery internals. |
| configuration | [adaptiveMode](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/adaptivemode) | Một phần / chuyển đổi | adaptiveMode · Native auto bottom-sheet modal at <=768px (focus/click, real input, search, keyboard, backdrop, viewport resize); no full set of Kendo ActionSheet layouts and breakpoints. |
| configuration | [adaptiveTitle](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/adaptivetitle) | Có (native) | adaptiveTitle · Text title, accessible native dialog name. |
| configuration | [adaptiveSubtitle](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/adaptivesubtitle) | Có (native) | adaptiveSubtitle · Text subtitle, accessible dialog description. |
| configuration | [animation](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/animation) | Một phần / chuyển đổi | animation · Native fade in/out and disabled/reduced motion; not arbitrary Kendo effects. |
| configuration | [autoBind](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/autobind) | Một phần / chuyển đổi | autoBind · Explicit eager binding; open refreshes, native default false. |
| configuration | [autoClose](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/autoclose) | Có (native) | autoClose · Close after successful list selection/deselection. |
| configuration | [autoWidth](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/autowidth) | Có (native) | autoWidth · Fit currently loaded nonvirtual options, capped viewport; not available on virtual list. |
| configuration | [clearButton](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/clearbutton) | Có (native) | clearButton · Native clear button, change event and readonly guard. |
| configuration | [checkboxes](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/checkboxes) | Có (native) | checkboxes · Selected option checkmark with listbox aria-selected. |
| configuration | [dataSource](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/datasource) | Có (native) | dataSource / dataSourcePaging · Native array or DataSource instance; live local rows, bounded independent remote query, no shared Grid query mutation; external owner. Kendo observable/config objects not accepted. |
| configuration | [dataTextField](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/datatextfield) | Có (native) | dataTextField · Own-property path cho native record source hoặc mapChoices(). |
| configuration | [dataValueField](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/datavaluefield) | Có (native) | dataValueField · Own-property path với stable typed IDs. |
| configuration | [delay](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/delay) | Một phần / chuyển đổi | debounceMs · Delay gõ text. |
| configuration | [downArrow](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/downarrow) | Có (native) | downArrow · Hide arrow, input click/keyboard remains usable. |
| configuration | [enable](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/enable) | Một phần / chuyển đổi | disabled / enable() · Native option tên khác. |
| configuration | [enforceMinLength](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/enforceminlength) | Có (native) | enforceMinLength · Explicit false permits empty search but not short nonempty terms; omitted preserves previous strict behavior. Bounded paged/range. |
| configuration | [fillMode](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/fillmode) | Có (native) | fillMode · Solid/outline/flat appearance. |
| configuration | [filter](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/filter) | Một phần / chuyển đổi | filter + ignoreCase · Local contains/startswith/endswith/eq, paged query chuyển operator/case; chưa filter:none UI. |
| configuration | [fixedGroupTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/fixedgrouptemplate) | Có (native) | fixedGroupTemplate · Actual first visible loaded group value, safe text/Node callback, updates on scrolling and hides while loading/unknown/empty. |
| configuration | [footerTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/footertemplate) | Một phần / chuyển đổi | footerTemplate · Static safe Node/text or callback; no Kendo template context. |
| configuration | [inputMode](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/inputmode) | Có (native) | inputMode · Native inputmode attribute. |
| configuration | [label](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/label) | Có (native) | label · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [groupTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/grouptemplate) | Một phần / chuyển đổi | groupTemplate · Safe text/Node native callback with typed group value; normal grouped headers and fixed-height inline boundary markers; flat metadata, not nested Kendo DataSource groups. |
| configuration | [height](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/height) | Một phần / chuyển đổi | virtual.maxHeight · Giới hạn list virtual; chưa option height chung. |
| configuration | [highlightFirst](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/highlightfirst) | Có (native) | highlightFirst · First enabled loaded row highlighted with ARIA; no value commit, no fetching extra pages. |
| configuration | [ignoreCase](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/ignorecase) | Có (native) | ignoreCase · Native local matching và explicit paged query flag. |
| configuration | [messages](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/messages) | Một phần / chuyển đổi | messages · Custom Vietnamese/other labels for current native states; not all Kendo keys. |
| configuration | [minLength](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/minlength) | Có (native) | minLength · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [maxSelectedItems](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/maxselecteditems) | Một phần / chuyển đổi | maxSelected · Giới hạn số IDs native. |
| configuration | [noDataTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/nodatatemplate) | Có (native) | noDataTemplate · Safe Node/text custom empty content. |
| configuration | [placeholder](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/placeholder) | Có (native) | placeholder · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [popup](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/popup) | Một phần / chuyển đổi | popup.width/maxHeight/origin/position · Viewport fitting and point alignment; no arbitrary appendTo or configurable collision. |
| configuration | [headerTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/headertemplate) | Một phần / chuyển đổi | headerTemplate · Static safe Node/text or callback; no Kendo template context. |
| configuration | [itemTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/itemtemplate) | Một phần / chuyển đổi | itemTemplate · Safe Node/text projected Choice. |
| configuration | [prefixOptions](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/prefixoptions) | Một phần / chuyển đổi | prefixOptions · Native SVG icon subset, text or cloned decorative Node, separator; not all Kendo interactive templates. |
| configuration | [suffixOptions](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/suffixoptions) | Một phần / chuyển đổi | suffixOptions · Native SVG icon subset, text or cloned decorative Node, separator; not all Kendo interactive templates. |
| configuration | [summarizeAfter](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/summarizeafter) | Có (native) | summarizeAfter · Explicit 0–10000 or null; preserves first N individual tags then overflow count, expandable. Default keeps all. |
| configuration | [tagTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/tagtemplate) | Một phần / chuyển đổi | tagTemplate · Safe Node/text selected Choice with remove control. |
| configuration | [tagMode](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/tagmode) | Có (native) | tagMode · Single count or individual tags; expand to view/remove without changing values. |
| configuration | [value](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/value) | Một phần / chuyển đổi | value / setValue · Kiểu khác tùy widget. |
| configuration | [valuePrimitive](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/valueprimitive) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [virtual](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/virtual) | Có (native) | virtual / paged.scroll + locateValue + resolveValues · Local and revision-checked remote logical range; index mapper verifies selected ID before highlight, data mapper resolves labels. |
| configuration | [readonly](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/readonly) | Có (native) | readonly · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [rounded](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/rounded) | Có (native) | rounded · Control corner radius variant. |
| configuration | [selectAll](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/selectall) | Một phần / chuyển đổi | selectAll / selectAllLoaded · Explicit eligible loaded items only, no fetch-all. |
| configuration | [size](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/size) | Có (native) | size · Widget size small/medium/large, responsive CSS. |
| methods | [close](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/methods/close) | Có (native) | close · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [dataItems](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/methods/dataitems) | Một phần / chuyển đổi | dataItems / resolveSelection · Selected known choices, off-page resolver; chưa raw original record. |
| methods | [destroy](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/methods/destroy) | Có (native) | destroy · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [enable](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/methods/enable) | Có (native) | enable · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [focus](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/methods/focus) | Có (native) | focus · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [items](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/methods/items) | Một phần / chuyển đổi | getItems · Rows/choices đã tải, không trả jQuery list nodes. |
| methods | [open](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/methods/open) | Có (native) | open · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [readonly](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/methods/readonly) | Có (native) | readonly · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [refresh](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/methods/refresh) | Một phần / chuyển đổi | refresh() · Reload current accepted term/page then resolve missing selected labels. |
| methods | [search](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/methods/search) | Có (native) | search · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [setDataSource](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/methods/setdatasource) | Có (native) | setDataSource · Atomic source switch local records/choices/lookup/paged/native DataSource, abort stale reads and unsubscribe. |
| methods | [toggle](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/methods/toggle) | Có (native) | toggle · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [value](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/methods/value) | Một phần / chuyển đổi | value()/setValue() · Getter setter riêng. |
| events | [change](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/events/change) | Một phần / chuyển đổi | onChange · Native typed value. |
| events | [close](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/events/close) | Một phần / chuyển đổi | onClose · Callback native không có event veto. |
| events | [dataBound](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/events/databound) | Một phần / chuyển đổi | onDataBound · Verified current page/list sau lookup. |
| events | [filtering](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/events/filtering) | Có (native) | onFiltering · Cancellable query before new search/debounce, no request on veto. |
| events | [open](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/events/open) | Một phần / chuyển đổi | onOpen · Callback native không có event veto. |
| events | [select](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/events/select) | Một phần / chuyển đổi | onSelect · Choice callback có thể veto UI bằng false. |
| events | [selectAllChange](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/events/selectallchange) | Một phần / chuyển đổi | onSelectAllChange · Loaded-item scope only. |
| events | [deselect](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/events/deselect) | Có (native) | onDeselect · Cancellable explicit deselect, chip/remove/backspace and bulk/clear. |
| events | [kendoKeydown](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/events/kendokeydown) | Có (native) | onKeyDown · Native key callback before handling and IME guard; return false/preventDefault veto. |

## autocomplete

[Nguồn API index chính thức](https://www.telerik.com/kendo-jquery-ui/documentation/api/javascript/ui/autocomplete).

| Nhóm API | API Kendo | Trạng thái | Xóm UI / giới hạn |
|---|---|---|---|
| fields | [dataSource](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/fields/datasource) | Có (native) | getDataSource · Returns actual bound native DataSource instance, caller owns it; array/provider returns undefined. |
| fields | [options](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/fields/options) | Không áp dụng | DOM native, không expose jQuery internals. |
| fields | [list](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/fields/list) | Không áp dụng | DOM native, không expose jQuery internals. |
| fields | [ul](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/fields/ul) | Không áp dụng | DOM native, không expose jQuery internals. |
| configuration | [adaptiveMode](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/adaptivemode) | Một phần / chuyển đổi | adaptiveMode · Native auto bottom-sheet modal at <=768px (focus/click, real input, search, keyboard, backdrop, viewport resize); no full set of Kendo ActionSheet layouts and breakpoints. |
| configuration | [adaptiveTitle](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/adaptivetitle) | Có (native) | adaptiveTitle · Text title, accessible native dialog name. |
| configuration | [adaptiveSubtitle](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/adaptivesubtitle) | Có (native) | adaptiveSubtitle · Text subtitle, accessible dialog description. |
| configuration | [animation](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/animation) | Một phần / chuyển đổi | animation · Native fade in/out and disabled/reduced motion; not arbitrary Kendo effects. |
| configuration | [autoWidth](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/autowidth) | Có (native) | autoWidth · Fit currently loaded nonvirtual options, capped viewport; not available on virtual list. |
| configuration | [dataSource](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/datasource) | Có (native) | dataSource / dataSourcePaging · Native array or DataSource instance; live local rows, bounded independent remote query, no shared Grid query mutation; external owner. Kendo observable/config objects not accepted. |
| configuration | [clearButton](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/clearbutton) | Có (native) | clearButton · Native clear button, change event and readonly guard. |
| configuration | [dataTextField](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/datatextfield) | Có (native) | dataTextField · Own-property path cho native record source hoặc mapChoices(). |
| configuration | [delay](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/delay) | Một phần / chuyển đổi | debounceMs · Delay gõ text. |
| configuration | [enable](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/enable) | Một phần / chuyển đổi | disabled / enable() · Native option tên khác. |
| configuration | [enforceMinLength](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/enforceminlength) | Có (native) | enforceMinLength · Explicit false permits empty search but not short nonempty terms; omitted preserves previous strict behavior. Bounded paged/range. |
| configuration | [fillMode](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/fillmode) | Có (native) | fillMode · Solid/outline/flat appearance. |
| configuration | [filter](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/filter) | Một phần / chuyển đổi | filter + ignoreCase · Local contains/startswith/endswith/eq, paged query chuyển operator/case; chưa filter:none UI. |
| configuration | [fixedGroupTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/fixedgrouptemplate) | Có (native) | fixedGroupTemplate · Actual first visible loaded group value, safe text/Node callback, updates on scrolling and hides while loading/unknown/empty. |
| configuration | [footerTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/footertemplate) | Một phần / chuyển đổi | footerTemplate · Static safe Node/text or callback; no Kendo template context. |
| configuration | [inputMode](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/inputmode) | Có (native) | inputMode · Native inputmode attribute. |
| configuration | [label](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/label) | Có (native) | label · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [groupTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/grouptemplate) | Một phần / chuyển đổi | groupTemplate · Safe text/Node native callback with typed group value; normal grouped headers and fixed-height inline boundary markers; flat metadata, not nested Kendo DataSource groups. |
| configuration | [height](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/height) | Một phần / chuyển đổi | virtual.maxHeight · Giới hạn list virtual; chưa option height chung. |
| configuration | [highlightFirst](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/highlightfirst) | Có (native) | highlightFirst · First enabled loaded row highlighted with ARIA; no value commit, no fetching extra pages. |
| configuration | [ignoreCase](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/ignorecase) | Có (native) | ignoreCase · Native local matching và explicit paged query flag. |
| configuration | [messages](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/messages) | Một phần / chuyển đổi | messages · Custom Vietnamese/other labels for current native states; not all Kendo keys. |
| configuration | [minLength](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/minlength) | Có (native) | minLength · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [noDataTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/nodatatemplate) | Có (native) | noDataTemplate · Safe Node/text custom empty content. |
| configuration | [placeholder](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/placeholder) | Có (native) | placeholder · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [popup](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/popup) | Một phần / chuyển đổi | popup.width/maxHeight/origin/position · Viewport fitting and point alignment; no arbitrary appendTo or configurable collision. |
| configuration | [prefixOptions](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/prefixoptions) | Một phần / chuyển đổi | prefixOptions · Native SVG icon subset, text or cloned decorative Node, separator; not all Kendo interactive templates. |
| configuration | [rounded](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/rounded) | Có (native) | rounded · Control corner radius variant. |
| configuration | [size](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/size) | Có (native) | size · Widget size small/medium/large, responsive CSS. |
| configuration | [separator](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/separator) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [suffixOptions](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/suffixoptions) | Một phần / chuyển đổi | suffixOptions · Native SVG icon subset, text or cloned decorative Node, separator; not all Kendo interactive templates. |
| configuration | [suggest](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/suggest) | Một phần / chuyển đổi | suggest · Prefix completion as selected suffix, actual input, confirmed value only; not automatic committed value. |
| configuration | [headerTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/headertemplate) | Một phần / chuyển đổi | headerTemplate · Static safe Node/text or callback; no Kendo template context. |
| configuration | [template](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/template) | Một phần / chuyển đổi | template / itemTemplate · Original safe Node/text per projected Choice, not raw record. |
| configuration | [value](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/value) | Một phần / chuyển đổi | value / setValue · Kiểu khác tùy widget. |
| configuration | [valuePrimitive](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/valueprimitive) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [virtual](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/virtual) | Một phần / chuyển đổi | virtual / paged.scroll · Local and remote logical scroll; text modes use labels rather than typed Kendo value mapping. |
| methods | [close](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/methods/close) | Có (native) | close · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [dataItem](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/methods/dataitem) | Một phần / chuyển đổi | dataItem(index?) / getRecord · Projected Choice, optional retained raw local record via getRecord; no remote raw model. |
| methods | [destroy](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/methods/destroy) | Có (native) | destroy · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [enable](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/methods/enable) | Có (native) | enable · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [focus](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/methods/focus) | Có (native) | focus · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [items](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/methods/items) | Một phần / chuyển đổi | getItems · Rows/choices đã tải, không trả jQuery list nodes. |
| methods | [readonly](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/methods/readonly) | Có (native) | readonly · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [refresh](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/methods/refresh) | Một phần / chuyển đổi | refresh() · Reload current accepted term/page then resolve missing selected labels. |
| methods | [search](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/methods/search) | Có (native) | search · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [select](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/methods/select) | Một phần / chuyển đổi | select(index,emit) · Chỉ index loaded, setter không phát change mặc định. |
| methods | [setDataSource](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/methods/setdatasource) | Có (native) | setDataSource · Atomic source switch local records/choices/lookup/paged/native DataSource, abort stale reads and unsubscribe. |
| methods | [suggest](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/methods/suggest) | Một phần / chuyển đổi | suggest(text) · Preview visible text/selection without commit; use setValue for silent committed value. |
| methods | [value](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/methods/value) | Một phần / chuyển đổi | value()/setValue() · Getter setter riêng. |
| events | [change](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/events/change) | Một phần / chuyển đổi | onChange · Native typed value. |
| events | [close](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/events/close) | Một phần / chuyển đổi | onClose · Callback native không có event veto. |
| events | [dataBound](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/events/databound) | Một phần / chuyển đổi | onDataBound · Verified current page/list sau lookup. |
| events | [filtering](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/events/filtering) | Có (native) | onFiltering · Cancellable query before new search/debounce, no request on veto. |
| events | [open](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/events/open) | Một phần / chuyển đổi | onOpen · Callback native không có event veto. |
| events | [select](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/events/select) | Một phần / chuyển đổi | onSelect · Choice callback có thể veto UI bằng false. |
| events | [kendoKeydown](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/events/kendokeydown) | Có (native) | onKeyDown · Native key callback before handling and IME guard; return false/preventDefault veto. |

## combobox

[Nguồn API index chính thức](https://www.telerik.com/kendo-jquery-ui/documentation/api/javascript/ui/combobox).

| Nhóm API | API Kendo | Trạng thái | Xóm UI / giới hạn |
|---|---|---|---|
| fields | [dataSource](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/fields/datasource) | Có (native) | getDataSource · Returns actual bound native DataSource instance, caller owns it; array/provider returns undefined. |
| fields | [input](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/fields/input) | Có (native) | input · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| fields | [options](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/fields/options) | Không áp dụng | DOM native, không expose jQuery internals. |
| fields | [list](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/fields/list) | Không áp dụng | DOM native, không expose jQuery internals. |
| fields | [ul](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/fields/ul) | Không áp dụng | DOM native, không expose jQuery internals. |
| configuration | [adaptiveMode](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/adaptivemode) | Một phần / chuyển đổi | adaptiveMode · Native auto bottom-sheet modal at <=768px (focus/click, real input, search, keyboard, backdrop, viewport resize); no full set of Kendo ActionSheet layouts and breakpoints. |
| configuration | [adaptiveTitle](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/adaptivetitle) | Có (native) | adaptiveTitle · Text title, accessible native dialog name. |
| configuration | [adaptiveSubtitle](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/adaptivesubtitle) | Có (native) | adaptiveSubtitle · Text subtitle, accessible dialog description. |
| configuration | [animation](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/animation) | Một phần / chuyển đổi | animation · Native fade in/out and disabled/reduced motion; not arbitrary Kendo effects. |
| configuration | [autoBind](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/autobind) | Một phần / chuyển đổi | autoBind · Explicit eager binding; open refreshes, native default false. |
| configuration | [autoWidth](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/autowidth) | Có (native) | autoWidth · Fit currently loaded nonvirtual options, capped viewport; not available on virtual list. |
| configuration | [cascadeFrom](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/cascadefrom) | Có (native) | cascadeFrom · Native parent widget link; typed parent key, programmatic changes, cancellation, clear/disable. |
| configuration | [cascadeFromField](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/cascadefromfield) | Có (native) | cascadeFromField · Own-property local relationship or explicit remote cascade descriptor. |
| configuration | [cascadeFromParentField](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/cascadefromparentfield) | Có (native) | cascadeFromParentField · Retained raw local parent field path; typed relation. |
| configuration | [cascadeOnCustomValue](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/cascadeoncustomvalue) | Có (native) | cascadeOnCustomValue · Explicit custom text parent acceptance, default blocks unmatched. |
| configuration | [clearButton](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/clearbutton) | Có (native) | clearButton · Native clear button, change event and readonly guard. |
| configuration | [dataSource](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/datasource) | Có (native) | dataSource / dataSourcePaging · Native array or DataSource instance; live local rows, bounded independent remote query, no shared Grid query mutation; external owner. Kendo observable/config objects not accepted. |
| configuration | [dataTextField](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/datatextfield) | Có (native) | dataTextField · Own-property path cho native record source hoặc mapChoices(). |
| configuration | [dataValueField](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/datavaluefield) | Có (native) | dataValueField · Own-property path với stable typed IDs. |
| configuration | [delay](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/delay) | Một phần / chuyển đổi | debounceMs · Delay gõ text. |
| configuration | [enable](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/enable) | Một phần / chuyển đổi | disabled / enable() · Native option tên khác. |
| configuration | [enforceMinLength](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/enforceminlength) | Có (native) | enforceMinLength · Explicit false permits empty search but not short nonempty terms; omitted preserves previous strict behavior. Bounded paged/range. |
| configuration | [fillMode](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/fillmode) | Có (native) | fillMode · Solid/outline/flat appearance. |
| configuration | [filter](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/filter) | Một phần / chuyển đổi | filter + ignoreCase · Local contains/startswith/endswith/eq, paged query chuyển operator/case; chưa filter:none UI. |
| configuration | [fixedGroupTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/fixedgrouptemplate) | Có (native) | fixedGroupTemplate · Actual first visible loaded group value, safe text/Node callback, updates on scrolling and hides while loading/unknown/empty. |
| configuration | [footerTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/footertemplate) | Một phần / chuyển đổi | footerTemplate · Static safe Node/text or callback; no Kendo template context. |
| configuration | [inputMode](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/inputmode) | Có (native) | inputMode · Native inputmode attribute. |
| configuration | [label](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/label) | Có (native) | label · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [groupTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/grouptemplate) | Một phần / chuyển đổi | groupTemplate · Safe text/Node native callback with typed group value; normal grouped headers and fixed-height inline boundary markers; flat metadata, not nested Kendo DataSource groups. |
| configuration | [height](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/height) | Một phần / chuyển đổi | virtual.maxHeight · Giới hạn list virtual; chưa option height chung. |
| configuration | [highlightFirst](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/highlightfirst) | Có (native) | highlightFirst · First enabled loaded row highlighted with ARIA; no value commit, no fetching extra pages. |
| configuration | [ignoreCase](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/ignorecase) | Có (native) | ignoreCase · Native local matching và explicit paged query flag. |
| configuration | [index](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/index) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [messages](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/messages) | Một phần / chuyển đổi | messages · Custom Vietnamese/other labels for current native states; not all Kendo keys. |
| configuration | [minLength](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/minlength) | Có (native) | minLength · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [noDataTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/nodatatemplate) | Có (native) | noDataTemplate · Safe Node/text custom empty content. |
| configuration | [placeholder](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/placeholder) | Có (native) | placeholder · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [popup](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/popup) | Một phần / chuyển đổi | popup.width/maxHeight/origin/position · Viewport fitting and point alignment; no arbitrary appendTo or configurable collision. |
| configuration | [prefixOptions](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/prefixoptions) | Một phần / chuyển đổi | prefixOptions · Native SVG icon subset, text or cloned decorative Node, separator; not all Kendo interactive templates. |
| configuration | [readonly](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/readonly) | Có (native) | readonly · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [rounded](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/rounded) | Có (native) | rounded · Control corner radius variant. |
| configuration | [size](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/size) | Có (native) | size · Widget size small/medium/large, responsive CSS. |
| configuration | [suffixOptions](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/suffixoptions) | Một phần / chuyển đổi | suffixOptions · Native SVG icon subset, text or cloned decorative Node, separator; not all Kendo interactive templates. |
| configuration | [suggest](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/suggest) | Một phần / chuyển đổi | suggest · Prefix completion as selected suffix, actual input, confirmed value only; not automatic committed value. |
| configuration | [syncValueAndText](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/syncvalueandtext) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [headerTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/headertemplate) | Một phần / chuyển đổi | headerTemplate · Static safe Node/text or callback; no Kendo template context. |
| configuration | [template](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/template) | Một phần / chuyển đổi | template / itemTemplate · Original safe Node/text per projected Choice, not raw record. |
| configuration | [text](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/text) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [value](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/value) | Một phần / chuyển đổi | value / setValue · Kiểu khác tùy widget. |
| configuration | [valuePrimitive](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/valueprimitive) | Chưa có | Chưa triển khai hoặc chưa có kiểm thử đủ để xác nhận. |
| configuration | [virtual](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/virtual) | Một phần / chuyển đổi | virtual / paged.scroll · Local and remote logical scroll; text modes use labels rather than typed Kendo value mapping. |
| methods | [close](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/methods/close) | Có (native) | close · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [dataItem](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/methods/dataitem) | Một phần / chuyển đổi | dataItem(index?) / getRecord · Projected Choice, optional retained raw local record via getRecord; no remote raw model. |
| methods | [destroy](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/methods/destroy) | Có (native) | destroy · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [enable](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/methods/enable) | Có (native) | enable · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [focus](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/methods/focus) | Có (native) | focus · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [items](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/methods/items) | Một phần / chuyển đổi | getItems · Rows/choices đã tải, không trả jQuery list nodes. |
| methods | [open](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/methods/open) | Có (native) | open · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [readonly](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/methods/readonly) | Có (native) | readonly · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [refresh](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/methods/refresh) | Một phần / chuyển đổi | refresh() · Reload current accepted term/page then resolve missing selected labels. |
| methods | [search](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/methods/search) | Có (native) | search · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [select](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/methods/select) | Một phần / chuyển đổi | select(index,emit) · Chỉ index loaded, setter không phát change mặc định. |
| methods | [setDataSource](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/methods/setdatasource) | Có (native) | setDataSource · Atomic source switch local records/choices/lookup/paged/native DataSource, abort stale reads and unsubscribe. |
| methods | [suggest](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/methods/suggest) | Một phần / chuyển đổi | suggest(text) · Preview visible text/selection without commit; use setValue for silent committed value. |
| methods | [text](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/methods/text) | Một phần / chuyển đổi | text() · Getter label, không setter. |
| methods | [toggle](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/methods/toggle) | Có (native) | toggle · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [value](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/methods/value) | Một phần / chuyển đổi | value()/setValue() · Getter setter riêng. |
| events | [change](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/events/change) | Một phần / chuyển đổi | onChange · Native typed value. |
| events | [close](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/events/close) | Một phần / chuyển đổi | onClose · Callback native không có event veto. |
| events | [dataBound](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/events/databound) | Một phần / chuyển đổi | onDataBound · Verified current page/list sau lookup. |
| events | [filtering](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/events/filtering) | Có (native) | onFiltering · Cancellable query before new search/debounce, no request on veto. |
| events | [open](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/events/open) | Một phần / chuyển đổi | onOpen · Callback native không có event veto. |
| events | [select](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/events/select) | Một phần / chuyển đổi | onSelect · Choice callback có thể veto UI bằng false. |
| events | [cascade](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/events/cascade) | Có (native) | onCascade · Typed event on bind/change/source/destroy; no fake change event. |
| events | [kendoKeydown](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/events/kendokeydown) | Có (native) | onKeyDown · Native key callback before handling and IME guard; return false/preventDefault veto. |

## numerictextbox

[Nguồn API index chính thức](https://www.telerik.com/kendo-jquery-ui/documentation/api/javascript/ui/numerictextbox).

| Nhóm API | API Kendo | Trạng thái | Xóm UI / giới hạn |
|---|---|---|---|
| fields | [options](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/fields/options) | Một phần / chuyển đổi | getOptions() · Copied configuration including cloned affixes; not mutable private object. |
| configuration | [autoAdjust](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/configuration/autoadjust) | Có (native) | autoAdjust · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [culture](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/configuration/culture) | Có (native) | culture · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [decimals](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/configuration/decimals) | Có (native) | decimals · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [downArrowText](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/configuration/downarrowtext) | Có (native) | downArrowText · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [factor](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/configuration/factor) | Một phần / chuyển đổi | factor · Power-of-ten scaling from 1 to 10^12, exact safe-number guard. |
| configuration | [fillMode](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/configuration/fillmode) | Có (native) | fillMode · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [format](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/configuration/format) | Một phần / chuyển đổi | format · Intl n/f/c/p with digits 0–12; explicit currency. No arbitrary Kendo custom patterns. |
| configuration | [inputMode](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/configuration/inputmode) | Có (native) | inputMode · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [label](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/configuration/label) | Có (native) | label · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [max](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/configuration/max) | Có (native) | max · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [min](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/configuration/min) | Có (native) | min · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [placeholder](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/configuration/placeholder) | Có (native) | placeholder · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [prefixOptions](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/configuration/prefixoptions) | Một phần / chuyển đổi | prefixOptions · Original safe text/Node and separator, not full Kendo icon/button templates. |
| configuration | [restrictDecimals](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/configuration/restrictdecimals) | Một phần / chuyển đổi | restrictDecimals · Reject fraction length at commit including paste; does not suppress keyboard entry. |
| configuration | [round](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/configuration/round) | Có (native) | round · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [rounded](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/configuration/rounded) | Có (native) | rounded · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [selectOnFocus](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/configuration/selectonfocus) | Có (native) | selectOnFocus · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [size](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/configuration/size) | Có (native) | size · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [spinners](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/configuration/spinners) | Có (native) | spinners · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [step](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/configuration/step) | Có (native) | step · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [suffixOptions](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/configuration/suffixoptions) | Một phần / chuyển đổi | suffixOptions · Original safe text/Node and separator, not full Kendo icon/button templates. |
| configuration | [upArrowText](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/configuration/uparrowtext) | Có (native) | upArrowText · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| configuration | [value](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/configuration/value) | Có (native) | value · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [destroy](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/methods/destroy) | Có (native) | destroy · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [enable](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/methods/enable) | Có (native) | enable · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [readonly](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/methods/readonly) | Có (native) | readonly · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [focus](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/methods/focus) | Có (native) | focus · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [max](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/methods/max) | Có (native) | max · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [min](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/methods/min) | Có (native) | min · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [step](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/methods/step) | Có (native) | step · Đã có hành vi native; không cam kết kiểu tham số jQuery. |
| methods | [value](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/methods/value) | Một phần / chuyển đổi | value()/setValue() · Getter/setter riêng. |
| events | [change](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/events/change) | Một phần / chuyển đổi | onChange · Native number\|null. |
| events | [spin](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/events/spin) | Có (native) | onSpin · Actual changed user value on button/keyboard; typed direction and previous value. |
| events | [kendoKeydown](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/events/kendokeydown) | Có (native) | onKeyDown · Native cancellable key before internal handlers, skips IME. |

## Các đợt triển khai tiếp theo

1. Remote batch transaction đã có pha Alpha.4 cho paged Grid; còn virtual batch, nested transport/model contract và production integration.
2. Advanced Grid: cell range/copy/paste/drag-fill, detail/hierarchy, row pin/reorder, drag column group, events cancellable, menu checkbox distinct.
3. Widgets: Alpha.12 bounded remote option pages/value resolver, mapping/source reset; Alpha.13 logical remote choice scroll with revisions. Alpha.14 selected index mapper and native widget UX options; Alpha.15 typed cascade and optional raw record retention; tiếp theo native DataSource adapter, remaining templates/masks/locale/accessibility.
4. DataSource schema/HTTP read đã có Alpha.11; mở rộng model lifecycle/CRUD, offline, state query lưu có version và validation; không tự tạo SQL từ field client.
5. Firefox/WebKit, bàn phím, screen reader và thiết bị thật. Phải có test hồi quy trước khi đánh dấu hỗ trợ.
