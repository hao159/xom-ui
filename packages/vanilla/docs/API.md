# Xóm UI Vanilla · API 0.3.0-alpha.162

Tài liệu chỉ mô tả API có thật trong `dist/*.d.ts` và mã nguồn `src/*`. Tất cả factory dùng DOM sau khi host tồn tại. `Host = HTMLElement | string` (selector CSS). Factory trả instance đồng bộ; riêng đọc dữ liệu server bất đồng bộ. Gói ESM/TypeScript không yêu cầu cài jQuery, không import Kendo. Classic global là `XomUIVanilla`.

## DataSource<T extends object>

```ts
const source = new DataSource<Order>({ data: orders, pageSize: 25, idField: 'id' });
const unsub = source.subscribe(s => console.log(s.total, s.loading));
await source.filter({ field:'name', operator:'contains', value:'Hảo' });
await source.sort([{field:'amount', dir:'desc'}]);
await source.group([{field:'city',dir:'asc',aggregates:[{field:'amount',aggregate:'sum'}]}]);
await source.page(2);
unsub(); source.dispose();
```

### Options

| Option | Type | Mặc định / hành vi |
|---|---|---|
| `data` | `readonly T[]` | `[]`; local, sao chép dữ liệu bằng structuredClone |
| `read` | `(query: Query<T>, signal: AbortSignal) => Promise<ReadResult<T>>` | remote; không kết hợp `data` |
| `idField` | `Path<T>` | `'id'`; trường đọc own-property, hỗ trợ đường dẫn dấu chấm, chặn prototype |
| `pageSize` | `number` | 25; clamp 1–10000 |
| `sort` | `Sort<T>[]` | `[]`; thứ tự ưu tiên theo mảng |
| `filter` | `Filter<T> \| null` | `null`; cây AND/OR hoặc điều kiện field/operator/value/ignoreCase |
| `group` | `Group<T>[]` | `[]`; mỗi group hỗ trợ `field,dir,aggregates?` |
| `aggregate` | `Aggregate<T>[]` | `[]`; `count`, `sum`, `average`, `min`, `max` |

### Methods and properties

- `new DataSource(options)` hoặc `createDataSource(options)`.
- `snapshot`: bản sao `{data,total,groups?,aggregates?,query,loading,settled,error}`. `data` là trang hiện tại. Local `groups` là cây đầy đủ trên tập đã lọc/sort, aggregate tính trên toàn tập đã lọc. Remote dựa trên đúng kết quả server. settled=true nếu dữ liệu trang đã đọc thành công theo descriptor hiện tại; false nếu chưa đọc, đang đọc, lỗi hoặc read:false.
- `query`: bản sao descriptor hiện tại; `rows`: tất cả dữ liệu local, ném lỗi với remote; `remote`: boolean; `idField`: field nhận diện; `id(row)`: `string | number | undefined`.
- `subscribe(fn)`: gọi ngay và sau trạng thái thay đổi; trả function unsubscribe. Không sửa snapshot để thay đổi dữ liệu thực.
- `read()`: tính lại local hoặc tải server; hủy request đang chờ. Remote lỗi giữ snapshot trước và đặt `error`, không ném lỗi từ callback đọc; request stale bị bỏ.
- `setQuery(patch, {read?: boolean, requireVerified?: boolean})`: gộp query; `filter/sort/group/take` thay đổi tự reset offset 0 trừ khi truyền offset rõ; mặc định đọc; `read:false` đổi descriptor, xóa rows/total/groups/aggregates cũ và đặt settled=false; total=0 khi chưa settled không phải tổng dữ liệu xác minh. Dành cho consumer window. Alpha.143: `requireVerified:true` chỉ chấp nhận nguồn online có read; Promise từ chối veto/cancel/stale/lỗi/chưa verified mà không đọc thêm; vẫn giữ cơ chế cập nhật descriptor của DataSource (không rollback). [DATA-QUERY.md](DATA-QUERY.md).
- `filter(f)`, `sort(sortDescriptors)`, `group(descriptors)`, `aggregate(descriptors)`, `page(pageNumber)` bắt đầu 1, `pageSize(size)` trả Promise snapshot.
- `readWindow(offset,take,signal?)`: lấy cửa sổ độc lập, không ghi snapshot; offset theo 0, take 1–10000; server callback phải hỗ trợ hủy và trả số hàng chính xác. Xem REMOTE.
- `replace(rows)` chỉ local. `insert(row)`, `update(id, patch)`, `remove(record | handle | id)` dùng local hoặc hợp đồng remote mutation/batch đã cấu hình, trả Promise snapshot; ID mutation phải ổn định và duy nhất (trừ server-generated create đã cấu hình); update không đổi ID; remove từ chối reference sai/retired/foreign.
- `dispose()`: hủy request/subscriptions, không tái sử dụng instance.

Filter operators: `eq`, `neq`, `lt`, `lte`, `gt`, `gte`, `contains`, `doesnotcontain`, `startswith`, `endswith`, `isnull`, `isnotnull`, `isempty`, `isnotempty`. `eq`/`neq` so sánh đúng kiểu; `ignoreCase` mặc định true với text. `Date` so theo timestamp; dữ liệu API JSON cần map ISO về Date theo schema ứng dụng. `count` đếm giá trị khác null/undefined, sum/average chỉ số hữu hạn, min/max primitive so sánh có ý nghĩa; không có giá trị hợp lệ trả `null` ngoại trừ sum/count là 0. Không hỗ trợ so sánh custom operators hoặc biểu thức executable, tránh eval.

## Grid<T extends object>

```ts
const grid = createGrid('#orders', {
  dataSource: source,
  columns: [
    { field:'id', title:'Mã', type:'number', width:90, editable:false },
    { field:'name', title:'Khách hàng', required:true },
    { field:'date', type:'datetime', title:'Ngày đặt' },
    { field:'status', items:[{value:'new',label:'Mới'}] },
    { field:'amount', type:'number', format: value => `${value} đ` }
  ],
  filterMode:'both', debounceMs:300, height:480, rowHeight:38,
  virtual:{pageSize:100,maxPages:5,overscan:12,maxInFlight:2},
  selectable:'multiple',
  editable:{ create:()=>({id:Date.now(), name:'', amount:0}), validate: row=>null },
  onSelectionChange: ids=>console.log(ids)
});
```

### Options

| Option | Type | Mặc định |
|---|---|---|
| `dataSource` | DataSource<T> OR DataSourceOptions<T> OR readonly T[] | Bắt buộc; grid sở hữu instance tự tạo, không dispose instance truyền ngoài |
| `columns` | readonly `(GridColumn<T> \| Path<T>)[]` | Bắt buộc, ít nhất một visible |
| `height` | number | 480 px (160–2400) |
| `rowHeight` | number | 38 px (28–80), sử dụng chiều cao hàng cố định trong virtual |
| `virtual` | false, true, `GridVirtualOptions<T>` | false; `{pageSize,maxPages,overscan,maxInFlight}` mặc định 100,5,12,2; thêm `groupedRead`, `maxExpandedGroups`, `includeFooters`, `requestTimeout`, `maxRows` cho server nhóm |
| `filterMode` | `'none' \| 'row' \| 'menu' \| 'both'` | `'menu'`; cả hai khi chọn `both` có chủ đích |
| `debounceMs` | number | 300 ms, IME-aware text input |
| `sortable`, `groupable`, `reorderable` | boolean | true; tắt toàn grid bằng false |
| `resizable` | boolean / `GridResizeOptions` | true cho cột; `{columns?:boolean,rows?:boolean,minRowHeight?:number,maxRowHeight?:number,maxRowSizes?:number}` bật row resizing rõ ràng, nonvirtual only |
| `selectable` | false / `'single'` / `'multiple'` | false; Ctrl/Cmd để chọn nhiều |
| `editable` | boolean / GridEditOptions<T> | false; local UI CRUD hoặc remote callbacks |
| `toolbar` | boolean | true; tắt toolbar không tắt menu |
| `emptyText` | string | `Không có dữ liệu` |
| `onSelectionChange` | `(ids: RowId[]) => void` | optional |
| `onError` | `(error: Error) => void` | optional |

`GridColumn<T>`: `field` bắt buộc; `title` mặc định field; `width` 160 px; `minWidth` 72 px (>=48); `maxWidth` 1200 px; `hidden`, `sortable`, `filterable`, `groupable`, `resizable`, `editable`, `required`, `wrap` flags; `pinned?: left|right|false` và `locked:true` alias ghim trái. `wrap:true` cho text xuống dòng nonvirtual, virtual giữ một dòng cố định. `type` là `string` (default), `number`, `boolean`, `date`, `datetime`. `items` danh sách `Choice{value:string|number,label:string,disabled?}` cho dropdown editor và suggestions. `suggestions(term,signal)` async autocomplete. `format(value,row)` trả string; `render(value,row)` trả string hoặc Node (render string với textContent, không decode HTML; Node do app sở hữu). Dùng type `number`, `boolean`, `date`/`datetime` cho dữ liệu typed. Cột có immutable id trong edit hiện hữu; tạo mới yêu cầu id hợp lệ.

`GridEditOptions<T>`: `mode?: 'popup'|'inline'|'incell'` (popup default); `create(): T` (local mẫu mới, remote bắt buộc để hiện Add), `save(row, previous|null, signal, context):Promise<void>` (remote commit phía server), `remove(row, signal, context):Promise<void>` (remote delete), `context: MutationContext { requestId:string; kind: create|update|delete }`, `validate(row):Record<string,string>|null` trả lỗi theo field hoặc object rỗng. Local save/remove đi qua DataSource; remote app chịu trách nhiệm auth, validation, idempotency, cập nhật dữ liệu. Hủy trước submit không commit bản nháp. Đang commit chặn submit lần hai/đóng dialog bằng UI. Destroy abort signal; transport phải tôn trọng signal. Retry cùng payload trong dialog giữ cùng requestId, sửa draft sinh requestId mới. Server cần lưu idempotency receipt và optimistic version/previous check; client không thể bảo đảm không commit nếu server đã hoàn thành trước khi hủy.

### Methods

