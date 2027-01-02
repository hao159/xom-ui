# NumericTextBox — mẫu hiển thị số (Alpha.138)

Tùy chỉnh cách nhìn số liệu, không thay đổi số được lưu. Bộ định dạng dùng grammar độc lập, không eval, không HTML, không tải thư viện. Các mẫu dưới đây áp dụng cho NumericTextBox khi mất focus và có thể dùng chung cho Grid hoặc các thành phần khác qua createNumericFormatter.

```ts
import { createNumericTextBox, createNumericFormatter, createGrid } from '@hao159/xom-ui-vanilla';
const accounting = "#,##0.00;(#,##0.00);'Không phát sinh'";
const widget = createNumericTextBox('#amount', {
  value: -1234.565, culture: 'vi-VN', decimals: 3, step: .001,
  format: accounting
});
// Hiển thị (1.234,57); focus để nhập -1234,565; value() vẫn là -1234.565.
const formatMoney = createNumericFormatter({format: accounting, culture: 'vi-VN'});
createGrid('#orders', {
  dataSource: [{id: 1, amount: -1234.565}],
  columns: [
    {field: 'id'},
    {field: 'amount', title: 'Số tiền', type: 'number',
     format: v => typeof v === 'number' ? formatMoney(v) : '',
     numericEditor: {format: accounting, culture:'vi-VN', decimals:3, step:.001},
     numericFilter: {format: accounting, culture:'vi-VN', decimals:3, step:.001}}
  ],
  editable: {mode:'popup'}, filterable:{mode:'both',extra:true}
});
```

## Ký hiệu và ví dụ

| Mẫu | Giá trị gốc | Hiển thị en-US (trừ khi ghi khác) |
|---|---:|---|
| n3 / f2 | 1234.56 | 1,234.560 / 1234.56 |
| c2 (currency: USD) | 1234.56 | $1,234.56 |
| p2 | 0.15255 | 15.26% |
| e / e4 / e0 | 0.122 / 0.122 / 0.45678 | 1.22e-1 / 1.2200e-1 / 5e-1 |
| 00000 | 1234.5678 | 01235 |
| ##### | 1234.5678 | 1235 |
| #,##0.00 | 1234.565 | 1,234.57 |
| #,##0.00;(#,##0.00);'Không phát sinh' | -1234.565 | (1.234,57) — vi-VN |
| 0.00;(0.00);'0' | -0.004 | (0.00), không nhầm với giá trị gốc bằng 0 |
| 0.00% | 0.15255 | 15.26% |
| # \% / # \$ | 12 | 12 % / 12 $ (literal, không scale/chuyển tiền tệ) |
| #,##0.00 $ (currency: VND) | 1234.56 | 1.234,56 ₫ — vi-VN |
| 0.00E+00 | 0.012345 | 1.23E-02 |

- 0 = vị trí chữ số bắt buộc; # = chữ số tùy chọn. . là dấu thập phân format, , trong các placeholder phần nguyên là phân nhóm theo locale đang dùng, không phải ký hiệu Việt trực tiếp. UseGrouping:false tắt nhóm đã khai báo.
- % nhân giá trị **chỉ lúc hiển thị** theo mỗi ký hiệu hoạt động; mã tiền ISO alpha-3 phải cấu hình rõ để dùng c hoặc $. Không suy đoán đơn vị tiền từ ngôn ngữ. Quoted literal bằng dấu nháy đơn/kép hoặc dùng dấu backslash trước ký tự để bỏ nghĩa specifier; ví dụ trong JS chuỗi mẫu `"# \\%"`.
- Một/tối đa ba phần ngăn bằng ; lần lượt cho số dương, âm, bằng 0; phần trống dùng mẫu dương và dấu âm locale khi cần. Phần literal được quote có thể rỗng. Chọn phần theo dấu **giá trị raw đã commit**, không theo chữ số đã làm tròn hiển thị. -0 được chuẩn hóa thành 0 khi lưu.
- e/E chuẩn: không chỉ định precision dùng dạng mũ thập phân ngắn; chỉ định chữ số thì làm tròn mantissa, kể cả carry sang số mũ kế tiếp. Custom như 0.00E+00, 0.0e-00: E+/e+ luôn hiện dấu mũ, E-/e- chỉ dấu âm; các số 0 cuối là độ rộng mũ tối thiểu. Ký hiệu, dấu và chữ số theo mẫu/locale.
- Cú pháp single-line tối đa 128 ký tự, tối đa 100 vị trí nguyên/lẻ hay explicit display digits, tối đa 6 số 0 đệm mũ. Không hỗ trợ mẫu điện thoại/placeholder xen literal giữa số, dấu phẩy cuối để scale hay template thực thi. Pattern sai bị từ chối trước khi tạo widget hoặc thay đổi options. Kendo mô tả nhóm ký hiệu tương ứng tại [NumericTextBox format](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/configuration/format) và [Number Formatting](https://www.telerik.com/kendo-jquery-ui/documentation/globalization/intl/numberformatting). Native dùng Intl (không phải Windows/Kendo culture dataset, cách đặt khoảng trắng/ký hiệu có thể khác). Giới hạn an toàn được ghi rõ, không tuyên bố tái tạo toàn bộ template riêng của Kendo.

## Không làm tròn ngoài ý muốn

Raw number/decimals (0–12), step, min/max và factor giữ nguyên. Mẫu tùy chỉnh dùng đơn vị thập phân BigInt để làm tròn hiển thị half-away-from-zero, kể cả số lớn/%, không chuyển chuỗi hiển thị lại thành Number. Standard n/f/c/p giữ cách hiển thị Intl sẵn có. Factor chỉ áp dụng lúc edit: raw 0.15255 với factor 100 hiện số chỉnh sửa 15,255; mẫu 0.00% khi blur là 15,26%, không scale hai lần. Người dùng nhập số locale đúng dạng raw-đã-scale, không parse chuỗi đã có đơn vị tiền, hoa thị, ngoặc, ký hiệu % hoặc số mũ.

Tùy chọn native rejectRoundedInput:true từ chối giá trị hay phép chia factor nếu không biểu diễn đúng raw precision, và step không biểu diễn chính xác. Grid numericFilter luôn bật exact này (không tự làm tròn/cắt/clamp ngưỡng), độc lập với numericEditor. Filter row commit khi Enter/blur hoặc spinner, menu còn phải bấm Áp dụng; số gửi server là Number raw. Nếu điều kiện có sẵn không biểu diễn được trong preset, giữ nguyên query và hiển thị lý do; phải thay giá trị hoặc xóa rõ ràng. Veto không đổi query. Giá trị 0 vẫn hợp lệ dù mẫu hiển thị rỗng. aria-valuenow là raw; aria-valuetext tùy chỉnh lúc hiển thị; khi focus dùng input số thật. Không dùng Number như thư viện decimal kế toán, nên lưu minor units/decimal chuẩn phía backend khi cần chính xác tuyệt đối.

Demo `demo/numeric-format.html` và `npm run test:numeric-format`: 350 phép thử oracle integer-thousandth độc lập, max safe integer và % lớn, dấu âm/zero/carry, locale vi-VN/en-US/de-DE/hi-IN/ar-EG, giá trị rỗng bắt buộc, focus/blur/IME/paste regression, actual Grid local và HTTP exact row/menu trên Chromium desktop và điện thoại giả lập. Không tuyên bố đã kiểm thử máy thật/Safari/Firefox/screen reader.
