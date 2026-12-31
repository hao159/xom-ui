# Lưu trạng thái Grid & event truy vấn

Alpha.17 bổ sung native view-state, luồng lưu/khôi phục độc lập và sự kiện trước khi người dùng thay đổi sắp xếp, nhóm hoặc trang. Tham khảo hành vi public [getOptions](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/getoptions), [setOptions](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/setoptions), [sort](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/sort), [group](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/group), [page](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/page); triển khai Xóm UI độc lập, không serialize/eval function.

## Lưu view theo người dùng

```js
const grid = createGrid('#orders', {
  dataSource: orders, columns: ['id','customer','date'],
  pageable:true, sortable:true, selectable:'multiple'
});
grid.saveState('orders-view'); // opt-in localStorage, không tự lưu
const report = await grid.loadState('orders-view');
if (report && !report.queryApplied) console.warn('Chưa tải được query');
```

`getState()` (alias `getOptions()`) trả schema JSON version 1: thứ tự cột, độ rộng/ẩn/ghim, page offset/take, sort/group/aggregate, base filter + column filter/distinct + search, lựa chọn ID hoặc các ô, chiều cao/ghim hàng, virtual anchor và scrollLeft. Alpha.67 thêm tùy chọn `expandedDetails` và `collapsedGroups` vào version 1, tương thích snapshot cũ. Date được mã hóa thành `{date:"...ISO..."}` và khôi phục thành Date thực, giữ phân biệt ID số với chuỗi. Layout-only `getLayout/saveLayout` vẫn giữ API cũ.

`restoreState(state)` / `setOptions(state)` xác minh schema trước khi sửa layout hoặc gửi request. Từ chối cột không khớp, path nguy hiểm, Date sai, duplicate IDs, hàng/ô không đúng mode và giới hạn dung lượng 200.000 ký tự. Không lưu raw rows, connection URL, credential, callbacks, HTML hay function. Giá trị bộ lọc, search và selected IDs có thể chứa thông tin cá nhân: dùng storage phù hợp, phân tách user, xóa khi đăng xuất; không lưu vào profile công khai. Không tự lấy dữ liệu từ nguồn khác.

```js
const ds = new DataSource({data:orders});
const sharedGrid = createGrid('#orders',{dataSource:ds,columns:['id','customer','date']});
const safeView = sharedGrid.getOptions();
// Cho phép chủ động đổi query trên DataSource chia sẻ
await sharedGrid.setOptions(safeView,{allowSharedQuery:true});
```

Shared DataSource cần `allowSharedQuery:true` vì thay đổi ảnh hưởng widget dùng chung. Không nhận trạng thái trong lúc load/đang edit hoặc có batch chưa xử lý. Restore thực hiện một query đã kiểm tra, remote query lỗi trả `queryApplied:false` và snapshot lỗi, **không khẳng định hoàn tất**; layout và query intent vẫn được giữ để retry, không rollback dữ liệu nguồn. Remote virtual nhận query/anchor; chỉ store riêng xác minh window sau đó. `skippedPins` và `skippedCells` thông báo mục không có trong page mới; row selection duy trì typed IDs xuyên trang. Chỉ áp dụng descriptor trỏ cột đã khai báo, không chuyển config arbitrary, callback/transport/feature flags, remote group-paging/logical window expansion hay credential. Layout mới phải có đúng tập cột. Không lưu server authorization trong filter client.

Alpha.67: lưu các ID chi tiết trên page đã nạp và đường dẫn nhóm thông thường đã thu gọn (có thể là nhóm lồng nhau hoặc Date), chỉ khôi phục sau query thành công. Các đường dẫn bị xóa, ID không tồn tại hoặc bị xóa sẽ nằm trong `skippedGroups` / `skippedDetails`, không tải toàn DB để tìm. Snapshot version 1 cũ thiếu hai trường này sẽ thu gọn detail và mở nhóm; không khôi phục nội dung DOM, child Grid state, cache hay callback. Không phát lại event mở/đóng do người dùng; template child được tạo lại khi hàng thực sự xuất hiện, lifecycle dispose/AbortSignal giữ nguyên. Tối đa 100 detail ID và 1.000 đường dẫn nhóm, từ chối ID trùng, path sai thứ tự hoặc xung đột với row pin trước khi thay đổi query. Remote logical virtual/group paging không áp dụng collapse snapshot; giữ nguyên giới hạn provider.

