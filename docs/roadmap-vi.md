# Roadmap hoàn thiện Grid cho môi trường admin

Mục tiêu: thay nhiều Grid Kendo for jQuery nhất có thể, giảm thay đổi API nhưng không hy sinh dữ liệu. Sáu bộ chọn form dùng Core chính thức; tập trung đầu tư Grid.

## 0.1 — Core CRUD và reporting (bản trước)

- Quản lý local/server DataSource, sort/filter/paging/grouping/aggregate, selection, column menu/resize/reorder/sticky/hidden, nested headers, master-detail.
- CRUD inline/popup/incell, batch, validation, Kendo widget editor, remote failure/autoSync guards.
- Distinct checkbox (local/endpoint riêng), state restore, keyboard, loaded-row virtual window.
- XLSX/PDF/CSV thật với Unicode tiếng Việt, các lựa chọn current page/all pages/selected và lỗi rõ nếu dữ liệu không đầy đủ.
- Classic script, npm ESM/CJS, TypeScript, demo offline và mock backend. Xem tài liệu kiểm thử.

## 0.2 — Server-row virtualization read-only

- Cửa sổ nhiều page, lấy dữ liệu theo offset/range từ server, placeholder và cache/concurrency có giới hạn; loại response thuộc query cũ.
- Hợp đồng response kiểm tra offset/take/total/ID và snapshot revision nếu cấu hình. Test dữ liệu giả lập 100.000 record, không tuyên bố benchmark triệu row.
- Bounded Grid height, row cố định, không kết hợp edit/group/detail/aggregate/all-pages export. Các chế độ Grid thường vẫn giữ cho CRUD.
- `scrollToIndex`, `virtualState`, pager và state restore. Xem [release notes](release-0.2.0.md).

## 0.3 — Ưu tiên báo cáo doanh nghiệp đã triển khai

- Server record grouping + aggregates; grouped virtual riêng qua groupedRead, theme Light/Dark/System, row/column resize như Excel và filter autocomplete. Xem [release notes 0.3](release-0.3.0.md).

## Ưu tiên sau 0.3

1. **Virtualization nâng cao và benchmark:** kiểm thử trên backend thật và mạng WAN, đo RAM/CPU/FPS qua thời gian dài; cân nhắc cơ chế segmented scrollbar cho hàng triệu dòng thay vì vượt giới hạn chiều cao browser. Snapshot server/export endpoint và ID ổn định cho các trường hợp dữ liệu thay đổi.
2. **Clipboard và editing nâng cao:** copy vùng ô dưới dạng TSV, paste với preview/validation/rollback, keyboard selection theo vùng, xử lý số/ngày/boolean và giới hạn batch. Bổ sung thêm event tương thích khi có ứng dụng thực cần.
3. **Export advanced:** workbook event cho phép chỉnh tiêu đề, style/merge/sheet và API riêng để chuẩn hóa, không giả mạo Kendo Workbook object. Remote snapshot/export endpoint nếu dữ liệu lớn/thay đổi.
4. **Column/group nâng cao:** column virtualization, right sticky tùy chọn, native groupPaging wire parity (khác groupedRead), row reorder, responsive detail/adaptive layout; kiểm thử các tổ hợp không tương thích trước khi bật mặc định.
5. **Migration QA:** lấy vài màn hình thực tế đã loại dữ liệu khách hàng/mã bí mật. Lập test với cấu hình Kendo đang dùng, tương thích đặc tả backend. Kiểm tra Chrome/Edge/Firefox/Safari, mobile vật lý, WCAG/keyboard/screen reader. Các bản preview hiện chủ yếu kiểm Chromium Linux, không chứng nhận WCAG hay production.

Mỗi bước cần chứng minh bằng test UI và kết quả dữ liệu, không chỉ thêm option. Không đổi truy vấn, số tiền hay CRUD semantics âm thầm.
