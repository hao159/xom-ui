# Grid — tùy chỉnh menu cột (Alpha.126)

[Demo trực tiếp](../native-preview/grid-column-menu.html). Bản local dùng HTTP fixture; Pages dùng dữ liệu mẫu trong tab.

```ts
import {createGrid} from '@hao159/xom-ui-vanilla';
createGrid('#orders', {
  dataSource: orders,
  columns: [
    {field:'id',title:'Mã đơn',menu:false},
    {field:'name',title:'Khách hàng'},
    {field:'amount',title:'Số tiền',type:'number'},
    {field:'status',title:'Trạng thái',columnMenu:false},
  ],
  filterMode:'both',
  columnMenu: {
    sortable:false,
    filterable:true,
    adaptiveMode:'auto',
    columns:{sort:'asc',groups:[{title:'Đơn hàng',columns:['Số tiền','Trạng thái']}]},
    messages:{buttonTitle:'Tùy chọn {0}',columns:'Chọn cột',filter:'Điều kiện lọc'}
  }
});
```

- `columnMenu:true` hoặc bỏ qua giữ menu mặc định Xóm UI; `false` tắt menu cột. Mặc định Xóm UI là true để không làm hỏng ứng dụng cũ, khác Kendo.
- `columnMenu.sortable:false` không tắt sắp xếp bằng tiêu đề/API. `filterable:false` chỉ bỏ mục lọc điều kiện/giá trị trong menu, không tắt hàng lọc. Cờ global/leaf vẫn áp dụng.
- `columns[i].columnMenu:false` bỏ dấu ba chấm riêng cột. FilterMode menu/both có nút phễu lọc riêng, dùng chính native widgets và DataSource.
- `columns[i].menu:false` chỉ loại khỏi danh sách bật/tắt cột; API `showColumn`, dữ liệu và layout không đổi. Không thể ẩn cột đang hiển thị cuối cùng.
- `columns:false` ẩn mục chọn cột. `columns:{sort:'asc'|'desc'|null,groups:[...]}` chỉ sắp xếp checkbox theo title và chia nhóm, không thay đổi vị trí cột. `null` là thứ tự layout. Nhóm giữ thứ tự khai báo, cột chưa nhóm nằm phía sau.
- Thành viên dùng title hiển thị duy nhất (fallback field); cấu hình sai, nhóm trùng, cột bị loại hoặc title mơ hồ đều bị từ chối. Cấu hình snapshot, không bị đột biến bởi code gọi.
- `adaptiveMode:'auto'` mở sheet mobile và popup con bộ lọc; `none` ép popup thường. Bỏ qua kế thừa Grid adaptiveMode. Labels text-only; mỗi action vẫn dùng lifecycle hiện có.

Giới hạn Alpha.126: classic giữ nguyên hành vi cũ; xem Alpha.153 bên dưới để bật giao diện modern/tabbed, global toolbar và fit/clear theo phạm vi rõ ràng. Không sao chép Grid thương mại, không tuyên bố tương thích toàn bộ columnMenu. jQuery legacy không thay đổi.

Đối chiếu tài liệu Telerik: [columnMenu](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/columnmenu), [columns](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/columnmenu/columns), [groups](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/columnmenu/columns/groups), [messages](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/columnmenu/messages), [columns.columnMenu](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/columns.columnmenu), [columns.menu](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/columns.menu).

## Alpha.153 — menu theo tab và công cụ toàn bảng

[Demo theo tab](../native-preview/grid-column-menu.html?tabs=1).

```ts
createGrid('#orders',{
  dataSource: ds,
  columns:[{field:'id',title:'Mã đơn',resizable:false,menu:false},{field:'name',title:'Khách hàng'},{field:'amount',title:'Số tiền',type:'number'}],
  toolbar:['columns','search','refresh'],search:true,filterMode:'both',
  columnMenu:{componentType:'tabbed',autoSize:true,clearAllFilters:true,adaptiveMode:'auto',
    columns:{sort:'asc',groups:[{title:'Thông tin đơn',columns:['Khách hàng','Số tiền']}]},
    messages:{columns:'Chọn cột',actions:'Thao tác',filter:'Bộ lọc',autoSizeAllColumns:'Vừa tất cả',clearAllFilters:'Xóa lọc bảng'}}
});
```

- `componentType:'classic'|'modern'|'tabbed'`: classic/omitted keeps existing behavior; modern uses the same guarded actions with refined compact styling; tabbed groups actions, filters and the visibility list into accessible tabs. Only applicable tabs appear; keyboard left/right (including RTL), Home/End, Tab/Enter, Escape, and touch all operate real controls. Filter subviews reuse native editors and back navigation. `adaptiveMode:'auto'` uses an owned mobile sheet for all three native modes.
- Native built-in `toolbar:['columns']` opens one global visibility popup/sheet. Multiple columns can be changed before closing. `columns[i].menu:false` is omitted, `columnMenu:false` removes per-leaf header menus, global `columns:false` removes its visibility list; never hide the last visible column. Existing per-column visibility submenu retains its close-after-toggle behavior. Global `columnMenu:false` disables the toolbar command; unavailable commands are disabled, not fake actions. Source changes, rebind, editing, scroll/resize and destroy close or fence stale actions.
- `autoSize:true` displays both individual and bulk fit in tabbed mode; native extension also permits bulk action for other modes via explicit config. `false` suppresses individual/bulk menu actions, never disables public sizing methods. Omitted preserves legacy individual action in classic/modern, no bulk; tabbed defaults off. Bulk fits visible resizable columns to title and actual rendered cell text (verified current page/window only; no implicit remote fetch or full-data scan), respecting existing width limits, pinned positions and header bands. Hidden and fixed-width leaves never change. Fit is disabled when no verified rendered data; stacked layout not supported.
- `clearAllFilters:true` adds a global clear button. **Only the current Grid's owned column filters, distinct choices, and search are cleared**. An externally supplied/base `DataSource` filter is retained exactly: the toolbar will not silently broaden application scope. `Grid.clearFilters()` retains its pre-existing explicit API behavior. Each affected owned field's `onFilter` may veto the entire clear; stale source/query aborts. Pending search debounces are cancelled; one changed query at most, zero request for no committed change. Sort/group/aggregate descriptors unchanged. App still must enforce permissions server-side.
- Messages are literal safe text. No native Kendo TabStrip, arbitrary menu HTML/templates or proprietary menus. Overall `columnMenu` and `toolbar` audit remain partial, especially modern customization and different all-filter/base behavior. Legacy jQuery unchanged. Official reference: [columnMenu](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/columnmenu).
