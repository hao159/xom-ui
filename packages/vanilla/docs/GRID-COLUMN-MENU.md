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

Giới hạn: không sao chép Grid thương mại; không hỗ trợ componentType modern/tabbed, toolbar columns menu, clearAllFilters toàn Grid, autosize-all hoặc messages riêng các chế độ đó. Không tuyên bố tương thích toàn bộ columnMenu. jQuery legacy không thay đổi.

Đối chiếu tài liệu Telerik: [columnMenu](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/columnmenu), [columns](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/columnmenu/columns), [groups](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/columnmenu/columns/groups), [messages](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/columnmenu/messages), [columns.columnMenu](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/columns.columnmenu), [columns.menu](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/columns.menu).
