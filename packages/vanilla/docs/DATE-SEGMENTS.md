# DatePicker / DateTimePicker — nhập theo từng phần

Demo: [Nhập ngày theo từng phần](../native-preview/date-segments.html).

```js
const date = createDatePicker('#date',{
  dateInput:true, format:'dd/MM/yyyy',
  autoCorrectParts:false, autoAdjust:false,
  min:new Date(2028,0,1), max:new Date(2028,11,31)
});
```

- Mặc định `dateInput:false`: giữ nguyên nhập tay strict và sáu mẫu số cũ, thêm [grammar ngày theo ngôn ngữ](DATE-LOCALIZED.md). `dateInput:true` dùng toàn bộ grammar Gregorian native đã công bố, gồm mẫu số cũ, yy, tên tháng/thứ theo ngôn ngữ và literal; mốc năm twoDigitYearMax xem DATE-LOCALIZED.md. parseFormats nhận mẫu ngày khác để dán cả ngày. Không đổi hành vi dự án hiện có.
- Khi bật `dateInput:true`, một input thật: các phần ngày/tháng/năm, giờ/phút/AM-PM; dấu gạch dưới chỉ là phần chưa nhập. Nhập số, mũi tên trái/phải, Home/End chuyển phần; lên/xuống thay đổi số; Delete/Backspace xóa một phần, chọn toàn bộ rồi Delete xóa tất cả. Dấu phân cách chuyển phần. Paste ngày đầy đủ thay cả chuỗi, cho phép parseFormats đã hỗ trợ. Enter xác nhận; blur kiểm tra. 12h `h:mm tt` hiển thị giờ 2 chữ số khi chỉnh, 1 chữ số khi đã xác nhận. Không dùng placeholder giả làm giá trị.
- `autoCorrectParts` mặc định true khi bật dateInput: ví dụ 31/01/2028 đổi tháng sang 02 thì ngày 29; giới hạn từng phần giờ/phút. False giữ phần nhập sai và báo lỗi khi commit. Không tự suy ra năm chưa đủ chữ số; không tạo thời gian địa phương không tồn tại vì DST.
- `autoAdjust` mặc định true khi bật dateInput: một ngày hợp lệ vượt min/max sẽ về cận gần tương ứng (đến phút hợp lệ đối với DateTime). Cận bị khóa hoặc ngoài daily time range vẫn bị từ chối. False báo lỗi. `setValue` luôn strict, không tự điều chỉnh.
- `autoFill:true` chỉ DatePicker: rời ô với ít nhất một phần đã nhập thì bổ sung phần còn trống từ ngày hôm nay theo múi giờ trình duyệt. Enter không tự điền; ô trống hoàn toàn vẫn null nếu allowEmpty. Không đoán phần năm chưa đủ chữ số. Các option correction yêu cầu dateInput:true, lỗi cấu hình được báo trước khi tạo DOM.
- Native mask không phải standalone Kendo DateInput, không hỗ trợ mọi tùy chọn định dạng, token thứ hoặc segment steps hoặc mọi kiểu nhập IME. Chỉ hỗ trợ các định dạng native đã công bố, không chuyển đổi múi giờ. Browser Chromium desktop/mobile emulated và timezone New York có test; chưa test thiết bị thật, screen reader hoặc toàn bộ browser khác.

Tham khảo public behavior: [dateInput](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/dateinput), [autoCorrectParts](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/autocorrectparts), [autoAdjust](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/autoadjust), [autoFill](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/autofill).


## Nhãn phần nhập và số tuần (Alpha.134)

Dùng chung một preset `DateMessages` cho DatePicker và DateTimePicker:

```ts
const messages: DateMessages = {
  dateInput: {
    day: 'Ngày', month: 'Tháng', year: 'Năm',
    hour: 'Giờ', minute: 'Phút', second: 'Giây', dayperiod: 'Buổi'
  },
  weekColumnHeader: 'Số tuần ISO trong năm',
  week: 'Tuần', invalid: 'Nhập đúng ngày giờ'
};
const field = createDatePicker('#day', {
  dateInput: true, weekNumber: true, messages,
  autoCorrectParts: false, autoAdjust: false
});
```

