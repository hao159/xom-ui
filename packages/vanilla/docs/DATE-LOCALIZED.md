# DatePicker / DateTimePicker · ngày theo ngôn ngữ

Preview Alpha.142. Demo thật: `demo/date-localized.html`. Định dạng hiển thị và nhập tay dùng chung với lịch, editor, filter của Grid; giữ giá trị `Date`. Không có dependency runtime.

```ts
import { createDatePicker, createDateTimePicker, formatDate, parseDate } from '@hao159/xom-ui-vanilla';
const vi = createDatePicker('#date', {
  culture: 'vi-VN', format: 'dddd, d MMMM yyyy',
  parseFormats: ['d/M/yyyy','yyyy-MM-dd'],
  value: new Date(2028, 1, 29), adaptiveMode: 'auto'
}); // Thứ Ba, 29 tháng 2 2028
const en = createDateTimePicker('#time', {
  culture: 'en-US', format: 'MMM d, yyyy',
  timeFormat: 'h:mm:ss tt', value: new Date(2028, 1, 29, 16, 4, 5)
}); // Feb 29, 2028 4:04:05 PM
const fr = parseDate('29 février 2028','d MMMM yyyy',false,'HH:mm','fr-FR');
const label = formatDate(fr!,'dddd, d MMMM yyyy',false,'HH:mm','fr-FR');
```

## Grammar hỗ trợ

| Token | Ý nghĩa | Ví dụ |
| --- | --- | --- |
| `d`, `dd` | Ngày 1–2 chữ số / đúng 2 chữ số | 5 / 05 |
| `M`, `MM` | Tháng 1–2 chữ số / đúng 2 chữ số | 2 / 02 |
| `MMM`, `MMMM` | Tên tháng rút gọn / đầy đủ theo ngữ cảnh ngày | Feb / February; févr. / février |
| `yyyy` | Đúng bốn chữ số, năm 0001–9999 | 2028 |
| `yy` | Đúng hai chữ số; cửa sổ 100 năm cấu hình | 28 |
| `ddd`, `dddd` | Thứ ngắn/dài, tùy chọn và phải khớp ngày thật | Tue / Tuesday; Thứ 3 / Thứ Ba |

- Đúng một ngày, tháng, năm, tối đa một thứ. Token cần literal phân cách (không chỉ là số, không nối liền). Separator space, /, -, ., dấu phẩy, :. Literal khác cần nháy đơn/kép hoặc escape backslash. Lặp dấu nháy trong quote là literal thật: `d 'l''an' M yyyy`. Ví dụ `d/M/yyyy`, `yyyy-M-d`, `dd.MM.yyyy`, `d MMMM yyyy`, `ddd, MMM d, yyyy`, `d 'de' MMMM 'de' yyyy`, `yyyy'年' M'月' d'日'`.
- Giữ nguyên sáu mẫu số và mặc định `dd/MM/yyyy`. `format` có thể là phần ngày hoặc mẫu kết hợp ngày/giờ; DateTime hỗ trợ clock grammar native Alpha.221, 24h hoặc 12h với A/P hay AM/PM ASCII và literal. Mẫu kết hợp có thể dùng `timeFormat` riêng cho danh sách giờ. Không chấp nhận ISO timezone/offset, DST gap, ngày tràn tháng, sai thứ, thiếu literal, tên tháng sai locale.
- Tên tháng/thứ lấy từ Intl.DateTimeFormat, calendar Gregorian, numberingSystem latn, tháng có ngữ cảnh ngày (ví dụ genitive tiếng Nga). So khớp NFC, không phân biệt case theo locale, không bỏ dấu/punctuation. Locale không được browser hỗ trợ hoặc tên tháng trùng/mơ hồ bị từ chối khi dùng mẫu chữ. Chữ số Latin; nhãn có thể khác ICU/Kendo. Locale không đổi múi giờ hoặc lịch.
- Mẫu tối đa 80 UTF-16 code units, input parse tối đa 256, không control char, cache 64 pattern. `parseFormats` tối đa 32 standalone / 6 Grid. Format chính ưu tiên, fallback ra hai ngày khác nhau thì từ chối. `DateFormat` TypeScript nhận chuỗi literal có yyyy hoặc yy; kiểm tra grammar đầy đủ runtime. `parseDate` trả null khi sai; `formatDate` mẫu mới sai ném RangeError. Constructor kiểm tra trước DOM.
- `dateInput:true` hỗ trợ toàn bộ grammar Gregorian được công bố, kể cả mẫu số cũ, yy, tháng/thứ có chữ và literal. Mẫu khác trong `parseFormats` có thể dán cả ngày rồi hiển thị mẫu chính; AutoCorrectParts/autoAdjust/autoFill không đổi. Mặc định `dateInput:false` là nhập strict không theo phần.
- `value()` trả Date clone. Setter `value(string)` im lặng, lỗi không ghi đè giá trị trước. Khi người dùng commit bản nhập tay mà nghĩa giống ngày giờ hiển thị, giữ chính xác epoch-ms (kể cả DST fold), không phát change. Setter chuỗi programmatic đặt thời điểm parse theo độ chính xác của chuỗi; dùng setter Date nếu muốn bảo toàn ms tùy ý. Nhập ngày/giờ khác tạo Date tương ứng.
- Ghi chú lịch sử: giới hạn format/culture của bản này được mở rộng ở Alpha.247–252. Xem phần formatMode và timestamp cuối trang; chỉ Gregorian, không thực thi expression.

