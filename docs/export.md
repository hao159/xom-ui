# Xuất dữ liệu Grid: Excel và PDF

Hao UI cung cấp bộ xuất tệp độc lập, viết nguyên bản. Không cần Kendo UI Professional, ExcelJS, máy chủ chuyển đổi hay dịch vụ ngoài. Dữ liệu xuất theo thứ tự cột và dòng được Grid cung cấp, không chụp ảnh bảng. Định dạng `.xlsx` là SpreadsheetML/OOXML thực, `.pdf` là PDF thực có lớp chữ chọn được.

## Cách dùng với jQuery

```js
$('#orders').kendoGrid({
  dataSource: {
    data: [
      { id: '00123', customer: 'Nguyễn Hảo', amount: 100000,
        createdAt: new Date(2026, 11, 27, 8, 30), paid: true },
    ],
  },
  toolbar: ['excel', 'pdf'],
  columns: [
    { field: 'id', title: 'Mã đơn', width: 120 },
    { field: 'customer', title: 'Khách hàng', width: 220 },
    { field: 'amount', title: 'Số tiền', format: '{0:n0}', excelFormat: '#,##0' },
    { field: 'createdAt', title: 'Ngày', format: '{0:dd/MM/yyyy HH:mm}' },
    { field: 'paid', title: 'Đã trả', pdfValue: r => r.paid ? 'Có' : 'Chưa' },
    { field: 'internal', hidden: true, exportable: false },
  ],
  excel: {
    fileName: 'don-hang.xlsx', sheetName: 'Đơn hàng',
    title: 'Báo cáo đơn hàng', allPages: true, filterable: true,
  },
  pdf: {
    fileName: 'don-hang.pdf', title: 'Báo cáo đơn hàng', allPages: true,
    paperSize: 'A4', landscape: true, margin: '12mm',
    horizontalPageBreakRepeat: 'id',
  },
});

const grid = $('#orders').data('kendoGrid');
await grid.saveAsExcel();
await grid.saveAsPDF();
```

Với npm, tạo Grid bằng API `createGrid` sau khi `await install(...)`, truyền cùng cấu hình và gọi hai phương thức trên đối tượng Grid. Truyền `download: false` trong `excel`/`pdf` để lấy `Uint8Array` thay vì mở cửa sổ tải. Bắt Promise rejection để hiển thị lỗi cho người dùng.

### Trang hiện tại và toàn bộ dữ liệu

- Mặc định xuất dữ liệu của trang hiện tại đang được lọc/sắp xếp.
- `allPages: true` yêu cầu Grid lấy toàn bộ kết quả lọc/sắp xếp. Với backend phân trang, Grid đọc bằng DataSource riêng, kiểm tra số lượng khớp `total`; nếu trả về không đủ sẽ báo lỗi chứ không xuất thiếu. Không thay đổi trang đang xem. `exportMaxRows` là giới hạn Grid dùng cho remote.
- Dữ liệu nhóm được trải thành các bản ghi theo thứ tự nhóm. Không tự tạo outline, dòng tiêu đề/aggregate riêng cho từng nhóm, hình, DOM detail template hay footer thống kê trong tệp.
- Bộ xuất chỉ xử lý dữ liệu mà Grid cung cấp. Không tự gọi API, không thể vượt giới hạn phân quyền của backend. Với hàng trăm nghìn dòng hoặc dữ liệu rất rộng, nên dùng endpoint xuất theo luồng phía server; bản xuất này lưu OOXML/PDF trong bộ nhớ.

## Tùy chọn cột

| Tùy chọn | Ý nghĩa |
|---|---|
| `field`, `title` | Hỗ trợ trường lồng nhau dạng `order.amount`, `items[0].name`, tiêu đề Unicode. |
| `hidden`, `exportable` | Ẩn không xuất mặc định; `exportable: true` để ghi cột ẩn; `false` loại bỏ; `{ excel: true, pdf: false, csv: false }` riêng từng định dạng. Cột chỉ có nút thao tác tự loại. |
| `exportValue(row,column)` | Tính giá trị xuất riêng, ví dụ ánh xạ mã trạng thái. Không chạy `template` hoặc định dạng HTML một cách ngầm định; trả về dữ liệu, không phải HTML. |
| `format`, `excelFormat` | Hỗ trợ kiểu `n`, `f`, `p`, `c`, `e`, `d` thường dùng và các mẫu ngày thường gặp. `excelFormat` nhận mã định dạng số/ngày thực của Excel và ưu tiên hơn `format`. |
| `width`, `excelWidth`, `pdfWidth` | Chiều rộng bảng px, hoặc đặt riêng: Excel đơn vị ký tự, PDF pt. |
| `wrapText`, `excelAlign`, `pdfAlign` | Xuống dòng ô Excel và căn lề. PDF tự bọc dòng. |
| `pdfValue(row,column)` | Chuyển thành chuỗi theo ý muốn chỉ cho PDF. |

