# Grid · Điều khiển & liên kết dữ liệu

Alpha.19 bổ sung event native và khởi tạo trì hoãn. Tài liệu public tham khảo: [changing](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/changing), [navigate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/navigate), [kendoKeydown](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/kendokeydown), [dataBinding](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/databinding), [dataBound](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/databound), [autoBind](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/autobind). Triển khai TypeScript/DOM nguyên bản, không dùng jQuery.

## Chọn và điều hướng

```js
const grid = createGrid('#orders',{
  dataSource:orders, columns:['id','customer','amount'],
  selectable:'multiple',
  onChanging(e) {
    if (e.kind==='row' && e.selection.includes(1)) e.preventDefault();
  },
  onNavigate(e) { console.log(e.id,e.field,e.source); },
  onKeyDown(e) { if (e.key==='ArrowDown') return false; }
});
```

- `onChanging`: trước lựa chọn thực tế row hoặc cell, phân biệt `kind`, `source` pointer/keyboard/drag, `previous`, `selection`, `target`. ID giữ kiểu số/chuỗi. Payload bản sao, false/preventDefault đồng bộ từ chối thay đổi. Veto drag không vô tình chọn ô cuối khi nhả chuột. Programmatic setSelection/selectCells không phát onChanging giả.
- `onNavigate`: chỉ khi người dùng thực sự chuyển focus sang hàng/ô đã render, không phát lại khi resize/scroll dựng lại DOM. `id`, `field` (null nếu focus hàng), logical index và native element; placeholder không được coi là record.
- `onKeyDown`: chạy capture trước điều hướng/F2 của Grid, có native originalEvent, key/code/modifier/repeat và preventDefault; bỏ qua editor, input/button, nested detail Grid, IME. Không ghi đè phím của widget con. Synchronous veto; không chạy async rule.

## Trì hoãn bind và giữ an toàn khi veto

```js
const ds = new DataSource({data:orders});
const grid = createGrid('#orders',{
  dataSource:ds, columns:['id','customer'],
  autoBind:false,
  onDataBinding(e) {
    if (appIsBusy) e.preventDefault();
  },
  onDataBound(e) {
    console.log(e.snapshot.total,e.renderedRows,e.empty);
  }
});
await ds.read(); // hoặc grid.refresh(), chỉ bắt đầu tải khi sẵn sàng
// Khi appIsBusy hết, nếu bị veto:
grid.resumeBinding();
```

Mặc định autoBind true. False giữ màn hình "Chưa tải dữ liệu", không đọc HTTP/window hoặc render local rows ngay lúc mount; lần read/change thực sự hoặc refresh bắt đầu bind. Remote virtual không fetch page đầu cho tới khi kích hoạt, sau đó range store mới đọc các cửa sổ cần xem. `isBindingDeferred()` cho biết đang chờ.

Với ordinary settled page và local virtual, `onDataBinding` trước render dữ liệu nguồn đã xác minh, không gọi lúc loading/error. Veto **không rollback DataSource**; hiển thị trạng thái tạm dừng, bỏ hàng cũ khỏi màn hình và khóa toolbar/header/pager, editor/export/state để không thao tác nhầm dữ liệu. Nếu source tiếp tục thay đổi, giữ trạng thái tạm dừng và snapshot mới nhất. Bỏ chặn rồi bấm Tiếp tục hiển thị hoặc gọi `resumeBinding()`; không phát thêm HTTP, event được kiểm tra lại trước render. `isBindingPaused()` báo trạng thái này.

`onDataBound` sau lượt render dữ liệu đã xác minh (kể cả rỗng thực), `renderedRows` là số dòng record DOM chứ không phải total. Resize hoặc scroll local không tạo event giả. Remote virtual/grouped window sử dụng snapshot store riêng; chưa expose đầy đủ binding lifecycle event cho từng window, nên mapping dataBinding/dataBound còn partial. Không giả vờ remote dataSource snapshot đã settled bởi một window. `onNavigate` vẫn dùng hàng remote đã tải.

## Kiểm thử

`npm run test:grid-events` dùng Chromium thực: pointer/keyboard/drag row/cell veto; programmatic selection không event giả, nested/editor isolation, mobile tap; HTTP100k pause/no stale rows, export bị chặn, resume snapshot mới không thêm request, empty/error và resize; autoBind false local/remote/virtual và điều hướng hàng remote đã tải. Demo `demo/grid-events.html` chỉ HTTP fixture khi chạy demo server.