## Event cancellable

```js
const grid = createGrid('#orders', {
  dataSource: orders, columns: ['id','customer'],
  pageable:true, groupable:true, sortable:{mode:'multiple'},
  onSort(e) { if (e.sort.length > 2) e.preventDefault(); },
  onGroup(e) { if (e.group.length > 1) return false; },
  onPage(e) { if (e.page > 100) return false; }
});
```

Callbacks chạy đồng bộ trước thao tác UI, nhận descriptor clone hoặc page/pageSize trước/sau. `preventDefault()` hoặc return false ngăn thay đổi và request. Event handler thay đổi DataSource trực tiếp làm hủy query UI cũ; không tạo event tổng hợp khi gọi DataSource trực tiếp hoặc restore view. PageSize veto khôi phục giá trị pager. Không đánh đồng với dataBinding/dataBound hoặc các event editor chưa có đầy đủ.

## Test

`npm run test:grid-state` chạy Chromium desktop/mobile: lưu JSON và refresh trang, Date/typed IDs, distinct filter/cells, row heights/pins/virtual anchor, malformed state atomic reject, shared opt-in, pending batch guard; HTTP100k sort/group/page veto không request, khôi phục đúng một read; Alpha.67 kiểm thử khôi phục drill-down, nhóm lồng Date, ID 1 và "1", snapshot cũ, malformed state và HTTP 100k page10 chỉ một read, báo ID/path thiếu và touch mobile. Demo `demo/grid-state.html` qua server demo; static preview local. Sửa race đóng inline editor: trạng thái inactive chỉ được thấy cùng hàng không còn DOM editor cũ; kiểm thử phase3 F2 ngay sau Escape.

## Alpha.68 — chặn mở và thu gọn nhóm

`onBeforeGroupExpand` và `onBeforeGroupCollapse` là callback **đồng bộ trước thay đổi**; `return false` hoặc `event.preventDefault()` chặn cả tương tác UI và phương thức native. `onGroupExpand(path)` / `onGroupCollapse(path)` cũ vẫn là thông báo sau khi chấp nhận thay đổi, không chạy khi veto/no-op/đường dẫn sai. Không gọi callback khi khôi phục snapshot A67. Tham khảo [groupExpand](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/groupexpand) và [groupCollapse](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/groupcollapse), không dùng mã hay event object jQuery của Telerik.

```js
const grid = createGrid('#orders', {
  columns:['id','city','amount'], dataSource:orders, groupable:true,
  onBeforeGroupExpand(e) {
    // Ví dụ chính sách UI: phải có quyền xem nhóm này.
    if (!mayViewGroup(e.path)) e.preventDefault();
  },
  onBeforeGroupCollapse(e) {
    if (e.source === 'keyboard' && shouldKeepOpen(e.path)) return false;
  },
  onGroupExpand(path) { console.log('Đã chấp nhận mở', path); }
});
```

`GridGroupExpansionIntent`: typed detached `path`, `expanded`, `previousExpanded`, `source` (pointer, keyboard/assistive activation, programmatic), `mode` (conventional, groupPaging, remoteVirtual), `group` (count và aggregates clone nếu có dữ liệu đã kiểm tra), native `element` (tr đang hiển thị nếu có), `preventDefault`. Nếu gọi programmatic remote path chưa có trong cache thì metadata group/element có thể undefined; không tự fetch để tạo event. Không trả raw child records. Đây là UI policy, không thay thế quyền server.

