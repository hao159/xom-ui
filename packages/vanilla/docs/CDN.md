# Dùng Xóm UI Vanilla trực tiếp từ CDN (public Alpha.2)

Dành cho PHP, Laravel Blade, ASP.NET MVC, HTML thuần và các trang không có frontend build.

**Bản công khai 0.3.0-alpha.2 độc lập.** Bản source 0.3.0-alpha.113 mới đang kiểm thử; URL pin dưới đây vẫn là alpha.2, không tự cập nhật. Không cài jQuery, Kendo, React, npm hay bất kỳ dependency runtime nào cho core. Chỉ cần trình duyệt hiện đại hỗ trợ ES2022. Reports Excel/PDF là phần mở rộng tùy chọn (có dependency MIT được đóng gói sẵn), không tải cùng core.

## 1. Classic script — dễ nhất

CDN core preview alpha.2 đã công khai trên jsDelivr, pin bằng commit bất biến, không ghi đè bản jQuery. [Xem manifest CDN](https://cdn.jsdelivr.net/gh/hao159/xom-ui@c4eb42c9f884276e4f5bd2c1402f11c60b797bda/manifest.json). Trang [bản chạy và đoạn code CDN kèm SRI](../cdn/vanilla/0.3.0-alpha.113/index.html) là bản Pages/PR preview. Dùng ngay các URL jsDelivr trong đoạn code dưới đây.

```html
<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/hao159/xom-ui@c4eb42c9f884276e4f5bd2c1402f11c60b797bda/xom-ui.css" integrity="sha384-g6eranMqB3MiVsTE6VOv0nZRO59LxwIy9y3x3f30SNzneGGb+oFAtYnLoTNF5xOC" crossorigin="anonymous">
</head>
<body>
  <div id="orders"></div>
  <div id="date"></div>
  <script src="https://cdn.jsdelivr.net/gh/hao159/xom-ui@c4eb42c9f884276e4f5bd2c1402f11c60b797bda/xom-ui.iife.js" integrity="sha384-Yr+4EuM8KoDHfDKdNWpWDmXAfGc3b0hmubMeeeqKou8J3NSitrND9B2doIDhd3D3" crossorigin="anonymous"></script>
  <script>
    const { createGrid, createDatePicker } = XomUIVanilla;
    const grid = createGrid('#orders', {
      dataSource: [{ id: 1, name: 'Sông Mây', amount: 150000 }],
      columns: ['id', 'name', { field: 'amount', type: 'number' }],
      filterMode: 'menu'
    });
    const date = createDatePicker('#date', { format: 'dd/MM/yyyy' });
    // Khi xóa khỏi trang: grid.destroy(); date.destroy();
  </script>
</body>
</html>
```

Thứ tự: CSS, phần tử HTML, script core, rồi code khởi tạo. Nếu dùng `defer`, đặt code khởi tạo trong script khác có `defer` sau core hoặc sự kiện DOMContentLoaded; không dùng async nếu code phụ thuộc thứ tự tải. Global là `XomUIVanilla`, không ghi đè `XomUI`, `$`, `jQuery` hay `kendo` của hệ cũ.

## 2. Import ES Module — không bundler

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/hao159/xom-ui@c4eb42c9f884276e4f5bd2c1402f11c60b797bda/xom-ui.css" integrity="sha384-g6eranMqB3MiVsTE6VOv0nZRO59LxwIy9y3x3f30SNzneGGb+oFAtYnLoTNF5xOC" crossorigin="anonymous">
<div id="orders"></div>
<script type="module">
  import { createGrid } from 'https://cdn.jsdelivr.net/gh/hao159/xom-ui@c4eb42c9f884276e4f5bd2c1402f11c60b797bda/xom-ui.esm.js';
  createGrid('#orders', {
    dataSource: [{ id: 1, name: 'Sông Mây' }],
    columns: ['id', 'name']
  });
</script>
```

ESM được bundle vào một file không có import phụ. `@hao159/xom-ui-vanilla/browser.js` trỏ tới cùng bản build. Chọn classic hoặc ESM trong cùng ứng dụng, tránh tải cả hai nếu dùng chung DataSource và lớp widget.

## 3. Reports, bảo mật và pin phiên bản

- CDN preview công khai hiện chỉ chứa core; Reports có trong tarball hoặc thư mục Pages sau khi triển khai. Nếu cần xuất Excel/PDF, tải riêng `xom-ui.reports.iife.js` sau core rồi gọi `XomUIVanillaReports.attachGridReports(grid)`. Với ESM import `attachGridReports` từ `reports.js`. Xem [API Reports](REPORTS.md), giấy phép trong `REPORT_LICENSES.txt`.
- Trang CDN sinh trực tiếp thuộc tính `integrity="sha384-..."` và `crossorigin="anonymous"` cho CSS/script classic từ đúng file đã build. Manifest JSON cung cấp hash, kích thước và gzip size. Nếu tự host hãy giữ nguyên bytes hoặc tính lại SRI. ESM import bằng URL không tự áp dụng SRI của classic; cần dùng CSP và pin nguồn, hoặc self-host.
- Với CSP nghiêm ngặt, chuyển mã khởi tạo sang JS của dự án; cho phép origin CDN trong `script-src` và `style-src`. Không mở `unsafe-inline` cho script chỉ để chạy ví dụ.
- CDN jsDelivr ở trên pin commit, không dùng latest. Tải file từ manifest để tự host lâu dài. GitHub Pages phục vụ bản preview hiện tại, không cam kết lưu các phiên bản alpha cũ mãi. Sau khi gói được publish npm, jsDelivr/unpkg có thể dùng URL pin chính xác version của package, thay vì `latest`; hiện chưa publish nên không dùng link đó.
- Không dùng core CDN như cơ chế xác thực hoặc phân quyền server. Server vẫn phải xác minh quyền, lọc input và giới hạn truy vấn; xem [hợp đồng remote](REMOTE.md).

Cần dùng grid/server paging/filter/group? Xem [API native](API.md). 
