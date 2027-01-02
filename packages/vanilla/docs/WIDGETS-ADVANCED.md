# Các bộ nhập liệu nâng cao — Vanilla

## Ngày và ngày giờ

```ts
const date = createDatePicker('#date', {
  culture:'vi-VN', firstDayOfWeek:1,
  format:'dd/MM/yyyy',
  min:new Date(2026,0,1), max:new Date(2027,11,31),
  disableDates:day=>day.getDay()===0,
  allowEmpty:false,
});
const time = createDateTimePicker('#time', {
  value:new Date(2026,11,27,9,0), timeInterval:15,
  min:new Date(2026,11,27,8), max:new Date(2026,11,27,18)
});
```

Các ngày bị khóa không chấp nhận chọn hay nhập tay; hàm disableDates nhận Date tại đầu ngày địa phương, nên giữ hàm không tác dụng phụ. culture tùy chỉnh tên tháng/thứ lịch theo Intl; định dạng nhập vẫn phải chọn một trong sáu format đã công bố. firstDayOfWeek là 0 (Chủ nhật) đến 6 (Thứ bảy). Chạm hàng tên tháng để chọn tháng, chạm tên năm để chọn năm, chọn năm rồi tháng quay lại ngày. timeInterval là số phút mỗi lần bấm +/− hoặc phím mũi tên trong ô giờ, không bắt nhập tay bội số đó. Xem DATE-OPTIONS.md về parseFormats, weekNumber, start/depth và timeFormat. Chọn ngày tự giữ giờ hiện tại nếu hợp lệ hoặc chọn phút hợp lệ gần nhất trong khoảng. Ngày giờ vẫn là địa phương, chính xác tới phút; DST không tự làm tròn thời điểm không tồn tại.

## DropDownList / MultiSelect / AutoComplete / ComboBox

```ts
const list = createDropDownList('#customers', {
  items: customers, // { value: string | number, label: string }
  virtual:{itemHeight:40,maxHeight:280,overscan:4},
  onChange:id=>console.log(id)
});
```

virtual (mặc định false) giới hạn số phần tử DOM của kết quả đã nạp, cho phép cuộn và điều hướng bàn phím. Không phải giao thức server paging; nếu dùng read(term, signal), server vẫn cần trả danh sách giới hạn phù hợp. Mỗi value duy nhất, số phải hữu hạn, label là chuỗi. read có debounce mặc định 300ms, hủy yêu cầu lỗi thời. Trong thời gian debounce, lựa chọn cũ bị xóa ngay, không thể chọn nhầm. Kết quả sai kiểu hiển thị trạng thái tải lỗi, không dùng HTML thô. maxSelected áp dụng cả giá trị khởi tạo/lập trình và thao tác chọn; giá trị trùng hoặc vượt giới hạn không được chấp nhận.

## NumericTextBox

```ts
const amount = createNumericTextBox('#amount', {
  culture:'vi-VN', value:12345.5, min:0, max:50000,
  decimals:2, step:0.25, allowEmpty:false,
  onChange:value=>console.log(value)
});
if (amount.valid()) console.log(amount.value());
amount.setReadonly(true);
```

Options: value (number|null, null mặc định), min/max (bao gồm cận), decimals (0–12, mặc định 2), step (>0, mặc định 1), culture (vi-VN mặc định), useGrouping (true), label, placeholder, disabled, readonly, allowEmpty (true), spinner (true), onChange. Nhập số theo dấu thập phân và phân cách hàng nghìn của culture; không nhận dấu nhóm sai, scientific notation, NaN, Infinity hay số ngoài MAX_SAFE_INTEGER. Từ chối chuỗi thập phân bị mất chữ số khi chuyển sang Number. Giá trị được làm tròn theo decimals, nửa đơn vị làm tròn xa 0, trước khi kiểm tra cận. Khi nhập sai, giữ giá trị hợp lệ trước và báo invalid; caller phải dùng valid() trước submit. value()/setValue(value,emit=false)/valid()/enable(value=true)/setReadonly(value=true)/destroy(); element và input. Dùng parseNumber(text,culture) cho parser không cần DOM; null nếu không hợp lệ. Đây là JavaScript Number, không phải decimal chính xác tuyệt đối cho quyết toán tài chính.

## Giao diện hệ thống

```ts
setTheme('#app',{preset:'shadcn',mode:'system',density:'compact',tokens:{'--xv-accent':'#0f766e'}});
const state=getTheme('#app'); // mode + resolvedMode, palette, density, inline tokens
resetTheme('#app'); // bỏ riêng theme Xóm UI, giữ style không liên quan
```

system theo prefers-color-scheme và cập nhật khi hệ điều hành đổi sáng/tối. Gọi resetTheme trước khi tháo host hoặc khi không muốn áp dụng theme tùy chỉnh nữa.

Alpha.21: xem NUMERIC-OPTIONS.md về format/factor, round, restrictDecimals, autoAdjust, dynamic bounds, affixes, appearance và events.