| Method / property | Hành vi |
|---|---|
| `element`, `dataSource` | DOM container, instance nguồn dữ liệu |
| `resizeColumn(field,width)` | clamp min/max và cập nhật col width; kéo cạnh cột hoặc ArrowLeft/Right cũng hỗ trợ |
| `autoFit(field)` | đo title + các hàng đang render, không đo toàn server |
| `reorderColumn(index,column)` / `reorderColumn(field,index)` | đổi vị trí leaf 0-based gồm cột ẩn, giữ pin regions; dùng `grid.columns[0]` hoặc field |
| `showColumn(field,visible=true)` | ẩn / hiện; giữ ít nhất một cột |
| `getColumns()` | bản sao metadata cột |
| `pinColumn(field, side?:left|right|false)` | ghim cột trái/phải/bỏ ghim; default left; bố trí theo dải pinned-left/free/pinned-right |
| `getPinnedColumns()` | list `{field, requested, effective}`; effective false khi màn hình hẹp không còn vùng cuộn |
| `resizeRow(id,height)` | nonvirtual + resizable.rows; return height px đã clamp, lưu stable typed ID; kéo cạnh dưới ô đầu hoặc ArrowUp/Down trên separator |
| `getRowHeight(id)`, `resetRowHeight(id?)` | đọc height theo ID, xóa lựa chọn một dòng hoặc toàn grid |
| `autoFitRow(id)`, `autoFitRows()` | đo rendered cell content, wrap text; autoFitRows tối đa 500 rendered rows |
| `editRow(id)`, `editCell(id,field)` | ordinary loaded row/cell, row editor theo mode; editCell chỉ incell, không sửa id hiện hữu |
| `cancelEdit()`, `getEditingState()` | cancel trước submit; trả `{active,mode,pending,fields}`; false nếu mutation pending |
| `setColumnFilter(field, filter|null)` | field điều kiện UI, AND với filter ban đầu của source |
| `clearFilters()` | xóa filter UI và filter nguồn ban đầu; dựng lại header |
| `getSelection()` / `clearSelection()` | đọc/xóa id đã chọn, không trả toàn row |
| `virtualState()` | `{active,grouped,total,recordTotal,revision,expandedGroups,cachedPages,cachedRows,inFlight,loading,error,rowHeight}`; grouped remote total là logical slots; recordTotal là underlying records |
| `scrollToIndex(index)` | cuộn đến index 0-based; chỉ virtual, clamp sau khi total sẵn sàng |
| `refresh()` | tải lại data/page, reset cache remote; giữ expansion và xin revision mới khi nhóm server |
| `exportCsv(options?)` | CSV string; dùng cấu hình `csv`, legacy mặc định page và BOM true. Current page/window, local all, selection hoặc full verified remote nonvirtual khi khai báo `remoteAllLimit`. Không fetch-all nếu vượt cap. Format, escaping, formula protection và báo cáo giới hạn: [Grid CSV](GRID-CSV.md). |
| `saveAsExcel(options?)`, `saveAsPDF(options?)` | Actual binary export methods via optional first-party `enableGridReports(grid)`; default page, explicit local all/selection or verified bounded remote all; one cancellable event, PDF completion promise same as event. See [Reports](REPORTS.md#instance-methods-saveasexcel--saveaspdf-alpha136). |
| `getExportData({scope?: page|all})` | Promise `{rows:T[],columns:GridColumn<T>[]}`; visible columns clone, local all filtered rows, page regular hoặc virtual viewport; reject remote all/stale/error/incomplete |
| `addToolbarAction(label,handler)` | Thêm action tồn tại qua render; trả hàm deregister; handler có thể async; toolbar false thì không hiển thị |
| `setGroupExpanded(path,expanded,anchorIndex?)`, `getExpandedGroups()` | Grouped remote: path `{field,value}[]`; expand parent trước, collapse dọn descendant; giữ anchor index khi nạp; trả boolean accepted/no-op/veto |
| `destroy()` | hủy subscription, owned source, popup, resize observer, listener và DOM; external source tự dispose |

`toCsv(rows, columns, options?)` là helper đồng bộ không cần DOM. Trường không hiển thị không xuất. Export CSV tích hợp; Excel/XLSX và PDF qua module [Reports](REPORTS.md).

### Group + virtual

Local virtual flatten group headers và leaf rows, có thể expand/collapse; `rowHeight` cố định. Local nonvirtual group segment trong trang, tổng toàn tập vẫn từ DataSource. Remote nhóm phân trang mặc định cần server trả group metadata cho trang leaf. Nếu cấu hình `virtual.groupedRead`, remote grouped virtual dùng protocol logical header/record/footer riêng, revision và recordTotal. Nếu không cấu hình groupedRead, fallback remote paging. Bỏ group quay lại flat virtual. Giới hạn chiều cao virtual 16 triệu px; lọc/phân trang cho tập vượt ngưỡng. Custom renderer không dùng content cao nhiều hàng.

### GroupedWindowStore & groupedRead

```ts
const source = new DataSource<Order>({read, group:[{field:'city',dir:'asc',aggregates:[{field:'amount',aggregate:'sum'}]}], aggregate:[{field:'amount',aggregate:'sum'}]});
const grid = createGrid('#orders',{dataSource:source, columns:['id','city','amount'], virtual:{pageSize:100,maxPages:5,groupedRead:async(request,signal)=>{
  const response=await fetch('/api/orders/grouped',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(request),signal});
  if(!response.ok)throw new Error(`HTTP ${response.status}`);return response.json();
}}});
```

`GridVirtualOptions<T>` bao gồm `groupedRead?: GroupedRead<T>`, `maxExpandedGroups` default 256 (1–1024), `includeFooters` default true, `requestTimeout` default 15s (1–60s), `maxRows` default 500k logical (còn giới hạn CSS 16M px theo rowHeight). `GroupedReadRequest<T>` extends Query (offset/take theo logical slots) + `expandedGroups:GroupPath<T>[]`, `includeFooters`, `requestId`, `revision?`; response `GroupedReadResult<T>` gồm `offset,take,requestId,total,recordTotal,revision,aggregates,rows:GroupedEntry<T>[]`. `GroupPath` array `{field,value}` scalar JSON; Date thành ISO string; `GroupedEntry` union `kind:group|footer`, `path,count,aggregates` hoặc `kind:record`, `path,data`. Default toàn bộ group đóng. Validation fail closed nếu malformed/revision/aggregate/recordID/path/order thay đổi. Xem REMOTE cho hợp đồng chính xác. `GroupedWindowStore(source,provider,notify,options)` là primitive public; `request(start,end)`, `get(index)`, `setExpanded(path,value)`, `isExpanded`, `getExpanded`, `reset({keepExpansion?,keepRevision?})`, `dispose`, read-only total/recordTotal/revision/aggregates/cacheSize/cachedRows/inFlight/loading/loaded/error/expansionCount/pageSize/maxPages/maxExpandedGroups/includeFooters. `groupPathKey(path)` canonical key, `groupScalar(value)` kiểm scalar JSON. Chỉ Grid tự quản lý lifecycle khi sử dụng qua factory.

### Excel-style sizing, pinned columns and inline/incell (0.3)

```ts
const grid = createGrid('#orders', {
 dataSource: source,
 columns: [{field:'id',width:85,pinned:'left'}, {field:'customer',wrap:true}, {field:'amount',type:'number',pinned:'right'}],
 resizable:{columns:true,rows:true,minRowHeight:28,maxRowHeight:320,maxRowSizes:5000},
 editable:{mode:'incell',create:()=>({id:Date.now(),customer:'',amount:0})},
 filterMode:'both', virtual:false
});
grid.resizeRow(1,90);grid.autoFitRow(1);grid.pinColumn('customer','left');
```

Column pins use sticky offsets from measured actual widths, including filter row, header/body/footer. Configured columns remain in visual bands left, normal, right; on narrow widths insufficient pinned space, requested pins remain saved in instance but inner pins/right pins may suspend, leaving at least ~96px scroll area. `getPinnedColumns()` reports requested/effective. Row resizing applies only to ordinary nonvirtual data rows with stable unique ID, none for group headers/spacers/virtual. `minRowHeight` default 28, `maxRowHeight` default 320, saved row sizes default cap 5000 (clamped up to 10000); no persistence across instance teardown. Double-click row handle auto-fit; use `wrap:true` on long-text columns. Resizing keyboard separator provides ARIA value state; custom colors still require contrast checks. Manual row resizing with virtual mode and inline/incell modes in virtual are rejected explicitly, not silently inconsistent.

Popup editing is previous mode. `inline`: Edit button opens row controls, Add creates a draft row. `incell`: double-click/focus+F2 or Enter on enabled cell edits one field; Add/Edit button still uses a draft row. Existing ID column immutable; `editable:false` columns read-only. Enter on plain input saves, Esc cancels, dropdown/date keyboard interactions keep their own commit/open behavior; Save/Cancel buttons always visible in action column. User can Tab to controls: not a full Excel cell navigation model. Failed validation retains draft, local changed-row fingerprint conflict fails safe, remote callbacks share `MutationContext` stable idempotency key on unchanged retry. During draft the query toolbar/head/pager controls temporarily disable; external DataSource query change cancels draft, pending mutation signal abort on dispose; editing fields disabled during commit. No draft exported; settle Save/Cancel before report. After inline/incell commit/cancel focus restored to original rendered row/cell when available. Date/dropdown editors use project native widgets, not stock HTML date/dropdown. Numeric input uses standard text/number editor in this isolated Grid implementation.

## DatePicker / DateTimePicker

```ts
const date = createDatePicker('#date', {format:'dd/MM/yyyy',min:new Date(2026,0,1),max:new Date(2026,11,31),onChange:d=>console.log(d)});
const datetime = createDateTimePicker('#datetime',{value:new Date(2026,11,27,12,30)});
```

Cả hai có `value?: Date|null`, `min?:Date`, `max?:Date`, `format?: DateFormat` (sáu mẫu số cũ và grammar ngày theo ngôn ngữ có giới hạn), `placeholder?:string`, `label?:string`, `disabled?:boolean`, `onChange(value)`, `allowEmpty?:boolean` (true). DateTime mặc định hậu tố ` HH:mm`, có tùy chọn 12 giờ. Nhập thông thường rồi blur/change/Enter sẽ kiểm tra strict, không làm tròn ngày sai hoặc giờ sai. Khi sai, `aria-invalid` + thông báo và giữ giá trị hợp lệ trước; kiểm tra `valid()` trước submit. Calendar là DOM riêng, không dùng native datepicker. `value()` trả Date clone, `setValue(date|null, emit=false)`, `valid()`, `open()`, `close()`, `enable(value=true)`, `destroy()`, `element`, `input`. `new DatePicker/DateTimePicker` cũng được hỗ trợ. Dùng `parseDate(raw,format,withTime=false,timeFormat="HH:mm",culture="vi-VN")` trả Date|null, `formatDate(date,format,withTime=false,timeFormat="HH:mm",culture="vi-VN")` trả string. Giờ địa phương mặc định; Alpha.250–252 bổ sung UTC u/ISO Z, zzz và formatMode:projection cho DateTimePicker, không phải thư viện múi giờ IANA đầy đủ hay lịch âm. Xem [DATE-LOCALIZED](DATE-LOCALIZED.md). Điều hướng lịch bằng nút tháng và Tab/Enter; Alt+Down mở, Esc đóng.

Xem lịch nâng cao (DATE-OPTIONS.md): typed templates, ngày đặc biệt, tuần ISO, start/depth, giới hạn ca mỗi ngày, parseFormats và appearance. Xem [DATE-LOCALIZED.md](DATE-LOCALIZED.md) cho token ngày, tên tháng/thứ, literal và Grid.

## DropDownList / MultiSelect / AutoComplete / ComboBox

```ts
const status = createDropDownList('#status',{items:[{value:'new',label:'Mới'}],value:'new',onChange:value=>console.log(value)});
const multi = createMultiSelect('#multi',{items:[{value:1,label:'A'},{value:2,label:'B'}],maxSelected:2,value:[1]});
const auto = createAutoComplete('#auto',{minLength:2,debounceMs:300,read:async(term,signal)=>{
  const response=await fetch('/api/search?q='+encodeURIComponent(term),{signal});
  if(!response.ok)throw Error('Search failed');return response.json();
}});
const combo = createComboBox('#combo',{items:[{value:'hcm',label:'Hồ Chí Minh'}],value:'Hồ Chí Minh'});
```

Chung: `items?: readonly Choice[]`, `read?(term,signal):Promise<Choice[]>`, `label`, `placeholder`, `minLength` mặc định 0, `debounceMs` mặc định 300, `disabled` false. API remote bỏ kết quả đã bị hủy; hiển thị loading/error/no data. Remote `value` chưa biết label hiển thị chính value cho đến khi item xuất hiện. Items render textContent. Multi có `maxSelected`; `value` và `onChange` là `ChoiceValue[]` (mảng string hoặc number). Dropdown `value` và `onChange` là `ChoiceValue|null`; không chấp nhận text tự do qua input. AutoComplete/ComboBox là text chọn label hoặc tự nhập, callback string; không trả id item như DropDownList. Có virtual list giới hạn DOM cho items hoặc kết quả đã nạp; chưa có tag custom, grouping option/server paging choice.

Handle `ChoiceWidget<V>`: `value():V`, `setValue(value,emit=false)`, `setItems(items)`, `open()`, `close()`, `enable(value=true)`, `destroy()`, `element`, `input`. ArrowUp/Down, Enter, Esc, Tab; Backspace xóa chip cuối nếu input rỗng. Search local case insensitive, remote debounced. Callback nhận giá trị sao chép array. `setValue` programmatic mặc định không emit.

## Theme

```ts
setTheme('#app', {preset:'shadcn', mode:'dark', density:'compact', tokens:{'--xv-accent':'#0f766e','--xv-radius':'10px'}});
```

Preset `xom`/`default`, `shadcn`, `heroui`/`mantine`, `antd`/`ant`, `material`, `fluent`/`carbon`, `bootstrap`, `daisyui`/`daisy`. Aliases chia sẻ palette, không phải thiết kế riêng khác nhau. `mode: 'light'|'dark'|'system'`; `density: 'compact'|'normal'`; `tokens` CSS custom properties `--xv-*` (ví dụ `--xv-accent`, `--xv-on-accent`, `--xv-surface`, `--xv-alt`, `--xv-text`, `--xv-muted`, `--xv-border`, `--xv-radius`, `--xv-font`, `--xv-fs`). Theme inheritance theo DOM host. Lưu lựa chọn qua session/storage của ứng dụng nếu cần. UI token custom cần tự kiểm tra contrast. Không có runtime custom CSS từ HTML input trực tiếp.


Xem NUMERIC-OPTIONS.md (format/factor, bounds, precision, events) và [Bộ nhập liệu nâng cao](WIDGETS-ADVANCED.md) cho NumericTextBox, locale/lịch nâng cao, choice virtualization và getTheme/resetTheme.

## Alpha.3: mở rộng API theo nhu cầu Grid nghiệp vụ

```js
const source = new DataSource({ data: orders, batch: true, pageSize: 20 });
const grid = createGrid('#orders', {
  dataSource: source,
  columns: ['id', 'name', 'amount'],
  pageable: { pageSizes: [10, 20, 50], buttonCount: 5, input: true, refresh: true },
  sortable: { mode: 'multiple', allowUnsort: true },
  search: { fields: ['name'], debounceMs: 300 },
  editable: { mode: 'incell' }
});
grid.saveLayout('orders:layout:v1');
grid.loadLayout('orders:layout:v1');
await source.applyBatch([{ kind: 'update', id: 1, patch: { amount: 100 } }]);
if (source.hasChanges()) await source.sync(); // local only
```

- Getter `page()`, `pageSize()`, `filter()`, `sort()`, `group()`, `aggregate()` không đối số. Setter như trước. `total()` và `view()` chỉ đọc settled snapshot; `get/at/indexOf` remote chỉ tìm trang đã tải.
- Layout chỉ gồm cột, không chứa record, auth hoặc query. `restoreLayout` kiểm tra toàn bộ trước khi đổi UI. Storage key do ứng dụng quản lý; không tự ghi localStorage.
- Batch local: `applyBatch` áp toàn lô hoặc không áp gì; `batch:true` giữ baseline để hoãn commit. `getChanges` trả operation theo thứ tự. Sửa UI hiển thị pending; Lưu/Hủy thay đổi áp dụng cả lô. Không gọi network, không claim dữ liệu thật được lưu DB. Mốc Alpha.3 local-only; từ Alpha.4 xem contract remote batch riêng bên dưới.
- [Ma trận Kendo UI](KENDO-API-AUDIT.md) ghi từng mục API cấp đầu và giới hạn. Native API khác signature jQuery.

## Alpha.4

[Remote batch](REMOTE-BATCH.md): revision, callback commitBatch, requestId bất biến, khay draft và save/cancel theo trạng thái. DataSource.getPendingTransaction/recoverRemoteTransaction dùng để phục hồi giao dịch chưa xác nhận do ứng dụng lưu rõ ràng.

## Schema và HTTP transport (Alpha.11)

`DataSourceOptions.schema` cung cấp envelope selectors/parse, model fields và validation; `DataSourceOptions.transport.read` khai báo GET/POST JSON + parameterMap, AbortSignal. `RecordSchema` native tạo/kiểm tra snapshot record. Xem [DATA-SCHEMA.md](DATA-SCHEMA.md).

## Remote choice pages (Alpha.12)

`paged` cho DropdownList/MultiSelect/AutoComplete/ComboBox: bounded read(query,signal), pageSize, optional resolveValues. `getPageState`, `goToPage`, `refresh`, `resolveSelection`, `setDataSource`, `mapChoices` và filtering veto. Xem [CHOICE-PAGING.md](CHOICE-PAGING.md).

## Remote logical choice scroll (Alpha.13)

`paged.scroll` enables revision-checked logical range cache, bounded requests and fixed-height viewport; `getRangeState()` and `scrollToIndex(index)`. Xem [CHOICE-RANGE.md](CHOICE-RANGE.md).

## Index value mapper và UI controls (Alpha.14)

`paged.locateValue`, `autoLocate`, `locateSelected()` verify selected index/revision and typed ID; customized native choice control options, templates, multi deselect/loaded bulk. See [CHOICE-CUSTOM.md](CHOICE-CUSTOM.md).

## Cascade (Alpha.15)

`cascadeFrom`, `cascadeFromField`, `cascadeFromParentField`, `cascadeOnCustomValue`, `onCascade`; typed provider context `ChoiceQuery.cascade`, `subscribeValue`, `getCascadeFilter`, retained local `getRecord`. Xem [CHOICE-CASCADE.md](CHOICE-CASCADE.md).

## DataSource dùng chung với choice

`dataSource: DataSource<T>`, `dataSourcePaging`, `getDataSource()`, `DataSource.readQuery(query,signal)`. Local tự cập nhật khi mutation hoặc rollback; remote dùng scope filter/sort chụp tại lần binding, bounded page/scroll/label resolution. Không sửa query/snapshot Grid. [Hướng dẫn](CHOICE-DATASOURCE.md).

## Grid state and query events

`getState/getOptions`, `restoreState/setOptions`, `saveState/loadState` lưu view an toàn (Alpha.67 gồm detail ID và nhóm thường thu gọn, báo mục thiếu; không fetch-all); `allowSharedQuery` cho shared native DataSource; `onSort/onGroup/onPage` cancellable trước thao tác Grid. Alpha.68 thêm `onBeforeGroupExpand/onBeforeGroupCollapse` với path typed, metadata group, veto trước cả UI và phương thức; callback post-state cũ giữ nguyên. Alpha.143: Grid thường (local/remote nonvirtual, không logical group paging) `autoBind:false` có thể `loadState/setOptions` trước lần đọc đầu; xác thực toàn bộ view, chỉ đọc query đã lưu, lỗi giữ trạng thái chưa tải và cho thử lại. Xem [GRID-STATE.md](GRID-STATE.md).

## Grid editing lifecycle

`onBeforeEdit/onEdit/onSave/onCancel/onCellClose/onRemove/onSaveChanges`, `saveRow()` dùng chung mutation path. Veto trước mutation; cellClose phân biệt stage/commit/discard; [EDIT-EVENTS.md](EDIT-EVENTS.md).

## Grid interaction & binding

`autoBind`, `onChanging/onNavigate/onKeyDown/onDataBinding/onDataBound`, `isBindingDeferred/isBindingPaused/resumeBinding`. Bind veto safely hides stale rows; ordinary/local virtual verified render only. [GRID-EVENTS.md](GRID-EVENTS.md).

Popup: See POPUP-OPTIONS.md for shared date and choice popup options, viewport fitting, autoWidth and optional fades.

Adaptive: See ADAPTIVE.md for native mobile modal mode, title/subtitle, real input and focus restoration.

Choice search: See CHOICE-SEARCH.md for enforceMinLength, highlightFirst, suggest preview, filterTitle and cancellable keyboard handling.

Choice adornments: See CHOICE-ADORNMENTS.md for prefix/suffix, tag summary, fixed null option, and value templates.

Choice grouping: See CHOICE-GROUPING.md for typed group metadata, dataGroupField, groupTemplate, fixedGroupTemplate, stable local and remote logical geometry.

Choice binding: See CHOICE-BINDING.md for initial index/text, bindingValue and subscription. The frozen Kendo audit evidence gate is documented in KENDO-EVIDENCE.md.

AutoComplete `separator`: nhập nhiều token với delimiter literal hoặc mảng delimiter; chuẩn hóa về delimiter đầu, tìm token tại con trỏ; value/binding là chuỗi. Xem CHOICE-SEPARATOR.md.

Native Grid `content`, `footer`, `pager`: actual DOM scroll/tfoot và controller trang có query/veto chung. Xem [mẫu duyệt đề nghị](APPROVAL-MIGRATION.md).

DatePicker/DateTimePicker tùy chọn `dateInput`, `autoCorrectParts`, `autoAdjust`, DatePicker `autoFill`. Mặc định nhập strict cũ không đổi. Xem [segmented date input](DATE-SEGMENTS.md).

DatePicker/DateTimePicker `componentType:'classic'|'modern'`, DateTime `interval` number hoặc object hour/minute/second; xem [modern date](DATE-MODERN.md).

Grid `numericEditor` opt-in cho number column, giá trị gốc không bị làm tròn âm thầm. `columnResizeHandleWidth` điều chỉnh vùng kéo thực. Xem [Grid numeric](GRID-NUMERIC.md).

Grid `setDataSource(source,options?)`: thay binding thực, reset row state nhưng giữ layout, quản lý ownership/remote stale; xem [Grid source](GRID-SOURCE.md).

Grid `saveAsCSV(options?)`, `onCsvExport`, `onExcelExport`, `onPdfExport`: synchronous customizable file export and cancellation; optional Reports remains separately bundled. See [Reports lifecycle](REPORTS.md).

Grid `highlight(elements?)`, `clearHighlight()`, `cellAggregates`, `statusBarTemplate`, `getSelectionAggregates()`: [Highlight and selection metrics](GRID-HIGHLIGHTS.md).

Grid `contextMenu`, `openContextMenu(target,point?)`, `closeContextMenu()`: [Native context menu](GRID-CONTEXT.md). Alpha.144 adds opt-in group-chip actions and bounded recursive `items` submenus with detached typed context, cancellable per-panel lifecycle, desktop side-fit/RTL and compact mobile drill-in. Alpha.145 completes documented named tool actions under native capability guards: clipboard header/no-header, explicit local reorder gesture, optional registered Excel/PDF, per-Grid named command aliases and safe SVG.

DataSource `accentFoldingFiltering`, `matchText`, optional locale argument to `matches` / `queryLocal`: [Locale search](ACCENT-FILTER.md).

DataSource `uidFor(id)` / `getByUid(uid)`, actual Grid row `data-uid`: [Native record UID](GRID-UID.md).

DataSource `inPlaceSort` (default false): opt-in sort/group writeback to the original mutable local array, including typed schema numeric/date keys, exact raw object references, independent queries and CRUD isolated; [scope and example](GRID-UID.md#sort-original-array-inplacesort).

DataSource `autoSync` (default false): native mutations automatically sync; remote requires explicit atomic provider and batch:true. [Verified receipt, retry and example](REMOTE-BATCH.md).

DataSource `groupPaging`: local, explicitly bounded complete remote, or opt-in read-only server-paged logical groups via `groupedPageRead` (nonvirtual); [guide and demo](GROUP-PAGING.md). `recordTotal` is separate from logical `total`.

DataSource `offlineStorage`, `online()`, `offlineData()`, `clearOfflineData()`: [read-only remote offline cache](OFFLINE.md), stale data explicitly unverified.

DataSource `offlineEdits`, `offlineJournal`, `hasOfflineChanges()`, `canEditOffline()`: [optional durable atomic offline commands](OFFLINE.md).

DataSource `offlineData(rows)` replaces the complete unattempted marked offline snapshot; `offlineView()` returns only the visible merged stale records. [Marker and journal contract](OFFLINE.md).

### Native OData collection read (Alpha.45)

```js
const source = createDataSource({
  type: 'odata-v4', // 'odata' for v2
  transport: { read: '/odata/Orders' },
  pageSize: 25,
  schema: { model: { id: 'id', fields: { id: { type: 'number' } } } }
});
await source.read();
```

Reads send GET, `$skip`, `$top`, `$orderby`, `$filter`, and v4 `$count=true` or v2 `$inlinecount=allpages`. Responses must have exact requested page cardinality and a safe non-negative integer filtered count. Only fixed v4 `value/@odata.count` (or v4.01 `@count`) and v2 `d.results/__count` envelopes are accepted; use `schema.model` to normalize row fields. Unknown types, raw OData query parameters embedded in the URL, custom parameterMap, POST, write/batch options, group/aggregate descriptors and strictType are rejected. No automatic nextLink traversal, metadata discovery, CRUD, SignalR, revision or server continuation. Date filters represent UTC DateTimeOffset (not v2 Edm.DateTime or v4 Edm.Date); v2 numeric filters limited to Int32 because descriptor has no EDM type. Strings use escaped apostrophes and percent encoding, case-insensitive text uses tolower with server collation. Non-null guards preserve native null exclusion for ordered comparisons and string functions; service-specific collation/EDM types may differ. V2 date fields returning legacy /Date(...)/ need an explicit model parser. The caller's service remains responsible for stable ordering, auth and query validation. Use an explicit custom provider for unsupported protocols.

Protocol references: [OData v2 URI conventions](https://www.odata.org/documentation/odata-version-2-0/uri-conventions/), [OASIS v4.01 URL conventions](https://docs.oasis-open.org/odata/odata/v4.01/odata-v4.01-part2-url-conventions.html). Independent implementation; local HTTP fixture verifies the supported subset, not a certification against arbitrary production servers.

### Grid loading, localization and safe title formatting

See [Grid loaders and labels](GRID-LOADERS.md) for `loaderType:'loadingPanel'|'skeleton'`, `messages:GridMessages` and `encodeTitles:boolean`. Bounded loading placeholders, actual request lifecycle, custom supported labels and a safe attribute-free formatting subset. Not all Kendo message keys or arbitrary title HTML.

### Managed row templates

See [Row templates](GRID-ROW-TEMPLATES.md): `rowTemplate`, `altRowTemplate`, `pinnedRowTemplate` accept synchronous native callbacks with detached record and keyed cell results. Native TR/TD identity and interactions remain owned by Grid. No proprietary template strings or arbitrary HTML row replacement.

### Adaptive Grid controls

`adaptiveMode:'auto'` enables native modal bottom-sheet column menus, owned picker dialogs and responsive popup editors on small viewports. See [Grid adaptive](GRID-ADAPTIVE.md). Default `none`; no duplicate data controls or alternate source. This is a supported subset of Kendo adaptive tools, not stacked layout.

### Stacked data layout

`dataLayoutMode:'columns'|'stacked'` and `stackedLayoutSettings:{cols:2}`; runtime `getDataLayoutMode()` / `setDataLayoutMode(mode,settings?)`. Same managed rows/identity and source; responsive tracks; nonvirtual only with explicit incompatibility guards. See [Grid stacked](GRID-STACKED.md).

- [Grid AI query helpers](GRID-AI.md): metadata-only request and explicit validated query preview.

- [SmartBox và AI Assistant](GRID-AI.md): native search, explicit provider, preview apply và cancellation.

- [Server/client flags và complete collection](SERVER-OPERATIONS.md).

- Alpha.53: [Mixed server operations](SERVER-OPERATIONS.md), wire cache đúng descriptor và projection.

- Alpha.54: [Bounded complete server grouping](SERVER-OPERATIONS.md), validates full tree and page-only projection.

- Alpha.55: `queryServerPage(rows, query)` projects a reference full group tree to verified page leaves; [server metadata contract](SERVER-OPERATIONS.md).

- Alpha.56: `DataSource.transport.create/update/destroy`, `getMutationState()`, `retryMutation()`, `dismissMutation()`, explicit single-record verified HTTP mutation contract. [Guide](HTTP-CRUD.md).

- Alpha.57: `DataTransport.parameterMap(data, operation)` is a shared mapper with per-operation override; `HttpReadOptions.url` and `HttpMutationOptions.url` accept a synchronous typed factory. Mutation target and payload are prepared once and frozen for retry. See [HTTP-CRUD.md](HTTP-CRUD.md).

- Alpha.58: `transport.create.serverGeneratedId:true`, `DataSource.generatedIdentityCreate`, `getLastMutationReceipt()` and `RecordSchema.createDraft()`. ID is assigned by server, validated against schema/loaded identities, and a verified receipt remains final even if the page refresh fails. [HTTP CRUD guide](HTTP-CRUD.md).

### Native typed lookup (Alpha.140)

`get(id, {model:true})` và `at(index, {model:true})` trả cùng native RecordHandle cho ID duy nhất trong nguồn đã xác minh; mặc định không thay đổi. Tra cứu warm O(1) theo ID/index và không gọi HTTP. [Guide](DATA-LOOKUP.md).

### Native record handle (Alpha.61)

```js
const row = source.record(1);
if (row) {
  const unsubscribe = row.subscribe((state, action) => {
    console.log(state.available, state.dirty, state.row, action);
  });
  await row.set('amount', 123);
  console.log(row.get('amount'), row.touchedFields);
  await row.cancel(); // only when a batch is enabled and not submitted
  unsubscribe();
}
```

The handle is an explicit native API, not a Kendo Observable Model replacement.
Existing `get(id)`, `data()` and `getByUid(uid)` stay detached. Only a unique
stable typed ID currently present in the local source or a verified remote
collection/page gets a handle. `get() / toJSON()` return detached values.
Reads support safe own-property paths; writes use top-level non-identity fields
and the existing schema, validation, batch or explicit HTTP receipt contract.
A remote staged edit is visible through the handle without changing the
committed page/count. A removed, replaced, duplicate or off-page record retires
its UID; reacquire a new handle after reloading. During unsettled remote reads
values are unavailable. No hidden read-all, stale writes or auto resend.
`dirty` and `isNew()` describe pending batch operations; `touchedFields` lists
keys in those operations, not a net-difference calculation. Subscriptions fire
initially and on DataSource changes (including page/loading), returning an
unsubscribe function. Raw object assignments do not mutate the source.

### Group panel (Alpha.62)

```js
const grid = createGrid('#orders', {
  dataSource: source,
  columns: [
    { field: 'city', title: 'Thành phố' },
    { field: 'status', title: 'Trạng thái' },
    { field: 'amount', title: 'Số tiền', groupable: false }
  ],
  groupable: true,
  groupPanel: true,
  onGroup: e => { if (e.group.length > 2) e.preventDefault(); }
});
```

The opt-in panel supports dragging a visible groupable header onto the panel,
dragging an existing chip before another chip, direction toggles, removal,
and a compact accessible chooser plus move buttons for touch/keyboard. Existing
group aggregate descriptors are preserved when reordering or changing direction.
The ordinary menu grouping stays available. Each action follows the existing
atomic query pipeline, including `onGroup` veto, offline/draft locks and
server-side grouping/aggregate/paging. A stale drag cannot target another
source/grid, and duplicate group fields are not appended. No new implicit
server capability: remote providers still implement the documented group
contract. Existing toolbar appearance is unchanged unless enabled.

### Nested column header bands (Alpha.63)

```js
createGrid('#orders', {
  dataSource: source,
  columns: [
    { field: 'id', title: 'Mã', width: 90 },
    { title: 'Khách hàng', columns: [
      { field: 'customer', title: 'Khách' },
      { title: 'Giao nhận', columns: ['city', 'status'] }
    ] },
    { field: 'amount', title: 'Số tiền', type: 'number' }
  ],
  resizable: true, reorderable: true, filterMode: 'both'
});
```

The recursive `GridColumnGroup<T>` accepts only `title` and `columns`.
Group titles are literal text. Up to five nested bands and 1,000 unique
leaf fields are supported; empty, cyclic or ambiguous definitions fail.
Bands span adjacent visible leaves; independent hide, show, reorder and
pin operations split/merge a band to reflect actual leaf order. Full pin
segments stay sticky; an effective pin suspended on narrow screens does
not cause the spanning group label to cover unpinned columns. Leaf resize,
sort, filter, group, editing and layout state remain leaf-based, with
explicit headers links for data cells. The stacked layout shows the group
breadcrumb on each leaf header. XLSX and PDF can opt into group headers (PDF fits one printable width); CSV stays flat (see Reports). Group-level templates, arbitrary custom group header commands and runtime
group-structure mutation are not implemented. See the group operations below.

### Group resize and visibility (Alpha.64)

```js
const customer = grid.getColumnGroups().find(g => g.title === 'Khách hàng');
grid.resizeColumnGroup(customer.id, 520);
grid.showColumnGroup(customer.id, false);
grid.showColumnGroup(customer.id, true);
```

- `getColumnGroups()`: detached descriptors with an instance-local stable ID,
  parent ID, name, current ordered leaf fields, visible fields, nominal width
  and contiguous pin/order segments. Do not store IDs across Grid instances;
  resolve by your own configured hierarchy. Existing `getLayout()` persists
  each leaf width/pin/visibility, and restoring it reconstructs the bands.
- `resizeColumnGroup(id, width)`: distribute a requested nominal total among
  visible resizable leaves, respecting each min/max and fixed leaf. Returns
  achieved width after constraints. In stacked or globally disabled resize
  mode it leaves the group unchanged. Width is the layout total, not the extra
  pixels from stretching a table to a larger host. Hidden leaves are untouched.
- Actual group edge supports mouse/touch drag and Arrow keys (10 px),
  Home/End (minimum/maximum). A split band handle affects only its contiguous
  visible segment, never pinned leaves in a separate segment. Distribute
  equally with capacity redistribution; update geometry once per step,
  then issue existing per-leaf resize events.
- `showColumnGroup(id, visible)`: one layout update with per-leaf show/hide
  events. Refuses to hide the last visible column or change a blocked draft;
  returns false. Works in stacked mode. No new server read.

### Grouped report export (Alpha.66)

Use the optional Reports module with `exportGridExcel(grid,{groupedHeaders:true})` or `exportGridPdf(grid,{groupedHeaders:true,orientation:"landscape"})`. Both are opt-in; grouped PDF uses one printable width and vertical pagination only. See [Reports XLSX/PDF](REPORTS.md) for worksheets, merged bands, scopes and callback behavior.

## Alpha.69 — Grid width và noRecords

`width: number | string` đặt độ rộng thực của Grid wrapper (số và numeric string thành px; CSS hợp lệ như `'50%'`, `'calc(100% - 20px)'`). Không chỉnh chiều rộng cột; tổng cột lớn hơn khung vẫn cuộn ngang trong Grid. Capped ở 100% host để mobile không tràn trang; nếu cần khung rộng hơn phải cấu hình host. Giá trị CSS sai, âm, NaN, Infinity bị từ chối trước khi gắn Grid.

```js
const grid = createGrid('#orders', {
  width: 'min(100%, 900px)',
  columns: ['id','customer'],
  dataSource: orders,
  noRecords: {
    template({page, filtered, total}) {
      const node = document.createElement('div');
      node.textContent = filtered ? 'Không có đơn phù hợp' : 'Chưa có đơn hàng';
      const clear = document.createElement('button');
      clear.textContent = 'Bỏ lọc';
      clear.onclick = () => grid.dataSource.filter(null);
      node.append(clear);
      return {content:node, dispose:()=>{clear.onclick=null}};
    }
  }
});
```

- `noRecords:false` không hiện message/row giả khi view đã xác minh rỗng; dataBound vẫn báo `empty:true`. `true` hoặc `{}` dùng icon/message có sẵn, `emptyText` ưu tiên hơn `messages.noRecords`. Để giữ tương thích Xóm UI, mặc định bỏ qua option vẫn dùng icon/message (khác mặc định Kendo).
- `noRecords.template` là literal string (text an toàn, không parse HTML) hoặc callback đồng bộ trả text/Node hoặc `{content,dispose}`. Context clone có `query,page,pageSize,virtual,filtered,total:0`; page null với virtual. Không trả raw records, không eval template Kendo. Child node sống qua scroll/resize cùng empty snapshot, dispose khi nguồn/query/empty state thay đổi, lỗi, đóng Grid. Đừng dùng callback async.
- Chỉ hiển thị sau verified empty (local, ordinary HTTP, stacked và virtual); không gọi template trong loading, failed, unknown/unsettled, paused/deferred hoặc offline state. Lỗi template báo onError và fallback message. Group header hiện hữu không được coi là empty record view. Cấu hình này không thay server permission.
- [Public Kendo width docs](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/width), [noRecords docs](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/norecords). Native Xóm UI độc lập; không hỗ trợ ngôn ngữ template proprietary.

Kiểm thử Chromium: width pixel/CSS, 50%, calc, numeric string, cap và cuộn ngang, mobile host resize; noRecords false/true/literal/Node callback, lifecycle/focus, dataBound, malformed config, actual HTTP delayed, error/retry/unsettled and virtual/mobile/stacked. Không xác minh thiết bị mobile thật.

## Alpha.70 — Grid size và current cell

`size: 'small' | 'medium' | 'large'` thiết lập mật độ theo từng Grid, không thay preset/màu/dark mode của theme:
- small 32px, medium 38px, large 48px là chiều cao dòng mặc định. Header/column band, filter, toolbar/pager và editor có padding/control size tương ứng. `rowHeight` khai báo rõ sẽ ưu tiên; row resize riêng vẫn giữ semantics. Stacked layout vẫn là card theo nội dung, không ép cố định chiều cao dòng.
- Không có size option thì giữ theme và hàng mặc định trước đây. Custom theme tokens vẫn hỗ trợ. Touch/coarse pointer giữ nút toolbar/pager/editor lớn tối thiểu 44px. Virtual dùng đúng chiều cao dòng logic, không tăng số record đã tải chỉ vì zoom.
- Giá trị sai từ chối trước khi tạo Grid; đổi cấu hình size bằng cách tạo instance mới. Không báo hỗ trợ arbitrary Kendo setOptions.

```js
const grid = createGrid('#orders', {
  size: 'small', dataSource: orders, columns: ['id','customer','amount'],
  selectable: 'single', height: 400
});
const cell = grid.current({id: 123,field:'customer'}); // native TD, đã render
console.log(grid.current() === cell); // getter trả native cell hiện tại
// Cũng có thể set qua native leaf header TH hoặc data TD thuộc chính Grid.
```

`current()` trả native DOM cell hiện tại hoặc undefined; setter `current({id, field})` / `current(tdOrTh)` xác minh typed ID, field, cell thuộc chính Grid và đã render, focus + cuộn đến cell, **không đổi selection hay phát event navigate giả**. Một native header leaf TH có thể dùng để bắt đầu điều hướng, không dùng group/filter headers. `current(null)` xóa mode current explicit; `currentCell()` giữ hành vi selection anchor cũ. Getter có thể fallback active selection cell nếu không đặt explicit current.

Khi đặt current explicit, Arrow Left/Right/Up/Down di chuyển giữa các leaf header và data rows đang render; Home/End tới cột đầu/cuối, Ctrl/Meta+Home/End tới đầu/cuối phạm vi đang render; Space chọn theo mode row/cell sẵn có. Existing cellSelection/range behavior khi chưa đặt current giữ nguyên. Current cell có outline và tab stop riêng khỏi selection; chỉ body user navigation phát onNavigate hiện có. Không hỗ trợ toàn bộ shortcut, header group hoặc editor đang mở.

Giữ current theo typed ID/field qua redraw nếu cell còn hiện; khi cột bị ẩn hoặc record/window không còn render thì bỏ current. Virtual chỉ hỗ trợ row đã render, không fetch toàn DB để tìm ID, không nhận row ngoài cache/đang loading không verified. Native DOM handle có thể đổi sau redraw: gọi getter lại. Cross-grid, stale, hidden/unloaded data cell bị từ chối.

Đối chiếu [Grid size](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/size) và [current](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/current), Xóm UI native độc lập, không có jQuery event object hay proprietary shortcuts.

Kiểm thử Chromium desktop/mobile: đo row/head/filter/toolbar/control/editors 3 cỡ, inline explicit rowHeight, virtual 1.000 dòng với 48px, theme dark, touch; current typed number/string, native header/data cell, Arrow/Space, selection độc lập, current focus qua resize, hidden foreign cells, local grouped virtual and actual 100k remote HTTP mobile current without extra read. Không xác minh thiết bị thật.

## Alpha.71 — DOM row binding
```ts
const rows: HTMLTableRowElement[] = grid.items();
const record = rows.length ? grid.dataItem(rows[0]) : undefined;
const byId = grid.dataItem(1);
```
- `items()`: mảng mới chứa TR bản ghi thực đang render (kể cả ID thiếu; virtual bao gồm overscan), không gồm header, group header/footer, detail, spacer, loader hay placeholder. Không lấy dòng của Grid con.
- `dataItem(rowOrId)`: truyền chính TR được Grid tạo để nhận bản sao độc lập dữ liệu hiển thị, kể cả draft; dòng bị tháo hoặc thay thế, dòng nhóm/detail, TR sao chép và TR của Grid khác trả `undefined`. Query/page thay đổi làm binding cũ mất hiệu lực. Không sử dụng selector/jQuery hoặc Observable Model.
- Lookup bằng ID số/chuỗi phân kiểu giữ hành vi cũ. Virtual phẳng và grouped logical chỉ đọc bản ghi đã tải, không tạo request mới; dữ liệu từ DOM khác với truy vấn toàn nguồn. Không dùng API này làm cơ chế xác thực người dùng.
- Chromium desktop và mobile giả lập: test local ID phân kiểu/thiếu ID, nested Detail Grid, group collapse, remote 100k phẳng/grouped bằng HTTP, stale row và không thêm request. Chưa test điện thoại thật, WebKit/Firefox hoặc backend sản xuất.

## Alpha.72 — Scroll đến ID
```ts
// Không cần resolver cho bản ghi đang render hoặc local virtual.
await grid.scrollToItem(42);
// Remote virtual: endpoint của ứng dụng tìm index trong đúng view.
const ok = await grid.scrollToItem(50000, async ({signal, ...ctx}) => {
  const r = await fetch('/api/orders/index', {
    method: 'POST', headers: {'Content-Type':'application/json'},
    body: JSON.stringify(ctx), signal
  });
  if (!r.ok) throw Error('Index lookup failed');
  const {index} = await r.json();
  return index; // zero-based logical index, or null if not visible
});
```
`GridItemIndexResolver<T>` nhận `GridScrollToItemContext<T>` gồm ID phân kiểu, query clone, grouped, expandedGroups, includeFooters, revision, total, AbortSignal. Callback chỉ được dùng khi remote virtual và ID chưa nằm trong cache bounded. Server phải tính index theo cùng thứ tự/filter/group, không trả index raw của database; group header/footer cũng chiếm index. Endpoint trong demo dùng fixture 100k, sản xuất tự cung cấp và kiểm tra quyền. Native API trả `Promise<boolean>`, không dùng jQuery. Kiểm tra đúng record đã render trước khi trả true; sai index đang tải có thể di chuyển cửa sổ nhưng không báo thành công, index ngoài range bị từ chối. Không tự đổi page thường, mở group đã đóng, tải dữ liệu toàn bộ hoặc chọn hàng. Lệnh mới, đổi source/query, refresh, thao tác trong viewport, đổi group hoặc dispose hủy pending; tối đa 15 giây. Không cam kết giao thức mapper proprietary hay backend production.

## Alpha.73 — Điều khiển editor qua DOM thật
```ts
const tr = grid.items()[0];
grid.editRow(tr); // popup/inline đã cấu hình
grid.cancelRow(); // hủy bản nháp đang mở
// Grid cấu hình editable: {mode:'incell'}
grid.editCell(tr.cells[1]); // hoặc editCell(typedId, 'customer')
const saved = await grid.closeCell(); // validate, onSave, ghi/stage
```
- TR/TD phải là node bản ghi hiện tại do chính Grid tạo, không lấy clone, Grid con, header, group, dòng delete-pending hay dòng đã tải lại; stable ID phân biệt số/chuỗi. Không dùng selector/jQuery hoặc Observable Model. `editRow(id)` giữ lookup ID; inline/incell không hỗ trợ virtual, còn popup virtual nhận row đã tải với callback save của ứng dụng.
- `closeCell()` trả Promise<boolean>, chỉ editor một field được mở qua incell, dùng đường lưu chính thức: validation, onSave veto, batch stage hoặc mutation xác nhận, cellClose save đúng một lần; lỗi/veto/receipt chưa xác nhận giữ editor khi có thể retry. Không hủy editor nhầm với lưu.
- `cancelRow()` trả boolean, onCancel có thể veto; chỉ bỏ draft đang mở (bao gồm create chưa lưu). Batch đã stage trước đó vẫn giữ; dùng cancelChanges để rollback batch. Không hủy delete confirmation hoặc can thiệp mutation đang chạy.
- Chromium desktop/mobile touch, HTTP 100.000 rows distant popup row 50.001 cancel rồi save/re-read, incell lost response retry cùng receipt, validation/veto/local staging. Backend fixture, chưa xác minh thiết bị thật hoặc backend production.

## Alpha.74 — DOM selection và clipboard
```ts
const grid = createGrid('#orders', {dataSource: rows, columns: ['id','name'], selectable: 'multiple', allowCopy: {delimiter: ','}});
grid.select(grid.items().slice(0,2));
const selected = grid.select(); // TR/TD native hiện tại
const mapped = grid.getSelectedData({mode:'mapped'}); // [{id,values:{field:value}}]
await grid.copySelectionToClipboard(true); // header
```
- `select(nodes?)`: getter DOM hiện render, setter nhận node TR/TD của Grid hoặc mảng native chính xác. Validate toàn bộ trước khi đổi selection; không dùng selector/jQuery, không phát synthetic onChanging. Selection ID phân kiểu đã persist ngoài page/window không trở thành DOM row. `getSelection` vẫn lấy ID persisted như trước.
- `getSelectedData({mode:'mapped'})` trả DTO độc lập theo ID và object field-path → raw value của **chính các ô được chọn** (row mode lấy cột hiện). Không có cột ẩn, giá trị ô không chọn hoặc dữ liệu remote ngoài vùng render; không fetch. Không đổi kết quả export cũ của `getSelectedData()` (rows + columns).
- `allowCopy: true` mặc định TSV; `allowCopy:{delimiter:','}` CSV; `delimeter` là alias migration, hai option không được mâu thuẫn. Ký tự phân cách an toàn, quote đúng, chuỗi dạng công thức được thêm dấu nháy. Cell rời copy theo hàng/cột có chọn, ô giao nhau không chọn để trống. `copySelectionToClipboard(true)` dùng header lá, Ctrl/Cmd+C không header. `selectionText(includeHeaders?,sparse?)` giữ mặc định cell rectangle, bật sparse=true để xem dạng rời. Giới hạn 10.000 giá trị/1 MB; clipboard cần quyền trình duyệt.
- Chromium desktop/mobile (giả lập touch), clipboard API thật và Ctrl+C, bảo vệ dữ liệu ẩn, remote 100k phạm vi đã tải không thêm request. Chưa thử thiết bị thật/production backend, không mô phỏng Kendo proprietary Observable Model.

## Alpha.75 — Paste đè/thêm và sự kiện hoàn tất
```ts
const grid = createGrid('#orders', {
  dataSource: rows, columns: ['id','name','amount'], cellSelection:'multiple',
  editable: true, allowPaste: true,
  pasteCreate: ({index}) => ({id: allocateStableId(index), name:'', amount:0}),
  onPaste: cells => cells.length <= 1000,
  onPasted: e => console.log(e.type, e.phase, e.items)
});
grid.setPasteMode('insert');
await grid.pasteSelection('An\t120\r\nBình\t200', {mode:'insert',startField:'name'});
```
- Toolbar native **Dán đè / Dán thêm**; replace mặc định. Một giá trị dán lên mọi ô đã chọn, parse/validate theo từng cột; nhiều giá trị dán từ góc trên trái vùng chữ nhật hoặc một ô được chọn. Không dán vào ID/read-only hoặc vượt biên page/cột.
- Insert tạo một record cho mỗi dòng TSV theo thứ tự cột hiển thị bắt đầu ở `startField` hoặc ô đang chọn; nếu bảng trống thì cột editable đầu tiên. `pasteCreate({index,fields,values})` cung cấp ID ổn định mới và default (hoặc fallback factory `editable.create` nếu mỗi lần gọi sinh ID riêng). Parse toàn payload trước factory, validate cột và callback nghiệp vụ, duplicate ID hoặc bất kỳ dòng sai thì không áp dụng một phần. Server remote phải có atomic batch/unique identity; duplicate ngoài page bị server từ chối cả giao dịch. Không tự sinh ID chưa được caller quy định, không insert tuần tự qua API riêng.
- `onPaste(cells)` pre-veto cũ; `onPasted({type,items,cells,phase})` chỉ sau apply thành công; dữ liệu clone, phase staged trong batch chưa phải database commit. Không đổi semantics `saveChanges`/receipt retry/rollback. Factory synchronous; không thực hiện tác vụ phụ trong factory.
- Giữ giới hạn TSV 1 MB/10.000 cells và page phẳng đã xác minh. Remote atomic batch, không virtual/grouped hoặc remote sequential writes. Clipboard keyboard/toolbar actual Chromium desktop/mobile giả lập, empty local, validation, veto, duplicate ngoài page, HTTP lost receipt retry payload y nguyên. Backend fixture, chưa xác minh điện thoại thật/production.

## Alpha.76 — Vòng đời binding remote virtual
```ts
const grid = createGrid('#orders', {
  dataSource: remoteSource, columns: ['id','customer'], virtual: true,
  onDataBinding: e => { if (e.window && !canDisplay(e.window)) e.preventDefault(); },
  onDataBound: e => console.log(e.renderedRows, e.window?.recordTotal ?? e.snapshot.total)
});
// Khi đã xử lý lý do veto:
grid.resumeBinding();
```
- Event `snapshot` giữ nghĩa cũ: snapshot DataSource (remote virtual có thể chưa có page settled). Remote virtual riêng có `window: GridBindingWindow<T>`: mode remoteFlat/remoteGrouped, start/end logical [inclusive, exclusive], total logical, recordTotal, revision nhóm, complete và entries đã xác minh. Mỗi entry có index và kind record (data), group/footer (path/count/aggregates). Mọi phần là clone.
- Chỉ phát trước khi render range có entry thật hoặc verified empty. Range có cache một phần vẫn có event với complete=false, chỉ entries đã tải; không biến placeholder thành dữ liệu. Bound event sau render có renderedRows đúng TR record (gồm overscan), nhóm header/footer không tính là record; empty dựa recordTotal. Không phát khi chỉ loader/placeholder/error, hoặc redraw cùng range/nội dung/generation. Range khác hoặc refresh cùng query có thể phát kể cả cache hit.
- Veto đồng bộ tạm dừng hiển thị (xóa dòng tương tác cũ); resume quay về logical index đang chờ bằng cache đã xác minh, không fetch thêm nếu query/range không đổi. Query/source đổi trong callback làm quyết định stale bị bỏ; query đổi trong lúc pause sẽ load mới khi resume.
- Chromium desktop/mobile, HTTP 100k flat/grouped, far-range veto/resume giữ cache/revision, clone safety, stale query reentry, refresh, empty/error, partial cache và group footer. Không coi callback là authorization server; không có dữ liệu toàn bộ hoặc Kendo proprietary event.

### Pager layout (Alpha.77)

`pageable:{numeric:false,previousNext:false,input:true,pageSizes:true,alwaysVisible:false}` giữ ô nhập trang và dropdown native; mặc định sizes 5/10/20/50/100, thêm size hiện tại. `alwaysVisible:false` chỉ ẩn sau khi tổng được xác minh nhỏ hơn pageSize, hiện lại khi đủ hoặc loading/error. Không tải toàn bộ dữ liệu bằng tùy chọn All. `grid.columns` cung cấp metadata leaf tách khỏi Grid (gồm cột ẩn), dùng `grid.reorderColumn(1,grid.columns[0])`; thay đổi metadata không sửa layout. Group metadata xem `getColumnGroups()`.

### Grid selection và resize events (Alpha.78)

- `onChange(e:GridSelectionChangeEvent<T>)`: chỉ phát khi user đổi selection (pointer, keyboard, drag), sau DOM paint; `e.sender.select()`, `e.elements` là TR/TD thực đã tải, ID/field typed; tùy chọn `e.cellAggregates` và `e.selectionSummary` nếu bật aggregate. Không phát từ API setter, veto hay no-op. Legacy callback vẫn hỗ trợ.
- `onColumnResize(e:GridColumnResizeEvent<T>)`: width commit, `oldWidth`, `newWidth`/legacy `width`, `column` detached, `sender`. Kéo xem trực tiếp, chỉ phát sau nhả; Escape hoặc touch cancel rollback. Với band nhiều leaf, mỗi leaf thay đổi một event.

### Native DataSource record references (Alpha.79)

`indexOf(record | handle | id)`, `remove(record | handle | id)`, `pushDestroy(record/handle/id hoặc mảng)` và `pushMove(record | handle | id,index)` nhận `DataRecordRef<T>`. Ví dụ `ds.indexOf(ds.at(0))`, `await ds.remove(ds.record(1))`. Chỉ dùng stable typed ID cho mutation (số 1 khác chuỗi "1"). Snapshot do source trả được kiểm tra source/ID không bị sửa; object tự tạo theo ID là explicit reference. Handle có UID kiểm tra stale/retired và source ownership. Snapshot không phải handle, không bảo đảm phát hiện record cùng ID bị thay thế; dùng handle khi cần. No-ID snapshot từ at/data có thể index theo đúng row object gốc nhưng không được mutation. Remote chỉ index trong page đã xác minh hoặc bounded collection; mutation cần provider thực, không đọc toàn DB; push local không đánh dấu dirty, remote phải refresh.

### Native choice DOM (Alpha.80)

- `widget.items()` trả mảng HTMLElement của data options hiện render khi popup mở, bỏ group headers, placeholder, nút retry và synthetic null optionLabel. Closed/loading/error trả rỗng (remote range có entries đã xác minh được trả theo DOM). Không query HTTP. `getItems()` vẫn là detached data Choices.
- `dataItem(element)` trả projected Choice đã xác minh từ native option thuộc đúng widget; element stale, clone hoặc foreign trả undefined. Sửa dataset không đổi binding.
- `select()` getter data index hoặc -1 nếu không có selection trong scope hiện tải; `select(index | element | predicate, emit=false)` setter không phát change mặc định. Predicate dành cho complete local nonvirtual; remote chỉ verified loaded node/index, không tải toàn DB. Stale/foreign/disabled bị từ chối, detached old DOM click không chọn item. Mặc định data index vẫn loại synthetic optionLabel; DropDownList opt-in indexMode:"dropdown" đếm optionLabel ở index 0 và cho phép predicate trên trang remote nonvirtual đã xác minh, không prefetch khi chưa bind (xem Alpha.183).

### Native form value overloads (Alpha.81)

- DatePicker/DateTimePicker: `value()` trả Date clone/null, `value(date | string | null)` đặt dữ liệu không phát onChange. Chuỗi chỉ chấp nhận format/parseFormats + timeFormat đang cấu hình, không tự Date.parse, reject invalid calendar, DST wall time, bounds và disableDates. Chuỗi rỗng hoặc null clear như setValue; trường bắt buộc vẫn chưa valid khi rỗng.
- NumericTextBox: `value(number | localizedString | null)` đọc raw numeric value (factor chỉ hiển thị, không chia thêm khi setter string), parse đúng culture, reject exponential, sai grouping, precision loss, NaN/Infinity và bounds. Setter dùng precision/round hiện có, silent. Getter committed number/null.
- Choice widgets: `value(typedValue)` là silent setter tương tự setValue; AutoComplete text, DropDownList typed ID/null, MultiSelect typed array, ComboBox text như trước. Remote resolver và custom text giữ hợp đồng native; không tự fetch toàn DB/reset filter hoặc đổi ComboBox sang Kendo ID.

### Alpha.82: Choice input availability and delay
All four choices accept `delay` (0–10,000 ms, same semantics as existing `debounceMs`) and `enable` (boolean, inverse of `disabled`). Conflicting aliases are rejected before mounting. Default Xóm debounce remains 300 ms, rather than the migration reference's 500 ms. Only user typing is delayed: an explicit `search(term)` runs immediately; closing or disabling cancels pending typed search. Programmatic values remain writable when disabled. The cascade parent may still block a child; `autoBind` and selected-label resolution remain independent of user input.

### Alpha.83: choice suggestion-list height
All four choice widgets accept integer `height:80..640` in pixels as a maximum suggestion-list viewport. Short lists shrink naturally, long lists scroll; local virtual and remote range geometry use the lower of `height` and their explicit nested `maxHeight`. Actual height also obeys the existing viewport/placement safety rules; headers, footers, option label and pager are separate controls. The default remains the existing mode-specific Xóm UI dimensions. Invalid values fail before mount, and the top-level cap persists across source switches.

### Alpha.84: native cancellable option selection event
All four choices expose `onSelecting(event)` before a user activates a rendered option by mouse/touch or keyboard. Its `item` is the actual current native option node, `dataItem` is a detached projected Choice (or null for DropDownList's empty label), and `sender` is the widget. Call `preventDefault()` or return false to stop selecting. Existing `onSelect(item)` is preserved and still receives the detached Choice for data options only. Explicit programmatic `value` and `select` do not fire either user event. Source, selection or popup changes from a callback invalidate the old activation; reentrant activation is blocked. Bulk selection and deselection retain their existing independent APIs.

### Alpha.85: native cancellable opening event
DatePicker, DateTimePicker and all four choice widgets accept `onOpening(event)`, called synchronously before a closed popup opens via button, keyboard, adaptive focus or explicit open/search. The event contains the actual `sender`, `view` and `preventDefault()`/ `defaultPrevented`. Returning false also vetoes. Existing `onOpen()` remains a post-open notification. A veto suppresses popup visibility and new user-driven reads (but not separate eager binding or label resolution), and free text AutoComplete/ComboBox remain editable. A callback that disables, destroys or changes a choice selection/source invalidates the pending open; nested open calls are ignored. Since Alpha.101, DateTimePicker reports independent date and time views (see below).

### Alpha.86: bounded remote logical group paging

Opt in with `groupPaging:true, serverPaging:false, clientReadLimit:500`; verify the complete bounded remote collection and optional server group tree before computing logical header/record pages and aggregates. Existing typed expansion path and Grid pager work without a second HTTP request. At Alpha.86 true server-paged groupPaging was unsupported; Alpha.95 adds a separate bounded read-only protocol. Virtual combination remains unsupported. [Ví dụ và contract](GROUP-PAGING.md).

### Alpha.87: native cancellable closing event
DatePicker, DateTimePicker, DropDownList, MultiSelect (autoClose), AutoComplete and ComboBox accept `onClosing(event)`. Use `event.preventDefault()` or return false to keep an open popup; `sender`, `view`, `reason` and `defaultPrevented` expose the actual lifecycle. Reasons distinguish API, toggle, keyboard, outside, mobile backdrop, dismiss button and selection. Existing `onClose()` runs only after actual closure. Veto keeps the existing popup and reads alive, but does not undo an already accepted selection or text edit: veto the selection separately with `onSelecting`. Disabling, making readonly, destroying, incompatible viewport resize, desktop page scrolling and cascade/reset teardown are non-vetoable safety transitions. A nested close inside onClosing is ignored; forced close from the callback still wins. Since Alpha.101, DateTimePicker reports the actual date or time view, including a successful switch. See public [DatePicker close API migration reference](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/events/close) and [DateTimePicker close API migration reference](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/events/close); no jQuery runtime or copied implementation.


### Alpha.88: Pager — Tất cả có giới hạn, nhãn và responsive

```ts
pageable: {
  pageSizes: [10, 20, 50, 'all'],
  responsive: true,
  messages: {
    first: 'Trang đầu', previous: 'Trang trước', next: 'Trang sau',
    last: 'Trang cuối', refresh: 'Tải lại trang',
    itemsPerPage: 'Số dòng mỗi trang', page: 'Trang',
    of: '/ {0}', display: '{0}–{1} / {2}',
    empty: 'Không có bản ghi', all: 'Tất cả'
  }
}
```

- Item `'all'` chỉ khả dụng khi kết quả đã xác minh, không nhóm/virtual, local hoặc remote complete có cap, và tổng bản ghi hiện tại ≤500. Lệnh `await grid.pager?.pageSize('all')` yêu cầu option này đã bật; không bao giờ biến một trang remote thường thành fetch toàn DB. Nếu không đủ điều kiện, UI disable và API reject. Chọn All reset về trang đầu với pageSize thực 500; getter và Grid state vẫn dùng số.
- Khi filter thay đổi thành tập >500, bỏ nhãn All và giữ 500/trang; không tuyên bố hiển thị toàn bộ. Chuyển về số bất kỳ hoạt động bình thường. All không được persist hay mang sang DataSource khác. `onPage` veto vẫn có hiệu lực; chọn cùng pageSize không thay query.
- `responsive:true` compact theo chiều rộng nội bộ pager ≤360px: ẩn đầu/cuối và nút số ngoài trang hiện tại khi nút trước/sau được bật. Không xóa thao tác nếu previousNext:false. Mặc định giữ bố cục trước đây, không bắt buộc.
- Nhãn chỉ dạng text, không render HTML. `display` nhận {0}=đầu {1}=cuối {2}=tổng; `of` nhận {0}=số trang. `itemsPerPage` là nhãn control; `all` là nhãn item All, cap được ghi kèm. Chưa hỗ trợ mọi template/nested Pager Kendo hoặc widget Pager độc lập.

### Alpha.89: explicit unfiltered choices

All four native choice widgets accept `filter:'none'`. DropDownList and MultiSelect use a select-only, focusable control with no mobile keyboard; click/tap, Space, arrow keys or the trigger open an unfiltered list. Printable keys move to an enabled matching prefix in the currently loaded local list, page or rendered range, without a network search; Enter commits the highlighted option. ComboBox and AutoComplete preserve free text without initiating filtering while typing, and the explicit popup trigger/arrow opens an unfiltered list. The visible input and accepted value remain distinct until committed; Escape restores the accepted value. In remote mode the provider receives an empty term with the existing `contains` operator, preserving provider contracts and page/range bounds; no filter event or extra search is fired by text input, and no hidden complete-collection scan occurs. Explicit `search(term)` in none mode opens the list and, for select-only choices, locates a prefix only among already loaded options; it does not fetch matching unloaded records.

The existing native default `contains` is preserved for compatibility. Explicit `startswith`, `endswith`, `contains` and Xóm's `eq` work in the usual filtered mode. Kendo migration defaults differ (DropDownList/ComboBox no filter; MultiSelect/AutoComplete prefix), so specify the desired option when migrating. Remote typeahead does not locate arbitrary unloaded records. Public reference: [DropDownList](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/filter), [ComboBox](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/filter), [MultiSelect](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/filter), [AutoComplete](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/filter).

### Alpha.90: NumericTextBox restrictDecimals while typing

With `restrictDecimals:true`, a cancellable non-composing text insertion that increases violations of the localized fractional precision is blocked before the input changes. The control respects the actual caret and selection, locale decimal/digit glyphs, and factor-adjusted edit precision; a zero-decimal field rejects its decimal separator. Replacing selected digits, editing integer digits or a sign, and repairing a pasted invalid value remain possible. The default false still permits typing extra digits and applies the existing round/truncate rules at commit. Pasting, composition and non-cancellable input remain subject to exact commit validation: excess precision is rejected with the prior numeric value preserved, never silently truncated. The feature implements the documented [Kendo NumericTextBox restrictDecimals behavior](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/configuration/restrictdecimals) independently. Chromium desktop keyboard/clipboard and mobile emulation were tested; a physical mobile keyboard/IME is not claimed.

### Alpha.91 — điều kiện lọc cột

```ts
filterable: {
  mode: 'menu', extra: true,
  operators: { number: { gte: 'Từ', lte: 'Đến', isnull: 'Không có giá trị' } }
}
```

Mặc định một điều kiện. Bật extra để kết hợp hai điều kiện cùng cột bằng Và/Hoặc. Nhãn hiển thị là text, toán tử hợp lệ theo kiểu cột, toán tử không cần giá trị ẩn input. Áp dụng giữ nguyên bộ lọc cơ sở và cột khác, về trang đầu và chỉ tải lại một lần; giá trị sai hoặc onFilter từ chối không tải. Xóa lọc chỉ xóa cột đang mở. filterable:false ẩn UI lọc, filterMode cũ vẫn tương thích; cấu hình mâu thuẫn bị từ chối. Row filter dùng toán tử có giá trị ưu tiên contains/eq hoặc toán tử đầu tiên. Menu chưa hỗ trợ biểu diễn cây điều kiện tùy ý, template và toàn bộ nested Kendo options; vẫn partial. Backend chịu trách nhiệm xác thực và phân quyền.

### Alpha.141: MultiSelect nullable selection limit (extends Alpha.92)

`maxSelectedItems:2` is a compatible alias for `maxSelected:2`. Both names can be specified only if they agree. A non-negative safe integer limits the total selected typed IDs, including off-page selections. `maxSelectedItems:null` explicitly removes the application selection cap for local and remote choices; an explicit numeric cap may exceed 200. Legacy omitted/`maxSelected`-only paged configuration retains 200; each label request always remains at most 200 IDs. Invalid or conflicting options and oversized initial/programmatic values throw before mutation, not after partial selection. [Alpha.141 guide](CHOICE-LIMIT.md).

At the cap, unselected options are visibly disabled with an accessible reason and cannot be activated by click/touch or keyboard. Selected eligible options and chips remain removable; deselection immediately restores availability. Disabled source items remain disabled. Loaded-page bulk selection remains atomic and cannot exceed the cap. This also applies to bounded remote pages and logical ranges; no entire-collection lookup is performed when enforcing the limit. Public migration reference: [MultiSelect maxSelectedItems](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/maxselecteditems). The explicit maxSelectedItems option is native; legacy remote default remains unchanged.

### Alpha.93 — gợi ý điều kiện từ giá trị distinct

```ts
const grid = new Grid('#orders', {
  dataSource: orders,
  columns: [{ field: 'customer', distinct: true }],
  filterable: {
    mode: 'menu', extra: true,
    distinctSuggestions: { minLength: 2, take: 20 }
  }
});
```

Chỉ cột string đã bật distinct (hoặc distinctFilters trên nguồn local). Remote cần callback distinct có hợp đồng DistinctRead, không tự quét trang hiện tại hoặc tải toàn bộ bảng. Gợi ý bỏ filter riêng cột đang mở nhưng giữ filter cơ sở, tìm kiếm và cột khác. Mặc định 2 ký tự, 20 mục, giới hạn 1–200 ký tự tối thiểu và 1–50 mục; không truy vấn term rỗng hoặc dài hơn 200 ký tự. Tự debounce theo debounceMs của Grid, hủy request cũ/đã đóng. Dùng giá trị chuỗi thực, không dùng nhãn trang trí làm dữ liệu lọc. items/suggestions khai báo riêng được ưu tiên. Không buộc chọn gợi ý; văn bản tự nhập giữ nguyên khi đóng popup và chỉ áp dụng khi bấm Áp dụng. Đây là gợi ý menu một trang có giới hạn, không thay thế checkbox distinct phân trang; từ Alpha.97 có tùy chọn row/both riêng (bên dưới). Backend vẫn phải kiểm tra truy vấn và quyền.


### Choice dataBound lifecycle (alpha.94)

The four choice widgets (DropDownList, MultiSelect, ComboBox, AutoComplete) accept the native `onDataBound(items, event)` callback after a verified binding. Existing one-argument callbacks still receive a detached array of projected Choice objects. A regular function receives the actual widget as `this`, also available as `event.sender`.

```js
const widget = createDropDownList('#customers', {
  items: [{ value: 1, label: 'An' }],
  autoBind: true,
  onDataBound(items, event) {
    console.log(this === event.sender, items.length, event.total);
  }
});
```

The immutable event includes `items` (detached immutable snapshot), `source` (local, lookup, page or range), `term`, `offset`, `total`, and `range` (verified remote range metadata or null). Remote logical scrolling reports each accepted revision-consistent binding; `range.settled` distinguishes completely loaded visible ranges from ranges still receiving pages; event items contain verified visible choices, not skeletons or all server records. For local list/virtual data, total is the matched list length. Paged remote total is the verified server total. The old native default `autoBind:false` remains: open/search triggers lazy binding. Explicit eager binding and already-bound local source replacement or mutation also update the list, even closed. Unbound lazy local sources retain deferred list binding; remote DataSource queries remain independent of the shared Grid state. Actual accepted empty results emit; minimum length gating, failed/aborted/stale results, selection-only and virtual paint-only changes do not manufacture a binding. Listener errors use the existing error path.

Migration reference: [DropDownList](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/events/databound), [MultiSelect](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/events/databound), [ComboBox](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/events/databound), [AutoComplete](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/events/databound). Native event shape deliberately keeps the original items argument and carries the sender in the second argument; it does not expose Kendo observable records or retrieve the entire remote collection.

### Alpha.95: ordinary server-paged logical grouping

Use `groupPaging:true, groupedPageRead: (request,signal)=>...` with an ordinary read-only remote DataSource (all server operations enabled). Each verified logical page is at most 1000 entries; no fetch-all. Header expansion changes logical total, not physical `recordTotal` or full filtered aggregates. Exact revision, request echo, typed IDs, path and recent-page overlap are checked before publishing; stale/failed read cannot publish a new page. [Contract and example](GROUP-PAGING.md#server-paged-logical-groups-alpha95). No implicit compatibility with Kendo wire format, schema/CRUD/offline, persisted expansion or virtual combination.


### Committed value change events (alpha.96)

DatePicker and DateTimePicker use `onChange(value, event: DateChangeEvent)`; NumericTextBox uses `onChange(value, event: NumericChangeEvent)`. The original first argument is preserved, and the actual widget is both `this` for a regular callback and `event.sender`. A callback runs only after the committed value has actually changed and can read the new value from the widget.

```js
const picker = createDatePicker('#date', {
  onChange(value, event) {
    console.log(this === event.sender, event.previous, event.value, event.source);
  }
});
```

`event.previous` and `event.value` are stable snapshots. Date getters return fresh detached Date instances, so modifying the callback's first argument, or modifying a Date returned by an event getter, cannot change committed state or future reads of that event. The event object is frozen.

Date sources: `input` (valid Enter/blur/change), `calendar`, `today`, `time` (DateTimePicker), `programmatic`. Numeric sources: `input`, `spin-button`, `spin-keyboard`, `programmatic`. The native spin callback still follows a changed spin's value change; bounds/rounding/precision rules are unchanged. A valid clear emits null only if the committed value was non-null. No event for unchanged values, invalid uncommitted text, active composition, or disabled/read-only user edits. `value(newValue)` and `setValue(newValue)` remain silent; the existing native explicit `setValue(newValue,true)` emits once if changed, even during programmatic operation. Reentrant silent setters cannot rewrite an earlier event snapshot.

Public migration references: [DatePicker change](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/events/change), [DateTimePicker change](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/events/change), [NumericTextBox change](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/events/change). Native strict validation remains deliberately distinct from accepting invalid text into a Kendo observable model; these three top-level event rows describe the verified native committed-value lifecycle, not full format or model parity.

### Alpha.97: inline distinct autocomplete

```ts
const grid = new Grid('#orders', {
  dataSource: orders,
  columns: [{field:'customer',distinct:true}],
  filterable: {
    mode:'both',
    distinctSuggestions: {mode:'both', minLength:2, take:20}
  }
});
```

`distinctSuggestions.mode` nhận `'menu' | 'row' | 'both'`, mặc định `'menu'` để không đổi UI đang dùng. Nó không tự bật hàng lọc nếu `filterable.mode` không chứa row. Đối với cột string đã bật distinct, autocomplete row dùng cùng nguồn local đầy đủ hoặc remote `DistinctRead` tường minh. Giữ kiểu điều kiện live hiện có (ưu tiên contains, nếu cấu hình không cho phép thì operator hợp lệ đầu tiên); mỗi giá trị chỉ áp một lần qua debounce và `onFilter` có thể veto. Gõ tự do vẫn hợp lệ; chọn gợi ý dùng nguyên chuỗi thật, không phải nhãn tùy chỉnh. Khi đóng gợi ý không mất văn bản đang nhập; nút xóa chỉ xóa filter cột đó. Với remote, tìm gợi ý và đổi dữ liệu Grid là hai request độc lập; đọc gợi ý không tự áp filter, không fetch-all, không suy từ một trang chưa đầy đủ. Gợi ý stale bị hủy hoặc chặn chọn khi ngữ cảnh lọc/nguồn thay đổi. Các cột có items/suggestions tường minh vẫn ưu tiên cấu hình riêng. Menu giữ hành vi draft + Áp dụng; row vẫn live, không trộn hai cách. Chưa hỗ trợ mọi Kendo nested filter config, custom template/operator hoặc typed non-string distinct suggestions.


### Static and interactive choice headers

`headerTemplate` works on DropDownList, ComboBox, MultiSelect and AutoComplete. Static strings are rendered as text; a caller-supplied static DOM Node is cloned. Use a normal function to produce fresh same-document DOM and attach your own native event listeners:

```ts
createMultiSelect('#products', {
  items: products,
  headerTemplate() {
    const row = document.createElement('div');
    const caption = document.createElement('strong');
    caption.textContent = 'Sản phẩm';
    const select = document.createElement('button');
    select.type = 'button';
    select.textContent = 'Chọn các mục đã tải';
    select.addEventListener('click', () => this.selectAllLoaded(true));
    row.append(caption, select);
    return row;
  }
});
```

The factory is invoked once, lazily on the first accepted open (not on a veto), with the initialized widget as `this` and **no item/model argument**. It receives no hidden records. Its own fresh detached Element, Text or DocumentFragment is mounted, not cloned, so event listeners and control state survive filter, page, range repaint, close/reopen and desktop portal/mobile adaptive relocation. An existing connected/parented/foreign-document node is rejected rather than moved. Factories are trusted application code, not a sanitizer for externally supplied DOM or text. Active embedded/script/form elements, inline event attributes, JavaScript URL attributes and explicit submit/reset controls are rejected; authored buttons default to `type="button"`. On failure the header stays empty and `onError` receives the reason. Destroy removes owned content. Static Node form is still cloned for compatibility; use a fresh factory for listeners, not a reference to a mounted component.

On desktop, Tab from the open control reaches a focusable custom header; Shift+Tab returns to the input and Tab out closes when permitted. Escape closes and restores focus. On touch adaptive sheets, native modal focus traversal is retained. Header interactions do not automatically select records or issue requests; the caller's explicit widget actions determine behavior. `selectAllLoaded` remains deliberately bounded, never selects an entire unloaded remote collection.

Migration references: [DropDownList](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/headertemplate), [ComboBox](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/headertemplate), [MultiSelect](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/headertemplate), [AutoComplete](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/headertemplate). Native static markup is authored as DOM rather than evaluated HTML or Kendo template strings. The four audited headerTemplate rows remain partial because Kendo documentation also permits static HTML strings directly. See the four per-API headerTemplate pages for exact evidence.


### Reactive choice footer templates (alpha.98)

All four choice widgets accept `footerTemplate` as literal text, a caller-created DOM Node (cloned), or a typed `(context: ChoiceFooterContext) => string | Node` callback. The previous zero-argument renderer still works. A regular callback also receives the actual native widget as `this` and `context.instance`.

```js
const widget = createDropDownList('#customer', {
  dataSource: customers,
  footerTemplate({ total, status }) {
    if (status === 'loading') return 'Đang tìm…';
    if (status === 'error') return 'Chưa xác minh số kết quả';
    return total === null ? 'Tìm khách hàng' : `Tìm thấy ${total.toLocaleString('vi-VN')} khách hàng`;
  }
});
```

The immutable callback context provides:

| Field | Meaning |
| --- | --- |
| `instance` | Actual native choice widget; original callback context is also `this` |
| `source` | `local`, `lookup`, `page`, or `range` |
| `term` | Accepted filter term, including new typed term during debounce |
| `status` | `unbound`, `loading`, `ready`, `gated`, `error` |
| `total` | Verified matching total, or null until ready; accepted empty results have 0 |
| `loaded` | Verified local/lookup collection length, current page length, or bounded range cached rows; 0 when not ready |

Local and legacy lookup `total` is the matching/returned list length; only the paged/range provider contract supplies an authoritative filtered server total. A 100,000-row range can report 100,000 while only a few dozen options are cached. A new accepted search immediately invalidates the previous total, even before the request begins. Minimum-length gating, errors, abort/close of pending requests and source changes cannot report a stale count. Further verified pages in a revision range update the bounded loaded count; paint-only virtual scrolling and repeated selection rendering do not rerender the footer. Legitimate accepted source changes do, even when total is unchanged.

The result is always rendered as literal text or a clone of a caller-created Node. No Kendo template-string compiler, HTML evaluation, or implicit collection-wide fetch is used. A reentrant callback that replaces the source cannot append obsolete output over a newer binding.

Public migration references: [DropDownList footerTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/footertemplate), [MultiSelect footerTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/footertemplate), [ComboBox footerTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/footertemplate), [AutoComplete footerTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/footertemplate). Native template syntax deliberately uses text/Node rather than Kendo-specific markup; the four rows describe the verified native footer rendering lifecycle.

### Alpha.99: sự kiện mở/thu nhóm

```ts
const grid = new Grid('#orders', {
  dataSource, columns:['id','city','amount'],
  onBeforeGroupExpand(e) {
    console.log(this === e.sender, e.element, e.group?.field, e.group?.value);
    if (e.group && e.group.count > 50000) e.preventDefault();
  },
  onBeforeGroupCollapse(e) {
    if (e.source === 'keyboard') return false;
  },
  onGroupExpand(path) { console.log('Đã mở', path); }
});
```

Native `onBeforeGroupExpand` / `onBeforeGroupCollapse` fire synchronously before the transition, with the actual Grid `sender` and regular callback context `this`, actual owned group-row HTMLTableRowElement for pointer/keyboard actions, typed detached `path` and associated `group` (field/value/path/count/aggregates/hasSubgroups). Use `preventDefault()` or return false to veto; `defaultPrevented` reflects the veto. Reentrant, replaced/destroyed source, removed row or changed query invalidates the request. Programmatic paths outside the rendered group window may omit row/group metadata.

Already loaded conventional/local or bounded complete group children are detached only when their tree fits the 256-node/record budget; `itemsComplete` distinguishes a complete loaded subtree from a page subset or omitted items. Server logical group headers do not load records merely for an event. No proprietary jQuery group object, no fetch-all, no implied unread child data.

The existing post callbacks retain their typed path argument. Conventional/local state transitions commit synchronously. In read-only ordinary server logical grouping (Alpha.95), the accepted boolean is intent only; post notification runs after that exact validated page/expansion is committed, never on veto, failed/stale/aborted read or disposed/replaced Grid. Remote grouped virtual post still refers to the local expansion state transition, not completion of future window fetches. Public Kendo migration references: [groupExpand](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/groupexpand) and [groupCollapse](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/groupcollapse), independently implemented native event semantics.


### Alpha.100 — committed choice changes

All four native choice widgets support `onChange(value, event)` with the existing first argument, a typed `ChoiceChangeEvent<V>`, and the actual widget as both `this` (regular function) and `event.sender`. The second argument captures detached immutable previous and new committed values, plus `source`: selection, deselection, clear, bulk, input, or programmatic.

```ts
createMultiSelect('#roles', {
  items: [{ value: 1, label: 'Admin' }, { value: 2, label: 'Sales' }],
  onChange(values, event) {
    console.log(this === event.sender, event.previous, event.value, event.source);
    // values is a detached, mutable ID array; the event arrays are frozen.
  }
});
```

Real input confirmation (Enter or actual committed change), option activation, chip removal, clear and loaded-only bulk operations emit exactly once for a changed committed value. Selection vetoes, no-op values, unconfirmed suggestion/filter text, IME composition, stale/failed provider results, source binding, and disabled/readonly user operations do not emit. Programmatic `value(value)`, `setValue(value)`, `select(target)` stay silent by default; explicit `emit:true` is the original native opt-in. Native clear/deselect/bulk commands remain explicit action methods with their documented default emission. An equal normalized value remains silent; labels and binding metadata may change independently. The event identifies the particular committed snapshot even if a handler makes another change.

Official migration references: [MultiSelect change](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/events/change), [AutoComplete change](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/events/change). Native typed option/value signatures and bounded remote selection remain distinct from jQuery. DropDownList/ComboBox legacy onChange retains silent cascade reset. Alpha.109 adds the separate canonical change event below. See the audit for individual limits.

### Alpha.101 — DateTimePicker independent date/time views

The calendar and clock buttons give direct access to distinct date and time views. The desktop anchored popup and adaptive mobile sheet share the actual selected view, never two simultaneous overlays. Touch triggers keep a 44px minimum target.

```ts
const picker = createDateTimePicker('#meeting', {
  value: new Date(2028, 1, 15, 10, 30),
  onOpening(event) {
    if (event.view === 'time' && !canEditTime()) event.preventDefault();
  },
  onClosing(event) {
    console.log(this === event.sender, event.view, event.reason);
  },
  onOpen(event) { console.log(event.view); },
  onClose(event) { console.log(event.view); }
});
picker.open('time');
picker.isOpen('time');  // true if not vetoed
picker.popupView();     // 'date', 'time', or null
picker.close('date');   // no-op when time alone is visible
picker.toggle('time'); // toggle only the requested view
```

The calendar's previous no-argument open/close and boolean toggle API is retained. A no-argument open while any view is visible is a no-op. DatePicker alone rejects the time view. Alt+ArrowDown opens the calendar; Alt+Shift+ArrowDown opens time directly. A regular event callback receives the real widget as both `this` and `event.sender`. The cancellable event carries the requested view, reason for close, and `preventDefault()`; false also vetoes. Post-open and post-close receive immutable `DatePopupEvent` snapshots; previous no-argument callbacks remain valid.

On a date↔time switch, preflight the old view's close and new view's open before changing visibility, focus or committed value. Either veto leaves the old view open and emits no post notification. Successful switches publish the old view's close then the new view's open; `popupView()` reflects the new view for those notifications. Reentrant view transitions during preflight and switch notifications are ignored; safety teardown (disable, readonly, dispose, forced viewport changes) still wins. User date selection is separate from view lifecycle: in modern mode a committed calendar date remains selected even if the subsequent automatic time-view transition is vetoed. Classic mode retains its inline quick time editor within the date view, while the direct clock and time list activation open the independent time view. Time selection uses the existing strict min/max, disabled dates, minute/DST validation and committed change event. Full arbitrary time format/time-wheel rendering is not claimed.

Public API migration references: [DateTimePicker open event](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/events/open), [close event](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/events/close), [open method](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/methods/open), [close method](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/methods/close), [toggle method](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/methods/toggle).

### Alpha.102 — DatePicker and DateTimePicker keyboard interception

The existing `onKeyDown(originalKeyboardEvent, context)` callback accepts an additive typed `DateKeydownEvent` second argument; the native `onKendoKeydown(context)` option also supports the documented widget keyboard interception contract. Both receive the actual widget as `this` and `context.sender`; if both are supplied they are called once each, in that order, for the same physical keystroke. The context exposes the original event, key/code, modifiers and actual input/date/time view.

```ts
createDateTimePicker('#appointment', {
  onKendoKeydown(e) {
    if (e.view === 'date' && e.key === 'ArrowRight') {
      e.preventKendoKeydown = true; // preserve selection and calendar focus
    }
    if (e.key === 'F2') e.preventDefault(); // prevent browser default too
  }
});
```

`preventKendoKeydown=true` suppresses library handling while normally allowing ordinary browser behavior (e.g. typing in the input). `preventDefault()`, returning false, or the original event's `preventDefault()` also cancel the browser's default. Native activation of an owned button with Enter/Space and adaptive dismissal on Escape are themselves widget commands, so suppressing these commands additionally prevents that owned browser action. IME composition is not dispatched as a widget keyboard command. A callback exception fails closed. Navigation advances only actual keyboard focus, not the committed value. The calendar exposes one roving eligible cell per day/month/year/decade view; arrows skip disabled dates/periods, Home/End move to week/period edges, PageUp/PageDown move month/period (Shift extends day view by year), Ctrl+Up/Down move across calendar view levels, Enter/Space activate the actual focused cell. Searches for an eligible date are bounded; if there is no eligible target, focus remains unchanged and the user may navigate headers. Date and clock triggers, date cell commands, time field/list and popup dismissal are intercepted once, including adaptive mobile sheets, with native focus and existing committed-value validation retained.

Migration references: [DatePicker kendoKeydown](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/events/kendokeydown), [DateTimePicker kendoKeydown](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/events/kendokeydown), [custom keyboard handling](https://www.telerik.com/kendo-jquery-ui/documentation/accessibility/custom-keyboard-navigation). Not a full WCAG or all-screen-reader compliance claim.

### Alpha.103 — explicit popup portal and collision

DatePicker, DateTimePicker, DropDownList, MultiSelect, AutoComplete and ComboBox share native `popup.appendTo` and `popup.collision`. The default inline popup and existing placement/fitting are unchanged.

```ts
createDropDownList('#customer', {
  items: customers,
  popup: {
    appendTo: '#modal-popup-layer',
    origin: 'bottom right',
    position: 'top left',
    collision: 'fit flip',
    width: 260
  }
});
```

`appendTo` accepts an existing connected same-document HTMLElement or a CSS selector that identifies exactly one such container. Invalid/ambiguous targets are rejected before widget mounting. A shown desktop popup moves its actual native DOM to that container; normal selection, keyboard navigation, outside click, veto, scroll/resize cleanup, and hidden return to its owner still work. The portal inherits the anchor's Xóm theme tokens and font, direction and color scheme. The portal must stay inside the same open native dialog as its control; missing/detached, inert, cross-dialog, cyclic or unsupported rotated/skewed target geometry follows the original inline path rather than placing an active control in the wrong modal. If an active portal is removed or its dialog closes, the popup is force-closed and returned to its owner. Translated and axis-aligned scaled fixed containing blocks are handled in viewport coordinates. The destination must allow the overlay to be visible; explicitly placing it in a clipped overflow container does not magically remove that container's clipping. The adaptive mobile sheet always uses its existing real top-layer control and ignores desktop portal placement.

`collision` accepts `fit`, `flip`, `fit flip`, and `flip fit` (same-mode two-token combinations are also accepted). The first mode is vertical, the second horizontal; a single token applies to both axes. Fit shifts on that axis to the viewport inset; flip mirrors the origin and attachment on that axis only if visibility improves. Explicit flip does not silently become fit if neither position fully fits. Existing `origin`, `position`, width and maxHeight continue to apply. A viewport larger than the overlay is the supported fit target; external clipping remains the caller's responsibility.

Public migration references: [Popup appendTo](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/popup/configuration/appendto), [Popup collision](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/popup/configuration/collision). As of Alpha.207 all seven documented standalone Popup configuration members are mapped in the six native widget scopes, including alternate anchor, fit-only adjustSize, and nested popup.animation. This does not create a proprietary standalone Popup widget or promise arbitrary transformed/clipped targets. Native explicit viewport, modal ownership, reduced motion and safe fallback are documented separately.


DropDownList/ComboBox committed text: `text()`, `text(label)` (silent exact local/known setter), and bounded async `setText(label): Promise<boolean>` for paged and unresolved callback lookup. See [choice binding and exact lookup](CHOICE-BINDING.md).


Logical group paging state persistence: `GridState.expandedGroups` (optional version-1 field); `DataSource.setQuery(query,{expandedGroups})` verifies the exact requested projection. See [Group paging restore and proof](GROUP-PAGING.md).


### Flat virtual Grid keyboard navigation

With a focused native data row or cell (including `grid.current({id,field})`),
ArrowUp/ArrowDown traverse actual logical flat rows across rendered window edges.
PageUp/PageDown move the number of rows fitting the internal viewport (excluding
header/footer). Ctrl+Home/Ctrl+End (or Command) jump to first/last logical record;
a current cell also moves to first/last visible column. Home/End without the
modifier retain cell navigation within a row. At the first row ArrowUp from a
current cell still reaches the header. Plain row focus retains row semantics.

Unloaded remote targets use the existing bounded window cache and actual index;
the viewport temporarily owns focus while waiting, with `aria-busy` reflected
only on that focus anchor. Repeated navigation updates the outstanding logical
target. Actual data identity and owned DOM row are checked before focus and
`onNavigate`; selection does not change. Source/query, binding/column changes,
provider error, pointer/wheel or scroll movement and leaving focus cancel the
intent; a superseded response cannot select or focus an old row. No unbounded
read, no guessed IDs or placeholder focus.

### Grouped virtual Grid keyboard navigation

For local grouped virtual and explicit remote `virtual.groupedRead`, the
same vertical arrows, PageUp/PageDown and Ctrl/Command+Home/End traverse
the logical stream: group toggle, child header, record, and remote subtotal
footer when enabled. Native Enter/Space still expands or collapses the
focused group button. Keyboard expansion retains focus on the same verified
path after the asynchronous paint; leaving the Grid cancels pending focus.
Record focus and `onNavigate` use the actual typed record identity; group
headers and subtotal footers are focusable controls/rows but never synthetic
record IDs or selection events. Moving through them drops the current-cell
marker and continues as row navigation. Grouped local flattening has no
subtotal rows; remote subtotal rows follow the negotiated logical protocol.
No cross-window range selection, full Kendo keyboard configuration or
arbitrary grouped server protocol is claimed.


Remote virtual Grid record UID: use actual `grid.items()[i].dataset.uid` with `grid.dataSource.getByUid(uid)`. The lease is bounded to currently rendered verified records, separate from ordinary `uidFor`/record handles. See [UID scope and retirement](GRID-UID.md).

### Alpha.109 — DropDownList / ComboBox canonical change

```ts
const parent = createDropDownList('#country', {
  items: [{value: 1, label: 'VN'}, {value: 2, label: 'Other'}]
});
createDropDownList('#city', {
  cascadeFrom: parent, cascadeFromField: 'country',
  dataSource: cities, dataValueField: 'id', dataTextField: 'name',
  change(e) { console.log(this === e.sender, e.previous, e.value, e.source); }
});
```

The Kendo-style option `change(event)` on these two native widgets fires on committed user selection/clear/text confirmation and an actual dependent value reset due to a committed parent value or selected-identity change, including explicit parent API setters. The parent API setter itself remains silent. `source:'cascade'` identifies the dependent exception. A ComboBox exposes displayed text as its native value; `dataValue` and `previousDataValue` preserve typed selected identity even if labels are identical. No event on initial bind, ordinary own value/text/select setters, veto, no-op, uncommitted input, provider rebind/metadata refresh or stale response. After descendant reset, its own `onCascade` metadata precedes canonical `change`; child chains complete before the parent's direct change event. A callback-triggered new commit supersedes stale pending notification. Read-only/disabled direct interaction is not a user commit.

Historical `onChange(value,event)` stays silent on cascade and keeps its explicit native emit opt-in. If both names use different callbacks, each eligible listener receives one event; if the exact same function is registered twice, the direct event invokes the legacy two-argument signature once, while a dependent reset invokes the canonical one-argument signature once. Canonical own API setters are silent even with legacy emit opt-in. Provider loading is independent of committed reset. See [Cascade lifecycle](CHOICE-CASCADE.md), [DropDownList change](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/events/change) and [ComboBox change](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/events/change). This supports the top-level event contract, not jQuery MVVM/ObservableObject or all other widget API behavior.


### Persistent local row pins

`pinnable: true` keeps the existing page-scoped behavior. For persistent pinning of a flat, complete local DataSource, use `GridPinnableOptions<T>`:

```ts
createGrid('#orders', {
  columns: ['id', 'customer', 'amount'],
  dataSource: orders,
  selectable: 'multiple',
  pinnable: {
    top: [51], bottom: [60],
    pinRowLocation: 'both',
    isRowPinnable: ({ dataItem }) => dataItem.amount > 0,
    persist: true
  }
});
```

Top/bottom arrays contain unique stable typed IDs (maximum 20 altogether), including records outside the first page. Object form defaults to `persist: true`; set false for the original page scope. A single-edge `pinRowLocation: 'top' | 'bottom'` restricts both programmatic pinning and the visible single-click toggle; the default both-edge UI cycles top, bottom and unpin. The callback receives a detached record, must return exactly true and cannot mutate the source through that record. Missing, ambiguous, pending-delete or policy-denied IDs refuse a batch atomically; unavailable initial sets are rejected together with `onError`. Unpin remains possible without having to pass the predicate. On source updates, missing/deleted or newly denied persistent pins are pruned; explicitly replacing the source clears all previous pin state. Grouping clears pins. Restoring Grid state re-verifies each ID and side; denied/missing pins appear in `skippedPins`.

Persistent local pinned records are real rendered, unique records from the current complete source, not copies of another page or guessed remote rows. They remain at the requested edges across paging, sorting, filtering and zero matching results. The source page, total, filtered aggregates and page/all export still represent only the actual query; explicit selection export can include an actually selected pinned record. An extra pin has a small marker on its pin button with the tooltip and accessible description “Ngoài trang hiện tại”, without consuming column width. Editing a rendered off-page pin uses its exact local identity. Existing small-viewport pin suspension protects space for other rows.

Persistent mode does not support remote page sources, grouped/virtual layout, cell-range selection or row reorder. Boolean/page-scoped mode remains compatible. The top-level Kendo `pinnable` audit is still partial: it supports more layouts and dedicated pin column/context-menu options. [Kendo pinnable public reference](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/pinnable).


### Atomic authoritative push batches (Alpha.113)

Dùng khi ứng dụng nhận bản ghi **đã commit** từ nguồn sự kiện tin cậy và giữ đầy đủ tập dữ liệu local; không phải cơ chế gửi CRUD lên server. Mỗi batch tối đa 10.000 bản ghi, tất cả cùng thành công hoặc từ chối trước commit. Dữ liệu/ID đã xác thực theo schema, không trùng, giữ phân biệt ID số và chuỗi.

```ts
await ds.pushInsert(0, [orderA, orderB]); // nguồn thứ tự gốc, không phải thứ tự trang đang lọc
await ds.pushMove(0, [ds.record(1)!, ds.record("1")!]); // index-first, thứ tự mảng
await ds.pushMoveAt(2, 1); // index-first ID số, không nhập nhằng
await ds.pushUpdate([updatedOrder, newOrder], { upsert: true });
ds.on('push', function (e) {
  console.log(e.sender === this, e.kind, e.type, e.ids, e.items);
});
```

- `pushCreate(rows)` thêm một hoặc nhiều đối tượng. `pushInsert(index, rows)` chèn nguyên khối tại chỉ số gốc 0-based; chấp nhận object hoặc array, không ghi dirty.
- `pushMoveAt(index, refs)` di chuyển một hoặc nhiều ID/record/handle vào vị trí cuối cùng sau khi rút chúng khỏi nguồn, giữ thứ tự refs. Overload `pushMove(index, record | handle | string | array)` theo kiểu index-first; cặp hai số **luôn** giữ API cũ `pushMove(id, index)`; muốn index-first ID số dùng mảng `pushMove(index, [id])` hoặc `pushMoveAt`. Legacy `pushMove(ref, index)` vẫn dùng được.
- `pushUpdate(rows)` strict: ID không có thì cả batch fail, mặc định tương thích cũ. `{upsert: true}` cho phép thêm ID chưa có (schema tạo record đầy đủ), update record có sẵn theo patch. `pushDestroy(refs)` xóa theo stable ID/record/handle; thiếu/trùng/stale/foreign từ chối cả batch. Empty batch và move không thay đổi thứ tự không phát push.
- Event `DataSourcePushEvent<T>`: `this` và `sender` trỏ DataSource thực. `kind` giữ create/update/destroy/insert/move cũ, `type` là create/update/destroy và move native; insert thuộc type=create. `ids` và `items` snapshot tách rời cho mỗi listener (record trước khi xóa, record sau update/create), đúng thứ tự input; event chỉ sau local commit và xếp hàng theo thứ tự commit kể cả nested push từ change listener. Không đánh dấu dirty, không sync/POST, không phát request; sort/filter/group/aggregate/paging tính lại từ toàn nguồn và UID hiện hữu được bảo toàn.
- Đang có DataSource batch draft hoặc automatic sync thì reject; draft còn nằm trong form Grid trước khi stage không thuộc DataSource, ứng dụng nên trì hoãn push khi `grid.getEditingState().active`. Callback schema làm thay đổi source trong bước chuẩn bị không được ghi đè. Không hỗ trợ suy đoán global aggregate/trang server hoặc ghi vào bounded remote collection; push notification từ WebSocket/SSE nên dùng `await remote.read()` để nhận snapshot có thẩm quyền. Native strict semantics khác vài hành vi tự thêm record Kendo mặc định, không phải ObservableModel/SignalR transport tương thích hoàn toàn.


### Exact Date initialization and bounded seconds entry (Alpha.114)

`value: Date | null` (mặc định null) không phát change lúc dựng widget. DatePicker giữ ngày lịch địa phương (chuẩn hóa về đầu ngày khả dụng, kể cả ngày chuyển DST không có 00:00). DateTimePicker clone **toàn bộ epoch millisecond**, không cắt giây/ms khi khởi tạo, cập nhật bằng Date, focus/blur, xác nhận đúng ngày/giờ đang hiển thị hoặc mở/đóng popup. `value()` trả Date mới; sửa object nguồn hoặc bản sao không đổi widget.

```ts
const picker = createDateTimePicker('#timestamp', {
  value: new Date('2028-02-15T10:30:45.789Z'),
  timeFormat: 'HH:mm:ss'
});
console.log(picker.value()?.toISOString()); // giữ chính xác 2028-02-15T10:30:45.789Z
```

- Default cũ `HH:mm`, `hh:mm tt`, `h:mm tt` vẫn giữ format phút, giờ địa phương. Thêm `HH:mm:ss`, `hh:mm:ss tt`, `h:mm:ss tt` cho nhập tay, mask `dateInput`, parseDate/formatDate và ô thời gian trong popup. AM/PM ASCII, năm Gregorian 0001–9999. Không phải bộ format tùy ý, không xử lý timezone chuyển đổi.
- Nếu người dùng thay đổi text hiển thị, commit chính xác theo độ phân giải nhập (phút hoặc giây, phần không nhập về 0); nếu không thay đổi, giữ nguyên phần dưới độ phân giải và instant DST bị lặp. Chọn ngày khác bằng calendar giữ thời gian trước đó kể cả giây/ms khi khả dụng. Chọn phút/giây khác thì chỉ thời điểm mới theo thao tác đó được commit. Time slot theo phút tối đa 1440 mỗi ngày; modern cadence giây dùng ba cột giới hạn 144 option (Alpha.118), không render 86.400 slot giây. Nhập tay ngoài cadence hợp lệ riêng.
- Min/max tuyệt đối inclusive tới ms; min/max cùng phút vẫn có ứng viên hợp lệ, giữ exact min/max thay vì làm tròn ra ngoài range. Khi hai instant cùng wall-clock do DST, Date được truyền vào giữ đúng instant; text mới ưu tiên occurrence sớm theo JavaScript local Date, chỉ chọn occurrence khác nếu ràng buộc hợp lệ xác định được. Giờ địa phương không tồn tại/rollover vẫn reject; DatePicker cho phép ngày thực có midnight gap nhưng từ chối ngày không tồn tại.
- Grid filter menu lấy Date đã commit và validate thay vì parse lại chuỗi phút, popup editor giữ nguyên timestamp khi sửa cột khác. Initial invalid Date, type sai, blocked hoặc ngoài bounds reject trước khi gắn DOM popup. Thay đổi Date không hợp lệ sau init giữ state, null/default/required và disabled/readonly theo contract cũ. Config.value hai widget được kiểm thử riêng; `timeFormat` vẫn partial vì chưa hỗ trợ mọi locale/custom format.


### General exact positive decimal factor (Alpha.115)

```ts
const amount = createNumericTextBox('#amount', {
  value: 1234.56, factor: 0.25, decimals: 2,
  step: 0.01, culture: 'vi-VN'
});
// Unfocused: 1.234,56. Focused: 308,64.
amount.value(); // 1234.56, raw
```

`factor` nhận Number dương hữu hạn, default 1. Edit là raw nhân factor; khi commit chia chính xác bằng phân số thập phân BigInt. `format` (n/f/c/p/e và custom) vẫn áp dụng giá trị raw khi blur; percent không nhân factor lần thứ hai. Setter số/chuỗi localized, min/max, step, spin event, submit Grid đều tính raw. Mọi bước nhân/chia và bound quantization dùng đơn vị thập phân nguyên, không nhân/chia floating point.

Raw dùng decimals hiện có (0–12), mặc định round half-away-from-zero; `round:false` cắt về 0. Ví dụ factor 3, edit nhập 2, decimals 2 → raw 0,67 và edit vẽ lại 2,01 (hoặc raw 0,66 / edit 1,98 khi truncate). Đây là rounding đã cấu hình, không đổi âm thành dương, không làm tròn hai lần. `restrictDecimals` kiểm tra precision edit suy ra từ raw decimals và scale thập phân canonical của factor; khi paste/IME vượt precision thì reject như trước.

Factor có thể nhỏ đến Number.MIN_VALUE hoặc lớn nếu cặp raw/edit cụ thể vẫn biểu diễn được chính xác trong miền safe Number. Kiểm tra cả hai giá trị trước commit; số gốc hoặc edit không thể bảo toàn canonical decimal, overflow/underflow, factor 0/âm/NaN/Infinity bị từ chối. Text edit locale không bị Intl cắt phần rất nhỏ; input localized tối đa 1024 ký tự, vẫn cấm exponent và grouping sai. Focus/blur không sửa và Grid lưu cột khác không làm thay đổi raw. Khi số gốc Grid không thể biểu diễn ở cấu hình editor, giữ chế độ chỉ đọc và không cho lưu mất precision. HTTP batch chỉ nhận raw đã xác minh, không gửi scaled value.

Không dùng thư viện như Decimal mở rộng kiểu lưu DB; giá trị vẫn Number. Native factor bao phủ scale dương hữu hạn chính xác trong miền Number được nêu, không cam kết đối với scale âm/0 hoặc dữ liệu cố tình vượt miền.

### MultiSelect selectAllChange (Alpha.116)

```ts
createMultiSelect('#customers', {
  items, checkboxes: true, selectAll: true,
  selectAllChange(e) {
    if (!e.defaultAvailable) { e.preventDefault(); return; }
    if (!e.checked && e.selectedCount > 10) e.preventDefault();
  },
  onSelectAllChange(e) { console.log(e.ids); }
});
```

Canonical [selectAllChange](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/events/selectallchange) is synchronous and runs before the header's default select/deselect action. Both `this` and `sender` are the initialized widget. `checked` is the requested next state, not an already committed change. The immutable event exposes `scope:'loaded'|'source'`, eligible `loadedCount`, `selectedCount`, `defaultAvailable`, `defaultPrevented`; call `preventDefault()` or return false to veto. An explicit custom `this.setValue(...)` remains the caller's choice; stale default cannot overwrite it. Source replacement, close/destroy, changed selection or range, and callback exceptions abort default. Item-level veto makes the default batch atomic. No synthetic callback on programmatic `selectAllLoaded()` or `selectAllSource()`; existing `onSelectAllChange` remains post-commit.

Header remains above the scrolling list; checkbox checked/mixed/unchecked, keyboard Space/Enter, focus navigation, and mobile hit area are accessible. The compatibility default is eligible loaded records only: local filtered items, remote current page or verified rendered range, excluding disabled and preserving typed IDs and off-page selections. Maximum 2,000 eligible items per default bulk operation; the application cap applies, including legacy remote 200 when maxSelectedItems is omitted and explicit higher numeric/null limits in Alpha.141; `defaultAvailable:false` lets custom handlers explicitly respond without mutating. No implicit fetch-all, invented IDs, or selection of another provider revision. Opt in to `selectAllScope:"source"` for the documented source-wide action across filtering. Complete local sources support up to 100,000 rows with bounded chip rendering. A complete ordinary remote page or complete cached virtual range (up to 2,000 records) can participate; a subsequent filtered result must retain matching revision and exact member proof. No implicit remote load. Unknown or incomplete remote scope shows unavailable default, and the preventable event allows an application-specific explicit selection. `selectAllSource()` runs the same bounded source-wide action without the pre-event. Chromium desktop and emulated touch actual interactions tested, not physical phone or screen reader.

### Grid rowReorder, selected row blocks (Alpha.117)

```ts
createGrid('#orders', {
  dataSource, columns, selectable: 'multiple',
  reorderable: { rows: true, columns: true },
  rowReorder(e) {
    if (e.newIndex === 0) e.preventDefault();
  },
  onRowReorder(e) { console.log(e.ids, e.newIndex); }
});
```

Canonical [rowReorder](https://www.telerik.com/kendo-jquery-ui/documentation/api/javascript/ui/grid/events/rowreorder) runs before actual user pointer/touch/keyboard movement. Both `this` and `sender` are the Grid. `row`, `rows`, `target` are live owned native table row elements before repaint; do not keep them after the event. `ids` and `rows` arrays are immutable; typed IDs distinguish numeric 1 and string '1'. `oldIndex/newIndex` are the zero-based page-relative positions of the dragged origin row, `oldSourceIndex/newSourceIndex` are the corresponding full local source indexes; `insertIndex` is the block insertion index in the full source **after removing moved rows**. `position` and `source` describe intent. `preventDefault()` or return false vetoes the action. Exceptions, source/query/selection changes, stale rendered rows or a nested default cannot cause a second mutation.

With canonical `reorderable:{rows:true}` and row selection enabled, only selected rows may be dragged. The entire selected block must be on the current page. Multiple selected rows move together in current source order, without duplicate rows or changing selection, totals or aggregates. Keyboard up/down skips other selected rows, moves before/after the next nonselected row, and restores focus to the origin handle. Legacy `rowReorderable:true` still allows unselected row handles, and selected rows form a block when selected; `reorderable:true` still enables columns. Legacy `onRowReorder` fires after committed local move with full-source indices. Programmatic `reorderRow(id,target,'after')` retains its single-row behavior and emits only the legacy post event. The default uses one atomic `DataSource.pushMoveAt`, no replace or outbound CRUD.

Complete local flat unsorted/unfiltered settled page without active editor, pins, dirty batch or virtual/grouping is supported. Cancellation never moves records. Alpha.135 adds group-scoped external event and click-move-click; no automatic external transfer. Server/group/virtual order persistence and all Kendo dropTargets settings remain outside native reorderable; see [external rowReorder and its exact indexes](GRID-LAYOUT.md#sự-kiện-rowreorder-giữa-hai-grid-và-bấm-chuyển-bấm-alpha135). Actual Chromium desktop pointer and emulated touch tested; not physical mobile or other engines.

### DateTimePicker modern interval seconds (Alpha.118)

```ts
createDateTimePicker('#shift', {componentType:'modern', interval:{hour:2,minute:10,second:15}, timeFormat:'HH:mm:ss'});
```

Classic numeric intervals 1–1440 minutes retain existing slot list. Modern object hour 0–23, minute and second 0–59 are independent integer cadences; 0 or omitted hour/minute means every value, second 0/omitted means every second when the time format has seconds, otherwise minute-only. Modern omitted/0 interval uses displayed units; positive numeric interval remains the previous minute alias. Positive second cadence defaults to HH:mm:ss; an explicitly chosen minute-only main input stays unchanged, while its popup exposes seconds. `timeInterval` cannot combine with `interval`. Three dependent lists (maximum 144 options) expose only actual available times; changing components stages a draft, Xong or Enter in the popup input commits the exact Date once. Escape discards. The same selected clock preserves existing milliseconds/fold; min/max validated against actual instants, nonexistent DST hours excluded, later fold resolved within bounds. Off-cadence manual time remains allowed and is not rounded. Actual desktop and emulated touch validated. Native implementation follows [interval](https://www.telerik.com/kendo-jquery-ui/documentation/api/javascript/ui/datetimepicker/configuration/interval) cadence without a proprietary wheel or arbitrary time format.

### Grid fixed leading columns and user lock/unlock events (Alpha.119)

[Mở demo](../native-preview/layout.html?lock-menu=1).

```ts
const grid = createGrid('#orders', {
  dataSource,
  columns: [
    {field:'id', width:100, locked:true, lockable:false},
    {field:'customer', width:180, lockable:true},
    {field:'amount', width:200}
  ],
  columnLock(e) { console.log(e.column.field, e.locked); },
  columnUnlock(e) { console.log(e.column.field, e.previousLocked); }
});
grid.lockColumn('customer');
grid.unlockColumn(1);
```

The [columnLock](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/columnlock) and [columnUnlock](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/columnunlock) callbacks run after an actual user column-menu lock/unlock, with `this` and `sender` equal to the Grid. `column` is detached updated column metadata, `field` identifies it, `locked` and `previousLocked` record the requested leading-region state, `source:'menu'`. Event frozen; mutating detached column data cannot affect the Grid. Explicit `locked`, `lockable` or canonical callbacks activate lock/unlock menu labels and a compact lock marker. `lockable:false` keeps the column in its configured region during user interactions, including generic pin menu actions. Direct API remains available; `lockColumn(fieldOrIndex)` and `unlockColumn(fieldOrIndex)` accept field or zero-based canonical leaf index, including hidden columns. Existing `onColumnLock/Unlock` post callbacks fire on explicit successful API and respective menu action; canonical callbacks do not fire on API, restore, no-op or resize.

Leading frozen columns stay in view through horizontal scroll, head/filter/body aligned. Native responsive policy can suspend **effective** freeze on narrow screens to retain readable body; requested lock remains in column metadata and saved layout and returns automatically when room allows. No change to rows, selection, aggregates or queries and no extra remote read, even far virtual window. No Kendo separate-table implementation copied, no cross-grid state. Old `pinned`-only grids retain Ghim menu and legacy stick callbacks; native sticky methods still share legacy pin model, remain partial. Actual Chromium desktop keyboard/pointer, emulated touch, local/remote/100k virtual proof.

### Grid independent sticky columns (Alpha.120)

```ts
const grid = createGrid('#orders', {
  dataSource, columns: [
    {field:'id',width:90,locked:true},
    {field:'customer',width:280},
    {field:'amount',width:140,sticky:true,stickable:true},
    {field:'status',width:180,stickable:true}
  ],
  columnStick(e) { console.log(e.column.field); },
  columnUnstick(e) { console.log(e.column.field); }
});
grid.stickColumn('status');
grid.unstickColumn(2);
```

[Sticky columns](https://www.telerik.com/kendo-jquery-ui/documentation/controls/grid/columns/sticky-columns) retain normal declaration order and scroll with the other data columns until the left or right viewport edge; scrolling back releases the column to its original position. Independent native two-sided CSS constraints stack multiple sticky columns between fixed legacy pins. Locked/pinned takes precedence and clears sticky. Actual header/filter/body maintain alignment. Responsive effective stickiness may suspend to retain at least 96px body; requested state persists through resizing and saved layout. `getStickyColumns()` reports visible requested/effective columns without pretending an eligible column is currently at an edge.

Opt-in `sticky`, `stickable` or canonical callbacks enable the distinct native model. `stickable:true` permits programmatic and menu change; initially sticky without stickable stays configured. `stickColumn(fieldOrIndex)` and `unstickColumn(fieldOrIndex)` accept canonical leaf index or field, never move the column. Non-opt-in grids preserve previous legacy edge-pin methods including side. User-only `columnStick` and `columnUnstick` are post events with actual sender/this, detached column, sticky/previousSticky and source menu. Legacy post callback remains, no canonical event during programmatic operation, restore or responsive suspension. `lockable` concerns the separate locked region, not stickability. No queries or writes, including remote virtual scrolling.

Native support uses flat column headers, excludes row/detail templates and stacked layout, suspends first grouped sticky column, does not implement column virtualization or proprietary nested header/menu behavior. Actual desktop and touch emulation measured; no physical device or cross-engine claim.

## Shared native input contracts (alpha.121)

[Demo native](../demo/shared-input.html) (serving via npm run demo; static preview also includes this page).

One typed appearance preset can be reused across inputs and Grid built-in value editors / filter value controls, without coupling DatePicker to a choice widget or overriding record/validation semantics.

```ts
import {createDatePicker,createDropDownList,createNumericTextBox,createGrid,
        type InputAppearanceOptions,type WidgetLifecycle,type ValueWidget} from '@hao159/xom-ui-vanilla';
const appearance: InputAppearanceOptions = {size:'large',rounded:'medium',fillMode:'outline'};
const date = createDatePicker('#date',{...appearance,value:new Date(2026,0,1)});
const amount = createNumericTextBox('#amount',{...appearance,decimals:2});
const status = createDropDownList('#status',{...appearance,items:[{value:1,label:'Active'}]});
const controls: WidgetLifecycle[] = [date,amount,status];
controls.forEach(control => control.enable(false));
controls.forEach(control => control.enable(true));
const numberField: ValueWidget<number|null> = amount;
numberField.setValue(12.5); // silent, use setValue(value,true) to emit
const grid = createGrid('#grid',{
 dataSource: orders,
 inputAppearance: appearance,
 columns:[
   {field:'created',type:'date'},
   {field:'amount',type:'number',numericEditor:{decimals:2,inputMode:'decimal'}},
   {field:'status',items:[{value:1,label:'Active'}],inputAppearance:{rounded:'full'}}
 ],
 filterMode:'both',editable:{mode:'popup'}
});
```

- `InputAppearanceOptions`: `size`, `rounded`, `fillMode`, `inputMode`. Same runtime validation and DOM token application across DatePicker/DateTimePicker, NumericTextBox, DropDownList/MultiSelect/AutoComplete/ComboBox. Keep normal responsive constraints (e.g. non-searching choice forces `inputMode:none`; mobile choice sizing).
- `InputFieldOptions` adds `label`, `placeholder`, `disabled`, `readonly`. Native input component types extend this contract without inheriting incompatible configuration or event callback signatures. `WidgetLifecycle` and `ValueWidget<V>` are structural, not a new universal class. Only date and numeric widgets implement `ValidatedValueWidget<V>`. `WidgetValueChangeEvent` describes typed actual sender/previous/value/source; each component keeps its own committed semantics.
- Grid `inputAppearance` merges grid default then per-column `inputAppearance`, then explicit `numericEditor.inputMode` or the input mode of a dateEditor/dateFilter preset. Applies to built-in value fields in filter row/menu and popup/inline/incell editors (including plain input fallback), not toolbar, pager, operator selector or distinct checkbox list. The Grid retains its own labels, source, typed values, required checks and filter/CRUD policy. Unknown keys, accessors or invalid tokens in appearance presets are rejected before binding. Input changes are detached snapshots; mutating caller objects or `getColumns()` results cannot alter existing controls. No appearance state is serialized with Grid data/layout.
- Share an externally owned `DataSource` intentionally when several controls consume the same records. Local choices subscribe to committed full local rows; remote choices capture a verified bound query scope and use bounded independent `readQuery` for their own filters/pages. Their term, pagination and cancellation do not mutate Grid descriptors/snapshot or other widgets. Destroy consumers independently; app owns external source disposal. Do not put dataSource into a common appearance preset.
- Future Scheduler/TreeView/ListView/Chart should compose only appropriate shared interfaces and DataSource/Theme/Popup services, not inherit form-only or Grid-specific options. This is an extensibility foundation, not a claim those components or all Kendo API options are implemented.

### Live field options (alpha.122)

```ts
import type {FieldConfigurable,InputFieldPatch} from '@hao159/xom-ui-vanilla';
const fields:FieldConfigurable[] = [date, amount, status];
const compact:InputFieldPatch = {size:'small', rounded:'full', fillMode:'flat'};
fields.forEach(widget => widget.setFieldOptions(compact));
fields.forEach(widget => widget.setFieldOptions({readonly:true}));
fields.forEach(widget => widget.setFieldOptions({readonly:null,size:null,rounded:null,fillMode:null}));
date.setOptions({label:'Ngày giao'}); // same explicit field-only subset
console.log(date.getFieldOptions()); // detached requested field state
```

Supported across all seven native inputs: size, rounded, fillMode, inputMode, label, placeholder, disabled, readonly. Omitted or undefined retains the current setting; null resets to the component default (interaction flags false). Strict patch accepts plain own data properties only, rejects unsupported names, accessors, invalid enum/flag/text before touching state. A valid patch does not replace the widget/native input, query, committed value, callback or data source. Appearance-only updates preserve the active draft, selection, composition and open popup, including actual adaptive dialog title/style. State changes that disable/restrict user interaction close the popup even with a normal closing veto, cancel outstanding choice search, and retain committed data; uncommitted dropdown/multi search is dismissed as in native close, text-input drafts preserved without committing them. State flags reflect requested user settings; cascade may independently block a choice. Theme and special keyboard hints still apply. Text labels/hints are literal, maximum 1024 characters. Use existing enable/readonly methods if only changing one flag; destroyed widgets reject new patches. Getters return detached requested fields, not live DOM or private configuration.

**Compatibility boundary:** DatePicker and DateTimePicker now expose `setOptions` for the same explicit subset, not arbitrary dynamic format/range/value/calendar configuration. Official [DatePicker setOptions](https://www.telerik.com/kendo-jquery-ui/documentation/api/javascript/ui/datepicker/methods/setoptions) and [DateTimePicker setOptions](https://www.telerik.com/kendo-jquery-ui/documentation/api/javascript/ui/datetimepicker/methods/setoptions) accept broader options and may reset an initial value or recreate the component. Native deliberately preserves current value and instance; those audit rows remain partial. Existing A121 ValueWidget structural interface unchanged; opt-in `FieldConfigurable` / `ConfigurableValueWidget<V>` adds live configuration. Grid still uses construction-time appearance presets for its owned controls; this API is for widget instances, not an arbitrary Grid reconfigure command.


### Grid date/time input presets (alpha.123)

Use the same native DatePicker/DateTimePicker options for the Grid values you edit and filter, without embedding a different component or a framework-specific editor callback. [Interactive shared input demo](../demo/shared-input.html) includes a toggle for the date presets.

```ts
import {createGrid, type GridDateInputOptions} from '@hao159/xom-ui-vanilla';
const dateFilter:GridDateInputOptions = {
 format:'yyyy-MM-dd', timeFormat:'HH:mm:ss',
 componentType:'modern', interval:{hour:1,minute:5,second:5}
};
createGrid('#orders',{
 dataSource: orders,
 columns:[{
   field:'scheduled', type:'datetime', title:'Ngày giờ',
   required:true,
   dateEditor:{...dateFilter, dateInput:true, autoCorrectParts:false,
     autoAdjust:false, min:new Date(2028,0,1),max:new Date(2028,11,31,23,59,59,999)},
   dateFilter, // independent: don't constrain searching historical records to editor bounds
 }],
 filterable:{mode:'both',extra:true}, editable:{mode:'popup'}
});
```

- Supported plain-data subset: componentType, dateInput, autoCorrectParts, autoAdjust, autoFill (DatePicker only), min/max, format, culture, firstDayOfWeek, parseFormats, weekNumber, disableDates (array of Date, up to 3660), and inputMode. DateTime columns also accept interval (number or modern hour/minute/second), timeInterval, timeFormat, startTime/endTime. Same supported formats and calendar semantics as the actual native widgets, including default correction within segmented mode; set autoAdjust:false and autoCorrectParts:false when strict rejection is desired.
- Independent `dateEditor` and `dateFilter` apply to popup/inline/incell editors and row/menu (both conditions) filters, respectively. Omission retains default formats. Grid and column appearance defaults combine before explicit inputMode in each preset. Grid always controls accessible label, current typed value, requiredness, filter operator, callback and source. Date-only versus DateTime selection depends on the column type, not its displayed format. No choice/suggestion override, arbitrary callback, provider, HTML or popup config in these presets. Existing display cell formatting is unchanged; use the existing column format/render callback if needed.
- All supplied options are detached before binding: own data properties, finite Dates, bounded dense arrays, strict cadence/format/bounds validation via native controls. Accessors and invalid inputs rejected before UI binding; snapshots returned by getColumns() may be edited without affecting Grid. Presets are construction options, not serialized layout state.
- Actual typed Date values are preserved exactly on an unchanged editor/filter, including hidden seconds/milliseconds and a preexisting date-only civil day's time. A changed DatePicker produces the selected civil day, DateTimePicker produces its committed instant. An existing editor value that is not a valid compatible Date (e.g. a wrong source type or outside the configured editor range) is visibly read-only and blocks saving that edit rather than silently replacing it with null or clamping it; cancel preserves the source. An incompatible prior filter is marked and retained until the user explicitly chooses a new valid filter or clears it. Public setColumnFilter() synchronizes the opted-in date filter row; a vetoed row selection restores its previous committed input. Once shown, a date validation message in a configured Grid field retains its occupied height when corrected, preventing a blur commit from moving the next control out from under the user's click. No source parsing inference: use a DataSource typed schema/explicit transport adaptation when the backend supplies strings. Local and remote filter conditions submit typed Date values, JSON transports serialize their exact ISO timestamps. Invalid values do not submit a filter query.
- Compatibility boundary: inspired by Kendo Grid [columns editor configuration](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/columns) and [filterable.ui / cell](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/columns/filterable). This native declarative subset is not arbitrary framework-specific editor/template callbacks and does not implement every nested Kendo Grid option. Audit rows remain partial.


### DropDownList with separate popup filtering (alpha.124)

```ts
const picker = createDropDownList('#product',{
 dataSource: products, dataTextField:'name', dataValueField:'id',
 value: 2, label:'Sản phẩm',
 filter:'contains', filterPlacement:'popup',
 filterTitle:'Tìm sản phẩm', debounceMs:250, adaptiveMode:'auto'
});
console.log(picker.filterInput); // native HTMLInputElement, not jQuery
await picker.search('trà');
console.log(picker.value()); // still the committed typed ID until selection
```

[Demo: independent dropdown search](../demo/choice-search.html). `filterPlacement:'popup'` is opt-in; the default inline search preserves existing native consumers. Only filterable DropDownList supports the popup placement; invalid placement or filter:'none' combination rejects before DOM binding. The primary display is a read-only selector with no soft keyboard; one actual search input in the popup or native mobile adaptive dialog accepts text. The committed display and typed value remain unchanged even if the result no longer contains that item. Click/tap, Enter, Space and arrow navigation operate on real loaded options; Escape discards search without committing, normal close veto remains available, outside click does not steal focus. The popup filter's actual title and accessible name use filterTitle when supplied, otherwise a localized search label. `filterInput` returns the actual HTMLInputElement with filtering enabled (inline input in compatibility mode, separate DOM input in popup mode); undefined for unfiltered/other controls or destroyed instance. `setFieldOptions` applies appearance and requested inputMode to the independent filter, while display remains read-only with inputMode:none. The same native search element survives appearance changes.

Actual local and bounded remote page/range paths retain minLength, debounce, filtering veto, typed identity, stale/abort and current accepted revision. IME suspends prior pending query/selection until composition completes, and redundant final input does not double-query. Closing clears the separate draft, cancels pending reads, and restores the committed display. Disabled/readonly/cascade/source lifecycle stays under the owning widget. Programmatic search uses the actual filter and is immediate, not a value commit. No fetch-all, arbitrary HTML, jQuery or proprietary runtime.

This closes the documented purpose of Kendo [filterTitle](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/filtertitle) and [filterInput](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/fields/filterinput) in native DOM terms. Default filter/placement behavior and arbitrary proprietary nested options intentionally differ: explicit filter none or popup placement when migrating as needed. The broader filter configuration remains partial.


### NumericTextBox live numeric options (alpha.125)

```ts
const amount = createNumericTextBox('#amount',{
 value:1234.56, min:0, max:2000, decimals:2, step:.01,
 culture:'vi-VN', format:'n2'
});
amount.setOptions({culture:'en-US',format:'c2',currency:'USD',
 decimals:3,step:.005,factor:2.5,label:'Unit price',size:'large'});
console.log(amount.options.value);    // 1234.56, raw value unchanged
console.log(amount.options.factor);   // 2.5, edit scale only
// For example: focused 3086.4, blurred $1,234.56.
amount.setOptions({min:null,max:null,currency:null,format:null,factor:null});
// setValue is the deliberate silent-by-default raw value setter; not part of setOptions.
```

[Interactive demo: switch numeric configuration](../demo/numeric-options.html).

- `options` is an effective detached object: current committed raw value, min/max, step, precision, factor, supported format/culture and grouping, rounding/decimal/autoAdjust settings, current disabled/readonly flags and native defaults, plus cloned adornment configuration. Locale formatting uses Intl locale resolution; the configuration holds the requested culture (default vi-VN). The public field is a native read-only property; modifying a returned snapshot or its cloned DOM cannot mutate the widget. Callback references are retained, never invoked by reading. Existing `getOptions()` remains the detached requested configuration snapshot; in particular its original value option is not a current-value getter. Use `value()` or `options.value` for current committed raw value.
- `NumericOptionsPatch` supports min, max, step, decimals, factor, format, culture, useGrouping, currency, round, restrictDecimals, autoAdjust and the existing shared InputFieldPatch appearance/interaction properties. Omission or undefined leaves an option unchanged; null resets to its component default (min/max cleared). Changing culture, format or scale affects presentation and subsequent editing, never recalculates the committed raw number. For all exact formats see previous NumericTextBox sections; arbitrary Kendo format patterns remain unsupported.
- The whole patch is validated before modifying existing state or DOM. Unknown properties, accessors, invalid range/format/locale/step and mixed invalid field settings reject. Declared scalar formatter options are validated without coercing objects at construction as well. Current value must remain exactly representable at the new decimal precision, inside the new bounds and exactly safely scalable using the same BigInt rational pipeline as the constructor; changing step/precision/round must not silently quantize the step. Old legacy method/constructor semantics are unchanged. A display format may round visually (e.g. c2 displays 1234.575 as $1,234.58) without changing the raw value.
- A genuine numeric settings change during a dirty draft or IME is rejected, not reinterpreted/committed with another culture or scale. Finish the existing edit or explicitly restore with setValue first. No-op numeric changes and shared field-only patches preserve the draft and caret. Accepted changes keep the same input/spinner, focus, and relative selection when reformatted; requested disabled/readonly behavior still applies. No configuration event masquerades as a user value change or spin. Subsequent actual input/spin uses the new options (including explicit rounding and autoAdjust behavior).
- This closes the documented read purpose of Kendo [NumericTextBox options](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/fields/options) in a native safe snapshot. The new setOptions is a bounded native runtime subset, not arbitrary replacement of constructor config: `value`, spinner/affix templates, callbacks and providers are not accepted. Full proprietary custom formats/affix options remain partial. No changes to Grid's raw typed money, data source or server mutation/storage behavior.

### Tùy chỉnh menu cột (alpha.126)

Menu sort/filter độc lập, nhóm/sort checkbox, cờ từng cột, nhãn literal, adaptive mode. Xem [hướng dẫn và giới hạn](GRID-COLUMN-MENU.md).

### Thanh lệnh Grid theo nghiệp vụ (alpha.127)

`toolbar` nhận mảng hoặc object items; typed built-ins, custom action với sender/name/signal và nhóm lệnh. Xem [hướng dẫn và giới hạn](GRID-TOOLBAR.md).

### Bộ ngôn ngữ lựa chọn dùng chung (alpha.128)

`ChoiceMessages` cung cấp đầy đủ các khóa messages công khai của bốn choice widget, có preset `GridOptions.choiceMessages` và override `GridColumn.choiceMessages`. Xem [hướng dẫn và giới hạn](CHOICE-MESSAGES.md).

### Vẽ lại popup lựa chọn

Cả bốn choice widget hỗ trợ `refresh({read:false})` / `repaint()` để cập nhật mẫu từ dữ liệu đã tải, không gọi HTTP hay reset term/trang/scroll. Chọn `refreshMode:'repaint'` để `refresh()` có hành vi Kendo. Mặc định cũ vẫn reload. [Hướng dẫn](CHOICE-REFRESH.md).

### Áp dụng toàn bộ truy vấn

`ds.queryData(options)` thay toàn bộ descriptor, nhận page/pageSize và object/array sort/group/filter/aggregate; một ordinary remote request, Promise reject error/veto/stale. `ds.query` getter và `setQuery` partial giữ nguyên. Bỏ paging dùng kích thước trang gốc thay vì tải không giới hạn. [Hướng dẫn](DATA-QUERY.md).

### CSV có giới hạn

Xem [Grid CSV](GRID-CSV.md) cho `csv` nested options, `saveAsCSV`, raw `exportCsv`, selected, `toCsvWithReport` và opt-in remote toàn tập đã xác minh.

### Alpha.132 · Groupable settings, per-column aggregate and verified group footer

`groupable: boolean | GridGroupableOptions` supports object `enabled`, default `sort.dir`, text-only `messages`, native `footer` and `showFooter`. Object enables group panel unless explicitly disabled; legacy boolean/menu semantics retained. `GridColumn.groupable` accepts direction override, `aggregates` requests exact count/sum/average/min/max for **new UI groups**, without modifying explicit existing descriptors. `GridColumn.groupFooterTemplate` takes a detached `GridGroupFooterContext<T>` and renders literal text or cloned detached Node. Full filtered group counts and requested aggregates come from the whole local group tree or verified server page group metadata, never page-only sums. Conventional record paging (including nested groups). Missing metadata fails closed. Explicit footer config incompatible with virtual, logical groupPaging and stacked layout. See [Grid group totals](GRID-GROUP-TOTALS.md) for all options and an actual local/HTTP demo. Custom comparator, sticky groups in logical/virtual/stacked modes and executable Kendo templates remain partial.


### Sticky group headers and footers (Alpha.133)

`GridGroupableOptions.stickyHeaders` and `stickyFooters` independently opt into the actual owned conventional grouped table rows following vertical scroll. Default false. Footers require configured verified group footers. Nested groups are bounded to four pinned levels, 4,096 page groups and available viewport height; natural rows remain available. No clones, provider reads, new logical slots or page-only totals. Supports pointer/touch/keyboard collapse and horizontal pan. Nonvirtual column layout only; not logical groupPaging or stacked. [API details and local/HTTP demo](GRID-GROUP-TOTALS.md#ghim-nhóm-khi-cuộn-alpha133).


### Shared localized date messages (Alpha.134)

`DateMessages.dateInput` and `weekColumnHeader` localize native mask placeholders and provide an accessible week-column description; no change to typed Date parsing or runtime format. `GridOptions.dateMessages`, `GridColumn.dateMessages`, `GridDateInputOptions.messages` compose exact per-key overrides; purpose config wins. Native popup Save commits current widget drafts then validates form/widget/application constraints before any mutation. [Details/demo](DATE-SEGMENTS.md#nhãn-phần-nhập-và-số-tuần-alpha134). Weekday token and complete Kendo format/DateInput remain partial.


### Grid external rowReorder (Alpha.135)

`GridReorderableOptions.rows: boolean | GridRowReorderOptions` permits explicit `{clickMoveClick:true,dropGroup:'orders'}` in both locally eligible Grids. The destination's canonical `rowReorder` event supplies actual source row(s), `sourceGrid`, detached `records`, `ids`, `external:true`, `oldIndex:-1`, destination page/full insertion index, and veto. No external DataSource mutation or HTTP default. Without a matching group and destination callback, nothing is dispatched. Same-grid default and programmatic legacy post unchanged. [Complete scope, actual demo and application-owned transfer contract](GRID-LAYOUT.md#sự-kiện-rowreorder-giữa-hai-grid-và-bấm-chuyển-bấm-alpha135).

### Native Excel/PDF instance export (Alpha.136)

Register the optional report engine with `enableGridReports(grid)` from `@hao159/xom-ui-vanilla/reports`. `GridOptions.excel/pdf` accept the shared `GridReportConfig` (`scope`, `allPages`, `remoteAllLimit`) plus independent Excel/PDF formatting. `grid.saveAsExcel()` and `grid.saveAsPDF()` download actual files; `download:false` or veto returns bytes without downloading. The PDF event exposes the same operation Promise. The legacy free functions and callbacks remain supported. Verified nonvirtual remote all-pages must opt in to an explicit 1–10,000 record cap and at most 250,000 cells; no unbounded provider read, stale download, hidden-column default or workbook/drawing compatibility claim. [Detailed contract and demo](REPORTS.md#instance-methods-saveasexcel--saveaspdf-alpha136).

## DataSource — subscription push

`transport.push`, `getPushState()`, `holdPush()`, `retryPush()`, `remotePushEnabled`, `isPushRefreshing()`. Xem [Data push](DATA-PUSH.md) về lifecycle, giới hạn và ví dụ kết nối.

## NumericTextBox — custom display & Grid exact filter

[Numeric format](NUMERIC-FORMAT.md): `NumericDisplayOptions`, `createNumericFormatter`, `rejectRoundedInput`, `GridNumericFilterOptions` và `GridColumn.numericFilter`. Display-only, không làm tròn ngưỡng lọc raw, không thay đổi factor/precision.

### Alpha.139 — InputAdornment dùng chung

Native NumericTextBox và các Choice dùng cùng InputAdornment (text/icon/template/separator/render). render(ctx) DOM mới có signal/getState/own(widget), lifecycle chủ/con, thay đổi trạng thái an toàn, form tách riêng; không tự thay đổi giá trị raw hay chạy HTML. Xem [hướng dẫn](INPUT-ADORNMENTS.md) và demo/input-adornments.html. Không nhận mọi tên icon hoặc template HTML Kendo.

### Alpha.142 — strict localized date formats

DatePicker/DateTimePicker format, parseFormats và culture dùng chung grammar Gregorian có đúng một ngày, tháng, năm yyyy hoặc yy (Alpha.151), tùy chọn thứ; mẫu có tên tháng/thứ theo Intl. Helper pure Date có culture và twoDigitYearMax tùy chọn; Grid dateEditor/dateFilter dùng chính widget native. Commit nhập tay cùng ngày giờ hiển thị giữ epoch-ms; setter chuỗi programmatic dùng độ chính xác của chuỗi như trước. [Token, giới hạn và demo](DATE-LOCALIZED.md). Không hỗ trợ mask chữ, timezone tokens hay mọi format Kendo. Giữ partial.


Alpha.146: `ComboBoxOptions.index` / `whenInitialSelection()` support explicit bounded callback reads, verified page/range and local binding, reuse the first eager response, and preserve typed selection and lifecycle cancellation. [Initial index contract and demo](CHOICE-BINDING.md).


Alpha.147: `ChoiceOptionLabelContext`, `ChoiceOptionLabelTemplateContext`, `ChoiceValueTemplateContext`, `ChoicePresentationOptions`, `getOptionLabel()`, `GridColumn.choiceEditor` and boolean `choiceFilter`. [Mapped labels and safe templates](CHOICE-ADORNMENTS.md).


### Alpha.148 · Group header templates and aligned per-column totals

`GridColumn.groupHeaderTemplate` owns the group label beside the real toggle; hidden grouping fields retain their template. `groupHeaderColumnTemplate` renders aligned native leaf cells and uses first-visible-column priority only when the active group column has no header template. Typed detached `GridGroupHeaderContext<T>` provides full verified path/count/requested aggregates and per-declaring-column values, never page-only sums or unbounded items. Literal strings and bounded inert detached Node formatting only. Single-label template also works with verified logical/virtual group entries and conventional sticky headers. Aligned cells: conventional or ordinary logical nonvirtual columns, including pins/hide/reorder; not virtual/stacked/stickyHeaders. [Details and actual HTTP demo](GRID-GROUP-TOTALS.md#mẫu-header-và-tổng-theo-cột-alpha148).

### ComboBox field value (Alpha.149)

`createComboBox(host,{valueMode:'field',value:0,name:'product',...})` returns typed `ChoiceWidget<ChoiceValue|null>`. `text()` is independent, `getFieldValueState():ComboBoxFieldState` reports selected/custom/empty/pending, `await setFieldValue(id)` verifies one typed remote ID through explicit resolver. See [typed binding guide](CHOICE-BINDING.md#combobox-id-thật-alpha149). Legacy ComboBox still returns text.

### Two-digit Gregorian year (Alpha.151)

`format:'dd/MM/yy'`, optional `twoDigitYearMax:2099` on DatePicker/DateTimePicker and scoped Grid dateEditor/dateFilter. Default pivot 2029; public `parseDate(raw,format,withTime,timeFormat,culture,twoDigitYearMax)`. Actual historical user edits keep full year when yy unchanged, explicit full-year parse format or calendar changes it. See [date grammar](DATE-LOCALIZED.md).

### Schema wire aliases (Alpha.152)

`DataField.from?: string` maps a top-level model field from an own-property wire path; typed normalization, validation and identity remain canonical. `RecordSchema.toWireRecord(partial)` and `DataSource.toWireRecord(partial)` return only the supplied fields as detached wire DTOs. `RecordSchema.toWireQuery(query)` and `DataSource.toWireQuery(query?)` map named descriptors without mutating or reading the source. Use explicit `transport.parameterMap`/per-operation mapper and a narrow allowlist for writes; no automatic ID/receipt/transport mapping. Read groups and aggregates normalize their explicit wire field names. [Full path/DTO limitations and HTTP example](DATA-SCHEMA.md#alpha152--ánh-xạ-tên-trường-api-rõ-ràng-from).

### Grid global column menu and tabs (Alpha.153)

`GridColumnMenuOptions.componentType` supports classic, modern and tabbed native layouts; `autoSize` and `clearAllFilters` give opt-in bulk fit and Grid-owned filter/search clear. `toolbar:['columns']` opens grouped global visibility. Only verified rendered widths are fitted; hidden/fixed columns excluded; external DataSource base remains exact during global clear; veto and stale source protected. [Guide](GRID-COLUMN-MENU.md#alpha153--menu-theo-tab-và-công-cụ-toàn-bảng).

### Alpha.154: nested pager initialization and distant pages

`pageable:{pageSize:20, adaptiveMode:"auto", buttonCount:5, messages:{morePages:"Thêm trang"}}` initializes an owned array/config source without an extra read, while an explicit DataSource pageSize or supplied instance retains ownership. More-page buttons navigate to the nearest unseen numeric page; the existing onPage veto and authoritative bounded query apply. On touch the numeric and more-page targets are at least 44×44. The page-size popup can opt into its own adaptive sheet. No unbounded All, no full standalone Pager or arbitrary template parity. [Public migration reference](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/pageable).

### Alpha.155: calendar footer shortcuts

`footer:{actions:[{label:"Hôm nay",days:0},{label:"Ngày mai",days:1},{label:"Xóa",clear:true}]}` works for DatePicker and DateTimePicker, including Grid dateEditor/dateFilter. 1–8 detached plain-data actions; exactly one of days (relative to local today, ±3660), date (absolute calendar day), clear:true. DateTime day selection keeps the previous time precision when valid, otherwise uses the existing bounded available-time selection. Bounds, excluded days, required clear, closing veto, disabled and stale DOM guards apply. Text is literal. No proprietary template grammar or action callbacks. Existing footer false/string/function behavior remains.

### Alpha.156: native retained record choice templates

`retainRecords:true` explicitly opts into detached original records from mapped local or native remote DataSource. Remote records are retained only for accepted bounded page/range results and verified selected labels; no extra query, no fetch-all, no public Choice mutation. `template(item,context)`, `itemTemplate(item,context)` and MultiSelect `tagTemplate(item,context)` now expose `context.record`, `sender`, `index`, `kind`, `selected`, `disabled`. First projected Choice unchanged. Existing `getRecord(id?)` and DropDownList valueTemplate model now work for verified remote selections too. Context.record is undefined for raw projected choices, opted-out, unresolved, gated, failed, stale or evicted nonselected records. Never pass raw record objects through the generic transport. No arbitrary HTML strings or Kendo observable models. See [Choice DataSource](CHOICE-DATASOURCE.md).

### Grid editable confirmation

`editable: { confirmation: true | false | string | ((row) => string), confirmDelete?: string, cancelDelete?: string }`.
Mặc định vẫn yêu cầu xác nhận. Callback nhận bản sao tách biệt của dòng hiện tại và trả text, không HTML; nhãn có thể dịch riêng. `false` bỏ hộp xác nhận ban đầu, không bỏ veto `onRemove`, kiểm tra quyền/capability, mutation hoặc lỗi. Nếu callback xóa remote do app quản lý thất bại, hộp retry hiển thị lỗi và giữ mutation ID. Khi dòng thay đổi trong lúc xác nhận, chọn lại dòng. API `removeRow` và menu/command dùng cùng đường xóa. Không phải cấu hình Kendo Window/template hoặc xác thực quyền backend.

### Đọc record gốc từ choice

Với `retainRecords:true`, `dataItem(indexOrNode, {record:true})` đọc bản sao record gốc được giữ lại (truyền `undefined` để đọc item được chọn); `dataItems({record:true})` trả record đã xác minh của các mục đang chọn theo thứ tự ID được chọn. Mục chưa giải được bị bỏ qua, không gọi mạng; dùng `resolveSelection` / `getRecord` khi ứng dụng cần xác minh từng ID. Index và DOM node chỉ có ý nghĩa trong kết quả hiện hành, không đọc ngoài cửa sổ cache hay scope. Không có opt-in thì kết quả raw là undefined/[]; mặc định `dataItem()` và `dataItems()` vẫn là Choice. Không phải ObservableObject của Kendo.

### Grid quyền thao tác chỉnh sửa native

`editable: 'popup' | 'inline' | 'incell'` là shorthand cho mode. Boolean true vẫn giữ popup mặc định của Xóm UI. Object `editable: {mode:'incell', readonly:true, update:false, destroy:false}` khởi tạo khóa sửa; `enableEditing()` mở khóa nhưng không thay đổi update/destroy. `update:false` chặn sửa bản ghi, sửa ô, replace paste và fill; `destroy:false` chặn xóa. Tạo mới vẫn hoạt động nếu có quyền/capability tạo hiện hữu.
Khác Kendo, native policy áp dụng cả API Grid như editRow/editCell/removeRow/pasteSelection/fillSelectionTo để tránh đường tắt vô tình. DataSource của app vẫn là API độc lập; chính sách này không thay thế phân quyền máy chủ. Retry/sync/cancel các thay đổi đã stage không bị xóa do thay đổi UI. Các cấu hình khác như Window/template chưa tương đương.

### Selected row height
With selectable: 'multiple' and resizable: { rows: true, columns: true }, drag a selected row handle or press its arrow keys: all selected rendered rows use the same bounded height. Double-click fits each selected row individually. A resize on an unselected row affects only it. Capacity validation is atomic, and no server read or write is needed. Persisted selections outside the current page are untouched. Virtual/stacked rows remain fixed.

Grid legacy mobile accepts false, true or 'phone'. true enables viewport-based adaptive rendering, phone forces native bottom sheets regardless of viewport; explicit adaptiveMode overrides this migration shorthand. Shared widgets, pager and column menu also support adaptiveMode: 'always'.

Shared Popup animation: independently specify open/close false or duration plus composable fadeIn/fadeOut, zoom:in/zoom:out, and slideIn/slideOut directions. Only supported phase-appropriate distinct effects accepted. Reduced motion disables animation and adaptive sheet dismissal is immediate.

Grid scrolling: `scrollable:false` expands the current page into normal document flow, retaining horizontal overflow containment for narrow layouts. `scrollable:true` retains the fixed height viewport. `scrollable:{virtual:true}` and `scrollable:{virtual:"rows"}` use the existing bounded row virtualization; conflicting settings, column virtualization and endless mode reject explicitly. Sticky group layout requires a fixed viewport.

Alpha.181: `await combo.setVerifiedValue(id)` for `valueMode:"field"` loads a verified bounded first page when unbound or filtered, optionally resolves one exact typed ID, and commits silently. Missing/disabled IDs leave prior selection unchanged; `setFieldValue` remains the direct resolver-only path, `setValue` the loaded-ID setter, and custom text uses `text`. Legacy text ComboBox unchanged.

Alpha.182: mapped ComboBox supports `verifyInitialValue:true` with `value` and `whenInitialSelection()`; a pending value remains null until the authoritative bounded selection succeeds; missing or disabled ID stays null. `autoBind:true` does not duplicate initial reads. Exact typed identity and cascade scope preserved; legacy defaults unchanged.

Alpha.183: DropDownList `indexMode:"dropdown"` enables zero-based dropdown positions including optionLabel at position zero and default first selection. `select()` and `select(index|ownedNode|predicate)` use the same positions; deferred unbound selects do not fetch; a predicate is confined to the currently verified nonvirtual page. `dataItem(index)` stays a data index. Legacy default `indexMode:"data"` unchanged, option label remains a null sentinel. Matrix 476 native / 118 partial / 22 N/A.

Alpha.184: `bindingValue({record:true})` and `subscribeBinding(listener,{record:true})` give DropDownList/MultiSelect native primitive-vs-whole-record model projection, with `retainRecords:true` on mapped DataSource. Primitive IDs are exact typed values, record arrays preserve selected order and remain unavailable until every requested record verifies. Detached full records update on non-label source changes without emitting a widget change. Existing projected Choice binding unchanged.

Alpha.185: the explicit raw binding path also supports AutoComplete and ComboBox: AutoComplete primitive value is its text, ComboBox primitive retains selected typed ID and custom-text policy. Whole verified model is detached, preserves typed selection and active draft/caret on same retained local DataSource updates, clears after removal, and remote failure/recovery invalidates/restores object subscription. Legacy no-options binding retains its prior behavior.

Alpha.186: AutoComplete/ComboBox `suggest:true, suggestMode:"commit"` immediately commits the first enabled verified matching prefix (mapped ComboBox exact typed selected ID), while selecting the completion suffix for continued typing. Active token preserves following tokens; stale reads and nonprefix matches never commit. Automatic commit is silent for change callbacks; native binding observes the committed value. Default `suggestMode:"preview"` preserves old uncommitted suggestion behavior. Matrix 482 native / 112 partial / 22 N/A.

Choice openMode: "reuse" includes the verified unfiltered first revisioned range (see CHOICE-BINDING.md).

DropDownList optionLabelMode: "whenData" supports a data-aware mapped empty label; actual null sentinel is always distinct from a genuine empty business ID.

### Alpha.190: SVG input adornments

NumericTextBox, AutoComplete, ComboBox and MultiSelect accept a bounded literal SVG snippet in prefixOptions.icon or suffixOptions.icon. A detached XML parser and the existing decorative SVG allowlist reject external references, script, event attributes, malformed XML, oversized input and escaped CSS URLs before mounting. Native icon names/descriptors and existing SVG DOM inputs remain unchanged.

### Alpha.191: structural adornment template descriptors

Set prefixOptions.template or suffixOptions.template to an explicit object with a single html string field, or return that descriptor from the existing template callback. The detached structural template is validated before insertion, clones inert presentation nodes, and rejects accessor properties, markup with external assets, executable expressions, or conflicting render factories. Bare strings and bare callback-string results still display literally.

### Alpha.192: explicit HTML migration for prefix and suffix

For NumericTextBox, AutoComplete, ComboBox and MultiSelect, a literal structural HTML string (or a callback returning a string) can be passed with templateMode: 'html'. Icon accepts original names, outline/solid/duotone descriptors, validated SVG DOM, or bounded SVG snippets. Separator defaults to true; false removes it. The default string mode is still literal text. templateMode cannot be mixed with htmlTemplate, text or render. Use render(ctx) with a fresh detached native DOM node for interactive actions and owned native child widgets. HTML is bounded and allowlisted, not a proprietary expression interpreter. No commercial icon registry.

**Alpha.202: native Grid binding ownership.** `dataSource:{data:rows,pageSize:20}` and `dataSource:{transport:{read:{url:"/orders",method:"POST"}},pageSize:20}` create a Grid-owned native source. Plain own option data only; unknown keys and accessors rejected. Grid disposal and failed initial construction clean owned sources, not caller-supplied instances. 

**Alpha.203–204: native Choice source lifecycle.** The four Choice widgets accept a native inline `DataSourceOptions` configuration and expose the actual `dataSource` / `getDataSource()`. Native configuration replacement uses `setDataSource({data:rows})` or `setDataSource({dataSource:{read:provider}})`. The latter is the unambiguous native callback form; the legacy bare `read` remains a Choice reader. In-flight requests are canceled on successful replacement, invalid preflight leaves the current source untouched, and only widget-owned sources are disposed.

### Alpha.208: native unfiltered prefix migration

Explicit `filter:'none', unfilteredSearch:'prefix'` on DropDownList and ComboBox adds local prefix navigation without narrowing the underlying list. DropDownList `search(term)` silently selects the first available prefix; keyboard entry from a closed control opens the real option before selection, so cancellable native selection is respected; on an open list, keyboard prefix focuses and Enter commits. ComboBox `search(term)` and typed input highlight the first available prefix without replacing draft text; unmatched custom text still commits normally. No filtering event is fired. Default `contains` and explicit none without this option retain their historical native behavior; unloaded remote data remains a separate bounded lookup concern. Public API: [DropDownList search](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/methods/search), [ComboBox search](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/methods/search).

### Alpha.209: verified unfiltered remote prefix pages

`unfilteredSearch:'prefix'` accepts complete callback blank results (max 10,000), or `paged.locatePrefix(prefix, query, signal)` / `dataSourcePaging.locatePrefix` for an incomplete ordinary remote page. The caller-owned locator returns `{index, revision}` for the first enabled prefix in the exact unfiltered, ordered, scoped revision, or `index:null`. The native control verifies the actual target row against a bounded unfiltered page, exact total/revision, label prefix and availability before changing its displayed page or selection. A changed revision, incorrect row, missing locator or absent match cannot create a selection; stale or canceled reads cannot publish. There is no fetch-all, filtered-list replacement, `onFiltering` event or fabricated mutable record. Remote virtual target navigation remains separate until explicitly supported.

### Alpha.210: complete native DropDownList/ComboBox filter migration

The same explicit `filter:'none', unfilteredSearch:'prefix'` and `locatePrefix` contract now works on revisioned logical virtual ranges and native DataSource adapters. The provider locates the first enabled prefix in the exact unfiltered ordered scope. The client independently reads only the bounded target page if not cached, verifies revision/total/row/prefix and duplicate IDs, then moves to the real logical row and preserves bounded range cache/DOM. Cached prefix movement does not fake a data-bound event. Remote ComboBox typing uses the existing trailing debounce; close, rebind, disable, composition, navigation and new input cancel pending prefix operations, including providers that ignore abort. The exact three official filter operators, explicit none and native `eq` remain available. Legacy default `contains` and `filter:'none'` without the new opt-in remain unchanged. For incomplete remote results, a caller-owned revisioned locator is required; no arbitrary fetch-all or implicit lookup is performed. A bounded complete callback declares the entire blank result (max 10,000). Native DOM and typed data are the migration surface, not Kendo/jQuery implementation or physical-device certification.

### Alpha.211: complete native calendar footer templates

Both DatePicker and DateTimePicker support `footer:false`, literal string, legacy `(today:Date, context:DateFooterContext)=>string|Node`, and explicit `footer:{htmlTemplate:'<strong>Today #: iso #</strong>'}` or `{templateMode:'html',template:'<strong>#: formatted #</strong>'}`. Explicit HTML callback returns markup for the same bounded safe structural subset; no executable expression or resource loading. Text mode keeps strings literal and callback Node inert. `today` is detached; context includes frozen year/month/day/weekday, ISO civil date, formatted label and availability. The real Today button owns selection, bounds, time precision, accessibility, closing veto and stale-node guards, with a measured 44px coarse-pointer target. Existing `footer.actions` absolute/relative/clear shortcuts remain. Grid dateEditor/dateFilter accept detached **static** templates; callbacks remain standalone. Public reference: [DatePicker footer](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/footer), [DateTimePicker footer](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/footer).

### Alpha.212: complete native month template migration

`month:{templateMode:'html',content:'<b>#: value #</b>',empty:'-',weekNumber:week=>'<small>#: weekNumber #</small>'}` accepts all three documented string/function slots. Explicit HTML mode compiles a static or callback-returned string through the safe structural subset; literal strings without HTML mode stay text, and explicit text-mode Node callbacks are inert. New direct string/mode migration defaults to `cellMode:'range'`: any calendar day inside min/max uses content (including disabled/adjacent days), outside uses the empty template or blank. Existing legacy callbacks and `month.html` alias preserve adjacent-month policy unless opted into range. Native callback data includes detached `date`, `value`, `dates` (fresh cloned bounded special-date array on access), `datesCount`, selected/special/disabled/inRange/inMonth, year/month/weekday/ISO; weeks include detached `date` and `currentDate` (first displayed row date), `currentDateIso`, `weekNumber`. No callbacks can mutate the selected Date or special dates by mutating these copies. Grid dateEditor/dateFilter now support detached static month templates and special dates; unsafe expressions/assets and standalone Calendar runtime are not reproduced. Public references: [DatePicker month](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/month), [DateTimePicker month](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/month).

### Alpha.213: complete native DatePicker/DateTimePicker messages

All eight documented `messages.dateInput` parts are now represented in actual supported segmented masks. For an explicit fixed numeric date with a separated weekday prefix/suffix (`format:'dddd, dd/MM/yyyy'` or `'dd/MM/yyyy ddd'`, `dateInput:true`), `messages.dateInput.weekday` labels the incomplete date. When numeric civil parts are complete and valid, the localized weekday is derived, never guessed or independently inconsistent. Numeric typing skips the derived segment; ArrowUp/Down on it moves the civil day; Delete clears the day part and derived label. Incomplete numeric draft fails `valid()` even if coercion would equal the current Date. Full-text input still strictly checks the actual weekday, and two-digit year no-op retention and DateTime wall-time validation remain unchanged. DateTime hour/minute/second/AM-PM labels, weekColumnHeader accessibility and nested Grid message overrides are retained. Existing numeric masks/defaults are unchanged; named-month/variable-width arbitrary input masks and standalone DateInput remain partial. The native messages configuration, not proprietary runtime, is complete within this explicit migration surface. Public reference: [DatePicker messages.dateInput](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/messages/dateinput), [DateTimePicker messages](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/messages).

### Alpha.214: authoritative complete remote DataSource push create/update/destroy

Native local `pushCreate(rows)`, `pushUpdate(rows,{upsert:true})`, `pushDestroy(refs)` remain silent to mutation transport. For a fully loaded `serverPaging:false`, `clientReadLimit:1..9999` remote collection with **all server operations false**, the authenticated caller may apply already committed authoritative deltas with `PushRevision` (`baseRevision` equals settled current token; `revision` is the distinct next nonrepeating token):

```ts
await source.pushCreate(row, {baseRevision:'r1',revision:'r2'});
await source.pushUpdate(patch, {upsert:true,revision:{baseRevision:'r2',revision:'r3'}});
await source.pushDestroy(source.record(id)!, {baseRevision:'r3',revision:'r4'});
```

No implicit HTTP read/write, no dirty draft, complete filter/sort/group/aggregate/page recomputation, stable surviving handles, retired destroyed identity. Invalid/unknown/duplicate/cap overflow, stale/missing/same revisions, pending read, offline or mixed/server-paged scopes fail closed. Do not use caller payloads without server authorization/ordering; after a gap/reconnect, read authoritative data. The provider owns revision generation and event authentication. Default strict missing-ID update remains; `upsert:true` migrates the official append-on-missing behavior. Transport push invalidation remains separate.

### Alpha.215: complete indexed push insertion and movement

`pushInsert(index, rows, proof?)`, `pushMove(index, refs, proof?)`, `pushMoveAt(index, refs, proof?)` support the same complete all-client revision-attested HTTP contract; index is in the **original collection**, not the rendered page, and the move inserts in final zero-based position after removing the selected records. The legacy numeric/numeric `pushMove(id,index)` remains; pass `[numericId]` or use `pushMoveAt` for index-first. Logical group paging recomputes counts/subtotals and preserves verified existing expanded paths, drops removed groups, clamps page, and keeps surviving record UIDs. No-op leaves revision/event unchanged; refresh if provider advanced revision despite no change. Latest 256 accepted push revisions are remembered to reject reuse, while provider must guarantee globally nonrepeating tokens and authenticated order. No hidden read/write.

### Alpha.216: complete revision transport push event

`transport.push: {mode:'revision', subscribe(ctx) {...}}` is explicit for complete all-client bounded HTTP only. The caller owns authentication, SSE/WebSocket lifecycle and reconnect. After initial verified read, `ctx.apply(delta)` accepts a typed create/update/destroy/insert/move with `PushRevision`; update supports partial typed patch and defaults to upsert in this new transport path (`upsert:false` strict; direct pushUpdate default stays strict). `true` means exact delta committed. Any held source, pending read/invalidation, bad/missing/stale revision, invalid data or gap returns `false` and coalesces one bounded authoritative reread, no guessed affected items; disposed/aborted returns false without work. Default ordinary server page mode still invalidates only. `on('push',function(e){...})` reports actual sender/this, detached `items`, typed `ids`, canonical `type`, legacy `kind`, and optional detached `revision` for complete remote delta. Invalidations still emit change action push, not speculative affected-row push event. Retry after read failure remains explicit; no new endpoint or transport write.

### Alpha.217: complete native Choice group presentation

All four choices accept a direct `groupTemplate` / `fixedGroupTemplate` literal string, trusted Node, explicit safe `{html:"<b>#: context.label #</b>"}`, or callback `(group, context) => text | Node | {html}`. The first argument is the exact typed scalar (`0`, `"0"`, `null` remain distinguishable); frozen detached context includes `group`, native `label`, and `kind:'group'|'fixed'`. Bare strings remain literal; explicit bounded structural HTML escapes own scalar paths, rejects unsafe elements/attributes/expressions. Actual ordinary headings, virtual fixed-height boundary markers and fixed current group share the same presentation. Source replacement during callback cannot publish old detached markup. No nested grouping tree or commercial expression interpreter.

### Alpha.218: complete native Choice item presentation

`template` / `itemTemplate` accept direct literal text, inert static Node, explicit `{html}`, or existing projected callback `(item,ctx)=>text|Node|{html}`. To receive the actual detached data item, use `{record:true,html:'<b>#: name #</b>'}` or `{record:true,render:(data,ctx)=>...}`. Raw descriptor explicitly enables retention for native local/verified bounded HTTP DataSource records and preserves retention across source rebind; conflicting `retainRecords:false` rejects before source mutation. Primitive sources retain the primitive type; direct projected providers supply their actual native Choice item, not a fabricated business record. Context includes detached `data` and prior `record`/sender/index/kind/selected/disabled; unavailable raw data is undefined, not guessed. Existing callback first projected Choice, literal/Node defaults and selection identity remain unchanged. No arbitrary executable expressions, external resources or unbounded fetch, no mutable remote model.

### Alpha.219: complete native tag, option-label and selected value presentation

MultiSelect `tagTemplate` supports the direct item presentation forms above, and explicit single summary `{single: context => text|Node|{html}, multiple?: itemTemplate}` with `tagMode:'single'`. Context has exact frozen `values`, lazy detached `dataItems` in selection order (undefined unresolved positions, no guessed records), `currentTotal` (null until verified; filtered remote uses loaded view count), `maxTotal` maximum verified total reached in current source/cascade scope, `selectionCount` and `resolvedCount`. Same-source local changes retain the maximum; source/cascade rebind resets it. Static `{html}` uses scalar paths such as `values.length`, `currentTotal`, `maxTotal`; callback reads `dataItems` when needed, no implicit fetch. Existing summary/expanded chip/remove behavior and bounded large selection DOM preserved, exact draft/caret.

DropDownList `optionLabelTemplate` and `valueTemplate` accept literal text, inert Node, explicit `{html}`, callback result or `{record:true,html|render}`. Raw option label is the actual detached string/mapped model; raw selected value is the verified local/remote data item, primitive or projected native Choice, not unresolved. The actual null sentinel remains distinct from numeric/string zero and empty business ID. Raw selected template enables retention across rebind; explicit opt-out rejects. Grid snapshots the same safe direct presets for choice editor/boolean filter. Existing projected callbacks and model contexts preserved; no executable proprietary template expressions or assets.


## Alpha.220 — Localized native dateInput

With `dateInput:true`, all bounded Gregorian date patterns including named months (`MMM`/`MMMM`), variable numeric dates, quoted/escaped literals and long `D` aliases now edit in the same native input. Focus shows fixed-width canonical numeric segments; a named month displays its locale label when valid. Select it with keyboard/touch; type its two-digit month number, use Up/Down, or cycle locale names by initial letter. Whole-date paste still requires a strict matching pattern; a manually typed numeric substitution is not accepted for a named month. The committed display uses the exact original format; immutable DateTime precision and DST behavior remain unchanged. Explicit inputMode wins. Native Grid dateFilter/dateEditor use this same behavior; standalone proprietary DateInput and non-Gregorian/timezone formats are separate.


## Alpha.221 — Native custom timeFormat

`DateTimePicker` now supports bounded `H/HH` or `h/hh`, `m/mm`, optional `s/ss`, and ASCII `t/tt` (A/P or AM/PM), with separated, quoted or escaped literals. Exactly one hour/minute, at most one second; a 12-hour clock requires a period and 24-hour clock forbids one. For example `format: "yyyy-MM-dd H.mm.ss", timeFormat: "tt h 'h' m"` displays the main date as 2028-02-29 16.05.06 and the list time as PM 4 h 5. Explicit combined input and list formats are independent, as in the public [timeFormat contract](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/timeformat); if format is date-only, legacy coupling/default remains. The strict parser, segmented mask, classic popup list and modern seconds editor share one grammar, retaining exact hidden precision on unchanged display. No timezone/era/fractional-second tokens or proprietary culture scripts.


## Alpha.222 — Transactional native date setOptions

`widget.setOptions(patch, {valueMode:'initial'})` validates a detached prospective configuration before publishing any state. All exposed native DateOptions/DateTimeOptions can be changed: culture, date/clock formats, alternate parser formats, yy pivot, segmented editing/correction, value/min/max, allowEmpty, daily time range, interval/cadence, calendar view and component type, special/disabled dates, messages/templates, callbacks, popup placement/animation/adaptive properties and shared field options. Default preserves current value as before. Explicit `value:Date|null` wins; `valueMode:'initial'` restores the cloned construction value if provided, otherwise retains current, matching the public DatePicker/DateTimePicker priority. No synthetic change; invalid mixed patch leaves input, raw text, caret, current Date and popup unchanged. Changing the parser/mask while a dirty draft or IME is active requires completing it first or supplying explicit replacement/reset. Messages-only mask updates preserve the selected segment. Ordinary calendar changes retain widget/input and open view; changing popup options safely retires the old overlay, closes exactly once, and applies new configuration on next open. Detached stale calendar/time controls cannot select. Native strict bounds, supported grammar and caller callback side effects are not universal Kendo parity.


## Alpha.223 — Direct virtual configuration

All four native Choice widgets accept `virtual:{range:true,itemHeight:36,maxHeight:216,maxPages:4}` with a revisioned `paged.read` or remote native DataSource. Geometry/cache limits are detached; the direct configuration merges with explicitly supplied compatible paging geometry, rejecting conflicts or accessors before mount. Local rebind renders the loaded list; a new remote source restores the same range configuration. Existing `virtual:true` and object geometry without `range:true` retain loaded-page windowing, including existing paged/scroll settings. Exact 100k logical scroll is not a fetch-all; server revisions and page count must be verified. Direct value mapper remains a separate migration path.


## Alpha.224 — Direct native index valueMapper

AutoComplete/ComboBox `virtual:{itemHeight:40,valueMapper: async (value,query,signal)=>({index,revision:query.revision})}` implicitly selects revisioned logical range (default `mapValueTo:'index'`). In AutoComplete and legacy text ComboBox, value is the exact committed single text; in `valueMode:'field'` ComboBox it is a typed string/number ID. A baseline verifies total/revision; unloaded value mapping returns zero-based index or null; one bounded target page proves exact enabled item and revision before selected metadata is published. `whenInitialSelection()` awaits initial or programmatic text mapping; `await setFieldValue(id)` verifies typed field setters. `resolveVirtualValue()` explicitly retries current value; free text remains committed without a fabricated selected item. Opening locates the verified index without a duplicate mapper when the same source/revision proof survives; cache and request limits remain enforced. Source change, active query, user input, close, disable/readonly or disposal fences stale callbacks. Multi-token AutoComplete strings do not identify one selected item; existing separator search remains unchanged. No Kendo/MVVM callback runtime.


## Alpha.225 — Complete native virtual mapper

`AutoComplete` and `ComboBox` now support both native mapper modes. `virtual:{mapValueTo:'dataItem',valueMapper:async(value,query,signal)=>({item,revision:query.revision})}` takes the app-authoritative exact raw record or primitive at the verified unfiltered revision. A null result is absence. The native mapper validates exact typed value/label, record/cascade/base DataSource scope, disabled state, revision and bounded own-data shape; getters, cycles, unsafe keys and oversized records are rejected. No target-page fetch or invented logical index: the popup opens at the ordinary first viewport and the selected raw record is detached. `dataItem(undefined,{model:true})` never fabricates an authoritative mutable DataSource model from the mapper payload. Explicit retainRecords:false remains honored. A newer observed revision suppresses stale mapper raw data and silently re-verifies selection; held/late responses cannot publish across source/draft/readonly/cascade transitions. Index mode continues to verify the actual target page before selection; both modes remain optional. Existing virtual:true loaded-window behavior, native paged.scroll and text ComboBox defaults are unchanged; use direct virtual.range:true or the mapper to opt into revisioned logical server virtualization. AutoComplete with multiple separator tokens still uses bounded active-token search; it has no single selected dataItem.
