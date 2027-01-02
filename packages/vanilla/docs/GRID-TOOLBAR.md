# Grid — thanh lệnh theo nghiệp vụ (Alpha.127)

[Demo trực tiếp](../native-preview/grid-toolbar.html). Local dùng dữ liệu mẫu hoặc HTTP fixture; Pages dùng dữ liệu mẫu trong tab, không có máy chủ sản xuất.

```ts
import {createGrid, type GridToolbarOptions} from '@hao159/xom-ui-vanilla';

const toolbar: GridToolbarOptions<Order> = {
  items: [
    {name:'search',text:'Tra đơn hàng'},
    {name:'clearFilters',text:'Xóa tìm kiếm'},
    {type:'separator'},
    {name:'inspect',text:'Kiểm tra',async action({sender,signal}) {
      signal.throwIfAborted();
      console.log(sender.dataSource.snapshot.total);
    }},
    {type:'spacer'},
    {name:'create',text:'Tạo đơn'},
    'save', 'cancel', 'csv', 'refresh'
  ]
};
createGrid('#orders',{dataSource:orders,columns:['id','name'],toolbar});
```

- `toolbar:true` hoặc bỏ qua giữ thanh lệnh cũ; `false` ẩn toàn bộ như trước. Mảng trực tiếp hoặc `{items:[...]}` chọn thứ tự/lệnh tường minh. Không tạo bản sao lệnh, không phát sinh query chỉ vì đổi thứ tự DOM.
- Built-ins: `create`, `save`, `cancel`, `search`, `csv`, `refresh`, `clearFilters`. Nút thực thi đúng phương thức Grid/API hiện có; không có quyền sửa hoặc DataSource không batch thì lệnh không dùng được hiện disabled.
- `text` và `title` là chuỗi literal. `search` cho phép nhãn/placeholder riêng; nếu chưa có cấu hình `search` thì bật search mặc định. `search:false` hoặc SmartBox đã tích hợp search xung đột với riêng lệnh search, bị từ chối để tránh hai luồng tìm kiếm.
- `clearFilters` xóa các bộ lọc và tìm kiếm do Grid quản lý, không xóa bộ lọc nguồn bên ngoài. Khi không có gì để xóa, nút disabled. `save` giữ nhãn trạng thái “Thử lưu lại” khi chưa xác minh giao dịch, ngay cả khi có label tùy chỉnh.
- Chỉ định `type:'separator'` hoặc `type:'spacer'` để phân tách hoặc dãn khoảng trống (desktop); trên điện thoại nhóm lệnh wrap, search chiếm hàng riêng và các nút cao tối thiểu 44px.
- Các điều khiển theo ngữ cảnh như nhóm, trạng thái bản nháp, retry giao dịch, tray và AI/SmartBox vẫn thuộc Grid. Khi có bản nháp, các lệnh save/cancel khôi phục được hiển thị dù items không khai báo để tránh khóa luồng giao dịch. `toolbar:false` giữ hành vi ẩn toàn bộ cũ.
- `ToolbarActionItem<TSender>` và `ToolbarActionEvent<TSender>` là kiểu cấu trúc chung, Grid dùng với chính `Grid<T>`. Action có `this===event.sender` thực, tên và AbortSignal; khi promise đang chạy nút disabled + aria-busy và không gọi lại dù Grid render. Thay nguồn/destroy abort signal và bỏ lỗi/kết quả cũ, callback phải tự tôn trọng AbortSignal nếu có công việc bất đồng bộ. `disabled:true` chỉ áp dụng custom item. Tên lệnh hợp lệ duy nhất, không dùng tên built-in hoặc reserved để lách.
- `addToolbarAction` cũ vẫn hoạt động và nối các nút đăng ký sau nhóm khai báo. Reports XLSX/PDF vẫn là module tùy chọn: dùng `attachGridReports` hoặc custom action gọi `exportGridExcel`/`exportGridPdf` đã import hành động; core không tự kéo các phụ thuộc báo cáo.

Giới hạn: không hỗ trợ template HTML/jQuery, toolbar overflow drawer, tất cả ToolBar.items, all global filter tools, checkbox selectAll hoặc Excel/PDF dưới dạng built-in core. Không tuyên bố toàn bộ `toolbar` tương thích Kendo. Không thay đổi jQuery legacy.

