# Choice — index, text và native binding

Demo: `demo/choice-binding.html` và `demo/choice-binding.html?initial=1` (callback/paged, trạng thái ID và lượt đọc).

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
- Callback `read(term, signal, cascade?)` nhận **một** yêu cầu rỗng có chủ đích để giải index, kể cả khi `minLength` đang chặn tìm kiếm thông thường. Chỉ chấp nhận mảng Choice hợp lệ tối đa 10.000 mục, không phân trang ngầm để dò index, timeout 15 giây. Thứ tự nhóm/native giống danh sách thực tế; ID kiểu số và chuỗi không nhập nhằng.
- `autoBind:true` dùng chung kết quả callback / page thường / range đầu cho lần bind đầu. `onDataBound` thấy đúng index đã chọn, không đọc trùng. Local cũng chọn trước bind. Với range eager nếu index ngoài page đầu, xác minh page mục tiêu trước rồi mới đọc viewport đầu (hai page khác nhau, không dò các page trước). `autoBind:false` chỉ xác minh mục chọn, không bind danh sách hoặc phát dataBound; mở danh sách vẫn đọc theo chính sách cũ.
- Remote paged / logical range đọc đúng page mục tiêu với offset bằng floor(index/take) × take; kiểm tra số dòng, typed ID, revision bắt buộc cho range. Không fetch-all. Eager page thường bind ngay chính page đó; index ngoài phạm vi không tự chuyển sang page cuối để đoán lựa chọn. Kết quả không tự sửa query/snapshot của Grid/DataSource dùng chung.
- `await widget.whenInitialSelection()` trả true nếu index được áp dụng, false khi bỏ qua, invalid/disabled/unavailable, thay nguồn, user mở/tìm/setValue, đổi disabled/readonly/cascade hoặc destroy. Provider bỏ qua abort vẫn không được ghi đè. Timeout và phản hồi lỗi báo onError. `select()` có thể trả index đã xác minh trước khi popup lần đầu bind; sau đó vẫn theo kết quả hiện tại. Giá trị đã khai báo ưu tiên, không gọi callback chỉ để giải index khi index = -1.
- `text` cho Dropdown là nhãn hiển thị tạm cho ID đã khai báo nhưng chưa xác minh; nếu resolver cung cấp record, dùng nhãn thật. Không tạo fake dataItem, không chặn resolveValues. Text không kèm ID chỉ là placeholder, không đoán ID. ComboBox `text` là text ban đầu nếu chưa có `value`.

```ts
const combo = createComboBox('#customer', {
  autoBind: true,
  index: 1,
  valuePrimitive: true,
  read: async (term, signal) => {
    const response = await fetch('/api/customers?term=' + encodeURIComponent(term), {signal});
    if (!response.ok) throw Error('Không tải được danh sách khách');
    return response.json(); // Choice[], bounded callback result
  }
});
if (await combo.whenInitialSelection()) {
  console.log(combo.bindingValue()); // actual typed ID
}
```

ComboBox `index` là API native: số thứ tự bắt đầu bằng 0, mặc định -1, hành vi lựa chọn ban đầu đã kiểm chứng độc lập trên local, callback, paged và virtual. DropDownList vẫn một phần vì Xóm UI giữ mặc định không chọn mục đầu và optionLabel null không chiếm index; không đánh đồng với dropdown item index của Kendo.

## Binding không phụ thuộc MVVM

`value()` giữ hợp đồng native cũ: dropdown ID/null, multi mảng ID, AutoComplete/ComboBox text. `bindingValue()` là lựa chọn explicit cho model của app:

| Mode | valuePrimitive:true (default native) | valuePrimitive:false |
|---|---|---|
| DropDownList | typed ID/null | verified Choice/null |
| MultiSelect | typed ID[] | verified Choice[] theo thứ tự chọn |
| AutoComplete/ComboBox | typed ID của item đã chọn hoặc text tự nhập | verified Choice hoặc null nếu text tự nhập |

Nếu object của ID chưa xác minh (kể cả multi chỉ thiếu một ID), bindingValue là undefined; không tự dựng record giả. Khi resolve thành công, `subscribeBinding(listener)` thông báo giá trị mới, trả hàm bỏ đăng ký; không phát onChange giả. Value trả về là bản copy; raw local record nếu cần có API getRecord khi bật retainRecords.

Text widget nhớ đúng typed ID khi user chọn item/index; hai item cùng label vẫn phân biệt qua binding. Chỉ suy ra ID từ text khi có đúng một nhãn local hoàn chỉnh; không đoán từ một phần remote page. ComboBox `syncValueAndText:false` giữ text tự nhập trong value() nhưng trả null qua bindingValue(); true mặc định trả text tự nhập nếu primitive. Khi chọn hai ID khác nhau cùng label, binding thay đổi nhưng legacy onChange(text) không phát nếu text không đổi. Không phải Kendo MVVM, không thay đổi hợp đồng text value().

Tham khảo hành vi public: [ComboBox index](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/index), [DropDownList index](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/index), [text](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/text), [valuePrimitive](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/valueprimitive), [syncValueAndText](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/syncvalueandtext).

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
The provider must honor exact `filter:'eq'`, `ignoreCase:false`, offset 0 and the configured bounded take. A complete exact count of 1 with the matching enabled item proves an ID; zero results may become custom ComboBox text only, never a fabricated dropdown ID. Scroll sources also require a revision. One independent bounded read does not change the displayed search/page, open a popup, or emit dataBound. New selection/input/source or lifecycle changes invalidate the pending lookup. For a legacy unpaged callback, an unresolved exact label now invokes one bounded read using the requested text and current cascade. The callback must return all matching choices (max 10,000); exact case-sensitive comparison and unique enabled identity are verified locally. Duplicate, disabled, missing dropdown or invalid results leave the previous value unchanged. No implicit fetch-all.

