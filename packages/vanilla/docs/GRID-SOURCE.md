# Grid — đổi DataSource

[Mở demo](../native-preview/grid-source.html). Hai Grid dùng cùng nguồn A; đổi một Grid không sửa hoặc hủy nguồn của Grid còn lại.

```js
const source = new DataSource({data:orders,pageSize:20});
const grid = createGrid('#grid',{dataSource:source,columns:['id','name']});
await grid.setDataSource(new DataSource({
  data:newOrders,pageSize:5,sort:[{field:'id',dir:'desc'}]
}));
await grid.setDataSource([{id:1,name:'Mới'}],{autoBind:false});
await grid.refresh();
```

- Nhận native DataSource, array hoặc config, đúng kiểu T. Nguồn mới quyết định filter/sort/group/pageSize, không giữ query cũ. Bố cục cột và toolbar giữ nguyên, xóa selection/cell/row pin/row size/detail/scroll/cache cũ (kể cả ID trùng), không chuyển thuộc tính của hàng cũ.
- Chặn khi có editor, mutation, staged/uncertain batch hoặc incoming nguồn còn draft; phải hoàn tất hoặc hủy rõ ràng. Disposed/invalid nguồn từ chối trước khi đổi. Cùng instance là no-op. Nguồn được Grid tự tạo sẽ dispose khi thay; nguồn external chỉ unsubscribe, không dispose/cancel request của widget khác. Hai Grid cùng nguồn đang fetch sẽ dùng chung read đang pending; không tải lại nếu đã settled.
- `autoBind` tùy chọn override, mặc định theo config Grid ban đầu. False giữ trạng thái chưa tải tới refresh/nguồn phát thay đổi. Remote paged initial fetch trả false nếu lỗi hoặc bị thay thế; khi bị supersede/destroy, lời gọi cũ resolve false ngay (không đợi provider bỏ qua abort). True với local, deferred và virtual nghĩa là binding được kích hoạt, không bảo đảm tất cả cửa sổ remote đã tải.
- Virtual thay cache và abort window request, nguồn remote có nhóm cần truyền `{groupedRead:newProvider}` rõ ràng để không tái sử dụng nhầm endpoint cũ. Nếu bỏ qua groupedRead thì grouped remote dùng paged fallback; flat virtual vẫn hoạt động. Giới hạn remote batch và row reorder của Grid vẫn áp dụng.
- Dữ liệu bên ngoài chỉ có thể thay bằng hợp đồng provider được ứng dụng cấp; không tự chọn endpoint. Đã test Chromium desktop/mobile, HTTP fixture, shared source, draft, supersede, virtual 100k và grouped reader. Không phải Kendo observable/mọi browser parity.

Tham khảo [setDataSource](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/setdatasource).
