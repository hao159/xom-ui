# Xóm UI Vanilla

**0.3.0-alpha.252 · Thử nghiệm độc lập** — Grid và bộ nhập liệu viết mới bằng TypeScript/DOM, không phụ thuộc jQuery hoặc Kendo ở runtime, dùng được trên ứng dụng JavaScript/TypeScript và trang HTML tĩnh.

Không thay thế hoặc sửa gói `@hao159/xom-ui` v0.5.0 hiện có. Hai phiên bản có thể được dùng độc lập; tên lớp CSS và classic global khác nhau. Không tuyên bố tương thích toàn bộ API của Kendo hay thư viện jQuery cũ. Gói này chưa được phát hành lên npm.

Alpha.208–210: `filter:'none', unfilteredSearch:'prefix'` cho DropDownList/ComboBox tìm tiền tố không lọc danh sách; `paged.locatePrefix` hỗ trợ trang/range HTTP có revision, không đọc toàn bộ dữ liệu. Giữ nguyên mặc định cũ; xem [API](docs/API.md#alpha210-complete-native-dropdownlistcombobox-filter-migration).

Alpha.211–213: DatePicker/DateTimePicker hỗ trợ native footer và month template (safe HTML rõ ràng, callback/data context tách biệt), đủ 8 nhãn dateInput incl weekday với format số cố định; Grid dùng preset tĩnh và nhãn tùy chỉnh. Giữ mặc định cũ; xem [API](docs/API.md).

## Chạy thử

```bash
npm install
npm run build
npm run demo
```

Mở URL loopback do lệnh demo in ra. Demo có local CRUD, dữ liệu server mock 100.000 bản ghi đi qua HTTP, cuộn ảo phẳng/nhóm server, nhóm local, CRUD mock server idempotent, bộ nhập liệu, giao diện sáng/tối và trạng thái không có dữ liệu. Dữ liệu đều là giả lập; không gửi ra dịch vụ ngoài.

## Dùng ESM trong ứng dụng

Cài tarball thử nghiệm do `npm pack` tạo ra (chưa publish registry):

```bash
npm install ./hao159-xom-ui-vanilla-0.3.0-alpha.252.tgz
```

```ts
import { DataSource, createGrid, createDatePicker } from '@hao159/xom-ui-vanilla';
import '@hao159/xom-ui-vanilla/style.css';

const source = new DataSource({
  data: [{ id: 1, name: 'Sông Mây', amount: 150000 }],
  pageSize: 20,
  aggregate: [{ field: 'amount', aggregate: 'sum' }]
});
const grid = createGrid('#orders', {
  dataSource: source,
  columns: ['id', 'name', { field: 'amount', type: 'number' }],
  filterMode: 'both', virtual: false, selectable: 'multiple'
});
const date = createDatePicker('#date', { value: new Date(), format: 'dd/MM/yyyy' });
// Khi tháo component: date.destroy(); grid.destroy(); source.dispose();
```

HTML classic không cần bundler: copy `dist/xom-ui.css` và `dist/xom-ui.iife.js` vào máy chủ web, dùng `<link rel="stylesheet" href="xom-ui.css">` và `<script src="xom-ui.iife.js"></script>`; gọi `XomUIVanilla.createGrid(...)`. Global này không thay đổi `$`, `jQuery`, `kendo` hoặc `XomUI` của phiên bản cũ.

- [Nhúng CDN trực tiếp (Classic và ESM, không npm/bundler)](docs/CDN.md)
- [API theo từng component](docs/API.md)
- [Đối chiếu API Kendo cấp đầu và trạng thái](docs/KENDO-API-AUDIT.md)
- [Hợp đồng dữ liệu remote](docs/REMOTE.md)
- [Remote atomic batch, idempotency và xử lý conflict](docs/REMOTE-BATCH.md)
- [Xuất Excel/PDF tùy chọn](docs/REPORTS.md)
- [Bộ nhập liệu nâng cao](docs/WIDGETS-ADVANCED.md)
- [Ma trận chức năng / kiểm thử / giới hạn](docs/FEATURE-MATRIX.md)

## Kiểm thử

```bash
npm run build
npm test
npm run test:types
npm run test:browser
npm run test:package
npm run test:reports
npm run test:widgets
npm run test:parity
npm run test:remote-batch
npm run test:cdn
```

`test:browser` dùng Chromium headless với viewport desktop và mobile mô phỏng. `test:package` đóng gói/cài ở thư mục mới, không dựa vào jQuery/Kendo, thử import ESM và TypeScript. Browser physical iOS/Safari/Firefox chưa được kiểm thử. Giấy phép Apache-2.0, xem LICENSE/NOTICE. Các preset là bảng màu độc lập lấy cảm hứng, không kèm CSS/theme thương mại của bên khác.

Alpha.5: xem [Chọn ô và clipboard](docs/CELL-SELECTION.md). Chạy demo `npm run demo` và mở `/demo/cells.html`; hỗ trợ chọn vùng, TSV và batch paste.

### Schema và HTTP
Alpha.11 bổ sung model metadata, strict fields, response mapping và HTTP GET/POST read. Xem [Data schema](docs/DATA-SCHEMA.md) và demo `/demo/schema.html`. Không dùng observable Kendo Model hoặc bundle jQuery; remote writes vẫn cần server contract.

### Remote choices
Alpha.12 thêm provider phân trang thật, bộ phân giải selected IDs, map native records, đổi source, filter case/operation và sự kiện filtering veto. Xem [Choice paging](docs/CHOICE-PAGING.md).

### Remote logical choice scroll
Alpha.13 hỗ trợ cuộn thật 100.000 lựa chọn từ server qua bounded versioned ranges. Xem [Choice range](docs/CHOICE-RANGE.md). Không fetch-all; index valueMapper còn thiếu.

### Choice customization and value mapper
Alpha.14 verifies selected index for remote dropdown/multi, clear and appearance options, safe templates, deselect and loaded selection. [Choice customization](docs/CHOICE-CUSTOM.md).

### Dependent choices
Alpha.15 adds typed parent/child cascades, chained clearing, scoped remote queries and optional retained raw local records. [Cascade guide](docs/CHOICE-CASCADE.md).

Alpha.16 adds shared native DataSource choices: live local records, bounded independent remote query, selected-label resolution and isolated Grid state. See [DataSource choice guide](docs/CHOICE-DATASOURCE.md).

Alpha.17 adds versioned Grid view-state persistence, safe restore, and cancellable sort/group/page UI events. See [Grid state guide](docs/GRID-STATE.md).

Alpha.18 adds cancellable Grid editing intents, mounted editor and cell-close notifications, and validated saveRow(). See [editing lifecycle](docs/EDIT-EVENTS.md).

Alpha.19 adds deferred autoBind, cancellable selection/key events, actual focus navigation and safe page binding pause/resume. See [Grid events](docs/GRID-EVENTS.md).

Alpha.20: lịch nâng cao, tuần ISO, period selection, strict parseFormats, giới hạn giờ trong ngày, AM/PM. Xem docs/DATE-OPTIONS.md và demo/date-options.html.

Alpha.21: NumericTextBox format, scale, precision, affixes, spin events và typed constraints. Xem docs/NUMERIC-OPTIONS.md và demo/numeric-options.html.

- AutoComplete nhiều token: xem [separator](docs/CHOICE-SEPARATOR.md).

- Mẫu chuyển Grid duyệt đề nghị: [classic HTML + HTTP fixture](docs/APPROVAL-MIGRATION.md).

- DateInput theo phần: [date segments](docs/DATE-SEGMENTS.md).

- Hai kiểu lịch và danh sách giờ: [classic / modern](docs/DATE-MODERN.md).

- Nhập số chính xác trong Grid: [numeric editor](docs/GRID-NUMERIC.md).

- Đổi nguồn Grid an toàn: [setDataSource](docs/GRID-SOURCE.md).
- Tùy chỉnh/hủy xuất file CSV, XLSX, PDF: [Reports lifecycle](docs/REPORTS.md).
- Đánh dấu và tính tổng vùng chọn: [Grid highlights](docs/GRID-HIGHLIGHTS.md).
- Menu chuột phải của Grid: [Native context menu](docs/GRID-CONTEXT.md).
- Tìm kiếm theo locale (không dấu): [Accent filtering](docs/ACCENT-FILTER.md).
- Tra cứu bản ghi theo UID và sắp xếp mảng gốc: [Native record UID](docs/GRID-UID.md).

- Phân trang nhóm theo dòng logic: [Group paging](docs/GROUP-PAGING.md).

- Xem dữ liệu đã lưu ngoại tuyến: [Offline cache](docs/OFFLINE.md).

Alpha.50: [Grid AI query helpers](docs/GRID-AI.md), metadata-only request và explicit query preview, không tự gọi provider.

Alpha.51: [SmartBox và AI Assistant](docs/GRID-AI.md), provider do app cấu hình, preview xác nhận, tìm kiếm thường. Không có semantic search.

Alpha.52: [Server / client operations](docs/SERVER-OPERATIONS.md), 5 flag, bounded complete client collection; mixed modes chưa hỗ trợ.

Alpha.53: [Mixed server filter/sort/aggregates](docs/SERVER-OPERATIONS.md), bounded HTTP và server authority, không lọc lại/tính tổng từ một trang.

Alpha.54: [Bounded server group tree](docs/SERVER-OPERATIONS.md) với full group counts, provider order và phân trang client.

Alpha.55: [Strict server-paged group / aggregate metadata](docs/SERVER-OPERATIONS.md); detail focus does not override newer navigation.

Alpha.56: [Native HTTP CRUD configuration and verified mutation receipts](docs/HTTP-CRUD.md).

Alpha.57: [Shared transport mapping and synchronous URL factories](docs/HTTP-CRUD.md), immutable retry destination and repaired loader/site documentation checks; full legacy transport parity is still pending.

Alpha.58: [Server-generated identity](docs/HTTP-CRUD.md) with explicit typed receipt, no client-generated ID, Grid popup/inline, and immutable uncertain retry. Legacy observable Model and callback-style transport remain partial.

- Alpha.67: lưu/khôi phục detail ID và nhóm thường thu gọn theo path có kiểu dữ liệu; báo ID/path không còn trên trang, không fetch toàn bộ dữ liệu. [Grid state](docs/GRID-STATE.md).

- Alpha.68: chặn mở/thu nhóm trước khi thay đổi logical rows, cả nhóm thường, local group paging và remote grouped virtual. Không gửi request khi veto; giữ callback thông báo cũ. [Grid grouping events](docs/GRID-STATE.md).

- Alpha.69: Grid width hỗ trợ số px/CSS thực và responsive cap; noRecords bật/tắt hoặc template Node/text riêng, chỉ hiển thị khi đã xác minh view rỗng. [API](docs/API.md).

- Alpha.70: Grid size small/medium/large theo từng instance, row/toolbar/editor thực và virtual geometry; current() getter/setter DOM/typed ID, focus độc lập selection, điều hướng bàn phím nhóm/virtual đã render. [API](docs/API.md).

- Alpha.71: `items()` trực tiếp trả các TR bản ghi đang render, kể cả dòng không có ID. `dataItem(rowOrId)` đọc bản sao dữ liệu từ TR thực đang được liên kết hoặc ID phân kiểu; bỏ qua dòng nhóm, detail, placeholder, dòng khác Grid hoặc cũ; virtual server đọc đúng phần đã tải, không gọi thêm API. [API](docs/API.md).

- Alpha.72: `scrollToItem(id, resolveIndex?)` cuộn trong Grid theo ID; dữ liệu local / virtual đã tải hoặc callback chỉ trả index logical từ server. Kiểm tra đúng ID thật, hủy khi nguồn/truy vấn/lệnh cuộn thay đổi, không tải toàn bộ. [API](docs/API.md).

- Alpha.73: `editCell(td)`, `editRow(tr)` từ DOM chính Grid hoặc ID phân kiểu; `closeCell()` validate rồi save/stage, `cancelRow()` hủy draft đang mở, giữ batch đã stage trước đó. Distant virtual popup cập nhật đúng row đã tải qua HTTP. [API](docs/API.md).

- Alpha.74: `select(nativeRowsOrCells)` / `select()`, `getSelectedData({mode:"mapped"})`, `allowCopy:{delimiter:","}` và `copySelectionToClipboard(true)` copy dòng/ô thực đang chọn kèm header, ô rời chỉ copy giá trị đã chọn, không lộ cột ẩn hay fetch remote toàn bộ. [API](docs/API.md).

- Alpha.75: paste Excel có chế độ **Dán đè / Dán thêm**, thay một giá trị trên nhiều ô đã chọn, create hàng loạt atomic bằng factory ID mới, event `onPasted` rõ staged/committed. Kiểm thử HTTP batch retry không trùng và duplicate remote không ghi một phần. [API](docs/API.md).

- Alpha.76: `onDataBinding/onDataBound` chạy trên remote virtual phẳng/nhóm thực sự, window typed có index, dữ liệu đã tải, group header/footer, total/revision/complete; veto tạm dừng an toàn, resume cache không tải thừa, không giả event khi chỉ placeholder hoặc lỗi. [API](docs/API.md).

Alpha.86: [phân trang nhóm logic trên tập remote đầy đủ có giới hạn](docs/GROUP-PAGING.md), với server filter/group/sort/aggregate tùy chọn. Không giả lập server paging hoặc tải toàn DB không giới hạn.

Alpha.88: pager hỗ trợ All có giới hạn 500 bản ghi local/complete remote, không gọi fetch-all trên server paging; nhãn text tùy chỉnh và responsive theo chiều rộng pager.

### Shared input options
Reuse one `InputAppearanceOptions` object across DatePicker, DateTimePicker, NumericTextBox and choice widgets; Grid accepts `inputAppearance` with per-column overrides for its own built-in filter/editor value controls. Shared structural lifecycle and value types allow form-wide management without forcing disparate component APIs to inherit each other. See [API: Shared native input contracts](docs/API.md#shared-native-input-contracts-alpha121).

Live field options: use `setFieldOptions({size:'small',readonly:true})` on a mounted native widget and `null` to reset a shared field to its default. This does not recreate the control or reset its value. See [live field options](docs/API.md#live-field-options-alpha122).

Grid date/datetime columns can configure independent `dateEditor` / `dateFilter` native options for exact typed editing and row/menu filtering; see [API: Grid date/time input presets](docs/API.md#grid-datetime-input-presets-alpha123).

DropDownList `filterPlacement:'popup'` keeps the selected label while typing in a separate adaptive search input; see [API](docs/API.md#dropdownlist-with-separate-popup-filtering-alpha124).

NumericTextBox `options` exposes an effective detached native snapshot; `setOptions` safely changes numeric precision, culture, bounds and edit factor without changing committed money. [API](docs/API.md#numerictextbox-live-numeric-options-alpha125).

- [Choice refresh](docs/CHOICE-REFRESH.md) — vẽ lại popup đã tải không request mạng, hoặc đọc lại có chủ đích; tương thích chế độ reload cũ.

- [Ngày theo ngôn ngữ, nhập tay strict](docs/DATE-LOCALIZED.md) — tên tháng/thứ từ Intl, kiểm tra ngày thật, cấu hình chung Grid.
- [MultiSelect nhiều ID, maxSelectedItems và resolver theo lô](docs/CHOICE-LIMIT.md) — không giới hạn ứng dụng khi chọn null, không fetch-all, DOM giới hạn.
- [Tra cứu bản ghi DataSource O(1), ID typed và stable native model](docs/DATA-LOOKUP.md) — không gọi thêm mạng, mặc định snapshot.
- [DataSource queryData](docs/DATA-QUERY.md) — gộp filter/sort/group/aggregate/paging thành một truy vấn typed, không tự fetch-all.

- [Grid CSV](docs/GRID-CSV.md) — cấu hình xuất, báo cáo limits, byte-level native download và remote all có giới hạn.

- [Group total configuration & footer](docs/GRID-GROUP-TOTALS.md): group direction, shared column aggregates, real verified local/remote subtotals and keep-on-collapse. Conventional record paging; see limitations.

- [Sticky groups & balanced grouping controls](docs/GRID-GROUP-TOTALS.md#ghim-nhóm-khi-cuộn-alpha133): opt-in `groupable:{footer:true,showFooter:true,stickyHeaders:true,stickyFooters:true}`, conventional record pages only; actual nested rows and verified full subtotals, no extra read.

- [Localized date segments & shared Grid messages](docs/DATE-SEGMENTS.md#nhãn-phần-nhập-và-số-tuần-alpha134): per-part labels, accessible week header, strict Date values, deep purpose-specific Grid overrides and corrected first-click popup save.

- [Grid external rowReorder](docs/GRID-LAYOUT.md#sự-kiện-rowreorder-giữa-hai-grid-và-bấm-chuyển-bấm-alpha135): opt-in group, actual target event with immutable typed IDs and detached records, no automatic transfer; click/tap/keyboard move alternative.

- [Native Excel/PDF report methods](docs/REPORTS.md#instance-methods-saveasexcel--saveaspdf-alpha136): `enableGridReports(grid)` first-party optional registration, `grid.saveAsExcel()` và `grid.saveAsPDF()`, export thực, default page, allPages remote có giới hạn rõ, lifecycle/veto và Promise PDF.

## Đồng bộ theo sự kiện (Alpha.137)

[Data push](docs/DATA-PUSH.md): transport.push opt-in để gộp thông báo SSE/WebSocket thành đọc lại trang server đã xác minh, giữ filter/group/aggregate và editor/draft, không polling hay retry storm.

## Định dạng số tùy chỉnh (Alpha.138)

[Numeric format](docs/NUMERIC-FORMAT.md): mẫu hiển thị kế toán, số mũ, currency/percent, nhãn số 0; tái sử dụng formatter cho Grid, lọc số native chính xác và giữ nguyên giá trị lưu.

[Shared adornments](docs/INPUT-ADORNMENTS.md): tiền/hậu tố SVG, nút thao tác và widget con như chọn đơn vị; DOM factory quản lý lifecycle và form, tương thích native NumericTextBox/Choice.

- [Grid deferred state restore (Alpha.143)](docs/GRID-STATE.md#alpha143--lần-mở-đầu-khôi-phục-trước-khi-đọc) — khôi phục query đã lưu trước lần đọc đầu với `autoBind:false`; Grid thường, retry đúng query nếu lỗi, không gửi truy vấn mặc định.

- [Grid context menu nhóm & submenu (Alpha.144)](docs/GRID-CONTEXT.md#alpha144--menu-nhóm-và-submenu) — chuyển thứ tự nhóm từ menu gọn, menu phân cấp có bàn phím/RTL/touch, callback và veto native.

- [Grid context tools (Alpha.145)](docs/GRID-CONTEXT.md#alpha145--bộ-công-cụ-và-lệnh-đặt-tên) — clipboard kèm/không tiêu đề, đổi vị trí hàng theo hai bước, optional Excel/PDF, lệnh đặt tên theo Grid và SVG native.

Alpha.146: ComboBox explicit initial index supports local, callback, ordinary paging and verified logical ranges; eager startup shares the initial read, preserves typed ID, and fails safely on stale/invalid results. [Binding / initial index](docs/CHOICE-BINDING.md).

Alpha.147: mapped DropDownList option-label model, detached contextual value/label templates, and shared Grid item editor / boolean filter presets without confusing null and real typed IDs. [Choice adornments and mapped label](docs/CHOICE-ADORNMENTS.md).

- [Mẫu header nhóm, tổng theo từng cột và footer đã xác minh](docs/GRID-GROUP-TOTALS.md#mẫu-header-và-tổng-theo-cột-alpha148) ([demo](demo/group-totals.html?headers=1)).

Alpha.149: ComboBox opt-in `valueMode:'field'` (verified typed IDs, separate text, native FormData, custom entry, shared DataSource/cascade and bounded ID resolution). Legacy text value is unchanged. [Guide](docs/CHOICE-BINDING.md#combobox-id-thật-alpha149).

## CI và gom các thay đổi để duyệt

Workflow **Verify Xóm UI Vanilla** chạy đầy đủ qua pull request (kể cả draft PR) có thay đổi native, hoặc push thay đổi native vào `main`. Push lên nhánh feature đã có PR không tạo thêm một bản chạy Vanilla trùng SHA. Nhánh feature chưa mở PR sẽ chưa có kiểm tra Vanilla hosted; phải mở PR hoặc dùng lần chạy chủ động khi workflow đã có trên default branch. `workflow_dispatch` cho phép chạy lại toàn bộ chủ động sau khi workflow được đưa vào default branch.

Khi có commit mới trên cùng PR, lần kiểm tra cũ của PR bị thay thế và được hủy. Các PR khác nhau, push vào main và lần chạy thủ công có nhóm chạy riêng, không hủy lẫn nhau. Path filter, tên workflow/job, quyền chỉ đọc, toàn bộ unit/typecheck/audit, bộ browser thật, package, artifact và build vẫn giữ nguyên. Legacy CI, docs preview, Pages và release là những workflow riêng, không đổi trong bước này.

Đề xuất gom khoảng ba nhóm API liên quan trong **các commit trung gian chưa push**: mỗi nhóm phải qua build, typecheck, test tập trung và kiểm tra browser theo phạm vi, lưu SHA và evidence riêng; khi tất cả sẵn sàng, chỉ push SHA cuối vào draft PR để chạy đầy đủ Vanilla, docs và legacy một lần. Nếu một kiểm tra cuối thất bại, sửa nguyên nhân, kiểm tra lại rồi mới đưa bản mới vào PR. Không merge hoặc release khi chưa có kết quả CI xanh đúng SHA cuối. Như vậy ba lần push riêng kèm hai trigger cũ có thể tạo sáu lượt Vanilla, trong khi gom ba nhóm và trigger PR mới chỉ tạo một lượt; thời gian của lượt đầy đủ không bị rút ngắn bằng cách giảm kiểm thử.

Alpha.151: DatePicker/DateTimePicker and Grid date presets support strict `yy` and per-instance `twoDigitYearMax`, preserve historical full-year identity while editing, and keep exact Date transport. [Date grammar](docs/DATE-LOCALIZED.md).

Alpha.152: [safe explicit schema field aliases](docs/DATA-SCHEMA.md#alpha152--ánh-xạ-tên-trường-api-rõ-ràng-from) for typed model, narrow request DTOs and named query descriptors; no implicit transport writes. Demo `/demo/schema.html?alias=1`.

Alpha.153: [tabbed column menu and global columns toolbar](docs/GRID-COLUMN-MENU.md#alpha153--menu-theo-tab-và-công-cụ-toàn-bảng), multiple visibility changes, bulk loaded auto-fit, base-preserving user-filter clear. Demo `/demo/grid-column-menu.html?tabs=1`.

### Choice: tránh đọc lại khi mở dropdown — Alpha.171

`openMode: 'reuse'` is an opt-in shared Choice behavior. With `autoBind: true`, opening a DropDownList, MultiSelect, AutoComplete or ComboBox while an ordinary eager first-page request is in flight does not abort/restart it. A verified unfiltered first page can also reopen without another read or duplicate `onDataBound`. Example:

```ts
createDropDownList('#customer', {
  autoBind: true,
  openMode: 'reuse',
  filterPlacement: 'popup',
  paged: {
    pageSize: 20,
    read: (query, signal) => loadCustomers(query, signal)
  }
});
```

Alpha.188 also retains the first fully verified unfiltered revisioned range. Filtered/nonfirst pages and far ranges, stale source updates, error or canceled requests, pending initial-value/index resolution and pending ranges with a selected-value locator are not reused. `refresh()` still performs the configured explicit refresh; `openMode: 'refresh'` remains the compatibility default, and the eager/lazy default is unchanged. No implicit fetch-all.

### Initial choice records (Alpha.172)
MultiSelect accepts a typed ID array or mapped records in `value`, including an unbound remote source. Initial labels are display hints and are never surfaced as verified data items. A bounded resolver replaces hints with authoritative labels. AutoComplete accepts an initial string (default empty).

### Committed suggestions (Alpha.173)
Use `widget.suggest(text, {commit:true})` to commit a string and select the entire displayed text without a change event. The original `suggest(text)` still previews only. Pending provider searches cannot overwrite the explicit committed choice.

### MultiSelect value method (Alpha.174)
`value(string)` selects one exact string ID; `value(array)` applies ordered IDs and `value([])` clears. Setting via `value` resets only that widget’s search and obtains a bounded initial page if not bound. No change event fires. `setValue` remains the explicit native setter without automatic list reads.

### Grid pager lifecycle (Alpha.175)

The stable Grid-owned `grid.pager` exposes its live `dataSource` and native page/pageSize/totalPages/refresh methods. Calling `pager.destroy()` permanently removes its controls for that Grid instance without disposing the Grid or its source; detached controls cannot trigger reads. Independent standalone Pager is outside this scope.

### Encoded column titles (Alpha.176)

Use `encodeTitles:false` for safe inline markup in leaf and nested band headers (including stacked breadcrumbs); explicit true displays literal text. Plain detached metadata remains available for exports, grouping and accessible names. Invalid or unsafe markup is literal, no script, attributes or external assets.

### Static Choice heading HTML (Alpha.177)

All four Choice widgets accept `headerTemplate:{html:"<div><h2>Danh sách</h2><hr></div>"}` as explicit safe structural markup, including accessible headings. Existing literal strings and native DOM factories are unchanged. Static markup is validated/snapshotted before mount, never evaluated as script, and the heading node is retained across popup reopen.

Alpha.178: `await dropdown.setVerifiedValue(id)` đặt giá trị im lặng khi tìm được ID có kiểu chính xác; tải trang đầu có giới hạn và bỏ bộ lọc widget nếu cần, resolve ID ngoài trang qua provider đã khai báo. Không tìm thấy/đã lỗi thời trả false, không đổi giá trị. API `setValue` cũ giữ nguyên.

Alpha.179: `createDropDownList(host,{value:id,verifyInitialValue:true,...source})` và `await widget.whenInitialSelection()` xác minh mục trước khi chọn. Giá trị chờ không được xem là bản ghi; null khác ID chuỗi rỗng.

Alpha.180: ComboBox `valueMode:"field"` hỗ trợ `syncValueAndText` (mặc định true) và `setSyncValueAndText(boolean)`: giữ custom text, tách giá trị gửi form khi false; không thay ID đã xác minh. `text` với `autoBind:false` hiển thị mà không tự gọi mạng, `value` rõ ràng ưu tiên.

Alpha.181: `await combo.setVerifiedValue(id)` for `valueMode:"field"` loads a verified bounded first page when unbound or filtered, optionally resolves one exact typed ID, and commits silently. Missing/disabled IDs leave prior selection unchanged; `setFieldValue` remains the direct resolver-only path, `setValue` the loaded-ID setter, and custom text uses `text`. Legacy text ComboBox unchanged.

Alpha.182: mapped ComboBox supports `verifyInitialValue:true` with `value` and `whenInitialSelection()`; a pending value remains null until the authoritative bounded selection succeeds; missing or disabled ID stays null. `autoBind:true` does not duplicate initial reads. Exact typed identity and cascade scope preserved; legacy defaults unchanged.

Alpha.183: DropDownList `indexMode:"dropdown"` enables zero-based dropdown positions including optionLabel at position zero and default first selection. `select()` and `select(index|ownedNode|predicate)` use the same positions; deferred unbound selects do not fetch; a predicate is confined to the currently verified nonvirtual page. `dataItem(index)` stays a data index. Legacy default `indexMode:"data"` unchanged, option label remains a null sentinel. Matrix 476 native / 118 partial / 22 N/A.

Alpha.184: `bindingValue({record:true})` and `subscribeBinding(listener,{record:true})` give DropDownList/MultiSelect native primitive-vs-whole-record model projection, with `retainRecords:true` on mapped DataSource. Primitive IDs are exact typed values, record arrays preserve selected order and remain unavailable until every requested record verifies. Detached full records update on non-label source changes without emitting a widget change. Existing projected Choice binding unchanged.

Alpha.185: the explicit raw binding path also supports AutoComplete and ComboBox: AutoComplete primitive value is its text, ComboBox primitive retains selected typed ID and custom-text policy. Whole verified model is detached, preserves typed selection and active draft/caret on same retained local DataSource updates, clears after removal, and remote failure/recovery invalidates/restores object subscription. Legacy no-options binding retains its prior behavior.

Alpha.186: AutoComplete/ComboBox `suggest:true, suggestMode:"commit"` immediately commits the first enabled verified matching prefix (mapped ComboBox exact typed selected ID), while selecting the completion suffix for continued typing. Active token preserves following tokens; stale reads and nonprefix matches never commit. Automatic commit is silent for change callbacks; native binding observes the committed value. Default `suggestMode:"preview"` preserves old uncommitted suggestion behavior. Matrix 482 native / 112 partial / 22 N/A.

Alpha.190–192: NumericTextBox, AutoComplete, ComboBox and MultiSelect support explicit native prefix/suffix SVG snippets and native structural HTML migration via templateMode: 'html', including static/callback strings. Existing literal and trusted interactive DOM defaults are unchanged. See API.md.

### Alpha.199 — MultiSelect source-wide bulk selection

Opt in with `selectAll: true, selectAllScope: "source"` to select every eligible item in the complete current local source (including filtered-out items). Typed IDs, disabled items, cascade scope, selection cap, per-item veto and atomic selection remain enforced. The original loaded-scope behavior and `selectAllLoaded()` remain unchanged. `selectAllSource()` is bounded; remote source-wide selection is not inferred or fetched.

### Alpha.200 — Complete bounded HTTP source selection

The source-wide MultiSelect header can now act on an authoritative unfiltered ordinary page only if its verified count shows the entire source fits in that page (maximum 200). A filtered read retains that proof only when its revision matches and every result agrees with the proven items; scope changes, close and failures invalidate it. Incomplete or unverified sources display an explicit unavailable default; the existing cancellable event may supply application-specific selection without implicit loading.

### Alpha.201 — Complete source-wide selection across local and virtual sources

The explicit source scope now includes complete verified virtual range caches (up to 2,000 rows, no additional loading). A filter retains only a matching revision and exact member proof. Complete local lists up to 100,000 rows can select all eligible items in a single atomic action, with bounded chip presentation, typed IDs and preserved filter draft. Incomplete remote data displays an unavailable default, and the existing preventable event supports application-owned selection. The legacy loaded-scope default remains unchanged.

### Alpha.202 — Native Grid inline DataSource ownership

The documented native Grid binding accepts a plain `DataSourceOptions` configuration object, local record array or existing `DataSource` instance. Inline configuration is checked before source creation: unknown/inherited options and accessors are rejected without execution; arrays require dense own data items. The Grid owns a source it creates, never disposes a supplied instance, preserves explicit source pageSize, and cleans owned resources if construction fails. `autoBind:false` still defers the first HTTP read.

### Alpha.203 — Choice inline native DataSource configurations

DropDownList, MultiSelect, AutoComplete and ComboBox accept `dataSource:{data:[{id:1,label:"One"}]}` or a native HTTP DataSourceOptions object, alongside existing arrays/instances. Each inline source is independently widget-owned and available as `widget.dataSource` or `getDataSource()`. The widget updates live local data, uses bounded independent remote queries (explicit source pageSize capped at 200 unless dataSourcePaging overrides), and disposes only owned sources on failed construction, replacement or destroy. Legacy raw array/callback behavior is unchanged.

### Alpha.204 — Atomic Choice source replacement and proven bulk reuse

`widget.setDataSource({data:rows})` or `widget.setDataSource({dataSource:{transport:{read:{url:"/items",method:"POST"}},pageSize:20}})` creates a new widget-owned native source while retaining field defaults. Bare `{read:...}` remains the legacy Choice callback; use `{dataSource:{read:...}}` for a native DataSource callback. The candidate is validated before switching ownership; failed or reentrant preflight retires only the candidate and leaves prior selection/proof intact. Actual pending HTTP is canceled, old source retired and stale response ignored. Complete source-wide MultiSelect proof stays valid on a proven unfiltered first-binding reuse, with no extra reads; other close/search/source/revision changes invalidate as before.

### Alpha.205 — Native popup placement anchors

All six native date/choice popup widgets support `popup:{anchor:"#external-anchor",appendTo:"#portal",origin:"bottom right",position:"top right",collision:"fit fit"}`. The alternate anchor is resolved to an exact connected element, controls placement only, and is tracked for layout changes; input, selection, focus and close lifecycle remain owned by the widget. Detachment or invalid modal scope closes/falls back to the original widget placement; no stale selector retarget. Adaptive sheets still use their native viewport layout.

### Alpha.206 — Popup fit adjustment and explicit viewport

`popup.adjustSize:{width:30,height:40}` adds a trailing-edge margin only on the corresponding explicitly fitted collision axis. `popup.viewport:"#panel"` is a native extension that fits against the visible intersection of the named element client box and window. Alternate anchor, independently fitted/flipped axes, scaled portals, viewport resizing and owner lifecycle are preserved. Geometry options do not replace adaptive modal sheet layout.

### Alpha.207 — Complete native widget popup configuration

The documented Popup configuration surface now maps to native widget options: `anchor`, `appendTo`, `origin`, `position`, `collision`, `adjustSize`, and `popup.animation`. Nested animation accepts false or separate open/close fade, zoom and directional slide phases; provide nested **or** top-level animation, not both. Original defaults, native ownership, reduced-motion, and adaptive modal behavior remain. Optional explicit native viewport intersects its element client box with the window. The six widget popup configuration rows are native; standalone proprietary jQuery Popup/effect runtime is outside this claim.

### Native absolute timestamps (alpha.250)

DateTimePicker accepts `format:"u"` (UTC, YYYY-MM-DD HH:mm:ssZ), `"yyyy-MM-dd HH:mm:ss.fff zzz"` (explicit offset, local display), time-only `"t"` / `"T"` or `"HH:mm"` with a committed date or explicit `referenceDate`, and bounded custom interleaved date/clock patterns such as `"HH:mm:ss.fff 'on' d MMM yyyy"`. The input represents an exact Date; different offsets in a DST fold are distinct instants. Offset syntax is signed HH:mm, within ±14:00, and the popup continues selecting native local calendar/time (independent `timeFormat`). Invalid/ambiguous text does not emit a change; no permissive Date.parse fallback. The native browser historical sub-minute offset is not representable by zzz and rejects rather than rounding. For this increment the extended patterns are supported in direct input, not yet segmented dateInput; ordinary segmented behavior is unchanged.

### Extended native segmented timestamps (alpha.251)

Set `dateInput:true` with the extended timestamp formats. UTC segments edit UTC fields; zzz exposes separate sign, offset hour and minute segments and preserves the explicit offset until commit, then formats the same instant in the browser local offset. Localized variable-width segments retain canonical numeric state and visible selection geometry. Date-only and legacy date+clock behaviors are unchanged; time-only needs a committed or explicit reference date.

### Exact primary DateTime format (alpha.252)

Use `formatMode:"projection"` when migrating a Kendo DateTimePicker whose primary `format` is not a full date + clock, e.g. `{format:"yyyy-MM-dd",formatMode:"projection"}` (date-only projection), or `{format:"HH",formatMode:"projection",referenceDate:...}` (hour projection). The default legacy `format:"yyyy-MM-dd"` still appends `timeFormat`, so existing applications need no changes. Exact projection supports the documented Gregorian date/time tokens and standard aliases, anchored partial clock and derived weekday; date-only editing retains the committed or reference clock, or midnight if no reference exists. Partial clocks with omitted hour or AM/PM require an explicit committed/reference clock; omitted minute/second for a visible partial clock uses reference when required, otherwise zero as documented. ISO `yyyy-MM-ddTHH:mm:ss.fffZ` uses UTC; unquoted `Z` is an exact UTC marker, quoted `Z` is a literal. The local popup list remains separately configurable. Both direct and segmented input use the same validated grammar. The visible UTC/offset civil fields and resulting browser-local civil date must both stay within Gregorian years 1–9999; instants mapping to local year 0 or 10000 are rejected. See [date formatting](https://www.telerik.com/kendo-jquery-ui/documentation/globalization/intl/dateformatting) and [native localized date API](docs/DATE-LOCALIZED.md).


### Native natural sort performance — Alpha.252

The native comparator reuses one browser/Node default-locale numeric collation instance with the same variant-sensitive options previously used by `localeCompare` on every comparison. Null, numbers, booleans, canonical Date values and mixed-type ordering are otherwise unchanged. This avoids recreating ICU collation state on each comparison during grouped sorting; no locale or sorting-policy change. The unit oracle compares all typed pairs against the previous comparison expression and validates ordered grouped-page IDs and full subtotals independently.
