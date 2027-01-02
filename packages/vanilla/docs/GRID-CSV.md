# Grid — cấu hình CSV native và xuất remote có giới hạn

```ts
import { createGrid } from '@hao159/xom-ui-vanilla';
const grid = createGrid('#orders', {
  dataSource: orders,
  columns: ['id', 'customer', 'amount'],
  toolbar: ['csv'],
  csv: {
    fileName: 'bao-cao.csv',
    allPages: false,
    delimiter: ';',
    lineSeparator: '\n',
    includeUTF8BOM: true,
    preventFormulaInjection: true,
    maxRows: 10000,
    maxColumns: 40,
    maxCellLength: 32767
  },
  onCsvExport(event) {
    console.log(event.limits);
    // event.preventDefault() hủy tải xuống.
  }
});
await grid.saveAsCSV();
```

## Các tùy chọn

| `csv` | Tác dụng | Mặc định khi có `csv:{}` |
|---|---|---|
| `fileName` | Basename tải file, tự thêm .csv nếu thiếu; không path/control. | Export.csv |
| `allPages` | false: trang/window hiện tại; true: toàn bộ tập query local, hoặc remote được bật giới hạn rõ. | false |
| `delimiter` | Một ký tự (ví dụ ',', ';', tab, '|'); không quote, newline/control. Mọi ô vẫn được quote. | , |
| `lineSeparator` | CRLF, LF hoặc CR. | CRLF |
| `includeUTF8BOM` | Có/không UTF-8 BOM. | false |
| `preventFormulaInjection` | Escape dữ liệu text và header dạng công thức, kể cả whitespace/control và các dấu fullwidth đầu ô; giữ số âm dạng số. | true |
| `maxRows` | Số dòng dữ liệu tối đa (không gồm header). | 1.000.000 |
| `maxColumns` | Cột hiện hữu tối đa. | 1.000 |
| `maxCellLength` | Số đơn vị UTF-16 tối đa, tính cả dấu quote bảo vệ công thức nếu có, không tách surrogate pair. | 32.767 |
| `limitMode` | 'reject' báo lỗi trước khi tải nếu vượt giới hạn; 'truncate' là opt-in cắt có chủ đích. | reject |
| `remoteAllLimit` | Giới hạn rõ số bản ghi cho toàn bộ remote (1–10.000). Không cấu hình thì không tải toàn bộ remote. | không bật |

Không có `csv` thì các mặc định cũ giữ nguyên: toolbar và `saveAsCSV()` local xuất all, remote xuất page/window, tên xom-ui.csv, có BOM, CRLF; `exportCsv()` raw mặc định page. Không ngầm cắt số dòng/cột/ô legacy. Mọi phương thức có giới hạn an toàn 32 MiB output, nếu vượt thì báo lỗi và đề nghị xuất range nhỏ hơn hoặc dùng endpoint server.

Cấu hình được snapshot, không thay đổi khi caller sửa object sau khi tạo Grid. `saveAsCSV(options)` và `exportCsv(options)` nhận overrides từng lần; `scope:'page'|'all'|'selection'` ưu tiên `allPages`. `download:false` trả CSV string mà không tải file. `exportSelectedToCSV(options)` giữ đúng phạm vi chọn và thứ tự cột, dùng format mặc định hoặc override. Alias cũ `sanitizeFormulas:false` chỉ bỏ escape data cell, vẫn bảo vệ header; `preventFormulaInjection:false` là opt-in tắt bảo vệ cả hai. Hai giá trị trái nhau trong một lần gọi sẽ báo lỗi.

Nếu bật `limitMode:'truncate'`, encoder giữ những dòng/cột đầu theo thứ tự export hiện tại và cắt ô quá dài. Mẫu `onCsvExport(event)` cung cấp `event.limits` (total/exported rows/columns, omitted rows/columns, truncated cells), status Grid hiển thị thông báo khi xuất bị cắt. Không tự cắt một file all-pages vì vượt giới hạn remote. Lưu ý thông tin report mô tả string trước khi callback thay đổi nội dung.

## Remote: xuất chính xác tập đã lọc, không tự tải 100.000 bản ghi

```ts
const grid = createGrid('#orders', {
  dataSource: ds, // native DataSource server paging
  columns: ['id', 'customer', 'amount'],
  toolbar: ['csv'],
  csv: { allPages: true, remoteAllLimit: 500, fileName: 'filtered.csv' }
});
await grid.saveAsCSV();
```

- Bắt đầu từ DataSource nonvirtual record-paged đã settled và online, không có bản nháp/CRUD chưa xử lý. Dùng query hiện tại (filter/sort/group/aggregate) như một independent read `offset:0, take:verifiedTotal`, không thay page, filter, selection hoặc dữ liệu Grid. Server phải thực thi đúng query và quyền đọc; tổng/đủ records được kiểm tra, ID ổn định duy nhất, revision phải trùng nếu snapshot đã có revision. Nếu total=0 chỉ xuất header; nếu bounded complete cache đã xác minh thì có thể dùng cache mà không thêm request.
- Tổng lớn hơn cap: **không request** và không xuất ngầm phần đầu. Nếu đọc bị ngắn, count/revision đổi, ID trùng, lỗi HTTP, query/source đổi, column order/visibility đổi hoặc thao tác export đồng thời: từ chối (không download hay gọi callback nội dung stale). Khi đổi binding/query hoặc destroy, hủy independent request, kể cả provider cũ không phản hồi AbortSignal thì kết quả đến muộn không được dùng.
- CSV phẳng: chỉ record và các cột xuất hiện, không group header/footer, tổng hợp Grid không chèn làm dòng dữ liệu. Grouping server thông thường vẫn giữ thứ tự records server. Remote virtual/current window và logical group paging không mở rộng phạm vi all; ở những chế độ đó hãy xuất page/window đã xác minh hoặc làm endpoint server phân quyền. Xuất Excel/PDF vẫn giữ hợp đồng riêng của Reports, không mở quyền full remote.
- Không thực hiện `csv.proxyURL`, `forceProxy`, gửi file lên dịch vụ ngoài, hoặc tái tạo API jQuery. Tất cả CSV được tạo phía browser và tải Blob native. Nếu cần xuất hàng triệu bản ghi, dùng endpoint export được xác thực/phân quyền, stream kết quả ở server.

## Encoder dùng chung không cần Grid

```ts
import { toCsvWithReport, toCsv } from '@hao159/xom-ui-vanilla';
const result = toCsvWithReport(orders, ['id', 'customer'], {
  delimiter: '|', includeUTF8BOM: false,
  maxRows: 20, limitMode: 'truncate'
});
console.log(result.csv, result.limits);
// toCsv(...) vẫn trả string theo API trước đây.
```

Xem `demo/grid-csv.html` (local, HTTP tập 30/100.000 và preview; Pages sử dụng fixture trong tab) với test tải file bytes thật. Tham khảo [CSV configuration](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/csv) và [CSV export guide](https://www.telerik.com/kendo-jquery-ui/documentation/controls/grid/export/csv-export) để di chuyển API. Native implementation độc lập không dùng mã thương mại. Mục tổng `csv` vẫn partial vì cap remote, giới hạn từ chối mặc định, không proxy và giữ legacy behavior. Chromium desktop/mobile giả lập không thay cho mọi thiết bị thực.