## ComboBox ID thật (Alpha.149)

Demo: `demo/choice-binding.html?field=1`. Chỉ cần thêm `valueMode:'field'` nếu ứng dụng muốn hợp đồng ID và text riêng; mặc định ComboBox cũ vẫn trả text từ `value()`, không bắt buộc sửa code đang chạy.

```ts
const product = createComboBox('#product', {
  valueMode:'field',
  items:[{value:0,label:'Trà sen'},{value:'0',label:'Trà sen'},{value:'',label:'Mã rỗng thật'}],
  value:0, name:'productId',
  syncValueAndText:false,
  change:e=>showProduct(e.value, e.text)
});
product.value(); // 0 (number), not label or string '0'
product.text();  // 'Trà sen'
product.value('0'); // exact enabled known string ID, silent
product.text('Món tự nhập'); // value null, text independent
product.value(null); // clear both; not the valid ID ''
```

- `ComboBoxFieldOptions` and the typed overload return `ChoiceWidget<ChoiceValue|null>`. `getFieldValueState()` is a detached snapshot: kind `selected`, `custom`, `empty`, or `pending`; selected metadata `dataValue` exists only for an actual verified typed record. Numeric 0, string "0", empty ID "", and null are distinct. With `syncValueAndText:true` (default in field mode), intentional custom text is the scalar string; false commits null while retaining text. Both cases have no `dataItem()` or fake selected record. Duplicate/disabled labels never select by guessing: typed user text stays custom; exact programmatic text lookup rejects an ambiguous/unavailable label.
- `value(typed)` / `setValue(typed)` accept known enabled exact ID or null, silently; an unknown ID throws without changing the previous selection. `await setFieldValue(id)` controls one explicit `paged.resolveValues([id],signal,cascade?)` operation if unloaded. The result must contain at most one exact typed enabled record, not a string/number coercion. Missing/invalid/cancelled/timeout returns false with previous committed state unchanged; invalid response reports onError. Nonpaged callback-only sources do not implicitly read all results to resolve an unloaded ID. The native range mapper `paged.locateValue` verifies actual index/revision when opening a virtual list.
- Initial remote `value` with provisional `text` and `autoBind:false` only runs the one-ID resolver; while pending, `value()` is null, no dataItem or form entry, and `await whenInitialSelection()` reports proof. With eager bind, the first bounded list read follows verification. Missing/invalid initial value clears provisional text. Use `index` instead for index-first lookup (explicit value including null wins).
- `text(label)` performs silent exact local/known lookup or custom entry, `await setText(label)` supports one bounded exact paged query or unresolved callback lookup, with zero count becoming custom and duplicates rejected. Explicit `autoBind:false` before any bind stays text-only as in legacy mode; no hidden read. Actual typing can infer a unique enabled label only from the complete local list, not a remote fragment.
- The optional `name` creates a native hidden form control. FormData omits null/pending, disabled, IME and uncommitted changed text; an actual empty business ID is included as an empty string. Readonly submits the committed value. HTTP form serialization is string-based (0 and "0" both serialize as "0"); use the typed JS value or JSON for exact typed wire IDs. Forms still must validate incoming identity server-side.
- Cross-component: native DataSource can be shared with Grid; ComboBox projection doesn't mutate Grid paging/filter/sort. Local retained record paths and verified typed cascade IDs (including empty) work; custom text only cascades when explicitly opted in. On source replacement, keep an ID only if verified in new source, never hold stale metadata. Programmatic values/selection and metadata refresh don't emit user change; actual user selection/input exposes previous/current typed value and committed text in the existing canonical event.
- No jQuery/Kendo MVVM, no proprietary template syntax, implicit Kendo prefetch, unsupported remote callback identity inference, unverified labels as IDs, or loss of previous default API. The corresponding Kendo matrix rows remain **partial** because field semantics opt-in; this is a native migration path, not a drop-in claim.

Public references: [ComboBox value()](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/methods/value), [text()](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/methods/text), [configuration text](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/text), [syncValueAndText](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/syncvalueandtext), [virtual](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/virtual).

Alpha.188: openMode:'reuse' also retains an unfiltered, fully verified revisioned range at its first viewport. Eager first read without a selected-value locator is not duplicated when opening. Closing a settled first viewport retains its bounded cache; filtered/far/pending/error/locating ranges are disposed. Reopen paints the cached viewport without a redundant read or dataBound; extra pages needed by a changed viewport still require the matching revision. Explicit refresh, source replacement, or a new filter invalidates it. The historical default refresh remains unchanged.

Alpha.189: DropDownList optionLabelMode: "whenData" makes the empty label available only with a verified nonempty current view. An object label supplies a detached dataItem(undefined,{record:true}) when the null label is selected (also accepts the owned label node). Loading, error, zero results and blocked cascade cannot select the hidden label. Native null sentinel remains distinct from a genuine empty business ID; indexMode:dropdown uses position zero only when the label is available. The legacy always-present label remains default.
