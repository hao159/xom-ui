# DataSource — một truy vấn thay thế tất cả điều kiện

Nếu cần thay cả lọc, sort, group, aggregate và phân trang, dùng `queryData(options)` để gửi **một ý định truy vấn** qua cùng DataSource đã được bind với Grid. Không gọi `filter()`, `sort()`, `group()`, `aggregate()` và `page()` lần lượt, tránh nhiều lần đọc và trạng thái trung gian.

```ts
import { DataSource, createGrid, type DataQueryOptions } from '@hao159/xom-ui-vanilla';
type Order = { id: number; city: string; status: string; amount: number };

const ds = new DataSource<Order>({
  pageSize: 25,
  transport: { read: { url: '/orders/search', method: 'POST' } }
});
createGrid('#orders', { dataSource: ds, columns: ['id', 'city', 'status', 'amount'] });

const query: DataQueryOptions<Order> = {
  page: 2, pageSize: 20,
  filter: [{ field: 'status', operator: 'eq', value: 'Hoàn tất' }],
  sort: { field: 'amount', dir: 'desc' },
  group: { field: 'city', aggregates: [{ field: 'amount', aggregate: 'sum' }] },
  aggregate: [{ field: 'amount', aggregate: 'sum' }]
};
try {
  const snapshot = await ds.queryData(query);
  console.log(snapshot.data, snapshot.total, snapshot.aggregates);
} catch (error) {
  // Lỗi HTTP/provider, hủy bởi requestStart, superseded hoặc dữ liệu chưa xác minh.
  console.error(error);
}
```

## Hợp đồng và tương thích

- Nhận object hoặc array cho sort/group/aggregate; sort/group bỏ `dir` dùng `asc`. Filter nhận leaf, group logic AND/OR lồng nhau hoặc array root coi là AND. `null`/array rỗng xóa descriptor. Dùng các operator dạng chuỗi native; hỗ trợ Date bằng bản sao giữ đúng epoch, kiểu number/string/bool/null/undefined. Không chạy function compare/operator hoặc getter trong descriptor. Chặn đường dẫn prototype, object không hợp lệ, mảng thưa, group/filter quá sâu và paging ngoài giới hạn.
- `queryData` **thay thế** toàn bộ sort, filter, group và aggregate: bỏ qua hoặc undefined nghĩa là xóa. `page` mặc định 1; `pageSize` mặc định kích thước trang đã cấu hình lúc tạo DataSource (25 nếu không cấu hình; tối đa 10.000, logical grouped page tối đa 1.000). Phải chỉ định kích thước trang hợp lệ nếu muốn đổi. Không tự động fetch-all khi bỏ paging. Đây là chủ ý bảo vệ server.
- `queryData` giữ nguyên `ds.query` getter đã có (snapshot tách biệt) và `setQuery(patch)` (chỉ merge khóa truyền vào); không đổi các app cũ. Khi di chuyển từ Kendo, đổi `ds.query({...})` thành `await ds.queryData({...})` và chỉ định page/pageSize muốn dùng. Kendo cho phép bỏ paging; Xóm UI không tạo truy vấn remote không giới hạn.
- Server paging thông thường chỉ có một request chứa hoàn chỉnh `{offset,take,sort,filter,group,aggregate}`: provider/transport vẫn chịu trách nhiệm lọc, sort, nhóm và tổng hợp theo toàn bộ tập phù hợp, không chỉ trang đang tải. DataSource kiểm tra metadata trước khi commit. Bounded complete local-operation cache có thể không đọc lại; logical grouped hoặc CRUD có thể đọc một lần bổ sung để hiệu chỉnh offset vượt tổng đã xác minh, theo hợp đồng hiện hành.
- Local commit một lần không có HTTP. Remote có sự kiện loading rồi một snapshot `query` xác minh, không lần lượt commit từng descriptor. Promise reject nếu lỗi provider/response, veto hoặc bị query mới thay thế/dispose, kể cả provider phớt lờ AbortSignal. Không trả thành công từ snapshot cũ khi veto cùng query. Lỗi HTTP giữ descriptor đã yêu cầu, xóa rows/total/aggregate chưa xác minh và đặt settled=false; không rollback dữ liệu cũ rồi coi là mới. Retry có chủ đích qua `queryData` hoặc `read()`. Input bị từ chối trước khi thay descriptor, request, cache hoặc trạng thái; từ chối offline/unresolved journal theo contract DataSource.
- Kendo Observable / jqXHR, tùy biến compare/operator function và bỏ giới hạn paging không có trong API native. Vì khác biệt này, mục top-level `DataSource.query` vẫn được đánh dấu **partial**, dù thao tác composite có thể sử dụng thực tế. Không tuyên bố tương thích drop-in.

## Thử trên Grid thật

Mở `demo/datasource-query.html` ở demo local hoặc static preview Pages. Dữ liệu giả lập 100.000 đơn hàng (12 bản ghi mỗi trang khi bấm áp dụng), số request và log lifecycle hiển thị trực tiếp. Có chế độ local 120, reset, veto, lỗi đọc và thử thay truy vấn chậm bằng truy vấn mới. Static Pages chuyển sang fixture trong tab, không gọi backend thật.

Đối chiếu mô tả API chính thức [DataSource.query](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/query), [filter](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/filter), [sort](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/sort), [group](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/group). Triển khai độc lập, không sao chép mã Kendo/Grid thương mại. Kiểm thử Chromium desktop và mobile giả lập, không phải tất cả trình duyệt hoặc thiết bị vật lý.

## Alpha.143 — partial query có yêu cầu xác minh

`await ds.setQuery({offset: 0, take: 20, filter}, {requireVerified:true})` giữ cách gộp descriptor của `setQuery` (không xóa các trường không truyền), nhưng yêu cầu read online xác minh. Dùng khi consumer phải đợi query cụ thể trước khi phát hành view. Lỗi provider/response, requestStart veto, superseded/dispose hoặc snapshot chưa settled làm Promise reject, kể cả provider phớt lờ AbortSignal; không gửi read bổ sung. Từ chối kết hợp `read:false` hoặc offline. Mặc định bỏ tùy chọn vẫn là hành vi cũ. Như `queryData`, đây là hợp đồng kết thúc read, không phải transaction rollback descriptor: source có thể công bố loading và intent lỗi cho widget khác, chỉ Grid đang restore deferred giữ layout chưa commit.
