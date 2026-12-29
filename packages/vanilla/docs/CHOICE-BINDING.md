# Choice — index, text và native binding

Demo: `demo/choice-binding.html`.

```js
const city = createDropDownList('#city', {
  items:[{value:0,label:'Hà Nội'},{value:'0',label:'Đà Nẵng'}],
  index:1, valuePrimitive:false
});
console.log(city.value());        // "0"
console.log(city.bindingValue()); // {value:"0",label:"Đà Nẵng"}
const stop = city.subscribeBinding(value=>console.log(value));
```

## Lựa chọn ban đầu

- `index` áp dụng DropDownList và ComboBox, số nguyên >= -1. Bỏ qua hoặc -1 không chọn theo index. Giá trị `value` khai báo rõ (kể cả 0, chuỗi rỗng hoặc null) ưu tiên hơn index. Default native vẫn không tự chọn dòng đầu.
- Local dùng thứ tự data item đã nhóm; optionLabel null không chiếm index. Dòng disabled hoặc index ngoài phạm vi không chọn. Không phát onChange do khởi tạo.
- Remote paged / logical range đọc **một page đúng index** với offset bằng floor(index/take) × take; kiểm tra số dòng, typed ID, revision bắt buộc cho range. Không fetch-all. Index độc lập với query đang hiển thị; kết quả không tự sửa page/snapshot của Grid dùng chung.
- `await widget.whenInitialSelection()` trả true nếu index được áp dụng, false khi bỏ qua, invalid/disabled/unavailable, thay nguồn, user mở/tìm/giao lệnh setValue hoặc destroy. Provider bỏ qua abort vẫn không được ghi đè. Timeout có onError. Legacy read callback không được prefetch toàn danh sách chỉ để giải index.
- `text` cho Dropdown là nhãn hiển thị tạm cho ID đã khai báo nhưng chưa xác minh; nếu resolver cung cấp record, dùng nhãn thật. Không tạo fake dataItem, không chặn resolveValues. Text không kèm ID chỉ là placeholder, không đoán ID. ComboBox `text` là text ban đầu nếu chưa có `value`.

## Binding không phụ thuộc MVVM

`value()` giữ hợp đồng native cũ: dropdown ID/null, multi mảng ID, AutoComplete/ComboBox text. `bindingValue()` là lựa chọn explicit cho model của app:

| Mode | valuePrimitive:true (default native) | valuePrimitive:false |
|---|---|---|
| DropDownList | typed ID/null | verified Choice/null |
| MultiSelect | typed ID[] | verified Choice[] theo thứ tự chọn |
| AutoComplete/ComboBox | typed ID của item đã chọn hoặc text tự nhập | verified Choice hoặc null nếu text tự nhập |

Nếu object của ID chưa xác minh (kể cả multi chỉ thiếu một ID), bindingValue là undefined; không tự dựng record giả. Khi resolve thành công, `subscribeBinding(listener)` thông báo giá trị mới, trả hàm bỏ đăng ký; không phát onChange giả. Value trả về là bản copy; raw local record nếu cần có API getRecord khi bật retainRecords.

Text widget nhớ đúng typed ID khi user chọn item/index; hai item cùng label vẫn phân biệt qua binding. Chỉ suy ra ID từ text khi có đúng một nhãn local hoàn chỉnh; không đoán từ một phần remote page. ComboBox `syncValueAndText:false` giữ text tự nhập trong value() nhưng trả null qua bindingValue(); true mặc định trả text tự nhập nếu primitive. Khi chọn hai ID khác nhau cùng label, binding thay đổi nhưng legacy onChange(text) không phát nếu text không đổi. Không phải Kendo MVVM, không thay đổi hợp đồng text value().

Tham khảo hành vi public: [index](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/index), [text](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/text), [valuePrimitive](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/valueprimitive), [syncValueAndText](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/syncvalueandtext).

Ngoại lệ từ Alpha.28: AutoComplete với `separator` bật luôn binding chuỗi nhiều token, không suy ra ID, kể cả `valuePrimitive:false`. Xem CHOICE-SEPARATOR.md.


## Exact text selection

DropDownList and ComboBox expose the synchronous committed text getter and setter:
```ts
drop.text('Hà Nội');         // exact, unique, enabled local or known item; preserves typed ID
combo.text('Tên tự nhập');   // unmatched local text becomes custom text
console.log(drop.text());
```
The setter does not emit a user change/select event. Explicit programmatic selection remains possible when a control is readonly/disabled; user interaction stays blocked. Duplicate exact labels, disabled options and unknown dropdown labels are rejected without changing selection. Empty text clears; a unique option-label name selects the null item. Matching is exact and case-sensitive; use a typed ID if labels repeat. ComboBox's existing `value()` remains text and `bindingValue()` carries the real typed ID for a selected item. An explicitly `autoBind:false` unbound ComboBox updates text only and performs no read; `syncValueAndText:false` keeps unmatched text unbound.

For an unloaded remote paged/virtual label use the explicit async API:
```ts
if (!await drop.setText('Hà Nội')) {
  // failed, ambiguous, unavailable, invalid response, cancelled or timed-out;
  // previous selection remains unchanged
}
```
The provider must honor exact `filter:'eq'`, `ignoreCase:false`, offset 0 and the configured bounded take. A complete exact count of 1 with the matching enabled item proves an ID; zero results may become custom ComboBox text only, never a fabricated dropdown ID. Scroll sources also require a revision. One independent bounded read does not change the displayed search/page, open a popup, or emit dataBound. New selection/input/source or lifecycle changes invalidate the pending lookup. For legacy unpaged callback lookup only already-known exact labels are supported; use the paged reader for off-page resolution. This is a typed native extension; the full legacy Kendo implicit binding and matching behavior remains partial.
