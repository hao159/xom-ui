# Ghim và sắp xếp Grid

Alpha.8 thêm ghim hàng top/bottom và đổi thứ tự bằng tay nắm, có keyboard/touch. Không tạo bản sao dữ liệu.

```js
const grid=new Grid('#orders',{
  dataSource, columns:['id','name','amount'],
  pinnable:true, reorderable:true, rowReorderable:true,
  onRowPin:e=>console.log(e.ids,e.side),
  onColumnReorder:e=>console.log(e.field,e.oldIndex,e.newIndex)
});
grid.pinRows([1,2],'top');
grid.pinRows([5],'bottom');
console.log(grid.getPinnedRows()); // requested side và effective side
grid.unpinRows([1,2,5]);
await grid.reorderRow(1,5,'after');
grid.autoFitColumns();
grid.stickColumn('name','left');
grid.unstickColumn('name');
```

**Row pin:** stable unique IDs đã tải trên current flat nonvirtual page, tối đa 20. Dữ liệu chuyển vị trí hiển thị trong trang; CSS sticky dưới header hoặc trên footer, offset theo chiều cao thực, không trùng record, không thay đổi total/aggregate/source. Giảm sticky tự động khi ghim quá cao khiến phần thường không còn đủ chỗ; requested side vẫn được lưu trong page. Cell selection và export page theo thứ tự hiển thị; export all giữ source/query order. Đổi page hoặc lọc bỏ row làm mất pin tương ứng, group clear pins. Detail phải đóng trước khi pin; unpin để mở detail. Remote pin chỉ là trình bày dữ liệu đã tải, không ghi server. Nút pin chu kỳ chưa ghim → top → bottom → bỏ ghim.

**Reorder:** column drag/arrow giữ nguyên pin region; thay đổi vị trí canonical của cột (kể cả cột ẩn được lưu layout). Không chuyển cột vào vùng pin bằng drag; dùng sticky APIs/menu. Sau khi kéo hoặc dùng phím mũi tên, tay nắm cột mới nhận focus ngay khi header được thay thế; lần vẽ lại body sau đó không giành focus từ điều khiển khác mà người dùng đã chọn. Row drag/arrow thực sự thay đổi source order local, cả source dataset giữ nguyên các ID và record. Chỉ current flat unsorted/unfiltered nonbatch, không pin hoặc virtual; không tự ghi server và không bỏ qua sort/filter. Hai row cùng page, vị trí before/after. Escape, pointer cancel hoặc thay đổi snapshot hủy drag chưa commit.

Callbacks layout cũ là thông báo sau thay đổi explicit, không veto. Riêng canonical rowReorder dưới đây chạy trước default và cho phép veto. Column resize có thể phát nhiều lần lúc kéo, restoreLayout không phát riêng từng event. Native lock/stick cùng mô hình sticky bên trái/phải, không giả lập hai mô hình Telerik riêng. AutoFit đo text hiện render, không tải thêm records. Row reorder và pin không phải thao tác cấp quyền backend; ứng dụng muốn lưu order server cần contract riêng.

Demo: `npm run demo` → `/demo/layout.html`. Chromium desktop và mobile emulation, pointer/keyboard/row pin, sticky geometry header/footer, no duplicate/aggregate, remote paged guard. Chưa có remote reorder, grouped/virtual row pin, physical-device cross-browser verification.


## Sự kiện rowReorder giữa hai Grid và bấm-chuyển-bấm (Alpha.135)

```ts
const pool = { rows: { dropGroup: 'orders', clickMoveClick: true } };
const pending = createGrid('#pending', {
  dataSource: pendingSource, columns, selectable: 'multiple', reorderable: pool
});
const approved = createGrid('#approved', {
  dataSource: approvedSource, columns, selectable: 'multiple', reorderable: pool,
  rowReorder(e) {
    if (!e.external) return; // default nội bảng vẫn dùng pushMoveAt
    // Ứng dụng kiểm tra quyền, schema, ID và xử lý một transaction riêng.
    // Package chỉ gửi đề xuất; không gọi add/remove/insert/update tự động.
    console.log(e.sourceGrid, e.ids, e.records, e.insertIndex);
    if (!canTransfer(e.records)) e.preventDefault();
  }
});
```