- Khi chưa nhập, nhãn thật trong input được chọn theo từng phần. Nhãn có thể dài khác nhau, Unicode hoặc có dấu phân cách. Khi gõ, phần đó trở lại số theo độ rộng định dạng; phần khác giữ nguyên. Vị trí caret/selection tính theo chuỗi đang thấy, không theo độ dài nhãn cố định.
- Định dạng và parsing vẫn dùng mask số canonical, dấu gạch dưới biểu diễn trạng thái chưa nhập nội bộ. Không xem nhãn là giá trị, không dịch AM/PM đã nhập, không tự xác nhận khi mới gõ. Đọc bằng `value()` (Date/null); đừng parse trực tiếp input đang có nhãn. Paste chuỗi ngày/giờ đúng format, sửa bằng phím, IME, DST, min/max và strict mode vẫn có cùng hợp đồng. Không khai báo nhãn giữ cách nhập cũ; `dateInput:false` bỏ qua nhãn từng phần. `placeholder` explicit vẫn ưu tiên khi chưa focus.
- `dateInput` nhận bảy nhãn có token hiện hành: day, month, year, hour, minute, second, dayperiod. `weekday` được snapshot nhưng chưa có hiệu ứng vì định dạng native hiện không có token thứ có thể chỉnh. Mỗi nhãn không trống, tối đa 64 code units, không ký tự điều khiển; text literal không HTML. Các nhãn lịch/thời gian/lỗi/tuần cũ vẫn là text; accessor và khóa không hợp lệ bị từ chối.
- `weekColumnHeader` dùng với `weekNumber:true` để thêm mô tả tiếp cận thực cho nhóm lịch (và tooltip đầy đủ), không làm rộng cột số tuần. Text nhìn thấy vẫn là `messages.week` hoặc “Tuần”. Chuỗi rỗng giữ nhãn mặc định. Không claim kiểm thử screen reader thật.
- `GridOptions.dateMessages` và `GridColumn.dateMessages` chuẩn hóa dùng chung. `dateEditor.messages`/`dateFilter.messages` ghi đè theo mục đích; hợp nhất từng key lồng nhau, không làm mất nhãn đã chia sẻ. Các object được clone trước tạo widget; `getColumns()` không lộ reference nội bộ. Tuỳ chọn chỉ ảnh hưởng native date/datetime editor và filter.
- Popup Grid commit nháp hợp lệ trước khi kiểm tra constraint của form. Sửa một ngày lỗi rồi bấm Lưu trực tiếp không mắc lỗi cũ; native required/type/range, widget bounds và custom validate vẫn phải đạt trước khi gọi save. Kiểm thử HTTP fixture: không mutation khi sai, đúng một mutation khi lần bấm đầu hợp lệ và một lần khi Enter từ trường text.

[Demo tương tác](../native-preview/date-messages.html). Kiểm tra Chromium desktop 1280×900 và mobile giả lập 390×844; native-date regressions, paste clipboard, touch adaptive, selection/IME/DST, Grid row/menu filter và popup save. Kendo messages umbrella vẫn partial vì không có token weekday và format/DateInput standalone chưa đầy đủ.

Đối chiếu tài liệu chính thức: [DatePicker messages](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/messages), [DateTimePicker messages](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/messages), [DateInput placeholder keys](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/messages/dateinput).


## Alpha.220 — Localized native dateInput

With `dateInput:true`, all bounded Gregorian date patterns including named months (`MMM`/`MMMM`), variable numeric dates, quoted/escaped literals and long `D` aliases now edit in the same native input. Focus shows fixed-width canonical numeric segments; a named month displays its locale label when valid. Select it with keyboard/touch; type its two-digit month number, use Up/Down, or cycle locale names by initial letter. Whole-date paste still requires a strict matching pattern; a manually typed numeric substitution is not accepted for a named month. The committed display uses the exact original format; immutable DateTime precision and DST behavior remain unchanged. Explicit inputMode wins. Native Grid dateFilter/dateEditor use this same behavior; standalone proprietary DateInput and non-Gregorian/timezone formats are separate.


## Alpha.221 — Native custom timeFormat

`DateTimePicker` now supports bounded `H/HH` or `h/hh`, `m/mm`, optional `s/ss`, and ASCII `t/tt` (A/P or AM/PM), with separated, quoted or escaped literals. Exactly one hour/minute, at most one second; a 12-hour clock requires a period and 24-hour clock forbids one. For example `format: "yyyy-MM-dd H.mm.ss", timeFormat: "tt h 'h' m"` displays the main date as 2028-02-29 16.05.06 and the list time as PM 4 h 5. Explicit combined input and list formats are independent, as in the public [timeFormat contract](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/timeformat); if format is date-only, legacy coupling/default remains. The strict parser, segmented mask, classic popup list and modern seconds editor share one grammar, retaining exact hidden precision on unchanged display. No timezone/era/fractional-second tokens or proprietary culture scripts.


Alpha.248: the canonical numeric mask remains unchanged internally. With a supported non-Latin culture, segment presentation maps its digits and period names to the actual locale, accepts real localized digit input and whole-date paste, keeps UTF-16 caret offsets for multi-code-unit digit glyphs, and validates an entire consistent digit repertoire. Sample: ar-EG with dd/MM/yyyy and hh:mm:ss tt; explicit ar-EG-u-nu-latn retains Latin numbers. Vietnamese legacy AM/PM stays ASCII. Calendar and time popup labels use the same locale.


Alpha.249: compact full-date patterns, named month/year or year-only period masks and explicitly anchored month/day/day-only masks use actual canonical segment positions without guessing missing identity. Derived weekday text matches the anchored date and invalid weekday input is rejected. DateTimePicker fractions f/ff/fff are editable exact 1/2/3-digit segments after seconds; shorter display precision retains an unchanged committed Date's exact milliseconds. Main input fraction is independent of bounded whole-second popup.
