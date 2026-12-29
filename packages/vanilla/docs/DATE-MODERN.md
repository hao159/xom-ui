# DatePicker và DateTimePicker — classic / modern

[Mở demo](../native-preview/date-modern.html), hai thiết kế native nguyên bản.

```js
const calendar = createDatePicker('#day',{
  componentType:'modern', value:new Date(2028,1,15)
});
const shift = createDateTimePicker('#shift',{
  componentType:'modern', interval:{hour:2,minute:10,second:15},
  timeFormat:'hh:mm:ss tt'
});
```

- `componentType:'classic'` mặc định giữ lịch cũ, ngày giờ có thêm nút mở danh sách giờ. `modern` có tóm tắt ngày đã chọn, nút ngày/giờ riêng ở DateTime, lịch dạng tròn và panel chọn giờ. Điều hướng tháng/năm, start/depth, ngày khóa, min/max và giá trị thực giữ chung logic.
- `interval:15` liệt kê các phút chia hết 15 tính từ 00:00. Classic mặc định 30, modern mặc định 0 (bước 1 theo phần hiển thị). `timeInterval` cũ vẫn dùng được nhưng không khai báo cả hai. Modern hỗ trợ object `{hour:2,minute:10,second:15}`: giờ theo bội 2, phút theo bội 10, giây theo bội 15. Giới hạn hour 0–23, minute/second 0–59; hour/minute 0 hoặc bỏ qua là bước 1; second 0/bỏ qua là mỗi giây nếu định dạng có giây, nếu không thì giữ danh sách phút. Số dương 1–1440 là alias phút cũ; 0 chỉ dùng modern. Bước giây dương mặc định hiển thị HH:mm:ss; định dạng phút được người dùng chọn rõ ràng vẫn được giữ ở input chính, popup luôn hiện đầy đủ giây.
- Khi có bước giây, ba cột phụ thuộc chỉ liệt kê phần giờ/phút/giây khả dụng theo thật sự min/max và DST. Tối đa 24+60+60 = 144 option DOM, không tạo 86.400 nút. Chọn từng hàng chỉ sửa nháp; bấm Xong hoặc Enter trong ô giờ xác nhận một lần. ArrowUp/Down/Home/End di chuyển focus, Space/Enter trên option chọn nháp. Escape đóng bỏ nháp; xác nhận giờ không đổi giữ nguyên mili giây và instant DST. Có thể nhập giờ hợp lệ ngoài cadence. Không dùng wheel giao diện thương mại.
- Danh sách chỉ gồm phút thật sự hợp lệ với ngày hiện tại, min/max tuyệt đối, startTime/endTime, ngày khóa và DST. Có thể nhập tay giờ hợp lệ ngoài bước, không ép làm tròn. Nếu không có slot nào thì báo rõ và vẫn nhập tay. Chỉ đánh dấu slot thật sự trùng với value đã commit. Mũi tên lên/xuống, Home/End, Enter hoặc chạm để chọn. Đổi ngày trong modern hiển thị panel giờ của ngày vừa chọn; theo hợp đồng native cũ ngày được commit trước, giờ được commit khi chọn/xác nhận.
- Kiểu hiển thị độc lập với theme, không tải asset Telerik. Test Chromium desktop/mobile adaptive, dark, ngày tháng, giờ, khoảng bounds, DST. Chưa kiểm thử màn hình đọc trợ năng hoặc thiết bị vật lý.

Tham khảo hành vi public: [componentType](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/componenttype), [DateTimePicker interval](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/interval).
