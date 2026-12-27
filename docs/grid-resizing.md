# Co giãn Grid kiểu Excel

Xóm UI cho phép chuyển cạnh tiêu đề cột và cạnh dưới của hàng để chỉnh kích thước. Tùy chọn `resizable: true` vẫn chỉ bật kéo cột, tương thích cách dùng trước đây; để bật cả hai:

```js
$("#grid").kendoGrid({
  dataSource: {
    data: orders,
    schema: { model: { id: "orderId" } }
  },
  columns: [
    { field: "orderId", title: "Mã", width: 90, locked: true },
    { field: "customer", minResizableWidth: 75, maxResizableWidth: 420 },
    { field: "notes" },
    { field: "status", resizable: false }
  ],
  resizable: {
    columns: true,
    rows: true,
    minRowHeight: 28,
    maxRowHeight: 180,
    autoFitSampleRows: 1000
  },
  selectable: "multiple,row",
  columnResize(e) {
    console.log(e.column.field, e.oldWidth, e.newWidth);
  },
  rowResize(e) {
    console.log(e.row, e.rows, e.oldHeight, e.newHeight);
  }
});
```

## Cách thao tác

- Kéo cạnh phải (cạnh cuối theo hướng chữ) của tiêu đề thay đổi cột; kéo vùng nhỏ ở cạnh dưới hàng dữ liệu thay đổi hàng. Kéo chuột, cảm ứng, bút đều dùng Pointer Events. `resizable: { rows: true }` chỉ bật kéo hàng.
- Bấm đúp vào handle để auto-fit; chạm đúp liên tiếp trên thiết bị cảm ứng cũng có thể auto-fit. Auto-fit cột dựa theo tiêu đề (kể cả nút sort/menu) và các ô đã render, không tải phần còn lại của server, không gọi lại template. Các nội dung phức tạp như widget có kích thước do CSS bên ngoài hoặc canvas được đo theo kích thước hiện hữu, không tái dựng toàn bộ layout.
- Tab tới handle; dùng trái/phải với cột và lên/xuống với hàng để đổi 8 px. Shift + mũi tên: 40 px; Alt + mũi tên: 1 px. Home/End chạm giới hạn tối thiểu/tối đa; Enter/Space auto-fit. Escape trong khi đang kéo hủy preview. Màu handle dùng token `--xom-grid-accent` để đi theo theme hiện tại.
- Chọn nhiều hàng thông thường rồi kéo một hàng đang chọn sẽ chỉnh tất cả **hàng đang render và được chọn** về cùng chiều cao. Không ảnh hưởng hàng chưa tải hoặc hàng chỉ có ô được chọn.
- Drag không thay đổi dữ liệu, không gọi backend. Sự kiện `columnResize`/`rowResize` phát khi kết thúc chỉnh; dùng `e.preventDefault()` để từ chối kích thước mới. `rowResize` có `row`, `rows` (jQuery), `oldHeight`, `newHeight` và `oldHeights` (mảng chiều cao trước đó).
- Sau lần resize cột chủ động đầu tiên, Grid giữ kích thước pixel từng cột theo kích thước thực đã đo. Chỉ cột được kéo thay đổi; các cột còn lại không tự dồn/chia lại. Với scrolling bật, khi tổng chiều rộng vượt wrapper, bảng cuộn ngang trong wrapper. Với màn rộng hơn, vùng trống cuối bảng được giữ, không tự giãn các cột đã chỉnh. `scrollable:false` giữ quy tắc overflow của Grid không cuộn; với bảng kiểu Excel, nên giữ scrolling bật.
- Row override clip nội dung ở mức nhỏ đã chọn; auto-fit hàng lấy chiều cao tự nhiên theo độ rộng cột hiện tại. Nếu mở editor inline thì row tạm được nới để nhập và xem lỗi xác thực; lưu/hủy trả lại kích thước cũ.

## API

```js
const grid = $("#grid").data("xomGrid"); // alias kendoGrid khi không chiếm dụng tên của thư viện khác

grid.resizeColumn("customer", 240);
grid.autoFitColumn("customer");
grid.autoFitColumns(["customer", "notes"]); // gọi không đối số để fit tất cả cột hiện
grid.resizeRow(0, 72);                       // index của hàng dữ liệu đang render
grid.resizeRows(grid.select(), 64);          // jQuery collection hàng
grid.autoFitRow(grid.items().eq(0));
grid.autoFitRows();                          // tất cả hàng đang render
grid.resetRowHeight(grid.items().eq(0));     // bỏ một override
grid.resetRowHeight();                       // bỏ toàn bộ override đã giữ, cả trang cũ
grid.resize();                               // cập nhật sticky và vùng nhìn khi wrapper đổi kích thước
```

Phương thức điều chỉnh/fit trả `boolean` (đã áp dụng hay không); không hoạt động khi đang edit. Các cột ẩn không được auto-fit hoặc resize; `resizable:false` ở một cột tắt handle người dùng, không khóa phương thức resize do ứng dụng gọi chủ động. `autoFitColumns` kiểm tra tối đa 1.000 ô dữ liệu đã render/cột theo mặc định (1–5.000 cấu hình được); tăng giới hạn chỉ khi thực sự cần. Không truy vấn distinct hoặc fetch-all để đo.

Lưu/khôi phục `getOptions()`/`setOptions()` như trước: bề rộng đã chỉnh nằm trong `columns`; `gridState.columnLayout` lưu chế độ chiều rộng cố định. `gridState.rowHeights` chứa `{id,height}` theo ID bền vững của `schema.model.id`. Kiểu ID chuỗi/số phân biệt nhau. Cần ID duy nhất cho mỗi record để dùng ổn định xuyên paging/filter/sort hoặc qua phiên tạo Grid mới. Nếu chưa khai báo ID hoặc model còn mới, chiều cao gắn với UID của model hiện tại và không được serialize. Giữ tối đa 10.000 override gần nhất để chặn metadata phình vô hạn. Thay DataSource bằng `setDataSource()` không truyền state sẽ xóa override hàng; cột vẫn giữ độ rộng.

**Virtual scrolling:** kích thước cột vẫn chỉnh được, nhưng hàng/placeholder/spacer phải dùng chiều cao đồng nhất theo `scrollable.virtual.rowHeight`. Khi bật row virtualization (local hoặc server), handle kéo hàng không xuất hiện và các API kích thước riêng của hàng trả false. Cách này tránh sai offset/cuộn nhảy dữ liệu. Chuyển về Grid thông thường để bật resize từng hàng. Không tuyên bố hỗ trợ variable-height virtualization.

## Demo chạy local

`npm run build` rồi `npm run demo`, mở `/demo/resize.html` trên địa chỉ localhost mà server in ra. Thao tác bằng chuột hoặc điện thoại và thử đổi tab dữ liệu. Không cần mạng ngoài hoặc tải dữ liệu thật.

## Nguồn giao diện API công khai

- [Grid resizable](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/resizable)
- [autoFitColumn](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/autofitcolumn)
- [rowResize](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/rowresize)

Xóm UI tự triển khai các thao tác này, không sao chép Grid thương mại.
