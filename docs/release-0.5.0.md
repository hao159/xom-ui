# Xóm UI 0.5.0 — thống nhất tên thư viện

**Breaking rename:** trước đây package mang tên dự án Xóm UI nhưng nhiều tên API, class và file còn dùng tên cũ. Bản 0.5.0 đổi đồng bộ về Xóm UI, không giữ alias theo thương hiệu cũ. Nên nâng cấp một lần cả JS và CSS; không trộn file khác phiên bản.

| Tên cũ (v0.4.x) | Tên mới (v0.5.0) |
| --- | --- |
| `window.HaoUI` / `HaoUI` | `window.XomUI` / `XomUI` |
| `$(element).haoGrid(...)` | `$(element).xomGrid(...)` |
| `$(element).data('haoGrid')` | `$(element).data('xomGrid')` |
| `$(element).haoEmptyState(...)` | `$(element).xomEmptyState(...)` |
| `HaoIconName`, `HaoIconOptions` | `XomIconName`, `XomIconOptions` |
| `hao-ui.min.js`, `hao-ui.css` | `xom-ui.min.js`, `xom-ui.css` |
| `hao-ui.cjs`, `hao-ui.esm.js`, `hao-ui.jquery.js` | `xom-ui.cjs`, `xom-ui.esm.js`, `xom-ui.jquery.js` |
| `hao-grid.css` | `xom-grid.css` |
| CSS `.hao-grid*`, `.hao-icon*`, `.hao-empty-*` | CSS `.xom-grid*`, `.xom-icon*`, `.xom-empty-*` |
| CSS variable `--hao-...`, HTML `data-hao-...` | CSS variable `--xom-...`, HTML `data-xom-...` |
| Theme preset `hao` (Hảo Classic) | `xom` (Xóm Classic) |

Các đường dẫn import npm công khai không thay đổi: `@hao159/xom-ui`, `@hao159/xom-ui/jquery`, `@hao159/xom-ui/style.css`, `@hao159/xom-ui/grid.css` và `@hao159/xom-ui/classic.js`. Owner GitHub/npm vẫn là **hao159**. Các phương thức widget Kendo UI Core chính thức, như `kendoDatePicker`, `kendoDropDownList`, tiếp tục theo upstream; alias `kendoGrid` tương thích vẫn chỉ được cài khi chưa có plugin cùng tên.

## Ví dụ browser

```html
<link rel="stylesheet" href="/assets/xom-ui/xom-ui.css">
<script src="/assets/xom-ui/jquery.min.js"></script>
<script src="/assets/xom-ui/xom-ui.min.js"></script>
<div id="orders"></div>
<script>
  XomUI.setTheme({preset:'xom', mode:'light'});
  $('#orders').xomGrid({
    dataSource: [{id:1, name:'Đơn mẫu'}],
    columns: [{field:'id'}, {field:'name'}]
  });
  const grid = $('#orders').data('xomGrid');
</script>
```

Các contract DataSource, cơ chế group/aggregate/virtual, SVG, empty state, cách tích hợp Core và tính năng sửa lỗi đã triển khai trong bản 0.4.1 không bị thay đổi bởi việc đổi tên. Font nhúng vẫn mang tên gốc trong metadata của bản font subset, cùng giấy phép và thông báo sở hữu nguyên văn. Không phát hành npm registry; cài từ repo hoặc tarball.

Các trang release cũ được giữ để tham khảo tính năng; ví dụ hiện hiển thị tên API hiện hành. Nếu dùng tarball lịch sử, xem tài liệu của chính phiên bản đó.

## Live search trên hàng lọc

Các ô nhập text/số trực tiếp trên hàng filter tự lọc khi gõ, mặc định debounce 300 ms. Cấu hình `filterable.rowDebounce` hoặc `columns.filterable.cell.debounce` (0–5000 ms, `false` để tắt live search). Enter áp dụng ngay, xóa bộ lọc hủy bản nháp, tránh gửi lại cùng query khi blur, và chỉ lọc sau khi nhập IME hoàn tất. Dữ liệu server/virtual tiếp tục sử dụng query phân trang/offset hữu hạn; kết quả phản hồi cũ không ghi đè bộ lọc mới. Các widget date/boolean/custom/AutoComplete vẫn giữ hành vi lựa chọn phù hợp.

Xem [hướng dẫn filter và autocomplete](autocomplete.md).
