# DatePicker / DateTimePicker — nhập theo từng phần

Demo: [Nhập ngày theo từng phần](../native-preview/date-segments.html).

```js
const date = createDatePicker('#date',{
  dateInput:true, format:'dd/MM/yyyy',
  autoCorrectParts:false, autoAdjust:false,
  min:new Date(2028,0,1), max:new Date(2028,11,31)
});
```

- Mặc định `dateInput:false`: giữ nguyên nhập tay strict, 6 định dạng ngày và 3 định dạng giờ cũ. Không đổi hành vi dự án hiện có.
- Khi bật `dateInput:true`, một input thật: các phần ngày/tháng/năm, giờ/phút/AM-PM; dấu gạch dưới chỉ là phần chưa nhập. Nhập số, mũi tên trái/phải, Home/End chuyển phần; lên/xuống thay đổi số; Delete/Backspace xóa một phần, chọn toàn bộ rồi Delete xóa tất cả. Dấu phân cách chuyển phần. Paste ngày đầy đủ thay cả chuỗi, cho phép parseFormats đã hỗ trợ. Enter xác nhận; blur kiểm tra. 12h `h:mm tt` hiển thị giờ 2 chữ số khi chỉnh, 1 chữ số khi đã xác nhận. Không dùng placeholder giả làm giá trị.
- `autoCorrectParts` mặc định true khi bật dateInput: ví dụ 31/01/2028 đổi tháng sang 02 thì ngày 29; giới hạn từng phần giờ/phút. False giữ phần nhập sai và báo lỗi khi commit. Không tự suy ra năm chưa đủ chữ số; không tạo thời gian địa phương không tồn tại vì DST.
- `autoAdjust` mặc định true khi bật dateInput: một ngày hợp lệ vượt min/max sẽ về cận gần tương ứng (đến phút hợp lệ đối với DateTime). Cận bị khóa hoặc ngoài daily time range vẫn bị từ chối. False báo lỗi. `setValue` luôn strict, không tự điều chỉnh.
- `autoFill:true` chỉ DatePicker: rời ô với ít nhất một phần đã nhập thì bổ sung phần còn trống từ ngày hôm nay theo múi giờ trình duyệt. Enter không tự điền; ô trống hoàn toàn vẫn null nếu allowEmpty. Không đoán phần năm chưa đủ chữ số. Các option correction yêu cầu dateInput:true, lỗi cấu hình được báo trước khi tạo DOM.
- Native mask không phải standalone Kendo DateInput, không hỗ trợ mọi tùy chọn localization/segment steps hoặc mọi kiểu nhập IME. Chỉ hỗ trợ các định dạng native đã công bố, không chuyển đổi múi giờ. Browser Chromium desktop/mobile emulated và timezone New York có test; chưa test thiết bị thật, screen reader hoặc toàn bộ browser khác.

Tham khảo public behavior: [dateInput](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/dateinput), [autoCorrectParts](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/autocorrectparts), [autoAdjust](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/autoadjust), [autoFill](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/autofill).
