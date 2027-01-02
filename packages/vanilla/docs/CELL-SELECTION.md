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

## Alpha.6 — Fill handle và xuất vùng chọn

Bật `allowFill:true` với `cellSelection:'multiple'` và editable. Ô vuông nhỏ ở góc vùng chọn cho kéo xuống/phải (một trục, mẫu lặp, không tự suy diễn số thứ tự). Preview đứt nét; nhả chuột mới stage, Escape hoặc thay đổi dữ liệu hủy drag. Điện thoại dùng nút gọi API, không cần bắt drag cảm ứng. Không đi qua trang khác, không ghi ID/readonly hay sai kiểu. Mỗi lần fill giữ nguyên giá trị typed (Date đến mili giây, chuỗi bắt đầu bằng dấu bằng, boolean, số), không copy từ text đã sanitize. Cùng validation tất cả hoặc không có gì, remote yêu cầu atomic batch.

```js
grid.selectCells([{start:{id:1,field:'amount'},end:{id:2,field:'amount'}}]);
await grid.fillSelectionTo({id:6,field:'amount'},'down');
console.log(grid.selectedKeyNames());
console.log(grid.getSelectedData()); // full cloned selected rows + selected columns
const csv=grid.exportSelectedToCSV(); // only selected columns, formula protection
// optional Reports module:
await exportGridExcel(grid,{scope:'selection',fileName:'selected.xlsx'});
```

Selected export chỉ lấy dữ liệu đã available, reject khi remote row chưa tải hoặc còn draft. Cell chọn một rectangle liên tục. getSelectedCellData lấy đúng typed cell values, getSelectedData lấy full cloned records và metadata cột chọn; CSV/XLSX/PDF chỉ ghi cột được chọn, cấm override cột ngoài vùng. `onPaste` nhận danh sách ID/field sau validation, có thể trả false. `disableEditing()`/ `enableEditing()` chỉ thay đổi UI editor đã cấu hình, không mất batch, không tự mở quyền backend; `addRow()` mở editor và `removeRow(id)` mở xác nhận.

## Alpha.193 — Selectable migration

The native API also accepts `selectable:true` or `'row'` for one row, `'multiple, row'`, `'cell'` and `'multiple, cell'`. The object form accepts `mode` and `cellAggregates`, and `dragToSelect:false` disables mouse range drag while preserving keyboard range and touch scrolling. Explicit true drag is supported only for multiple cells. The existing `'single'`, `'multiple'`, and `cellSelection` options remain supported. Do not supply contradictory modes or duplicate aggregate declarations. Native checkbox-column selection, row drag and grouped/virtual cell ranges are not implemented.

Reference: [public selectable API](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/selectable).