- `reorderable.rows` nhận boolean hoặc object `GridRowReorderOptions`. `rows:true` hoặc object mặc định bật `clickMoveClick` (bấm tay nắm để chọn rồi bấm hàng đích; nửa trên/dưới là trước/sau). Đặt false để chỉ kéo/keyboard. Trên mobile tay nắm hỗ trợ hai lần tap, vùng chạm 44×44. Enter/Space ở tay nắm chọn, Enter/Space khi focus tay nắm hoặc hàng đích chèn trước; phím mũi tên của tay nắm vẫn di chuyển nội bảng. Escape, click ngoài, đổi selection/snapshot, mất focus cửa sổ hoặc dispose hủy thao tác chưa hoàn thành. Legacy `rowReorderable:true` giữ hành vi kéo/phím mũi tên cũ.
- Đổi kích thước vùng xem hoặc xoay màn hình khi mới chọn tay nắm chỉ cập nhật hình học của Grid, không làm mất focus/lệnh bấm-chuyển-bấm nếu hàng, dữ liệu và selection vẫn giữ nguyên. Vị trí kéo đang xem trước bị hủy khi kích thước vùng đích thay đổi; kéo lại để chọn đúng slot mới. Thay đổi dữ liệu thật hoặc mất quyền sở hữu DOM vẫn hủy lệnh.
- `dropGroup` là tên nhóm exact opt-in đơn giản (1–64 ký tự a-z, A-Z, 0-9, `_.:-`). Hai Grid instance đang sống trên cùng document phải khai báo cùng nhóm, và đích có callback `rowReorder`. Không dùng selector tùy ý, không phát sự kiện tới Grid không thuộc nhóm. Không chấp nhận drop vào bảng trống (cần hàng đích thật), hàng không có ID hợp lệ, DOM stale, shadow/unowned rows, grouped/sorted/filtered, pinned, virtual, remote hoặc pending drafts. Kéo selected block yêu cầu mọi ID đều nằm trên trang đã tải.
- Cùng Grid: event `external:false`, `sourceGrid === sender`, oldIndex/newIndex trang hiện thời của hàng được kéo, source indexes toàn bộ source; `insertIndex` tính sau khi lấy hàng đang di chuyển ra. `preventDefault()`, return false hoặc callback lỗi hủy default; kiểm chứng lại snapshot và selection trước đúng một `pushMoveAt` local. Legacy `onRowReorder` sau commit được giữ nguyên.
- Khác Grid: callback chỉ chạy trên Grid **đích**, `this === e.sender`, `external:true`, `e.sourceGrid` là Grid nguồn. `oldIndex:-1` biểu thị external; `oldSourceIndex` là index thực trong source. `newIndex` là vị trí chèn zero-based trong trang đích, `newSourceIndex/insertIndex` là vị trí chèn vào toàn bộ source đích chưa có hàng mới. `row` và `rows` là DOM hàng nguồn sống tại thời điểm callback, `target` là hàng đích sống. `ids` giữ đúng kiểu number/string và thứ tự source, `records` là bản sao tách rời, array immutable. Không giữ DOM sau callback.
- Không tự chuyển, xóa, copy, ghi DB, hoặc phát legacy post ở external; callback được phép tự xử lý. Hai nguồn có thể có schema khác nhau; app phải xác thực schema, quyền, collision và transaction. Không commit từng nguồn thiếu transaction nếu cần tính atomic. Veto/exception không chạy default và không rollback bất kỳ thao tác nào do chính callback đã tự làm. Không tin vào kết quả drop làm quyền backend.
- Kiểm tra actual desktop mouse và mobile Chromium touch, click/tap/Enter, numeric 1 khác string "1", nested/veto/throw, page2 index, target/source bị đổi hoặc destroy, group không khớp, no data không tạo row giả; no HTTP hoặc mutation mặc định ngoài Grid. Đây là native canonical **event** (DOM API typed thay jQuery). Umbrella `reorderable` vẫn partial vì chưa hỗ trợ moving giữa group parents, remote persistence, virtual/stacked, toàn bộ Kendo drag column/dropTarget configuration. Chưa thử điện thoại vật lý, browser khác hoặc screen reader.

