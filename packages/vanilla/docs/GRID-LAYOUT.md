# Ghim và sắp xếp Grid

Alpha.8 thêm ghim hàng top/bottom và đổi thứ tự bằng tay nắm, có keyboard/touch. Không tạo bản sao dữ liệu.

```js
const grid=new Grid('#orders',{
  dataSource, columns:['id','name','amount'],
  pinnable:true, reorderable:true, rowReorderable:true,
  onRowPin:e=>console.log(e.ids,e.side),
  onColumnReorder:e=>console.log(e.field,e.oldIndex,e.newIndex)
});
grid.pinRows([1,2],'top');
grid.pinRows([5],'bottom');
console.log(grid.getPinnedRows()); // requested side và effective side
grid.unpinRows([1,2,5]);
await grid.reorderRow(1,5,'after');
grid.autoFitColumns();
grid.stickColumn('name','left');
grid.unstickColumn('name');
```

**Row pin:** stable unique IDs đã tải trên current flat nonvirtual page, tối đa 20. Dữ liệu chuyển vị trí hiển thị trong trang; CSS sticky dưới header hoặc trên footer, offset theo chiều cao thực, không trùng record, không thay đổi total/aggregate/source. Giảm sticky tự động khi ghim quá cao khiến phần thường không còn đủ chỗ; requested side vẫn được lưu trong page. Cell selection và export page theo thứ tự hiển thị; export all giữ source/query order. Đổi page hoặc lọc bỏ row làm mất pin tương ứng, group clear pins. Detail phải đóng trước khi pin; unpin để mở detail. Remote pin chỉ là trình bày dữ liệu đã tải, không ghi server. Nút pin chu kỳ chưa ghim → top → bottom → bỏ ghim.

**Reorder:** column drag/arrow giữ nguyên pin region; thay đổi vị trí canonical của cột (kể cả cột ẩn được lưu layout). Không chuyển cột vào vùng pin bằng drag; dùng sticky APIs/menu. Row drag/arrow thực sự thay đổi source order local, cả source dataset giữ nguyên các ID và record. Chỉ current flat unsorted/unfiltered nonbatch, không pin hoặc virtual; không tự ghi server và không bỏ qua sort/filter. Hai row cùng page, vị trí before/after. Escape, pointer cancel hoặc thay đổi snapshot hủy drag chưa commit.

Callbacks layout là thông báo sau thay đổi explicit, không veto. Column resize có thể phát nhiều lần lúc kéo, restoreLayout không phát riêng từng event. Native lock/stick cùng mô hình sticky bên trái/phải, không giả lập hai mô hình Telerik riêng. AutoFit đo text hiện render, không tải thêm records. Row reorder và pin không phải thao tác cấp quyền backend; ứng dụng muốn lưu order server cần contract riêng.

Demo: `npm run demo` → `/demo/layout.html`. Chromium desktop và mobile emulation, pointer/keyboard/row pin, sticky geometry header/footer, no duplicate/aggregate, remote paged guard. Chưa có remote reorder, grouped/virtual row pin, physical-device cross-browser verification.
