# Grid thích ứng điện thoại (Alpha.48)

[Demo Grid adaptive](../native-preview/grid-adaptive.html). Bản local chạy HTTP fixture; preview Pages chạy fixture trong tab.

```js
createGrid('#orders', {
  dataSource: source,
  columns: ['id','customer','amount','status'],
  adaptiveMode: 'auto',
  filterMode: 'menu',
  groupable: true,
  editable: {mode:'popup'},
  pageable: {pageSizes:[10,25,50]}
});
```

- `adaptiveMode:'none'` (mặc định) giữ menu popup và editor như trước. `'auto'` khi viewport rộng tối đa 768px và trình duyệt hỗ trợ native modal dialog: menu từng cột mở thành bottom sheet trong top layer, không chuyển hay nhân bản header/cột/row, chỉ di chuyển nội dung menu đang sử dụng. Desktop vẫn popup neo vào cột.
- Menu mobile gọn với submenu Sắp xếp, Bộ lọc, Cột hiển thị, Nhóm và Bố trí cột (pin/resize/vị trí). Các thao tác vốn có vẫn được giữ. Bộ chọn điều kiện, ngày, trạng thái, gợi ý, kích thước trang sử dụng adaptive picker native. Nested dialog chỉ đóng tầng hiện hành; Escape, Đóng, focus quay lại nút nguồn; resize qua breakpoint đóng menu và lần mở sau dùng cách hiển thị mới.
- Editor popup và xác nhận xóa thích ứng dạng bottom sheet, trường nhập một cột, vùng nội dung cuộn khi bàn phím mở; inline/incell vẫn chỉnh tại chỗ. Xử lý query/source và draft không thay đổi. Không phát sinh HTTP ngoài provider ứng dụng.
- Nhãn dialog lấy tiêu đề dạng text an toàn; không parse HTML. Source replacement, rebuild header và destroy dọn modal/picker.
- Partial so với Kendo: chưa có đầy đủ toolbar tools độc lập (Sort/Filter/Group/Edit tools riêng), context menu vẫn hiện dạng hiện tại, chưa đổi bảng thành stacked layout; adaptiveMode chỉ điều khiển cách hiện menu/editor/picker. Test Chromium PC/mobile emulation, không khẳng định mọi trình duyệt hay thiết bị thật.
- Nguồn API tham chiếu công khai: [adaptiveMode](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/adaptivemode), [adaptive tools](https://www.telerik.com/kendo-jquery-ui/documentation/controls/grid/appearance/adaptive-tools). Implement độc lập.

