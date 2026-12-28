# DatePicker và DateTimePicker — classic / modern

[Mở demo](../native-preview/date-modern.html), hai thiết kế native nguyên bản.

```js
const calendar = createDatePicker('#day',{
  componentType:'modern', value:new Date(2028,1,15)
});
const shift = createDateTimePicker('#shift',{
  componentType:'modern', interval:{hour:2,minute:20},
  timeFormat:'hh:mm tt'
});
```

- `componentType:'classic'` mặc định giữ lịch cũ, ngày giờ có thêm nút mở danh sách giờ. `modern` có tóm tắt ngày đã chọn, nút ngày/giờ riêng ở DateTime, lịch dạng tròn và panel chọn giờ. Điều hướng tháng/năm, start/depth, ngày khóa, min/max và giá trị thực giữ chung logic.
- `interval:15` liệt kê các phút chia hết 15 tính từ 00:00. Classic mặc định 30, modern mặc định 1. `timeInterval` cũ vẫn dùng được nhưng không khai báo cả hai. Modern hỗ trợ object `{hour:2,minute:20,second:0}`: giờ theo bội 2 và phút theo bội 20 trong từng giờ; hour/minute 0 hoặc bỏ qua tương đương mỗi giờ/phút. Giới hạn hour 0–23, minute 0–59, second chỉ 0; không có đếm giây. Numeric 1–1440. Không hỗ trợ wheel selector theo từng đơn vị như Kendo.
- Danh sách chỉ gồm phút thật sự hợp lệ với ngày hiện tại, min/max tuyệt đối, startTime/endTime, ngày khóa và DST. Có thể nhập tay giờ hợp lệ ngoài bước, không ép làm tròn. Nếu không có slot nào thì báo rõ và vẫn nhập tay. Chỉ đánh dấu slot thật sự trùng với value đã commit. Mũi tên lên/xuống, Home/End, Enter hoặc chạm để chọn. Đổi ngày trong modern hiển thị panel giờ của ngày vừa chọn; theo hợp đồng native cũ ngày được commit trước, giờ được commit khi chọn/xác nhận.
- Kiểu hiển thị độc lập với theme, không tải asset Telerik. Test Chromium desktop/mobile adaptive, dark, ngày tháng, giờ, khoảng bounds, DST. Chưa kiểm thử màn hình đọc trợ năng hoặc thiết bị vật lý.

Tham khảo hành vi public: [componentType](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/componenttype), [DateTimePicker interval](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/interval).