Veto giữ nguyên group expansion, logical total, focus, cache/revision/pending requests. Không mở parent nếu invalid, không phát callback cho path đã ở trạng thái đích. Phương thức `expandGroup/collapseGroup/setGroupExpanded` trả boolean: true khi chấp nhận đổi, false khi no-op/veto; remote accepted thay đổi intent trước khi tải, không khẳng định response đã xong. Callback không được reenter group transition, không dùng async Promise; nếu thay query/source đồng bộ trong callback thì intent trước đó bị hủy. Lỗi callback báo qua onError và hủy chuyển đổi.

Kiểm thử thực tế Chromium: pointer/keyboard/programmatic, metadata typed ID/path, callback sửa clone không đổi dữ liệu, throw/reentry/query change, local logical pages, conventional HTTP và grouped virtual HTTP 100.000 bản ghi. Veto không thêm read, giữ revision/cache/logical total; mobile touch. Không claim tương thích event object Kendo/jQuery hoặc kiểm thử máy thật.

## Alpha.143 — lần mở đầu khôi phục trước khi đọc

Để không gửi truy vấn mặc định rồi mới truy vấn đã lưu, tạo Grid thường với `autoBind:false`, khai báo cột và nguồn như lúc lưu. Tham khảo [Kendo automatic persisted state](https://www.telerik.com/kendo-jquery-ui/documentation/knowledge-base/grid-automatically-persist-state); API native giữ schema an toàn của Xóm UI.

```js
const grid = createGrid('#orders', {
  autoBind: false,
  dataSource: {pageSize: 25, transport:{read:{url:'/orders/search',method:'POST'}}},
  columns: ['id','customer','date'],
  pageable:true, sortable:true, selectable:'multiple'
});
try {
  const report = await grid.loadState('orders-view');
  if (report === null) await grid.refresh(); // chỉ khi không có snapshot
  else if (!report.queryApplied) console.warn('Chưa khôi phục; thử lại truy vấn đã lưu');
} catch (error) {
  console.error('Snapshot không hợp lệ', error);
  // Tự quyết định bỏ snapshot hoặc sửa nó. Không đọc tự động.
}
```

- Áp dụng local và remote **Grid thường, không virtual và không logical groupPaging**; grouping bản ghi thường vẫn được hỗ trợ. `getState/getOptions` vẫn yêu cầu đã bind. Restore deferred virtual/logical groupPaging bị từ chối; luồng restore sau bind trước đây giữ nguyên.
- Kiểm tra schema đầy đủ, sao chép dữ liệu thuần trước khi đọc (không gọi getter/toJSON, không thực thi template hoặc function, loại cyclic/prototype/custom object/sparse arrays). Layout, thanh lọc và selected IDs chỉ hiện sau khi query được xác minh. Trạng thái pending không có nút tải query mặc định.
- Nguồn shared chỉ đổi khi `allowSharedQuery:true`. Nếu source có truy vấn mới supersede, view cũ không được áp lại; destroy Grid hủy chờ của riêng Grid, không hủy nguồn do app sở hữu. Một query ordinary hợp lệ có đúng một lần đọc; cache đã xác minh/local có thể không gọi HTTP, correction của source theo hợp đồng phân trang độc lập.
- Nếu requestStart veto/lỗi đọc/response không verified, Grid ban đầu vẫn deferred với layout cũ, giữ một bản sao đã kiểm tra trong memory và cho nút **Thử lại trạng thái**; `refresh()` thử lại cùng query, không tự fallback/đọc bù query mặc định. Đây không phải rollback descriptor hoặc dữ liệu của DataSource shared. Nếu snapshot sai/không có, không gửi read; ứng dụng quyết định bước sau.
- Kiểm thử `npm run test:grid-deferred-state`: reload thật desktop và mobile touch 390px, HTTP 100.000 hàng có Date + grouped aggregate đối chiếu độc lập, kiểm tra đúng request đầu, 503 rồi retry, invalid/missing zero read, shared source supersession, veto và dispose với provider phớt lờ abort. Không có kiểm thử điện thoại vật lý/toàn bộ trình duyệt.