## Excel

| Tùy chọn | Mặc định |
|---|---|
| `fileName`, `sheetName` | `Grid.xlsx`, `Data` |
| `title` | Không có; đặt tiêu đề thì gộp hàng trên cùng |
| `filterable`, `freezeHeader`, `alternatingRows` | `true` |
| `rowHeight` | 18 pt |
| `dateMode` | `'local'`; giữ giờ/ngày hiển thị của trình duyệt. `'utc'` xuất ngày giờ UTC. Excel không lưu timezone trong giá trị ngày. |
| `currency`, `culture` | Theo văn hóa Grid; khi không có văn hóa, mặc định `vi-VN`. Có thể đặt `currency: 'VND'`/`'USD'`. |

Số hữu hạn, boolean và `Date` hợp lệ được lưu dạng ô có kiểu thật (không phải chuỗi), do đó Excel có thể tính tổng và lọc. Gửi mã định danh/tài khoản dưới dạng chuỗi để giữ số 0 đầu. `BigInt` và số nguyên >= 10^15 được lưu dạng chữ nhằm tránh Excel tự làm tròn; số JavaScript đã bị làm tròn trước khi xuất thì không thể khôi phục. Ngày trước 01/03/1900 hoặc ngoài năm 9999 xuất chữ vì lịch Excel/Calc không đồng nhất. Chuỗi bắt đầu `=`, `+`, `-`, `@` và object có trường `formula` không bao giờ trở thành công thức hay liên kết có thể thực thi. Ký tự XML bất hợp lệ, Date lỗi hoặc ô dài hơn 32.767 đơn vị UTF-16 báo lỗi rõ. Không có macro hay kết nối workbook ngoài.

## PDF

| Tùy chọn | Mặc định |
|---|---|
| `fileName`, `paperSize`, `landscape` | `Grid.pdf`, `a4`, `false` |
| `title`, `margin` | Không tiêu đề; 28 pt mỗi cạnh. Có thể nhập `'12mm'` hoặc `{ top:'10mm', right:24, bottom:24, left:24 }`. |
| `fontSize`, `scale` | 9 pt, 1; cỡ chữ giới hạn 6–18 pt |
| `repeatHeaders`, `pageNumbers` | `true` |
| `horizontalPageBreak` | `true` để xuất bảng rộng qua nhiều trang ngang |
| `horizontalPageBreakRepeat` | Chỉ số cột 0; nhận trường `id`, danh sách trường/chỉ số hoặc `false` |
| `rowPageBreak` | Đặt `'avoid'` để ưu tiên giữ dòng liền nhau |
| `formatter` | Hàm `(value, format, column, row)` tùy chọn sửa định dạng PDF |

Font Hao PDF Sans được tạo từ bản Noto Sans có giấy phép SIL OFL 1.1 (xem `export-font-OFL.txt`), nhúng vào tệp để chữ tiếng Việt hiển thị không cần tải font ngoài. Font mặc định hỗ trợ Latin gồm tiếng Việt và nhiều ký tự Hy Lạp/Cyrillic. Ký tự không được font hỗ trợ làm xuất lỗi có mã Unicode, thay vì mất chữ không báo. Chọn `missingGlyphPolicy: 'replace'` để thay chúng bằng `?`; hoặc cung cấp `pdf.font: {regular: fontTTF, bold: fontBoldTTF}` với chuỗi Base64/`Uint8Array`/`ArrayBuffer`. Font ngoài phải có quyền nhúng; CJK/RTL/emoji, shaping phức tạp và mọi định dạng văn hóa của Kendo chưa được bảo đảm. Có thể dùng `pdfValue`/`formatter` để kiểm soát nội dung.

## Kiểm tra

`node --test tests/export-data.test.mjs` kiểm tra XLSX (kiểu dữ liệu, mã dài, Unicode, metadata, chống formula injection, nhóm, kiểu ngày, giới hạn), PDF (Unicode, dòng và cột nhiều trang, xử lý ký tự thiếu) và CSV (UTF-8 BOM, dấu ngoặc kép, các dòng chứa công thức). Nếu có Python openpyxl và `pdftotext`, bài kiểm tra tự động mở/đọc nội dung qua công cụ độc lập. Hai công cụ này không phải runtime dependency. `node tests/export-browser.mjs` chạy tải tệp thật với Chromium đóng gói cho kiểm thử phát triển; không cần tài khoản hoặc dữ liệu thật.

Bộ Excel sử dụng `fflate` MIT để nén ZIP, tự ghi OOXML; không có chức năng giải nén workbook tải lên. PDF dùng jsPDF và AutoTable MIT, font OFL. Mọi thành phần chạy offline. Chưa xác minh trên mọi phiên bản Microsoft Excel/Acrobat hay trình duyệt điện thoại thực; cần thử trên phần mềm/thiết bị đích trước khi triển khai báo cáo quan trọng.
