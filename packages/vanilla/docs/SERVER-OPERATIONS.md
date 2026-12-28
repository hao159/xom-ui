# DataSource server / client operations (Alpha.52)

[Demo server operations](../native-preview/server-operations.html): local HTTP fixture hoặc mô phỏng trong tab trên Pages.

## Dữ liệu lớn: tất cả thao tác server

```js
const source = DataSource.create({
  transport: {read:{url:'/api/orders',method:'POST'}},
  pageSize:25,
  serverPaging:true, serverFiltering:true, serverSorting:true,
  serverGrouping:true, serverAggregates:true
});
```

Remote source mặc định vẫn gửi đầy đủ Query (offset, take, sort, filter, group, aggregate) như các bản trước. Backend phải áp dụng quyền truy cập và thực hiện toàn bộ truy vấn, count, aggregate trên tập đã lọc, group projection. Không giả lập tổng lượng dữ liệu từ một trang.

## Dữ liệu nhỏ: tải đủ có giới hạn, xử lý client

```js
const source = DataSource.create({
  transport: {read:{url:'/api/small-catalog',method:'POST'}},
  serverPaging:false,
  serverFiltering:false, serverSorting:false,
  serverGrouping:false, serverAggregates:false,
  clientReadLimit:500,
  pageSize:25
});
await source.read();
await source.filter({field:'status',operator:'eq',value:'Active'});
await source.page(2); // no HTTP read; full collection already verified
```

- Local array mặc định tất cả false. Remote provider mặc định true tất cả. Khi đặt serverPaging, các flag khác mặc định theo nó. Các flag phải boolean. Chế độ mixed bị từ chối rõ: tránh lọc một trang và báo tổng sai.
- Client remote yêu cầu cap nguyên 1–9999. Wire read duy nhất `{offset:0,take:clientReadLimit+1,sort:[],filter:null,group:[],aggregate:[]}`. Server phải trả đủ count và đúng số rows, ID ổn định duy nhất; từ chối quá cap/truncated/duplicate. Không fetch toàn tập không giới hạn. Chỉ khi response được xác minh mới có dữ liệu/total chính thức. Schema có thể chuyển kiểu ở bước load.
- `read()` tải lại, hủy request cũ; thao tác client trên collection đã tải không gửi request, không phát requestStart/End giả. Các event mạng thực dùng wire query. Filter, sort, aggregate áp dụng toàn tập, paging đúng. Group count/subtotal tính toàn nhóm đã lọc; projection chỉ chứa bản ghi của trang. Independent readQuery từ collection settled không thay đổi query/state.
- data(), rows, at/get/indexOf/getByUid dùng toàn collection verified, bản sao; UID giữ qua các trang. view()/snapshot.data là projection trang; grouped view trả nhóm có lá trong trang. Refresh lỗi không giữ số liệu chính thức; retry rõ. RequestStart veto giữ tập đã xác minh nếu truy vấn không đổi.
- Read-only remote: không client mutation, batch, offline, OData, virtual Grid, logical group paging; các chế độ server cũ không đổi. Hiện chưa đổi mặc định export remote hoặc distinct options; chúng vẫn có contract riêng. Mọi quyền truy cập do backend thực thi.
- Đối chiếu public API [paging](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/serverpaging), [filtering](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/serverfiltering), [sorting](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/serversorting), [grouping](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/servergrouping), [aggregates](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/serveraggregates). Native độc lập, tất cả 5 API còn partial do mixed semantics và phạm vi chưa tương đương toàn bộ.


## Alpha.53: mixed có kiểm chứng

```js
const source = DataSource.create({
  transport: {read:{url:'/api/catalog',method:'POST'}},
  serverPaging:false, clientReadLimit:500,
  serverFiltering:true, serverSorting:false,
  serverGrouping:false, serverAggregates:true,
  aggregate:[{field:'amount',aggregate:'sum'}],
  pageSize:25
});
```

- Có thể bật serverFiltering, serverSorting độc lập khi serverPaging:false. Wire vẫn offset0, take=cap+1; chỉ gửi filter/sort/aggregate đã bật server. Cache đúng tập server-selected đã xác minh, key canonical phân biệt Date với ISO string; đổi shape server thì tải mới, client-only query/page reuse, không giả vờ lấy số liệu từ một trang.
- Không lọc lại kết quả server bằng collation JS, không sắp xếp lại cột đã do server xử lý. Nhóm local xếp thứ tự nhóm và giữ ổn định thứ tự server trong nhóm. `data()` trả tập server-selected; filter client không cắt cache. UID lưu cho bản ghi còn thuộc tập đã xác minh.
- Global serverAggregates:true yêu cầu serverFiltering:true để đúng tập lọc. Kiểm tra đủ metadata requested, count hợp lệ trong tổng, finite numeric sum/average, min/max scalar; dùng giá trị provider, không tự sửa sai số/locale. Group subtotal là client trên tập đầy đủ. Server grouping trong bounded complete mode chưa hỗ trợ.
- Independent readQuery với wire giống cache sử dụng local, khác wire thực hiện bounded independent request không thay state/cache. Lỗi, abort và requestStart veto không được xác nhận dữ liệu thuộc query sai.
- Cấm serverPaging:true với server operation false, vì thao tác trên một trang không thể cho toàn bộ tổng đúng. Không hỗ trợ client mixed write, offline, OData, virtual Grid hay serverGrouping cho bounded mode. Xem [lưu ý mixed operations chính thức](https://www.telerik.com/kendo-jquery-ui/documentation/framework/datasource/datasource-operations).
