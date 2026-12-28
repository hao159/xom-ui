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

- `format`: `n/f/c/p` + số chữ số 0–12, hoặc bỏ số để dùng decimals. n có phân nghìn, f không, c tiền tệ cần mã ISO ba chữ in hoa `currency`, p tỷ lệ % theo Intl.NumberFormat. `useGrouping` override. Khi focus hiện số thô, và khi blur hiện định dạng. Display rút gọn không ghi đè giá trị. Không parse ký hiệu tiền/tỷ lệ dán vào input, không tùy ý bỏ ký tự. Chưa mọi custom formatting string.
- `factor`: chỉ lũy thừa 10 từ 1 tới 10^12. Giá trị edit = value × factor, commit chia đúng factor. Ví dụ 0,1525 ↔ 15,25 với factor100. Min/max/step tính ở đơn vị lưu, decimals là độ chính xác giá trị lưu; độ chính xác ô edit là max(0, decimals-log10(factor)). Nếu vượt giới hạn Number hoặc mất chữ số thì từ chối, không scale hai lần.
- `round:false` cắt phần dư về 0, mặc định round half-away-from-zero. `restrictDecimals:true` kiểm tra số chữ số phần lẻ thực nhập kể cả số 0 và paste; giữ text lỗi để sửa thay vì tự cắt. `autoAdjust:true` chỉ clamp số parse hợp lệ khi người dùng commit; min/max không biểu diễn được ở precision thì dùng cận trong gần nhất. Default false, khác Kendo, không clamp programmatic setValue. Khoảng không có giá trị biểu diễn được bị từ chối. Step tính bằng integer decimal units, tránh sai số tích lũy; step nhỏ đến mức sau precision bằng 0 bị từ chối.
- `min()/max()` getter/setter number/null (null bỏ bound); thay đổi atomic, reject nếu current nằm ngoài hoặc bounds vô lý, cập nhật aria-valuemin/max. `step()` getter/setter số dương. `focus()` và `readonly()` alias, selectOnFocus chọn toàn bộ edit text, inputMode, size/rounded/fillMode, spinners (spinner cũ alias), up/down labels. 
- prefixOptions/suffixOptions: text hoặc template callback/Node; text không parse HTML, Node clone; separator mặc định true. Không phải full icon/template/button Kendo. `getOptions()` trả shallow readonly snapshot, clone nested affixes, không expose private runtime.
- Khi spinner được bấm, pending raw hợp lệ dùng làm baseline; text sai không tự bỏ đi, không đổi giá trị. onSpin sau thay đổi user bằng nút/keyboard, typed previous/value/direction/source; không emit nếu không đổi hoặc gọi setValue. onKeyDown nhận KeyboardEvent, false/preventDefault veto, bỏ qua IME. valid() không cho submit giá trị cũ khi raw chưa commit hoặc lỗi; commit bằng Enter/blur/change.
- Lưu vẫn JavaScript Number, không phải thư viện decimal kế toán; dùng integer minor units hoặc decimal ở backend với tiền chính xác tuyệt đối. Chưa xác nhận Safari/Firefox/thiết bị thật/screen reader.

Nghiệm thu: `npm run test:numeric-options` Chromium desktop/mobile, 12 chữ số/giới hạn safe integer, số âm, round/truncate, currency/percent import, scale, bounds, focus, invalid typing/paste, IME, nút chạm, disabled/read-only, narrow control. Các API prefix/suffix/format/factor vẫn một phần.
