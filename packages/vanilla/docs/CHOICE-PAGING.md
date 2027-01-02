# Dropdown, MultiSelect, AutoComplete, ComboBox: remote pages

Alpha.12 thêm nguồn phân trang thật cho cả bốn control. Chỉ request trang cần xem, mỗi trang 1–200 item (mặc định 50). Không tải hết dataset để giả lập virtualization. Bản demo `/demo/choices.html` chạy local và loopback HTTP với 100.000 item; Pages preview chỉ chạy local.

```js
import { createDropDownList, createMultiSelect } from '@hao159/xom-ui-vanilla';
const paged = {
  pageSize: 25,
  read: async (query, signal) => {
    const params = new URLSearchParams({
      term: query.term, offset: String(query.offset), take: String(query.take),
      filter: query.filter, ignoreCase: String(query.ignoreCase)
    });
    const response = await fetch('/api/products?' + params, {signal});
    if (!response.ok) throw Error('HTTP ' + response.status);
    return response.json(); // { items: [{ value: 1, label: 'Bình trà' }], total: 100000 }
  },
  resolveValues: async (ids, signal) => {
    const response = await fetch('/api/products/resolve', {
      method: 'POST', body: JSON.stringify(ids),
      headers: {'content-type':'application/json'}, signal
    });
    if (!response.ok) throw Error('HTTP ' + response.status);
    return response.json();
  }
};
const dropdown = createDropDownList('#product', {
  paged, value: 98765, debounceMs: 300, minLength: 0, filter: 'contains'
});
const multi = createMultiSelect('#products', {paged, value: [1, '1', 99999], maxSelected: 10});
```

## Hợp đồng trang

`ChoiceQuery` = term, offset (zero based), take, filter, ignoreCase. `read` trả đúng item và total đã lọc, số nguyên an toàn không âm; nếu offset qua cuối thì items rỗng. Mỗi page phải có đúng Math.min(take, Math.max(0,total-offset)) item, không trùng ID trong trang, scalar ID chuỗi hoặc số hữu hạn, label string. Server phải lọc cùng operator/case và thứ tự ổn định, phân quyền và giới hạn take. Native client không đoán tổng, không fetch-all. Không xác nhận revision xuyên trang; nếu dataset đổi giữa request, next page dùng total mới, nếu vượt cuối tự clamp tối đa một lần. Nếu còn thay đổi thì báo lỗi để retry.

`getPageState()` chỉ trả total khi trang settled; loading/error có total:null. `goToPage(n)` dùng số trang 1-based khi popup mở và page đã xác minh. Có nút trước/sau, PageUp/PageDown; keyboard ArrowUp/Down/Enter chọn trong page. Popup lỗi giữ term/offset, nút Tải lại. Debounce gõ/IME, minLength, abort và response stale guard. `onFiltering(query)` false veto trước request; không gọi provider. Local filter contains/startswith/endswith/eq, ignoreCase; paged provider nhận descriptors, callback read(term) cũ vẫn hoạt động.

## Giữ lựa chọn ngoài trang

`resolveValues(ids,signal)` trả danh sách Choice cho đúng IDs được yêu cầu, có thể bỏ ID không tồn tại. Mỗi request resolver tối đa 200 IDs. Legacy multi paged mặc định giới hạn tổng 200 ID, nhưng Alpha.141 `maxSelectedItems:null` bỏ giới hạn ứng dụng hoặc số nguyên >200 thiết lập cap cao hơn. Lấy tên thiếu tuần tự, mặc định tối đa 4 lô/đợt; `resolveSelection({maxBatches:8})` (1–20) cho đợt tiếp theo. Cache page hiện tại + đã chọn + seed tối đa 200. [Hướng dẫn](CHOICE-LIMIT.md). ID number và string phân biệt. Nếu thiếu hoặc lỗi, giữ value và hiển thị ID thay vì bịa nhãn; onError khi response sai. Không phát change khi phân giải nhãn. Khi setValue hoặc thay nguồn, abort resolver cũ, không ghi đè nhãn mới; không làm mất query đang gõ. `resolveSelection()` thử phân giải lại những ID chưa có nhãn. Text controls chọn label hoặc nhập text tự do, không có ID resolver.

`virtual` vẫn là DOM windowing trong danh sách đã tải, kể cả trong một page nếu chọn cả hai. Alpha.13 bổ sung logical continuous scroll qua paged.scroll và revision, xem [CHOICE-RANGE.md](CHOICE-RANGE.md). Alpha.14 bổ sung index mapper cho dropdown/multi; text mode vẫn khác typed Kendo IDs.

## Native record source và thay nguồn

`dataSource: readonly object[]` + `dataTextField`, `dataValueField`, tùy chọn `dataDisabledField`. Own-property dotted paths; cấm prototype traversal, không chạy expressions. Trường label phải string, ID hợp lệ/không trùng. `mapChoices(records,textField,valueField,disabledField?)` trả typed choices độc lập, dùng cho response mapper khi server trả raw records. Không expose original raw record qua dataItem.

`setDataSource(choices | {dataSource, dataTextField, dataValueField} | {read} | {paged})` validate trước khi đổi nguồn, abort đọc/resolve cũ, giữ value, bỏ cache nhãn của nguồn cũ; nếu popup mở đọc term hiện tại ở trang 1. `setItems` tương thích API cũ; thay seed/list local nhưng không tự tắt remote provider. `refresh()` tải lại term/page hiện tại và resolve nhãn còn thiếu, không tự thay source. `getItems` và `dataItem(index)` chỉ lấy trang/list đã tải. Không dùng jQuery Kendo DataSource instance.

Kiểm thử: record mapping/safe paths, HTTP GET 100k, lựa chọn số/chuỗi và off-page, minLength/debounce/veto/stale/retry, malformed total/duplicate/short, clamp khi total đổi, resolver invalid và source swap, keyboard/touch/desktop/mobile Chromium. Chưa kiểm tra backend sản xuất, Firefox/WebKit, điện thoại thật.
