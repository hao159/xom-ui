# Phân trang nhóm (groupPaging)
```ts
const ds = new DataSource({
  data: orders,
  groupPaging: true,
  group: [{field:'city',dir:'asc'}, {field:'status',dir:'asc'}],
  pageSize: 5,
  aggregate: [{field:'amount',aggregate:'sum'}]
});
const grid = createGrid('#orders', {dataSource:ds,columns:['id','city','status','amount'],pageable:true});
grid.expandGroup([{field:'city',value:'Hà Nội'}]);
```

Mặc định `false` giữ phân trang bản ghi. Khi bật và có group, mỗi tiêu đề nhóm thu gọn chiếm đúng một dòng logic. Khi mở nhóm, chèn nhóm con hoặc bản ghi vào chính luồng logic và đẩy các dòng sau sang trang tiếp. Pager cập nhật tổng dòng logic; `snapshot.recordTotal` vẫn là số bản ghi sau lọc; aggregate toàn bộ bản ghi không bị nhân lên vì số tiêu đề. Nhóm luôn thu gọn ban đầu. Một trang có thể bắt đầu bằng bản ghi nếu tiêu đề nằm ở trang trước, không lặp tiêu đề làm vượt pageSize.

- `getGroupPage()` trả bản sao danh sách tiêu đề/record hiện có trong trang; `snapshot.groupPage` cùng dữ liệu, `snapshot.data` và `view()` trả các bản ghi đang hiển thị thôi. Không có `snapshot.groups` toàn cây khi bật, tránh lẫn số bản ghi/trang.
- `setGroupPagingExpanded(path, true/false)` mở/đóng theo đường dẫn có kiểu, bao gồm Date, số, chuỗi, null, undefined. Phải mở nhóm cha trước. Đóng cha đóng cả các nhóm con; tổng trang giảm và kết quả tự giới hạn về trang cuối. `isGroupPagingExpanded` và `getGroupPagingExpanded` dùng để đọc trạng thái. Grid `expandGroup`/`collapseGroup` và sự kiện mở/đóng dùng cùng đường dẫn.
- Giữ nhóm mở khi đổi trang, page size hoặc sort; lệnh filter/group và replace sẽ thu gọn. Khi mutate dữ liệu, nhóm không còn tồn tại bị loại khỏi danh sách mở. Alpha.105 lưu đường dẫn mở đã xác minh trong Grid state persistence (xem bên dưới).
- `total()`/`totalPages()` là số dòng logic khi grouping active; khi bỏ nhóm quay về bản ghi. `readQuery`/`readWindow` vẫn là truy vấn độc lập theo bản ghi, không thay đổi mở nhóm. Trang hiện tại export chỉ bản ghi thật; all export local vẫn toàn bộ bản ghi đã lọc.
- Hỗ trợ local hoặc remote **tập bản ghi đầy đủ có giới hạn**, Grid phân trang nonvirtual. Với remote phải khai báo `serverPaging:false`, `clientReadLimit` 1–9999. Request đầu tiên cần xác minh toàn bộ các bản ghi đã lọc, identity duy nhất, số lượng đúng; nếu có serverGrouping thì xác minh cây nhóm đầy đủ, đường dẫn và tổng nhóm. Mở/đóng nhóm, chuyển trang dùng tập đã xác minh, không request mạng mới. Không tính tổng tiền từ một trang thiếu dữ liệu. Khi lỗi hoặc tập quá giới hạn, không hiển thị số liệu chưa xác minh.
- Virtual, batch/CRUD và offline của tập remote giới hạn vẫn không hỗ trợ. Alpha.95 có đường đọc server-paged riêng bên dưới. Grouped virtual remote có giao thức khác. `readQuery`/`readWindow` vẫn truy vấn bản ghi độc lập, remote export vẫn phạm vi đã hỗ trợ trước đó; không ngầm tải toàn DB để export. Cấu hình này vẫn partial.

Demo: `npm run demo` → `/demo/group-paging.html`. Có fixture 6 bản ghi và 2 cấp nhóm, thử mở nhóm, sang trang, lọc, bỏ nhóm, giao diện sáng/tối.

## Remote giới hạn — client phân trang logic, server lọc/nhóm/tổng

```ts
const ds = new DataSource({
  read: async (query, signal) => {
    const response = await fetch('/api/orders', {
      method: 'POST', headers: {'Content-Type':'application/json'},
      body: JSON.stringify(query), signal
    });
    if (!response.ok) throw Error('HTTP '+response.status);
    return response.json();
  },
  serverPaging: false,
  clientReadLimit: 500,
  serverFiltering: true,
  serverSorting: true,
  serverGrouping: true,
  serverAggregates: true,
  groupPaging: true,
  pageSize: 5,
  group: [{field:'city',dir:'asc'}],
  aggregate: [{field:'amount',aggregate:'sum'}]
});
```

Provider phải chấp nhận request `offset: 0, take: 501` và trả đủ bản ghi đã lọc cùng cây nhóm/tổng; đọc không được giả lập cap bằng việc đổi `total`. Khi server lọc/nhóm/sort thay đổi, provider được gọi lại; trang và thao tác mở/thu không đổi wire query. Với toàn bộ xử lý client, tắt bốn server flags còn lại và trả đủ tập chưa lọc. Demo HTTP: `/demo/server-operations.html` → **Nhóm logic · client** hoặc **Nhóm logic · server**.


## Server-paged logical groups (Alpha.95)

