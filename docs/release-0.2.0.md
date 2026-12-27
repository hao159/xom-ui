# Xóm UI 0.2.0 — Server-row virtualization

Phiên bản preview kế tiếp của Xóm UI. Không thay đổi phiên bản Core widgets, theme, jQuery hoặc export dependencies so với 0.1.0. Server virtual mode là cách sử dụng **tự chọn** cho màn danh sách báo cáo rất lớn; giữ nguyên regular Grid, CRUD, local-row virtualization và bốn widget nhập liệu Core.

## Có gì mới?

- Grid đọc dữ liệu xuyên trang từ HTTP/transport của Core DataSource, chỉ giữ các page quanh vùng xem và cache có giới hạn.
- Placeholder, hàng fixed-height, spacer và overscan giữ vị trí cuộn. Header, pager, phím điều hướng, filter/sort và selection theo ID kết nối với cửa sổ dữ liệu.
- Generation kiểm tra query và bỏ response cũ sau khi lọc/sắp xếp; không ghép page từ total/snapshot khác nhau. Response thiếu row, trùng ID, echo sai range, timeout hay drift được biểu thị lỗi và không hiển thị danh sách hợp lệ giả.
- Kiểu TypeScript mới cho `GridRemoteVirtualOptions`, `GridVirtualState`, `GridState` cùng hai method `virtualState()`, `scrollToIndex(index)`.

## Cách bật

Ví dụ dùng API riêng (backend lập trình theo hợp đồng dưới đây):

```js
const grid = $("#orders").haoGrid({
  height: 540,
  dataSource: {
    transport: {
      read: { url: "/api/orders/range", type: "POST", dataType: "json", contentType: "application/json" },
      parameterMap(data) { return JSON.stringify(data); }
    },
    schema: {
      data: "data",
      total: "total",
      model: { id: "id" }
    },
    pageSize: 100,
    serverPaging: true,
    serverSorting: true,
    serverFiltering: true
  },
  scrollable: {
    virtual: {
      remote: true, rowHeight: 36, overscan: 8,
      cachePages: 4, maxConcurrent: 2,
      snapshotField: "revision"
    }
  },
  columns: [{field:"id",title:"Mã"}, {field:"name",title:"Tên"}],
  pageable: { input:true, pageSizes:[20,100,200] },
  sortable: true,
  filterable: {mode:"row"},
  selectable: "multiple,row", persistSelection:true,
  navigatable: true
}).data("haoGrid");

// Khi đã có total và không có lỗi, chấp nhận yêu cầu nhảy tới index 50.000.
// Index tính từ 0, theo query/filter/sort hiện tại. Request có thể đang tải.
if (grid.virtualState().enabled && grid.virtualState().total > 50000) {
  grid.scrollToIndex(50000);
}
console.log(grid.virtualState());
```

Đối với jQuery code, `haoGrid` và compat alias `kendoGrid` có cùng options khi không có plugin Kendo Grid khác. Đọc tài liệu tích hợp Core để khởi tạo qua npm/TypeScript.

### Hợp đồng backend

Request của Core DataSource gửi descriptor `skip`, `take`, `page`, `pageSize`, `sort`, `filter` theo cơ chế transport; `parameterMap` cho phép chọn cách encode. Backend phải kiểm tra quyền truy cập, field/operator, giới hạn pageSize và giá trị số; không dùng trực tiếp filter từ client thành SQL.

Ví dụ request `skip=200`, `take=100`, query đã được áp dụng ở server. Nếu total là 247, server trả **đúng 47 record** từ index 200–246:

```js
{
  skip: 200,
  take: 100,
  total: 247,
  revision: "orders-snapshot-123",
  data: [ /* 47 record theo đúng filter & sort, mỗi record một ID duy nhất */ ]
}
```

