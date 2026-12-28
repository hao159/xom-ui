# Chọn ô và clipboard

Alpha.5 thêm chọn vùng ô theo ID ổn định và tên field, không phụ thuộc DOM wrappers. Dùng Grid nonvirtual với trang phẳng đã đọc xong; không dùng cùng row selectable. Grouped/virtual chưa hỗ trợ range. Giao diện dùng click, kéo chuột, Shift+click/mũi tên, Ctrl/Cmd+click để thêm vùng. Mobile chạm chọn đơn; kéo cảm ứng vẫn cuộn trang/bảng. API không truy cập clipboard tự động.

```js
const grid = new Grid('#orders', {
  dataSource, columns: ['id', {field:'name',required:true}, {field:'amount',type:'number'}],
  cellSelection:'multiple', allowCopy:true, allowPaste:true,
  editable:{mode:'incell'}
});
grid.selectCells([{start:{id:1,field:'name'},end:{id:2,field:'amount'}}]);
console.log(grid.getSelectedCellData()); // raw typed values
// Ctrl/Cmd+C hoặc từ một nút explicit:
await grid.copySelectionToClipboard();
// Từ ô đang active: Ctrl/Cmd+V hoặc gọi rõ ràng:
await grid.pasteSelection('An\t120\r\nBình\t200');
```

Copy chỉ vùng hình chữ nhật liên tục, bao gồm số cột/hàng đã tải. Chuỗi có hình thức công thức spreadsheet được thêm dấu nháy đơn trước khi xuất; số âm thực vẫn là số. TSV quote tab/newline/quote, hỗ trợ CRLF. Copy event dùng clipboard data; API ghi clipboard cần quyền trình duyệt. GetSelectedCellData không sửa dữ liệu gốc.

Paste tối đa 1 MB, 10.000 ô, bắt đầu từ ô active, không tự vượt biên trang, không sửa ID/field readonly. Kiểu số thập phân dấu chấm, kiểm tra mất precision; boolean true/false; ngày dd/MM/yyyy, datetime dd/MM/yyyy HH:mm hoặc ISO instant; lựa chọn theo giá trị, không theo label. Rỗng theo kiểu và required. Kiểm tra validate(row) toàn bộ trước khi stage; nếu một ô lỗi không ghi bất kỳ dòng nào. Source local áp dụng atomic, local batch cho phép rollback; remote chỉ chấp nhận read + batch + commitBatch với một server transaction. Drafts chưa commit không làm thay đổi aggregate committed. Không gửi HTTP từng ô. Copy/paste trong input editor không bị Grid chiếm.

Phạm vi còn thiếu: multi-range clipboard, fill handle, cross-page/virtual/grouped selection, touch range drag, đầy đủ navigation, browser clipboard permission/device matrix ngoài Chromium headless. Kiểm thử Chromium localhost cấp quyền clipboard trong context test độc lập, dùng Ctrl+C/V thật và ClipboardEvent bổ sung.
