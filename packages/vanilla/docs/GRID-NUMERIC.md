# Grid — NumericTextBox có kiểm soát precision

[Mở demo](../native-preview/grid-numeric.html).

```js
createGrid('#orders',{
  dataSource:source, editable:{mode:'incell'},
  columnResizeHandleWidth:18,
  columns:[
    {field:'id',editable:false},
    {field:'amount',type:'number',required:true,numericEditor:{
      decimals:2,step:.01,min:0,max:10000,culture:'vi-VN',
      format:'n2',restrictDecimals:true
    }},
    {field:'rate',type:'number',numericEditor:{
      decimals:3,step:.001,factor:100,format:'p1',min:0,max:1
    }},
    {field:'raw',type:'number'}
  ]
});
```

- `numericEditor` chỉ áp dụng cột number, không kết hợp items/suggestions. Là subset khai báo của NumericTextBox, không cho callback hoặc cấu hình lifecycle. Không khai báo thì ô số raw cũ giữ nguyên. DataSource và CSV vẫn dùng số gốc, không dùng chuỗi hiển thị.
- Editor thử giá trị hiện có với cấu hình; nếu không biểu diễn được chính xác (ví dụ 12.345 với decimals:2), khóa ô, báo rõ, chặn lưu hàng và cho hủy, không làm tròn dữ liệu sẵn. Chỉnh lại cấu hình precision hoặc làm sạch dữ liệu chủ động nếu cần. Không tự chuyển thành null. Số người dùng nhập mới có thể áp dụng round/autoAdjust nếu khai báo, hoặc restrictDecimals/min/max strict.
- Popup/inline/incell sử dụng cùng control của thư viện, kiểm tra required, locale, precision và bounds. Enter trong cell/inline chỉ lưu khi control hợp lệ; Escape hủy. Popup nút Lưu chạy validation; lỗi form được gỡ khi sửa về giá trị hợp lệ. Vẫn áp dụng atomic batch, callbacks, xác thực nguồn.
- `columnResizeHandleWidth` số nguyên 2–32 px (native mặc định 9). Cấu hình kích thước hit target thật, không tăng width cột ban đầu; pointer kéo hoặc phím mũi tên vẫn hoạt động. Không thay đổi các cột không bật resize.
- Đây là subset native, không tuyên bố mọi Kendo column editor template hoặc Grid API lồng nhau. Test Chromium thực cả popup/inline/incell, mobile remote batch, giá trị số thô và bounds. Không kiểm nghiệm backend thật ngoài fixture.

Tham khảo [columnResizeHandleWidth](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/columnresizehandlewidth).
