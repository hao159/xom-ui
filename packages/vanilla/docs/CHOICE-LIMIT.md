# MultiSelect — Nhiều lựa chọn và lấy tên theo lô (Alpha.141)

Chọn bao nhiêu ID là quy tắc của ứng dụng. Số ID gửi vào mỗi lần hỏi tên là giới hạn vận chuyển riêng. Từ Alpha.141, có thể dùng MultiSelect cho CRM hoặc danh sách phân quyền lớn mà không tải toàn bộ danh bạ.

```ts
import {createMultiSelect, type ChoiceResolveSelectionOptions} from '@hao159/xom-ui-vanilla';
const staff = createMultiSelect('#staff', {
  maxSelectedItems: null, // explicit no application selection cap
  tagMode:'single', checkboxes:true, selectAll:true, // eligible loaded options only
  paged:{
    pageSize:100,
    read: async (query, signal) => {
      const response=await fetch('/api/staff/page',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify(query),signal,
      });
      if (!response.ok) throw new Error('Không đọc được danh sách');
      return response.json();
    },
    resolveValues: async (ids, signal) => {
      const response=await fetch('/api/staff/labels',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify(ids),signal,
      });
      if (!response.ok) throw new Error('Không đọc được tên');
      return response.json();
    }
  }
});
staff.setValue([1,'1',2]); // numeric 1 and string "1" are different IDs
const options:ChoiceResolveSelectionOptions={maxBatches:8};
await staff.resolveSelection(options); // explicit, bounded continuation
```

## Giới hạn lựa chọn

| Cấu hình | Hành vi |
| --- | --- |
| `maxSelectedItems:0` | Không thêm ID; mọi option chưa chọn ở trạng thái vô hiệu. |
| `maxSelectedItems:205` | Cho tối đa đúng 205 typed ID, tính cả ngoài trang. Có thể đặt số nguyên không âm an toàn lớn hơn 200. |
| `maxSelectedItems:null` | Không có giới hạn tổng do widget đặt, local hay paged/remote range. |
| Bỏ option hoặc chỉ dùng `maxSelected` | Giữ hành vi native trước đây: remote paged tối đa 200, hoặc ít hơn nếu cấu hình maxSelected nhỏ hơn. Local giữ cap đã có. |

Nếu khai báo cả hai tên, hai giá trị phải thống nhất (numeric alias). New explicit canonical maxSelectedItems takes precedence over the historical paged default. Invalid values, duplicate typed IDs, over-cap initial or programmatic setters and incompatible source replacement reject atomically; no silent truncation. Disabled source options remain disabled. Selected eligible items and chips can be removed even at cap. Keyboard/touch/click and bulk header enforce the very same cap. Bulk remains atomic, eligible loaded scope only, maximum 2,000 items per action, not a total-selection cap.

The official [Telerik MultiSelect maxSelectedItems](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/maxselecteditems) describes an explicit numeric limit or null with no limit. This **specific explicit configuration** is implemented natively. Native historic omitted/legacy remote default is deliberately preserved for existing apps; the audit does not claim parity for Kendo value/MVVM, templates or remote select-all.

## Tên lựa chọn không tạo tải bất ngờ

Each `resolveValues(ids,signal,cascade?)` call carries at most 200 unique typed IDs, even when selected count is more than 200. Existing small/legacy choices retain their single-request behavior. Explicit large remote MultiSelect (cap >200 or null) permits up to four sequential batches by default; `resolveSelection({maxBatches:1..20})` sets an explicit bounded number of batches for that invocation. No automatic continuation after a bounded invocation. A built-in button for more than 200 selections with missing names allows another default bounded window.

The next window starts past the last successfully attempted ID, so unresolved names cannot starve subsequent IDs. The provider may return a subset when ID is not found; unresolved display remains the original ID, not an invented label. An out-of-request ID, duplicate ID, malformed response or failed request rejects the entire staged window: no partial new labels. No selected values, count or change event is altered. Verified existing page names take precedence over late resolver labels. A successful metadata window emits the existing value-metadata subscription once when new labels were accepted; no onChange replay or extra write.

Changing selection or source/cascade, canceling the superseded resolver via AbortSignal, and destroying the widget fence stale responses. Large-resolution invocations are physically serialized: a provider that ignores AbortSignal remains responsible for settling the old call before a new one starts; superseded queued jobs do not send requests. This deliberately avoids unbounded concurrent provider work. Aborted/old/error responses never notify subscribers with stale names. Application providers should honor AbortSignal and scope authorization to the requested IDs. No implicit fetch-all, repeated scans of all server pages, or requests to resolve every individual ID.

## Xem lại hàng nghìn mục

For explicit large remote selection with more than 200 IDs, collapsed tags show at most eight (or fewer via summarizeAfter/tagMode single); expanded chip review shows 40 per page with horizontal previous/next, a visible collapse button and at least 44px mobile navigation/removal. This is a DOM safety bound, not a selected-value count bound. Selection remains typed and ordered. User can navigate to any chip page and remove an ID, or use existing clear/loaded-list controls. No hard total selection cap for explicit null; memory/time still grow with the selected array and verified names. Mobile touch targets refer to emulated browser testing, not physical phone certification.

## Kiểm chứng

- Actual HTTP/Chromium desktop/touch: 205 numeric cap with 206th disabled, typed numeric/text IDs distinct, zero, legacy 200, null 300 selected through three actual 100-item pages. No additional page or label fetch during selection/deselection.
- Actual initial 1200 typed IDs: four resolver calls × 200, then one manual continuation of two × 200; zero page reads, exact labels/ID order, zero change events. Invalid second batch commits no label, retry resolves; old unabortable call, rebind, destruction mid-batch, missing-label rotation and a single metadata notification verified.
- Actual touch 10,000 selected IDs (synthetic, not loaded pages): collapsed zero chips with single summary, expanded 40 DOM chips; remove numeric ID 20 without affecting string "20", no hidden reads. Creation measured about 3–10 ms in isolated Chromium; hardware and payload affect wall times. Test asserts resource bounds/ID correctness, not FPS.
- Actual remote virtual range: 210 preselected and 211th far-record selection, cap blocks another, each range request bounded at 100; shared native DataSource adapter resolves 240 typed IDs in 200+40 queries while preserving the committed Grid page/filter and strict base scope.
- Run `npm run test:choice-large-limit` after build. Demo: `npm run demo`, `/demo/selection-limit.html`. GitHub Pages uses explicitly labeled synthetic fixture, same native widget, no backend calls.

See [paged choices](CHOICE-PAGING.md), [logical range](CHOICE-RANGE.md), and [DataSource adapter](CHOICE-DATASOURCE.md).
