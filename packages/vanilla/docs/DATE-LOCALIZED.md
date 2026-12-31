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
| `ddd`, `dddd` | Thứ ngắn/dài, tùy chọn và phải khớp ngày thật | Tue / Tuesday; Thứ 3 / Thứ Ba |

- Đúng một ngày, tháng, năm, tối đa một thứ. Token cần literal phân cách (không chỉ là số, không nối liền). Separator space, /, -, ., dấu phẩy, :. Literal khác cần nháy đơn/kép hoặc escape backslash. Lặp dấu nháy trong quote là literal thật: `d 'l''an' M yyyy`. Ví dụ `d/M/yyyy`, `yyyy-M-d`, `dd.MM.yyyy`, `d MMMM yyyy`, `ddd, MMM d, yyyy`, `d 'de' MMMM 'de' yyyy`, `yyyy'年' M'月' d'日'`.
- Giữ nguyên sáu mẫu số và mặc định `dd/MM/yyyy`. `format` là phần ngày; DateTime thêm `timeFormat` cũ (24h hoặc 12h AM/PM ASCII, phút/giây). Không chấp nhận ISO timezone/offset, DST gap, ngày tràn tháng, sai thứ, thiếu literal, tên tháng sai locale hoặc năm hai chữ số.
- Tên tháng/thứ lấy từ Intl.DateTimeFormat, calendar Gregorian, numberingSystem latn, tháng có ngữ cảnh ngày (ví dụ genitive tiếng Nga). So khớp NFC, không phân biệt case theo locale, không bỏ dấu/punctuation. Locale không được browser hỗ trợ hoặc tên tháng trùng/mơ hồ bị từ chối khi dùng mẫu chữ. Chữ số Latin; nhãn có thể khác ICU/Kendo. Locale không đổi múi giờ hoặc lịch.
- Mẫu tối đa 80 UTF-16 code units, input parse tối đa 256, không control char, cache 64 pattern. `parseFormats` tối đa 32 standalone / 6 Grid. Format chính ưu tiên, fallback ra hai ngày khác nhau thì từ chối. `DateFormat` TypeScript nhận chuỗi literal có yyyy; kiểm tra grammar đầy đủ runtime. `parseDate` trả null khi sai; `formatDate` mẫu mới sai ném RangeError. Constructor kiểm tra trước DOM.
- `dateInput:true` vẫn chỉ sáu mẫu số. Có thể dùng mẫu chữ trong `parseFormats` để dán cả ngày rồi hiển thị dạng số. AutoCorrectParts/autoAdjust/autoFill của mask cũ không đổi. Mặc định `dateInput:false` để nhập mẫu chữ strict.
- `value()` trả Date clone. Setter `value(string)` im lặng, lỗi không ghi đè giá trị trước. Khi người dùng commit bản nhập tay mà nghĩa giống ngày giờ hiển thị, giữ chính xác epoch-ms (kể cả DST fold), không phát change. Setter chuỗi programmatic đặt thời điểm parse theo độ chính xác của chuỗi; dùng setter Date nếu muốn bảo toàn ms tùy ý. Nhập ngày/giờ khác tạo Date tương ứng.
- Chưa hỗ trợ năm hai chữ số, mẫu thiếu năm/tháng/ngày, mask chữ, timezone/era/non-Gregorian, mọi custom token hoặc standard format Kendo. Ma trận format/parseFormats/culture vẫn partial.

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
