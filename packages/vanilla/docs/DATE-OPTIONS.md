# DatePicker và DateTimePicker — lịch nâng cao
Native DOM/TypeScript, không phụ thuộc jQuery. Demo: `demo/date-options.html`. Mục tiêu: chọn và nhập ngày giờ hợp lệ, không tự sửa ngày sai thành ngày khác.
 
```ts
const picker = createDatePicker('#date', {
  value: new Date(2028, 1, 29),
  parseFormats: ['yyyy-MM-dd'],
  weekNumber: true,
  dates: [new Date(2028, 1, 29)],
  disableDates: [new Date(2028, 1, 28)],
  size: 'large', rounded: 'medium', fillMode: 'outline',
  month: {content: c => String(c.value)},
  ARIATemplate: date => 'Ngày ' + formatDate(date),
  onKeyDown: event => { if (event.shiftKey && event.key === 'Enter') return false; },
});
const shift = createDateTimePicker('#shift', {
  value: new Date(2028, 1, 29, 9, 30),
  timeFormat: 'hh:mm tt',
  startTime: new Date(2001, 0, 1, 8, 30),
  endTime: new Date(2001, 0, 1, 17),
  timeInterval: 30
});
```

- `DateFormat`: giữ nguyên sáu mẫu số dd/MM/yyyy, yyyy-MM-dd, MM/dd/yyyy, yyyy/MM/dd, dd-MM-yyyy, MM-dd-yyyy (và sáu biến thể yy, mốc twoDigitYearMax từ Alpha.151); thêm [grammar Gregorian ngày có chữ](DATE-LOCALIZED.md). Chính xác token, literal, tên tháng/thứ và ngày thực. `parseFormats` bổ sung whitelist, format chính luôn ưu tiên (kể cả khi trùng pattern khác); fallback bất đồng kết quả bị từ chối. Khi commit, trả về format chính. `valid()` chỉ true khi raw input khớp giá trị đã commit.
- Calendar `start/depth`: month (ngày), year (tháng), decade (năm), century (thập kỷ), start >= depth; chọn period lấy ngày hợp lệ đầu tiên trong period, dùng min/max và ngày cấm. Không phát sự kiện chọn khi chỉ điều hướng.
- `weekNumber`: cột tuần ISO 8601, lấy thứ Hai thuộc hàng; `firstDayOfWeek` 0–6. `dates` đánh dấu ngày đặc biệt; mảng Date cấm/đánh dấu được sao chép thành day keys. `month.content/empty/weekNumber` cho callback Node hoặc text; chuỗi không được parse HTML, Node được clone. Tránh gắn interactive controls trong template cell.
- `footer:false` ẩn nút hôm nay; text/callback Node đổi nội dung nút trong view ngày. `messages` tùy chỉnh nhãn chính; ARIATemplate tùy chỉnh aria-label ngày. Locale dùng tên tháng/thứ Gregorian cho cả lịch và định dạng có chữ, không hỗ trợ lịch phi Gregorian.
- `timeFormat` HH:mm, hh:mm tt, h:mm tt và phiên bản thêm :ss (AM/PM ASCII) cho input chính và ô giờ. `startTime/endTime` lấy giờ/phút địa phương của Date; ngày của hai mốc không tính. Không hỗ trợ khoảng qua nửa đêm (bị reject). Bounds tuyệt đối min/max vẫn được kiểm tra. Khi điều chỉnh phút, không chỉnh qua ngày khác; chọn phút hợp lệ trong ca, bỏ qua DST gap. Nhập tay 02:30 vào giờ không tồn tại bị từ chối. DST overlap dùng hành vi Date địa phương của JS.
- `onKeyDown` trên ô ngày hoặc giờ nhận KeyboardEvent; return false/preventDefault veto xử lý phím nội bộ, bỏ qua IME. Chưa có keyboard đầy đủ tương đương Kendo Calendar.
- Mặt nạ số và autoCorrectParts/autoFill có hướng dẫn riêng [DATE-SEGMENTS.md](DATE-SEGMENTS.md). Mẫu có chữ không dùng segmented mask; mọi pattern ngày giờ/locale, non-Gregorian và dynamic setOptions đầy đủ vẫn chưa hỗ trợ. Chưa test thiết bị thật/screen reader; không tuyên bố full parity.

Nghiệm thu: `npm run test:date-options` chạy Chromium desktop 1440×900, mobile emulated 390×844, New York timezone: năm nhuận, invalid date, primary/fallback, cấm ngày, tuần 53, period bounds, 12h, DST gap, daily bounds, button tap, narrow input. Cùng chạy unit, widgets3 và Grid browser.