Đối chiếu tài liệu API công khai Telerik: [toolbar](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/toolbar), [toolbar.items](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/toolbar/items), [toolbar.overflow](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/toolbar/overflow).

Alpha.153 adds native `columns` to `GridToolbarCommand` (string or labeled descriptor), a global menu for visibility, explicit loaded-column auto-size and base-preserving owned-filter clear. Use `columnMenu:{componentType:'tabbed',autoSize:true,clearAllFilters:true}`. [Full menu scope](GRID-COLUMN-MENU.md#alpha153--menu-theo-tab-và-công-cụ-toàn-bảng).

## Alpha.235 — staged native global sort/group tools

Declare toolbar:['sort','group']; each opens a desktop anchored dialog or mobile top-layer ActionSheet via adaptiveMode. Select eligible visible fields, change direction, move priority, remove or clear, then apply exactly one native query. Sort honors single/multiple and allowUnsort; group retains native descriptors. Escape/outside discard uncommitted draft, lifecycle veto and source/query change reject stale apply. No speculative reads, no duplicated header controls, old toolbar defaults unchanged.

## Alpha.236 — native global filter and localized query tools

The filter command opens the same native typed condition and distinct controls for each eligible visible field, respecting filterable extra/operator settings. Clear owned filters retains the exact external DataSource base filter and invokes field vetoes before any query. All command labels and clearSorting/clearGrouping/clearFiltering accept literal localized messages. AI promptPlaceholder is a fallback; explicit success remains in the native dialog only after verified apply, while the old close-on-success behavior remains default. Escape, query/rebind and replaced popup invalidate drafts and stale actions. No standalone Kendo ColumnChooser or arbitrary filter widget callback.

## Alpha.238 — staged native ColumnChooser

Declare toolbar:['columnChooser'] separately from the existing immediate columns menu. Native desktop anchored or mobile adaptive sheet stages checked visibility in configured column sections, excludes menu:false, protects at least one visible leaf, Reset returns to visibility as opened, Apply commits all visibility changes once and emits post-commit events. Existing UID, width, order, pin state, selection and query retained; no data read. Escape or changed layout/source retires the draft. commands.columnchooser, clearButtons.columnChooserReset, applyButtons.columnChooserApply/applySorting/applyGrouping accept literal labels.

## Alpha.239 — native selected record editing tools

Declare edit/destroy/update/canceledit in the explicit toolbar. With selectable multiple rows, the most recently selected typed ID must belong to the verified current rendered record; never silently fall back to an older/off-page selected ID. Popup edit/delete use existing native dialog and veto/confirmation; inline and incell update/canceledit use exact active editor, validation and mutation path, retaining draft focus. Incell edit requires an actual selected editable field. showInactiveTools:true shows inactive selected editing commands disabled; false hides them. Legacy batch save/cancel/recovery and row-level editor controls remain; permissions, read-only, pending, source and page lifecycle guards apply. Real desktop/touch and HTTP exact batch receipt verified.

## Alpha.240 — native report, paste and AI toolbar commands

Declare excel/pdf to use the separately registered optional Reports module. No implicit import or dependency; buttons disabled before enableGridReports, both disabled while a report is active, exact bounded scope and event/veto preserved, provider disposal aborts the pending report. commands.excel/pdf localize the labels. The paste command opens an explicit native desktop/adaptive mode selector for replace or insert, with row factory and update/create capability checks; actual clipboard operation remains Ctrl/Command+V on an eligible selected cell. Legacy two mode buttons remain when paste is not explicitly requested. Declared aiAssistant/smartBox are placed in the chosen order, while existing implicit controls remain when omitted and configured. Unsupported ToolBar overflow/templates and checkbox selectAll remain partial; no false full-toolbar claim.

### Select All (Alpha.242–243)

`toolbar:[{name:'selectAll',text:'Chọn trang'},'refresh']` renders a real checkbox, synchronized with `{selectable:true}` leading column and multiple row selection. It applies one native preventable selection to the exact currently rendered eligible page or verified bounded virtual window; no remote all-pages fetch, no model field mutation, no selection of group/footer/placeholder/unidentified rows or off-page extra pins. The indeterminate state and localized `messages.commands.selectall` reflect the current scope. See [Grid layout and controls](GRID-LAYOUT.md).