## Grid — editor và filter dùng chung grammar

```ts
const column = {
  field:'orderedAt', title:'Thời điểm', type:'datetime' as const,
  dateEditor:{culture:'en-US',format:'dddd, MMMM d, yyyy' as const,timeFormat:'h:mm:ss tt' as const},
  dateFilter:{culture:'vi-VN',format:'d MMMM yyyy' as const,timeFormat:'HH:mm:ss' as const},
  format:(v:unknown)=>v instanceof Date ? formatDate(v,'d MMM yyyy',true,'HH:mm:ss','vi-VN') : ''
};
```

Grid giữ Date, callback format chỉ hiển thị. Filter sai không gửi request, đúng chuyển Date sang ISO theo transport hiện có. Save sai không ghi; giới hạn, thông báo, calendar dùng widget native. Không đoán bằng `new Date(text)`, không chuyển timezone.

## Kiểm thử

`npm run test:date-localized`: 1.080 mẫu oracle civil/Intl, 8 locale vi-VN/en-US/fr-FR/de-DE/ru-RU/ja-JP/ar-EG/tr-TR, năm 1/99/9999, leap, literal và accent. Chromium desktop/touch 390×844, adaptive sheet thật, tên ARIA, sai thứ/locale, fallback mơ hồ, exact epoch-ms, paste desktop native / mobile ClipboardEvent giả lập. DST gap/fold ở America/New_York. Grid row/menu filter và popup editor thật trên hai kích thước; HTTP fixture độc lập không dùng cùng parser, invalid không gửi request/write, valid ISO đúng và previous .789ms giữ nguyên, mỗi sửa hợp lệ một write. Không kết nối backend thật; thiết bị thật, Safari và screen reader chưa kiểm thử đầy đủ.

