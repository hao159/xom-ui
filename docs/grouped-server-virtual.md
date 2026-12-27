# Virtual scrolling + server grouping + aggregate (Xóm UI)

Bản này bổ sung chế độ chỉ đọc cho báo cáo lớn: server paging, sorting, filtering, grouping và aggregates đi cùng virtual scrolling. Các hàng nhóm được tải lười (mặc định thu gọn); số dòng dùng để cuộn và phân trang thay đổi khi mở/đóng nhóm, còn tổng số **bản ghi** và aggregate của toàn truy vấn không thay đổi chỉ vì thao tác đó.

**Đây là protocol Xóm UI riêng có kiểm tra dữ liệu trả về, không phải Kendo native `groupPaging: true`.** Đừng bật tùy chọn native đó. Backend Kendo thông thường vẫn dùng được với Grid thường; chế độ virtual nhóm cần endpoint trả về cửa sổ hàng logic mô tả bên dưới. Không có yêu cầu mua thư viện Grid thương mại.

Tham khảo API công khai:
- [Group Paging Overview](https://www.telerik.com/kendo-jquery-ui/documentation/controls/grid/grouping/group-paging)
- [DataSource serverPaging](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/serverpaging)
- [DataSource serverGrouping/schema](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/schema)
- [Aggregate descriptors](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/aggregate) và [group.aggregates](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/group/aggregates)

## Khởi tạo

```js
const money = [
  { field: 'amount', aggregate: 'sum' },
  { field: 'amount', aggregate: 'average' },
  { field: 'id', aggregate: 'count' }
];
$('#report').haoGrid({
  height: 560, groupable: true, pageable: { input: true, refresh: true },
  sortable: { mode: 'multiple' }, filterable: { mode: 'row' },
  navigatable: true, selectable: 'multiple,row', persistSelection: true,
  dataSource: {
    pageSize: 100,
    serverPaging: true, serverSorting: true, serverFiltering: true,
    serverGrouping: true, serverAggregates: true,
    group: [
      { field: 'branch', dir: 'asc', aggregates: money },
      { field: 'status', dir: 'asc', aggregates: money }
    ],
    aggregate: money,
    // API DataSource thông thường, vẫn cần cho các lệnh public của DataSource.
    transport: {
      read: { url: '/api/records', type: 'POST', contentType: 'application/json' },
      parameterMap: data => JSON.stringify(data)
    },
    schema: {
      data: 'data', groups: 'groups', total: 'total', aggregates: 'aggregates',
      model: { id: 'id', fields: { id: { type: 'number' }, amount: { type: 'number' },
        branch: { type: 'string' }, status: { type: 'string' } } }
    }
  },
  scrollable: { virtual: {
    remote: true, grouped: true,
    groupedRead: '/api/logical-rows', // POST JSON protocol phía dưới
    rowHeight: 36, overscan: 8, cachePages: 4, maxConcurrent: 2
  }},
  columns: [
    { field: 'id', title: 'Mã' },
    { field: 'branch', title: 'Chi nhánh',
      groupHeaderTemplate: d => document.createTextNode(`${d.value} (${d.count} đơn)`) },
    { field: 'status' },
    { field: 'amount', format: '{0:n0}', aggregates: ['sum','average'],
      groupHeaderColumnTemplate: d => `Tổng nhóm: ${d.aggregates.amount.sum}`,
      groupFooterTemplate: d => `Tổng nhóm: ${d.sum}`,
      footerTemplate: d => `Tổng báo cáo: ${d.sum}` }
  ]
});
const grid = $('#report').data('haoGrid');
const state = grid.virtualState(); // grouped:true, total, recordTotal, cachedRows, cachedRecords ...
const aggregate = grid.virtualAggregates(); // null trước khi tải hoặc khi lỗi
// Index 0-based tính theo hàng logic, không phải ID hay chỉ số bản ghi.
grid.scrollToIndex(50000);
```

Có thể dùng `groupedRead: {url, headers, beforeSend, xhrFields}` (POST JSON cố định) hoặc `groupedRead: async (query, signal) => ...` để gọi RPC/Fetch của ứng dụng. Khi dùng function, truyền AbortSignal cho request tự hủy nếu có thể. Callback cần trả về đối tượng JSON đúng hợp đồng, không được sửa DataSource. Timeout làm grid hiển thị lỗi, callback cũ mà chưa kết thúc vẫn chiếm slot đến khi settled, không phát sinh vô hạn request. DataSource thường tiếp tục truy vấn API record page theo lệnh public; chỉ endpoint logical-rows quyết định nội dung virtual, pager và aggregate hiển thị. Không dùng `dataSource.view()` hoặc `dataSource.total()` để suy ra số hàng virtual; lấy `grid.virtualState()`.

## Hợp đồng request

```json
{
  "skip": 100,
  "take": 100,
  "page": 2,
  "pageSize": 100,
  "sort": [{"field": "id", "dir": "desc"}],
  "filter": {"logic": "and", "filters": [{"field": "amount", "operator": "gt", "value": 0}]},
  "group": [{"field": "branch", "dir": "asc", "aggregates": [{"field": "amount", "aggregate": "sum"}]}],
  "aggregate": [{"field": "amount", "aggregate": "sum"}],
  "expandedGroups": [[{"field": "branch", "value": "HCM"}]],
  "includeFooters": true,
  "requestId": "hao-grid-12:5:1",
  "revision": "orders-snapshot-17"
}
```

- `skip/take` là cửa sổ **hàng logic**, pageSize 20–500. Không phải offset số record thô.
- `expandedGroups` là các đường dẫn hiện mở. Mặc định rỗng. Đường dẫn gốc một phần tử, subgroup thêm từng phần tử theo thứ tự `group`, ví dụ `[{field:'branch',value:'HCM'}, {field:'status',value:'Mới'}]`. Giá trị là JSON scalar nguyên kiểu (chuỗi, số hữu hạn, boolean, null; ngày ISO khi field là date). Phân biệt số 1 và chuỗi "1".
- `includeFooters` tự bật khi Grid có groupFooterTemplate. Backend phải trả footer cho từng nhóm **đang mở** khi true, không trả footer nào khi false.
- `revision` chỉ gửi khi đã có snapshot của truy vấn hiện tại. Backend phải cung cấp phiên bản dữ liệu ổn định cho toàn query/phân trang/expand-collapse, hoặc từ chối nếu snapshot đã thay đổi (HTTP 409 phù hợp). Không tạo revision mới ở mỗi request.
- `requestId` echo nguyên chuỗi của request; không dùng làm quyền truy cập hay snapshot.

## Hợp đồng response

Ví dụ minh họa báo cáo 2 bản ghi sau khi mở group HCM với một cấp nhóm, lấy 100 hàng:

```json
{
  "skip": 0,
  "take": 100,
  "requestId": "hao-grid-12:5:0",
  "total": 4,
  "recordTotal": 2,
  "revision": "orders-snapshot-17",
  "aggregates": {"amount": {"sum": 300}},
  "rows": [
    {"kind": "group", "path": [{"field":"branch","value":"HCM"}], "count": 2,
      "aggregates": {"amount":{"sum":300}}},
    {"kind": "record", "path": [{"field":"branch","value":"HCM"}],
      "data":{"id":11,"branch":"HCM","amount":200}},
    {"kind": "record", "path": [{"field":"branch","value":"HCM"}],
      "data":{"id":12,"branch":"HCM","amount":100}},
    {"kind": "footer", "path": [{"field":"branch","value":"HCM"}], "count": 2,
      "aggregates": {"amount":{"sum":300}}}
  ]
}
```

Trình tự server:
1. Áp dụng kiểm tra quyền truy cập và bộ lọc cho toàn dataset. Lấy `recordTotal` và aggregate toàn bộ dữ liệu khớp điều kiện, không lấy aggregate chỉ trang hiện tại.
2. Group theo các trường/chiều yêu cầu, sort bản ghi xác định; thêm tie-breaker ID ổn định, tính count/aggregate **toàn nhóm**. Mỗi nhóm không rỗng có một header.
3. Tree traversal: header luôn có mặt khi mọi ancestor mở. Header thu gọn không sinh con hay footer; header mở sinh lần lượt các subgroup hoặc record, cuối cùng footer nếu request bật. Bản ghi và footer mang đường dẫn ancestor đầy đủ kể cả range bắt đầu giữa nhóm. Khi không có group, trả các record path rỗng, `total=recordTotal`.
4. Tính `total` số slot logic theo tree/expansion hiện tại, gồm header + record nhìn thấy + footer nhìn thấy; lấy đúng slice `skip..skip+take`. Có thể dùng tree subtree-length và SQL offset theo nhóm; không cần tạo toàn bộ row objects chỉ để lấy một trang. Test fixture chỉ là dữ liệu in-memory, không phải DB benchmark.

Mỗi field/kết quả aggregate yêu cầu phải xuất hiện đúng tên và kiểu: sum/average là số hữu hạn (average có thể null với tập rỗng), count là nguyên không âm, min/max là số hoặc ISO date nếu schema khai báo date, null khi không có giá trị. Sum rỗng là 0. Footer/header cùng path phải dùng count/aggregate giống nhau. Bản ghi dùng ID ổn định, unique và khớp model fields (đã qua mapping/parse riêng nếu cần). Date sẽ được Core DataReader chuyển kiểu.

Phải xác minh whitelist field/operator ở backend, bỏ/hủy query vượt giới hạn và không nối trực tiếp tên field/filter từ client vào SQL. Backend chịu trách nhiệm aggregate và revision đúng. Grid không tải toàn dataset để tính lại aggregate; nó kiểm tra cấu trúc/range/total/revision, chống trùng ID và aggregate thay đổi trong phạm vi cache. Nếu sai, xóa cache/dòng cũ và aggregate, báo lỗi với nút Retry. Khi revision đổi do dữ liệu thay đổi thực tế, Retry lấy snapshot mới. Không trộn trang từ các snapshot khác nhau.

## Cách dùng và giới hạn

- Giữ trạng thái mở nhóm khi cuộn/phân trang; đóng nhóm loại các descendant mở của nó; sort/filter/regroup thay đổi truy vấn sẽ thu gọn lại; đổi pageSize giữ expanded paths. `getOptions()/setOptions()` khôi phục expanded path và index nếu query khớp. Không lưu server snapshot qua phiên.
- Chỉ hỗ trợ fixed row height, tối đa 8 cấp nhóm, tối đa 256 nhóm đang mở (có thể cấu hình 1–1024), cache 2–32 trang, 1–4 virtual requests đồng thời. Giới hạn tổng hàng logic như flat virtual, tối đa floor(12.000.000 / rowHeight). Với nhóm cực lớn vượt giới hạn, dùng filter/hạ scope.
- Header/subtotal không phải data record. `items()`, `dataItem()`, row/cell selection chỉ áp dụng bản ghi hiện có; group toggle focusable; `scrollToIndex()` dùng chỉ số logic; `scrollToItem()` tìm ID trong cache. `persistSelection:true` giữ khóa ID. Không dùng DataSource CRUD với bản ghi cache tách biệt.
- Footer toàn bộ báo cáo dính dưới vùng nội dung; aggregate lấy từ logical endpoint, không từ page data. Header template ưu tiên `groupHeaderTemplate` của field; nếu không có, `groupHeaderColumnTemplate` dùng các ô tương ứng và ô đầu tiên giữ nút nhóm. Context có `count`, `group`, `aggregates`, `data`, field/value và aggregate trực tiếp theo cột. Không truyền toàn bộ `items` của nhóm vì chưa tải.
- Xuất hiện tại chỉ xuất record trong **logical page** đang xem, bỏ header/footer, không tải ngầm thành full export. Page toàn header không xuất file rỗng giả thành báo cáo. Nếu cần xuất toàn bộ/nhóm bị thu gọn hoặc selection đã rời cache, lập endpoint xuất báo cáo phía server.
- Chưa hỗ trợ Kendo native groupPaging protocol, variable-height, grouped editing/detail, automatic server schema mapping vào logical endpoint, client custom comparator/operator, column virtualization, sticky group headers, arbitrary all-page export. Không thay đổi mode regular record-paged grouping.
- Chạy `node --test tests/grid-remote-grouped-virtual.test.mjs` trong development copy. Mock có 100.000 bản ghi, nhiều cấp nhóm, phân trang logic và kiểm tra lỗi; không sử dụng dữ liệu người dùng/DB thật.

