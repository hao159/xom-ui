# NumericTextBox — nhập số và định dạng
Bộ nhập liệu native, không phụ thuộc runtime jQuery. Demo: `demo/numeric-options.html`.
 
```ts
const cost = createNumericTextBox('#cost', {
  value:1234.56, culture:'en-US', format:'c2', currency:'USD',
  min:0, max:10000, step:0.25, decimals:2,
  selectOnFocus:true, size:'large', suffixOptions:{text:'/ kg'},
  onSpin:e=>console.log(e.previous,e.value,e.source),
});
const tax = createNumericTextBox('#tax', {
  value:0.1525, format:'p2', factor:100,
  decimals:4, min:0, max:1, step:0.0025,
});
```

- `format`: `n/f/c/p/e/E` + explicit display digits 0–100 (raw precision vẫn 0–12), hoặc bỏ số để dùng decimals. n có phân nghìn, f không, c tiền tệ cần mã ISO ba chữ in hoa `currency`, p tỷ lệ % theo Intl.NumberFormat. `useGrouping` override. Khi focus hiện số thô, và khi blur hiện định dạng. Display rút gọn không ghi đè giá trị. Không parse ký hiệu tiền/tỷ lệ dán vào input, không tùy ý bỏ ký tự. Xem [Mẫu định dạng số](NUMERIC-FORMAT.md) cho các pattern 0/#/group/decimal/percent/currency/quoted/escaped/sign sections và exponent.
- `factor`: số dương hữu hạn (default 1), kể cả 3, 2.5, 0.25, hoặc số mũ rất nhỏ/lớn nếu giá trị sử dụng biểu diễn được an toàn. Edit = raw × factor; unfocused format vẫn dùng raw; commit chia bằng phân số BigInt chính xác rồi áp dụng một lần `round`/truncate vào độ chính xác raw. Ví dụ 0,1525 ↔ 15,25 với factor100; raw 1234,56 ↔ 308,64 với factor0.25. Min/max/step và setter `value()` tính ở đơn vị lưu. Đếm chữ số ô edit từ decimal scale của factor đã bỏ zero cuối (max(0, raw decimals + factor scale)); 2/3 với decimals=2 round mặc định → 0,67 và edit hiển thị lại 2,01; round:false → 0,66 và edit 1,98. Hai giá trị raw và edit phải hữu hạn, |value| ≤ MAX_SAFE_INTEGER và giữ nguyên canonical decimal khi đổi về Number; nếu không, từ chối rõ ràng, không scale hai lần hoặc làm tròn mất tiền ngoài policy. 0, âm, NaN, Infinity và yếu tố không phải Number bị từ chối.
- `round:false` cắt phần dư về 0, mặc định round half-away-from-zero. `restrictDecimals:true` kiểm tra số chữ số phần lẻ thực nhập kể cả số 0 và paste; giữ text lỗi để sửa thay vì tự cắt. `autoAdjust:true` chỉ clamp số parse hợp lệ khi người dùng commit; min/max không biểu diễn được ở precision thì dùng cận trong gần nhất. Default false, khác Kendo, không clamp programmatic setValue. Khoảng không có giá trị biểu diễn được bị từ chối. Step tính bằng integer decimal units, tránh sai số tích lũy; step nhỏ đến mức sau precision bằng 0 bị từ chối.
- `min()/max()` getter/setter number/null (null bỏ bound); thay đổi atomic, reject nếu current nằm ngoài hoặc bounds vô lý, cập nhật aria-valuemin/max. `step()` getter/setter số dương. `focus()` và `readonly()` alias, selectOnFocus chọn toàn bộ edit text, inputMode, size/rounded/fillMode, spinners (spinner cũ alias), up/down labels. 
- prefixOptions/suffixOptions: cấu hình chung [InputAdornment](INPUT-ADORNMENTS.md) với text, template clone/inert, native SVG icon (outline/solid/duotone), separator hoặc render(ctx) DOM mới tương tác. Có thể sở hữu widget con như chọn đơn vị, tự cleanup, khóa theo chủ, không tự đổi giá trị raw/submit form. Chuỗi literal, không eval HTML hay Kendo template. getOptions() snapshot tách riêng nested options/icon/template; factory giữ theo reference. Chỉ dựng lúc khởi tạo.
- Khi spinner được bấm, pending raw hợp lệ dùng làm baseline; text sai không tự bỏ đi, không đổi giá trị. onSpin sau thay đổi user bằng nút/keyboard, typed previous/value/direction/source; không emit nếu không đổi hoặc gọi setValue. onKeyDown nhận KeyboardEvent, false/preventDefault veto, bỏ qua IME. valid() không cho submit giá trị cũ khi raw chưa commit hoặc lỗi; commit bằng Enter/blur/change.
- Lưu vẫn JavaScript Number, không phải thư viện decimal kế toán; dùng integer minor units hoặc decimal ở backend với tiền chính xác tuyệt đối. Chưa xác nhận Safari/Firefox/thiết bị thật/screen reader.

Nghiệm thu: `npm run test:numeric-options` Chromium desktop/mobile, 12 chữ số/giới hạn safe integer, số âm, round/truncate, currency/percent import, scale, bounds, focus, invalid typing/paste, IME, nút chạm, disabled/read-only, narrow control. Alpha.115: `npm run test:numeric-factor` xác minh factor dương hữu hạn, rational division, signed bounds, locale/clipboard/IME và Grid local/HTTP. Factor native trong miền số an toàn; Prefix/suffix vẫn một phần; Alpha.138 native format và exact numericFilter với phạm vi đã mô tả.
