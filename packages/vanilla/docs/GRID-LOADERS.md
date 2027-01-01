# Grid loading, nhãn và tiêu đề an toàn (Alpha.46)

[Demo thực thi](../native-preview/grid-loaders.html) (Pages dùng fixture trong bộ nhớ; `npm run demo` dùng HTTP loopback).

```js
createGrid('#orders', {
  dataSource: source,
  columns: [{field:'customer',title:'<strong>Khách</strong> hàng'},'amount'],
  loaderType:'skeleton',
  encodeTitles:false,
  messages:{
    noRecords:'Không tìm thấy đơn hàng',
    loading:'Đang lấy đơn hàng…',loadError:'Không tải được dữ liệu',retry:'Kết nối lại',
    toolbarLabel:'Công cụ đơn hàng',filterCellTitle:'Điều kiện lọc',
    commands:{create:'Tạo đơn',edit:'Sửa đơn',destroy:'Xóa đơn',save:'Gửi bản nháp',cancel:'Bỏ bản nháp',canceledit:'Hủy',update:'Cập nhật',search:'Tìm khách hàng…'},
    details:{expand:'Xem',collapse:'Đóng'}
  }
});
```

- `loadingPanel` mặc định: spinner và status thật theo request. `skeleton`: số placeholder giới hạn theo pageSize và viewport (tối đa 45), đúng số cột hiển thị, không chứa ID, không thể chọn/chỉnh sửa/xuất. Không giữ hàng cũ như thể là query mới. Khi tải virtual window, giữ hình học cuộn và hàng đã xác minh, placeholder cho các hàng chưa tải. Giảm chuyển động theo cài đặt hệ điều hành; aria-busy và status cho trình đọc màn hình. Deferred binding, offline, empty, lỗi và trạng thái settled không giả báo đang tải.
- `messages`: các khóa ở ví dụ và kiểu GridMessages; không nhận tất cả khóa lồng của Kendo. `emptyText` và search.placeholder riêng ưu tiên hơn messages. Nhãn được snapshot, không là HTML; khóa lạ hoặc kiểu sai từ chối. Lệnh theo trạng thái bất thường (đang lưu, chờ mạng) vẫn hiện nhãn an toàn mặc định.
- `encodeTitles` mặc định true: hiển thị nguyên dòng ký tự. false: chỉ các thẻ ghép đôi b/strong/i/em/u/s/small/code/sub/sup/span và br không thuộc tính, tối đa độ dài/nesting/nodes; một số entity cơ bản. Không parse HTML hay tạo ảnh, script, link, event attributes; toàn bộ input không hợp lệ hiện nguyên văn. Metadata, menu, title/ARIA và export dùng chữ thuần của tiêu đề hợp lệ. Không phải hỗ trợ HTML tùy ý của Kendo.
- Nguồn API tham chiếu công khai: [loaderType](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/loadertype), [messages](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/messages), [encodeTitles](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/encodetitles). Implement độc lập.

## Alpha.195 — Additional Grid localization

Configure `messages.groupingHeaderLabel` for the owned grouping region, `messages.expandCollapseColumnHeader` for an accessible description on the first visible data header when a detail template is configured (no separate structural header), `messages.commands.select` for the native context-menu selection command, and `messages.clearButtons.clearFiltering` for the toolbar clear-filter action and bulk menu fallback. An explicit column-menu label still wins. `messages.ai.outputPlaceholder` is idle assistant text; `messages.ai.error` replaces invalid-provider or apply-failure text. Strings remain text, and accessor properties, unknown keys, and wrong values fail before mount. Other apply/clear buttons and AI success are still partial.

Reference: [public Grid messages options](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/messages).
