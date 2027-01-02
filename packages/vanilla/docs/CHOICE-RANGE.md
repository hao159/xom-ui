# Logical virtual scrolling cho ChoiceWidget

Alpha.13 thêm cuộn ảo trực tiếp trên logical result của server dành cho DropdownList, MultiSelect, AutoComplete, ComboBox. Không tải trước 100.000 item, không giả cuộn một trang thành toàn bộ dữ liệu. Thử `/demo/choices.html` → HTTP cuộn ảo; Pages preview chỉ dùng local.

```js
import {createDropDownList} from '@hao159/xom-ui-vanilla';
const widget = createDropDownList('#product', {
  value: 98765,
  paged: {
    pageSize: 50,
    scroll: {itemHeight:40,maxHeight:240,overscan:4,maxPages:6,maxInFlight:2},
    read: async (q, signal) => {
      const params=new URLSearchParams({
        term:q.term,offset:String(q.offset),take:String(q.take),
        filter:q.filter,ignoreCase:String(q.ignoreCase)
      });
      if(q.revision) params.set('revision',q.revision);
      const response=await fetch('/api/products?'+params,{signal});
      if(!response.ok) throw Error('HTTP '+response.status);
      return response.json(); // {items: [...], total: 100000, revision: 'snapshot-123'}
    },
    resolveValues: async (ids, signal) => {
      const r=await fetch('/api/products/resolve',{
        method:'POST',headers:{'content-type':'application/json'},
        body:JSON.stringify(ids),signal
      });
      if(!r.ok) throw Error('HTTP '+r.status);
      return r.json();
    }
  }
});
await widget.search('');
widget.scrollToIndex(50000);
console.log(widget.getRangeState());
```

## Server contract

Remote scroll dùng cùng `ChoiceQuery`/ `ChoicePageResult` như paged mode, thêm revision. Query đầu không có revision. Response phải có revision là chuỗi 1–256 ký tự; những request sau gửi đúng revision và response phải có cùng revision + total. Server quyết định snapshot/revision, stable order, matching, authentication, pagination. Khi dữ liệu thay đổi, trả revision mới hoặc HTTP conflict; không trả dữ liệu mới dưới revision cũ. SDK kiểm tra count, exact page length, IDs typed duy nhất và duplicate trong các page được cache. Không thể kiểm chứng duplicate giữa hai trang đã evict mà không tải toàn tập; server phải bảo đảm uniqueness/order.

Mỗi query giữ cache LRU hữu hạn (2–12 pages, mặc định 6) và tối đa 1–4 request active (mặc định 2), chỉ request trang giao với vị trí hiện tại + overscan. Nhảy từ đầu đến index 50.000 không tải các trang trung gian. Abort request không còn cần, typed input debounce, ngắt khi close/source swap/destroy. Timeout configurable 100–120.000 ms, mặc định 15s; even if provider ignores signal, local operation settles and stale response ignored. Revision/total mismatch, duplicate, malformed response hoặc HTTP lỗi xóa toàn bộ cache và total, không trộn dữ liệu, Tải lại lấy baseline mới từ đầu.

## Window, UI và API

- `paged.scroll:true` dùng defaults. `ChoiceRangeOptions`: itemHeight 24–120px (40), maxHeight 80–640px (280), overscan 0–20 (4), maxPages 2–12 (6), maxInFlight 1–4 (2), maxRows mặc định floor(16.000.000/itemHeight), requestTimeout. Validate page/cache đủ chứa viewport+overscan; nếu không đủ thì reject config. Chiều cao logical tối đa 16 triệu CSS pixel.
- `getRangeState()` = term, total (verified hoặc null), revision, first/end (range overscan, end exclusive), cachedPages/inFlight, loading/settled/error/locating. `scrollToIndex(index)` yêu cầu popup mở và baseline loaded; index zero-based, scroll tới logical position và request window; không phải Promise đợi kết quả. `dataItem(index)` và `select(index)` dùng logical index ở scroll mode, chỉ chấp nhận item đã tải; không giả dữ liệu placeholder. `getItems()` trả actual loaded visible/overscan items, không phải toàn tập hay toàn cache.
- Nếu đang chờ page thì vẽ skeleton không có role option; Enter không chọn placeholder hoặc row cũ ngoài window. ArrowUp/Down qua page boundary, PageUp/Down, Escape; click/tap lựa chọn. ARIA posinset/setsize đúng logical index và total. Popup đóng khi scroll ancestor chứa input, không đóng do scroll popup khác không liên quan.
- `resolveValues` vẫn dùng của Alpha.12: giữ label/value đã chọn khi cache evict, không đổi giá trị vì chưa tải hoặc request fail. Selected labels là cache display, không khẳng định dữ liệu hiện tại sau server revision change; app có thể thay nguồn/resolve. Text widgets chọn label/custom text. Alpha.14 bổ sung selected index mapper cho dropdown/multi (xem [CHOICE-CUSTOM.md](CHOICE-CUSTOM.md)); text widgets vẫn khác typed Kendo IDs.
- Page mode từ Alpha.12 vẫn hoạt động: getPageState/goToPage; scroll mode dùng getRangeState/scrollToIndex. `virtual:true` không có paged.scroll vẫn DOM virtualization của list đã tải. `refresh()` remote scroll tái lập baseline từ đầu.