- Echo phải là số nguyên chính xác, không phải chuỗi. `offsetField`, `takeField`, `totalField` là **tên trường response** (mặc định `skip`, `take`, `schema.total`); nếu đổi tên request dùng `parameterMap` riêng.
- Dùng ID ổn định kiểu string hoặc number, không trùng giữa page, và thứ tự ổn định toàn query. Khi vài bản ghi cùng giá trị sort, backend nên thêm id làm khóa phụ để không hoán đổi giữa request.
- Khi cấu hình `snapshotField`, mỗi page phải trả revision dạng string/number giống nhau cho cùng snapshot. Đây là kiểm tra nhất quán, không tự cung cấp cơ chế snapshot DB; hệ thống cần triển khai transaction/snapshot/revision phù hợp. Nếu không có revision, Grid vẫn kiểm offset/take/total và ID trong cache, nhưng không thể phát hiện mọi thay đổi cùng số row.
- Không xuất danh sách ảo để thay cho server-side report có tính nhất quán mạnh. Dữ liệu tài chính phải đối soát query, revision và số bản ghi ở backend.

## Giới hạn thiết kế đã biết

|Tùy chọn|Giới hạn|
|---|---|
|pageSize|20–500; mặc định 100 khi khởi tạo DS mới mà chưa chỉ định.|
|rowHeight|24–100 px, mặc định 36. Nội dung quá cao bị giới hạn theo row; không variable-height.|
|overscan|0–50 row mỗi phía; cửa sổ render tối đa 400 row.|
|cachePages|2–32 page, mặc định 8; phải đủ chứa cửa sổ.|
|maxConcurrent|1–4, mặc định 2 request range. Primary DataSource có thể đọc riêng; số request backend thực tế có thể cao hơn giới hạn range 1 request.|
|maxRows|Mặc định min(500.000, floor(12.000.000/rowHeight)); giới hạn chiều cao virtual 12 triệu px. Với 36 px, mặc định 333.333 record.|
|requestTimeout|1.000–60.000 ms, mặc định 15 giây; custom transport không hủy được vẫn giữ slot tới khi request kết thúc.|
|editing/group/details/aggregate|Không kết hợp với remote virtual mode. Dùng Grid thường cho các màn này.|
|export|Trang hiện hành (đã tải), hoặc các selected row còn cache. All-pages và selected vượt cache báo lỗi; cần endpoint export backend.|
|selection|Lưu ID khi persistSelection, `getSelectedData()` chỉ lấy record còn cache, không tự đọc toàn bộ.|
|scrollToIndex|Trả boolean chấp nhận jump, không phải promise xác nhận đã tải; dùng `dataBound` hoặc `virtualState()` để theo dõi.|

`virtualState()` trả `{enabled:false}` ở chế độ thường/local window; remote mode có `total`, `firstIndex`, `start` và `end` (end exclusive), `cachedRows`, `cachedPages`, `inFlight`, `generation`, `error`. Total có thể null trước khi load hoặc khi range lỗi. Các page do Grid giữ không thay thế view của DataSource chính; sử dụng `grid.dataItem(row)`, `grid.items()` và `virtualState()` để đọc vùng hiển thị.

## Nghiệm thu và migration

Bộ test mới `tests/grid-remote-virtual.test.mjs` dùng server giả lập **100.000 record** với dữ liệu sinh theo đúng range, không tạo sẵn 100.000 DOM row. Kiểm tra jump, giới hạn DOM/cache/request slots, pager, lọc/sort khi request cũ còn chạy, malformed/duplicate/partial range, changed total/revision, timeout/retry, page-size, autoBind, selection, bàn phím, state restoration và row height. Xem báo cáo nghiệm thu phiên bản 0.2.0 để biết kết quả chạy thực tế, không suy luận từ test của phiên bản 0.1.0.

Chưa chứng nhận production, Firefox/Safari/mobile thật, hiệu năng hay bộ nhớ qua mạng WAN, hàng triệu dòng, column virtualization, grouping virtual, clipboard/paste và các API Grid thương mại đặc thù. Hãy bật riêng cho một báo cáo read-only, giữ cấu hình regular cũ để rollback và chạy đối chiếu trên staging trước khi đổi màn hình thật.

Không thêm thương mại Kendo Grid, cơ chế cấp phép hay mã proprietary. License và notices hiện hành được giữ nguyên. Package vẫn là local tarball, chưa publish npm registry.