Tham khảo ngữ nghĩa công khai, không sao chép code: [Date formatting](https://www.telerik.com/kendo-jquery-ui/documentation/globalization/intl/dateformatting), [parseFormats](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/parseformats), [culture](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/culture).

## Năm hai chữ số, cửa sổ thế kỷ (Alpha.151)

Demo: `demo/date-localized.html?short=1`. `yy` hiển thị hai chữ số đúng; khi chưa có giá trị lịch sử, cách parse dùng cửa sổ 100 năm kết thúc tại `twoDigitYearMax` (mặc định 2029, tương ứng 1930–2029). Chỉ nhận số nguyên 100–9999, không điều chỉnh ngày sai như 29/02/1930. Mỗi widget/preset Grid có mốc riêng, không cần sửa global culture.

```ts
const short = createDatePicker('#date', {
  format:'dd/MM/yy', twoDigitYearMax:2099,
  dateInput:true, autoCorrectParts:false, autoAdjust:false,
  parseFormats:['dd/MM/yyyy']
});
short.value('01/01/30'); // 2030
parseDate('01/01/30','dd/MM/yy'); // 1930, default 2029
parseDate('01/01/30','dd/MM/yy',false,'HH:mm','vi-VN',2099); // 2030
```

- Định dạng ngày ngắn hỗ trợ cả tên tháng/thứ mặc định và đủ 12 mẫu số cho mask yyyy/yy. Năm chỉ hai chữ số không suy đoán từ ngày/tháng sai. `parseFormats` vẫn ưu tiên format chính và từ chối fallback mơ hồ; `yyyy` tường minh cho phép đổi thế kỷ.
- Chỉnh sửa tương tác giữ năm đầy đủ của Date đã lưu nếu phần yy vẫn giữ nguyên, kể cả ngày lịch sử ngoài cửa sổ. Ví dụ đang có 29/02/2000 với mốc 1999: nhập lại y nguyên hoặc sửa thành 28/02/00 vẫn là năm 2000; nhập 28/02/1900 theo fallback tường minh mới đổi thành 1900. Muốn đặt một thế kỷ khác dùng năm bốn chữ số, chọn lịch hoặc `value(Date)`. Setter chuỗi programmatic và helper `parseDate` luôn dùng mốc đã chọn khi chỉ có yy. Giá trị no-op giữ epoch-ms và DST fold; nhập mới bị rà soát ngày Gregorian/DST.
- Mask yy cần đủ hai chữ số trước commit strict. Mũi tên lên/xuống theo năm thực trong cửa sổ, chặn tại đầu/cuối, không nhảy ngược một thế kỷ; với năm đang lưu ngoài cửa sổ, không dùng spin để đổi thế kỷ, hãy chọn lịch/nhập năm đầy đủ.
- Grid dateEditor/dateFilter độc lập nhận `twoDigitYearMax`, serialize Date ISO chính xác; nhập sai không gửi query/mutation. Không tự biến ngày into UTC, không thay đổi format/bounds cũ.
- Ghi chú lịch sử: Alpha.247–252 bổ sung các mẫu Gregorian/locale/timestamp còn thiếu; xem phần cuối.

Tham khảo hành vi công khai: [yy date formatting](https://www.telerik.com/kendo-jquery-ui/documentation/globalization/intl/dateformatting), [twoDigitYearMax culture behavior](https://www.telerik.com/kendo-jquery-ui/documentation/knowledge-base/datepicker-parse-dates-greater-than-2029), [parseFormats](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/parseformats).

### Standard native locale aliases and combined date/time patterns

```ts
createDatePicker('#date', { culture: 'en-US', format: 'd', parseFormats: ['D'] });
createDatePicker('#mask', { culture: 'de-DE', format: 'd', dateInput: true });
createDateTimePicker('#stamp', {
  culture: 'en-US',
  format: 'G',
  parseFormats: ['g', 'MM/dd/yyyy HH:mm:ss']
});
createDateTimePicker('#clock', { culture: 'de-DE', format: 'd', timeFormat: 'T' });
```

- `d`: locale short Gregorian date; `D`: long date including weekday.
- `g`/`G`: short date + short/long local clock; `f`/`F`: long date + short/long clock.
- `t`/`T` in `timeFormat`: locale 12/24-hour convention, minute/second precision.
- A supported clock suffix in `format` or an alternate `parseFormats` entry
  (for example `yyyy-MM-dd HH:mm:ss`) defines an actual combined datetime
  format. An explicitly conflicting `timeFormat` is rejected before mounting.
- Short-date `dateInput:true` resolves to fixed numeric segments on supported
  common separators (including dots); named long/date-time patterns remain
  free-text strict inputs. Grid dateEditor/dateFilter use the same resolver.

These patterns are derived from browser Intl Gregorian format parts, not
Kendo culture JS. Year remains four digits, numeric digits Latin, 12-hour
markers AM/PM. Standard alias values use local civil time, never guess a
timezone; ordinary/NBSP/narrow-NBSP spacing in date literals is equivalent.
No arbitrary timezone or executable format expressions, no non-Gregorian
calendar, and no incomplete time-only inference. Primary format wins and
conflicting alternate interpretations are rejected.

### Month cell templates — Alpha.169

Both DatePicker and DateTimePicker share `month.cellMode: 'range'`: the content template is applied to dates within absolute min/max even if shown as adjacent-month days. The empty template is applied outside the bounds. Disabled days inside those bounds remain content and cannot be selected. Existing callback-only `month` uses the unchanged adjacent-month behavior unless range mode is requested. The detached callback context now exposes `inRange` independently of `disabled`.

```ts
createDatePicker('#due', {
  min: new Date(2028, 0, 31),
  max: new Date(2028, 1, 15),
  weekNumber: true,
  month: {
    cellMode: 'range',
    html: {
      content: '<span class="available">#= data.value #</span>',
      empty: '<small class="unavailable">#= value #</small>',
      weekNumber: '<b>#= weekNumber #</b>'
    }
  }
});
```

`month.html` compiles through the shared native safe structural HTML subset before mounting. Scalar interpolation is text, not executable JavaScript; unknown/unsafe elements and attributes, accessor config and conflicting callback+HTML slots are rejected. Callbacks still return literal text or cloned Nodes. Actual disabled and selected state remains owned by the calendar; arbitrary Kendo expression templates remain partial. See [official month API](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datepicker/configuration/month).

### Live calendar options — Alpha.170

`DatePicker.setOptions` and `DateTimePicker.setOptions` now accept `DateOptionsPatch` alongside the shared input options. You can change both bounds together, first day of week, week numbers, templates, messages, footer, special dates and arrays of disabled dates without destroying the input. For example:

```ts
picker.setOptions({
  min: new Date(2028, 1, 1),
  max: new Date(2028, 1, 20),
  firstDayOfWeek: 0,
  weekNumber: true,
  disableDates: [new Date(2028, 1, 12)],
  messages: { calendar: 'Lịch giao hàng' },
  size: 'large'
});
```

All own data properties are validated before state changes. Invalid/contradictory bounds or excluding the committed date rejects the patch, including simultaneous appearance changes. Dates are cloned; null removes an applicable setting. Existing value, input, draft and popup lifecycle are retained. Format, initial value, changing callbacks and dynamic disableDates functions are outside this partial method; use a new instance for those. Application callback failures during rendering are not contractual rollback points.


## Alpha.220 — Localized native dateInput

With `dateInput:true`, all bounded Gregorian date patterns including named months (`MMM`/`MMMM`), variable numeric dates, quoted/escaped literals and long `D` aliases now edit in the same native input. Focus shows fixed-width canonical numeric segments; a named month displays its locale label when valid. Select it with keyboard/touch; type its two-digit month number, use Up/Down, or cycle locale names by initial letter. Whole-date paste still requires a strict matching pattern; a manually typed numeric substitution is not accepted for a named month. The committed display uses the exact original format; immutable DateTime precision and DST behavior remain unchanged. Explicit inputMode wins. Native Grid dateFilter/dateEditor use this same behavior; standalone proprietary DateInput and non-Gregorian/timezone formats are separate.


## Alpha.221 — Native custom timeFormat

`DateTimePicker` now supports bounded `H/HH` or `h/hh`, `m/mm`, optional `s/ss`, and ASCII `t/tt` (A/P or AM/PM), with separated, quoted or escaped literals. Exactly one hour/minute, at most one second; a 12-hour clock requires a period and 24-hour clock forbids one. For example `format: "yyyy-MM-dd H.mm.ss", timeFormat: "tt h 'h' m"` displays the main date as 2028-02-29 16.05.06 and the list time as PM 4 h 5. Explicit combined input and list formats are independent, as in the public [timeFormat contract](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/timeformat); if format is date-only, legacy coupling/default remains. The strict parser, segmented mask, classic popup list and modern seconds editor share one grammar, retaining exact hidden precision on unchanged display. No timezone/era/fractional-second tokens or proprietary culture scripts.

## Alpha.250–252 — Exact primary DateTime projection

```ts
createDateTimePicker("#stamp", {
  format: "yyyy-MM-ddTHH:mm:ss.fffZ", // UTC; bare Z is the marker
  dateInput: true,
  timeFormat: "HH:mm:ss" // independent local popup list
});
createDateTimePicker("#dayOnly", {
  formatMode: "projection", format: "yyyy-MM-dd",
  referenceDate: new Date(2028, 1, 29, 16, 4, 5, 678), dateInput: true
});
```

- Direct and segmented input accept all applicable Gregorian documented tokens: d/dd/ddd/dddd, M/MM/MMM/MMMM, yy/yyyy, H/HH, h/hh, m/mm, s/ss, t/tt, f/ff/fff, zzz, and aliases d/D, m/M, y/Y, t/T, g/G/f/F, s/u. Local and absolute timestamp parsing is bounded, never Date.parse; ambiguity, rollover and nonexistent local times reject. Unquoted ISO T and UTC Z are supported; quoted or escaped characters remain literals.
- `zzz` uses ±HH:mm up to ±14:00 and represents distinct DST fold instants; editing foreign offset preserves it in draft until commit, then displays the same epoch in browser local offset. Historical sub-minute local offsets are not representable by zzz and reject. UTC u/Z directly edits UTC fields. Popup selection remains local. Both visible civil fields and the resulting instant in the browser local calendar must be within Gregorian years 1 through 9999. An otherwise syntactically valid UTC/offset input crossing into local year 0 or 10000 is rejected rather than adding an unrepresentable calendar date; formatting, setters and the parser share this guard.
- The explicit `formatMode:"projection"` opt-in makes format the exact independent primary string; legacy date-only format + timeFormat remains the default. A date-only edit retains the committed/reference time (exact seconds and milliseconds), or midnight if none. Periods omit lower date fields according to documented anchor rules. A partial clock with no visible hour or a 12-hour clock without period needs current/reference clock; other omitted required partial-clock fields use that anchor or zero. With visible hour and minute ordinary omitted seconds/fractions remain zero on new input. A date-less time-only projection needs actual current/reference date; an anchored derived weekday must match that civil day, and calendar selection can choose another date. Unchanged display preserves hidden precision and DST folds.
- `formatDate(..., formatMode)` accepts the optional sixth mode argument; `parseDate(..., referenceDate, formatMode)` accepts the optional eighth. Grid dateFilter/dateEditor accept the same formatMode (datetime only). setOptions validates atomically; invalid/dirty mode changes leave original input, value and draft.
- Standalone proprietary DateInput is a separate component, not claimed by the documented boolean integrated dateInput rows. Core remains original native TypeScript/DOM.