Nghiệm thu local: 3 suites Chromium với loopback HTTP 100k, kích thước scroll 4.000.000 px, nhảy xa và chọn dòng cuối, cache/in-flight bound, keyboard qua biên, multi typed IDs, auto/combo; invalid revision/count/duplicate/short/HTTP, retry, abort search/window, selected labels, timeout provider không tuân signal, source replacement, mobile touch. Backend production, Firefox/WebKit và thiết bị thật chưa kiểm thử.


## Alpha.223 — Direct virtual configuration

All four native Choice widgets accept `virtual:{range:true,itemHeight:36,maxHeight:216,maxPages:4}` with a revisioned `paged.read` or remote native DataSource. Geometry/cache limits are detached; the direct configuration merges with explicitly supplied compatible paging geometry, rejecting conflicts or accessors before mount. Local rebind renders the loaded list; a new remote source restores the same range configuration. Existing `virtual:true` and object geometry without `range:true` retain loaded-page windowing, including existing paged/scroll settings. Exact 100k logical scroll is not a fetch-all; server revisions and page count must be verified. Direct value mapper remains a separate migration path.


## Alpha.224 — Direct native index valueMapper

AutoComplete/ComboBox `virtual:{itemHeight:40,valueMapper: async (value,query,signal)=>({index,revision:query.revision})}` implicitly selects revisioned logical range (default `mapValueTo:'index'`). In AutoComplete and legacy text ComboBox, value is the exact committed single text; in `valueMode:'field'` ComboBox it is a typed string/number ID. A baseline verifies total/revision; unloaded value mapping returns zero-based index or null; one bounded target page proves exact enabled item and revision before selected metadata is published. `whenInitialSelection()` awaits initial or programmatic text mapping; `await setFieldValue(id)` verifies typed field setters. `resolveVirtualValue()` explicitly retries current value; free text remains committed without a fabricated selected item. Opening locates the verified index without a duplicate mapper when the same source/revision proof survives; cache and request limits remain enforced. Source change, active query, user input, close, disable/readonly or disposal fences stale callbacks. Multi-token AutoComplete strings do not identify one selected item; existing separator search remains unchanged. No Kendo/MVVM callback runtime.


## Alpha.225 — Complete native virtual mapper

`AutoComplete` and `ComboBox` now support both native mapper modes. `virtual:{mapValueTo:'dataItem',valueMapper:async(value,query,signal)=>({item,revision:query.revision})}` takes the app-authoritative exact raw record or primitive at the verified unfiltered revision. A null result is absence. The native mapper validates exact typed value/label, record/cascade/base DataSource scope, disabled state, revision and bounded own-data shape; getters, cycles, unsafe keys and oversized records are rejected. No target-page fetch or invented logical index: the popup opens at the ordinary first viewport and the selected raw record is detached. `dataItem(undefined,{model:true})` never fabricates an authoritative mutable DataSource model from the mapper payload. Explicit retainRecords:false remains honored. A newer observed revision suppresses stale mapper raw data and silently re-verifies selection; held/late responses cannot publish across source/draft/readonly/cascade transitions. Index mode continues to verify the actual target page before selection; both modes remain optional. Existing virtual:true loaded-window behavior, native paged.scroll and text ComboBox defaults are unchanged; use direct virtual.range:true or the mapper to opt into revisioned logical server virtualization. AutoComplete with multiple separator tokens still uses bounded active-token search; it has no single selected dataItem.