```ts
const post = async (path, query, signal) => {
  const res = await fetch(path, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(query), signal});
  if (!res.ok) throw Error('HTTP '+res.status);
  return res.json();
};
const ds = new DataSource({
  groupPaging:true,
  read:(q,s)=>post('/api/orders',q,s),
  groupedPageRead:(q,s)=>post('/api/orders/grouped',q,s),
  pageSize:20,
  group:[{field:'city',dir:'asc',aggregates:[{field:'amount',aggregate:'sum'}]}],
  aggregate:[{field:'amount',aggregate:'sum'}]
});
```

Server owns filtered record ordering and the logical flattened stream. Return a **single bounded**, exact contiguous page of logical headers/records using the existing `GroupedReadRequest<T>` / `GroupedReadResult<T>` types. The request includes `offset,take,filter,sort,group,aggregate,expandedGroups,includeFooters:false,requestId,revision?`. Return matching `offset,take,requestId`, nonempty current stable revision, `total` logical count, `recordTotal` filtered physical record count, full requested aggregates, and `rows` (exact count). Root/group headers include path, count and requested group aggregates; records include full leaf path and stable typed ID. Path values are scalar (dates serialized consistently); never repeat headers on a new page or return footer entries. Fetch complete group totals on server, not from a partial page. Respect revision as a consistency fence; reject or signal stale state rather than silently changing records under the old revision.

The client verifies response metadata, aggregates/types, paths/ancestors, typed identities, adjacent order and duplicate/overlapping recent pages, stores at most five recent bounded pages and 2048 group statistic signatures. It does not cryptographically prove an arbitrary server's totals or globally validate unseen rows. A revision or malformed response fails closed, clears displayed unverified results and requires explicit refresh for a new revision. `read()` resets revision/expansion, filter/group/sort/aggregate shape changes also reset, page/take and expand/collapse retain revision. Group expansion requires a currently visible header, limit 256 expanded paths. A veto before read makes no request. Requests abort on superseding query/disposal and time out after 15 seconds; no blind retry. A verified out-of-range logical page is clamped using one further bounded request.

Read-only ordinary remote nonvirtual only: all five server-operation flags enabled, explicit ordinary read for ungrouped queries, no complete-collection mode, schema normalization, OData, batch/HTTP CRUD or offline. Page size 1–1000 strictly enforced. It never automatically fetches all row bodies. Explicit refresh is necessary after server updates; groupPaging+virtual remains unsupported. Alpha.105 adds optional provider proof for persisted expansions as described below. Tests use a deterministic 100k HTTP fixture on Chromium desktop/touch, not production server or physical device.

### Expansion completion (Alpha.99)

`setGroupPagingExpanded(path, expanded, onCommitted?)` returns whether the intent was accepted (same boolean as before). Optional callback runs after that exact verified expansion commits, not merely on request acceptance; no callback on veto, malformed/stale/aborted response, no-op or source disposal. Grid post `onGroupExpand/onGroupCollapse` use the same completion fence for ordinary server logical group pages. Pre-events `onBeforeGroupExpand/onBeforeGroupCollapse` can veto synchronously before any request. See the Alpha.99 Grid event API.


## Lưu và khôi phục nhóm đang mở (Alpha.105)

`grid.getOptions()` / `getState()` / `saveState(key)` store the optional
`expandedGroups` array in version-1 view state for nonvirtual logical group paging,
not in conventional collapsedGroups. Restore with `setOptions`, `restoreState`
or `loadState`; shared sources still require `allowSharedQuery:true`. Old version-1
snapshots without this field restore collapsed. Paths are detached typed values,
parent-first, unique and capped at 256 paths; invalid field, type, duplicate,
missing parent or unsupported mode is rejected before a request or layout mutation.
Dates and undefined are encoded only for local/complete typed-group paths. Ordinary
server logical paths follow the existing scalar protocol (date is ISO string,
undefined represented as null). Do not persist an unverified/loading snapshot.

Local and bounded complete remote (within the explicit collection cap) use the
verified tree and apply the expanded paths as part of the logical query, not one
read per expanded header. Missing paths are pruned, including children, and
reported in `skippedGroups`; logical page is clamped after projection.
Global record count and aggregates remain independent of expansion. This is not
a fetch-all fallback: unbounded server logical pages use the following extension.

An ordinary server-paged restore with nonempty paths sets
`verifyExpandedGroups: true` on the existing bounded GroupedReadRequest. The
provider must verify **every** requested expanded path exists under the same
filtered/grouped query and stable revision and return
`verifiedExpandedGroups: [{path,count,aggregates}]` alongside normal metadata and
the exact requested page. Include all requested paths, even off-page; no extra
paths, no individual row bodies. The client checks typed identities, exact set,
requested aggregate shape, positive bounded counts including sibling sums,
consistency with the visible page and previously verified revision statistics.
The provider owns authoritative unseen group existence/counts (not cryptographic
proof); a missing path, missing/invalid proof or changed revision fails closed,
reports `queryApplied:false` and `skippedGroups`, and never silently restores
unknown paths. A normal explicit read refreshes to a new revision/collapsed
state. Request veto or superseding query does not commit or report restore success. The initial valid page uses one bounded request; only an out-of-range
page may need one additional clamped request with the same proof/revision.
Providers which do not implement the optional proof can still use ordinary
expand/collapse but cannot restore nonempty saved paths.

The native DataSource supports the same operation directly:
`setQuery(query, {expandedGroups: paths})`, with validated online read. Optional `onGroupRestoreCommitted` runs only after that verified restore commits, not after veto, error or supersession. No
independent virtual grouped restore, arbitrary runtime options, persisted data,
transport functions or implicit expansion replay are introduced.
