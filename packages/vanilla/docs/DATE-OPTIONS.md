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
- Mặt nạ số và autoCorrectParts/autoFill có hướng dẫn riêng [DATE-SEGMENTS.md](DATE-SEGMENTS.md). Mẫu có chữ dùng được segmented mask từ Alpha.220; cập nhật cấu hình native live từ Alpha.222. Mọi pattern ngày giờ/locale và non-Gregorian vẫn chưa hỗ trợ. Chưa test thiết bị thật/screen reader; không tuyên bố full parity.

Nghiệm thu: `npm run test:date-options` chạy Chromium desktop 1440×900, mobile emulated 390×844, New York timezone: năm nhuận, invalid date, primary/fallback, cấm ngày, tuần 53, period bounds, 12h, DST gap, daily bounds, button tap, narrow input. Cùng chạy unit, widgets3 và Grid browser.


## Alpha.222 — Transactional native date setOptions

`widget.setOptions(patch, {valueMode:'initial'})` validates a detached prospective configuration before publishing any state. All exposed native DateOptions/DateTimeOptions can be changed: culture, date/clock formats, alternate parser formats, yy pivot, segmented editing/correction, value/min/max, allowEmpty, daily time range, interval/cadence, calendar view and component type, special/disabled dates, messages/templates, callbacks, popup placement/animation/adaptive properties and shared field options. Default preserves current value as before. Explicit `value:Date|null` wins; `valueMode:'initial'` restores the cloned construction value if provided, otherwise retains current, matching the public DatePicker/DateTimePicker priority. No synthetic change; invalid mixed patch leaves input, raw text, caret, current Date and popup unchanged. Changing the parser/mask while a dirty draft or IME is active requires completing it first or supplying explicit replacement/reset. Messages-only mask updates preserve the selected segment. Ordinary calendar changes retain widget/input and open view; changing popup options safely retires the old overlay, closes exactly once, and applies new configuration on next open. Detached stale calendar/time controls cannot select. Native strict bounds, supported grammar and caller callback side effects are not universal Kendo parity.


## Alpha.247 — Native locale defaults and calendar week start

An explicitly configured supported BCP47 locale uses Gregorian Intl date order and clock defaults (unless an explicit format/clock is supplied), first day of week from browser Intl.Locale week data, localized visible calendar number labels, and the locale language on the widget and overlay. The omitted/default vi-VN contract retains dd/MM/yyyy, HH:mm and Monday. firstDayOfWeek overrides the locale; resetting it to null in setOptions restores the locale convention. Older runtimes without Intl.Locale week info use Monday unless explicitly overridden. Invalid/unsupported language tags fail before mount or atomically during live patch. Locale changes retain the same input and exact Date instant, do not emit a change, and do not translate caller-provided messages or alter the ISO week-number calculation. Calendar IDs remain ASCII Gregorian civil dates. Localized input digits/day-period labels and non-Gregorian calendars remain partial at this increment.


## Alpha.248 — Native Gregorian culture numerals and dayperiod

Supported Intl BCP47 culture strings now apply native short/long date and clock order, localized calendar and input numerals, grammatical month/weekday names, locale AM/PM designators and actual first-day conventions, including the Unicode region/first-weekday override. Older Intl implementations use a compact territory fallback rather than incorrectly defaulting US/Arabic calendars to Monday. Input accepts an entire Latin-keypad or entire locale digit repertoire, rejecting mixed repertoires within one date/time and invalid rollover/DST gap. The native segment editor keeps its canonical Latin state internally while showing localized digits, named month/weekday and dayperiod text, with actual localized keyboard input and popup time values. Explicit ar-EG now displays Arabic-Indic digits; use ar-EG-u-nu-latn for the prior Latin-number presentation. Existing vi-VN date and AM/PM defaults remain unchanged, while explicit locale extensions use Intl. Locale changes are atomic and preserve exact committed timestamps. Gregorian civil dates remain the native calendar model; explicitly requested non-Gregorian calendar extensions are rejected instead of silently faking them. No Telerik culture scripts or arbitrary custom culture registry, no third-party runtime dependency.


## Alpha.249 — Native civil period formats and exact fractional seconds

DatePicker now supports the full applicable Gregorian date-token family (d/dd, ddd/dddd, M/MM/MMM/MMMM, yy/yyyy), native locale d/D, m/M month/day and y/Y year/month aliases, compact mixed fixed/variable-width tokens, and explicit quoted/escaped literal text. Exact parsing explores only bounded token alternatives and rejects ambiguous new values: for example dMyyyy may display an existing date as 1112028 but that same ambiguous new text never selects an arbitrary date. An untouched existing Date retains its identity. Full date and period patterns share the segmented editor. Missing day defaults to the first day of the represented month/year; omitted year/month must come from a committed value or caller-provided cloned referenceDate. A programmatic parseDate call can pass referenceDate as its final argument. A weekday is validated against the completed civil date; weekday-only patterns cannot identify a date and are rejected. The month/year and year period selectors use existing start/depth and select the first allowed day, not an invented unavailable date. No time-only token belongs to the date-only picker.

DateTimePicker additionally supports the native local sortable s alias and f/ff/fff decimal second precision after a seconds field in the main clock/combined format (e.g. yyyy-MM-dd HH:mm:ss.fff). Actual segmented keyboard edits, exact milliseconds in independent Grid HTTP filter/editor, DST gap rejection and existing later-fold/no-op epoch preservation are tested. Shorter fraction projection retains hidden exact precision on untouched value. Time popup remains a bounded whole-second list rather than fabricating 1000 subsecond slots; specify an independent timeFormat for the list. UTC u, offset zzz, time-only primary projections and unrestricted interleaving of date/time tokens remain partial for DateTimePicker.