[Demo hai bảng](../native-preview/grid-row-transfer.html). Tham khảo tài liệu chính thức [rowReorder](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/rowreorder), [reorderable.rows](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/reorderable/rows), [row drag and drop](https://www.telerik.com/kendo-jquery-ui/documentation/controls/grid/row-drag-drop), [external row index/empty target](https://www.telerik.com/kendo-jquery-ui/documentation/knowledge-base/drag-drop-to-empty-grid).

## Alpha.234 — explicit native row pin actions

Use `pinnable:{menu:true,pinRowLocation:'both'}` for the accessible native top/bottom/unpin menu in the existing first data cell instead of the legacy three-state cycle. With `pinRowLocation:'top'` or `'bottom'`, the single-edge toggle is unchanged. Context menus can independently declare `body:['pinRowTop','pinRowBottom','unpinRow']`; default body context commands include eligible pin actions only when pinning is enabled. Policy and current exact row are checked again at action time, including lifecycle veto, changed query/source, detached row, 20-pin budget and detail closure. Escape restores button focus, menu actions preserve native row identity and focus. No extra HTTP read for current-page pin/unpin; `persist:false` keeps remote pin scope on the verified loaded page. Persistent complete local rows retain the original state behavior. Dedicated unbound pin column and persistent remote off-page scope remain unsupported; no full pinnable parity claim.

## Native unbound detail column (Alpha.241)

Declare `{detail:true,width:80}` before the bound column definitions and supply `detailTemplate`. The Grid inserts a real leading HTML column, not a fake field: the header, grouped header bands, filter row, body, aggregate footer, detail colspan, inline editor and empty/loading states retain alignment. `messages.expandCollapseColumnHeader` becomes actual header text, and `messages.details.expand/collapse` remain accessible labels and visible stacked card controls. The old embedded first-field control is unchanged unless opted in. Unbound columns are not included in record data, exports, canonical data leaf indices, cell aggregates, saved data-column layout or column chooser. The declaration must be top-level leading, unique, width 48–240px; no arbitrary nesting, no virtual detail rows. Pinned data columns retain their existing geometry; the unbound control scrolls with content. See [official Grid messages](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/messages) and [details](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/messages/details). Tested desktop/touch/HTTP with typed IDs, stale captured nodes, actual inline edit and responsive card layout; no additional source read on detail expansion/collapse.

## Native checkbox selection (Alpha.242)

```ts
new Grid(host, {
  dataSource, columns: [{selectable:true,width:56}, 'id', 'name'],
  selectable: {checkboxSelection:true, cellAggregates:['count','sum']},
  persistSelection:true, toolbar:['selectAll','refresh'],
  messages:{commands:{selectall:'Chọn trang hiện tại'}}
});
```

`{selectable:true}` is a leading unbound column, not a Boolean record field. It enables multiple-row selection; an explicit incompatible single/cell mode is rejected. The native header and optional toolbar use real checkbox inputs, with checked/unchecked/indeterminate state derived from the same owned record identity. Keyboard Space, pointer/touch, direct row selection and programmatic selection agree. Header/toolbar adds/removes only currently rendered eligible records in the current page (collapsed groups and extra off-page pins excluded), or the verified mounted virtual window (including bounded overscan). A prior-page selection remains when clearing the current page; `persistSelection:false` retains its existing query-change behavior. No hidden fetch-all, implicit writes or fake off-page IDs. `onChanging`/`onChange` retain native `target` typed ID and add `checkbox:{control,scope,checked,ids}` for the originating input and exact affected IDs; one preventable action, one committed event. Stale, loading, deferred, active editor, and unverified rows are guarded. The actual native aggregate/export data columns exclude controls. The umbrella `selectable` remains partial for drag/overlap and virtual/grouped cell range selection; `toolbar` remains partial for proprietary general templates/overflow. [Official columns selectable](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/columns) and [selection](https://www.telerik.com/kendo-jquery-ui/documentation/controls/grid/selection).

## Dedicated unbound pin column (Alpha.243)

Use `columns:[{selectable:true,width:40},{pinnable:true,width:40},{detail:true},'id','name']` with `pinnable:{pinRowLocation:'both'}`, a `detailTemplate`, and optional `toolbar:['selectAll']`. Control columns are unique, top-level leading, in the declared order. Declared widths accept 40–240px, expanded to at least 52px for narrow viewport touch geometry; bound leaf canonical indices and exports stay unchanged. The actual pin cell is empty for a policy-denied unpinned row. Both-edge menu defaults on for dedicated pin columns; the single-edge toggle and explicit legacy `menu:false` retain behavior. Policy is checked again before action; unpin remains available after policy changes. The old embedded controls are unchanged unless opted in. Full verified local pins can remain across query/page with the existing object `persist` mode; an extra pinned row outside the page is labeled and excluded from page Select All. Grouped rows have no pin action, remote `persist:false` only uses the exact current loaded page, and stacked/virtual pins or remote off-page persistence remain unsupported. No extra read or implicit server write. [Official row pinning](https://www.telerik.com/kendo-jquery-ui/documentation/controls/grid/row-pinning).

`messages.commands.add` localizes the adaptive new-record editor title separately from the `create` toolbar label; viewport transitions update the title without replacing the active draft. AI invalid-selection text remains partial because the current native AI contract only previews metadata-only queries, not operations on selected data. A redundant same-geometry initial ResizeObserver delivery no longer replaces a verified flat body during an actual pointer cell gesture; genuine geometry or binding changes still repaint. Deterministic actual native pointerdown/RO/pointerup/clipboard gate proves the original lost-cell selection bug and repair.

## Native multiple-row range selection (Alpha.244)

`selectable:{mode:'multiple, row',dragToSelect:true}` enables real mouse drag of owned rendered rows, including typed IDs, conventional grouped records and the verified mounted virtual window. The range is previewed visually without committing until pointer release. One preventable `onChanging` and one `onChange` on acceptance; Escape, pointer cancellation, detached rows, binding/layout changes and invalid destination retire the preview. Shift+click and Shift+Up/Down extend from the current exact row anchor; touch tap toggles the record in documented multiple-row mode. `dragToSelect:false` disables mouse drag but retains keyboard/tap; legacy `'multiple'` retains earlier behavior unless drag is explicitly requested. `selectable:{checkboxSelection:true}` with leading `{selectable:true}` uses actual checkbox selection rather than simultaneous body click/keyboard selection; programmatic and checkbox controls remain available. No hidden fetch, no synthetic group/placeholder IDs, no writes. Remote virtual ranges are bounded to actual mounted records, not the entire source. [Official selectable](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/selectable) and [selection guidance](https://www.telerik.com/kendo-jquery-ui/documentation/controls/grid/selection). Native documented multiple row/cell modes support actual touch hold for 450 ms, slide to preview and release to commit; ordinary early swipe scrolls, multitouch/cancel retires the preview, and configured body context-menu touch takes priority. Multiple-cell tap toggles. With `ignoreOverlapped:true`, actual drag excludes fully clipped or covered cells; default logical rectangle and programmatic range retain their existing values. Canonical selectable:"cell" and selectable:"multiple, cell" also select actual grouped and verified mounted virtual data cells (read-only selection); synthetic groups, footers, placeholders, unidentified records and extra off-page pins do not participate. Range and aggregates use only verified rendered records, no implicit fetch or writes. Group expansion/collapse clears selected cells; virtual scrolling retires cells outside the mounted window. Native row/checkbox aggregate summaries report unloaded selected rows as incomplete rather than inventing values. Legacy cellSelection retains flat-page behavior; paste/fill stays flat nonvirtual. Fieldless template-only cell count and broader state restoration remain partial.
