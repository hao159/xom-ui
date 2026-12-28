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
- Giữ nhóm mở khi đổi trang, page size hoặc sort; lệnh filter/group và replace sẽ thu gọn. Khi mutate dữ liệu, nhóm không còn tồn tại bị loại khỏi danh sách mở. Không lưu trạng thái mở vào Grid state persistence.
- `total()`/`totalPages()` là số dòng logic khi grouping active; khi bỏ nhóm quay về bản ghi. `readQuery`/`readWindow` vẫn là truy vấn độc lập theo bản ghi, không thay đổi mở nhóm. Trang hiện tại export chỉ bản ghi thật; all export local vẫn toàn bộ bản ghi đã lọc.
- Hiện hỗ trợ local, Grid phân trang nonvirtual. Remote hoặc virtual với option này bị từ chối rõ ràng. Grouped virtual remote đã có giao thức riêng, không đồng nghĩa với groupPaging của Kendo. Cấu hình này được đánh dấu partial.

Demo: `npm run demo` → `/demo/group-paging.html`. Có fixture 6 bản ghi và 2 cấp nhóm, thử mở nhóm, sang trang, lọc, bỏ nhóm, giao diện sáng/tối.
