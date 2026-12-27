# Xóm UI 0.3.0 — Báo cáo doanh nghiệp, theme và trải nghiệm Excel

Bản preview tiếp theo của 0.2.0. Giữ nguyên jQuery/npm, DataSource Core Apache-2.0, CRUD Grid thường và xuất Excel/PDF/CSV thực. Không sử dụng source Grid thương mại hoặc cơ chế kích hoạt license.

## Tính năng nghiệp vụ được ưu tiên

| Tính năng | Bản 0.3.0 | Giới hạn |
|---|---|---|
| Server paging + sort + filter | Core DataSource, Grid thường và remote range | Backend cần kiểm tra quyền và descriptor. |
| Server grouping + aggregate | Grid thường, nhóm nhiều cấp; tổng toàn query và từng nhóm được xác minh từ server, không tính nhầm trên page | Native commercial groupPaging không được giả lập. |
| Virtual scrolling + grouping | Window logical-slot đọc theo range, mở/đóng nhóm, lồng nhóm, tổng record riêng, global footer, cache giới hạn | Chỉ đọc, phải dùng hợp đồng groupedRead, không đổi sang edit tại chỗ. |
| Co giãn bảng | Kéo cột/hàng, auto-fit bằng double click/keyboard, state theo ID | Hàng thay đổi chiều cao chỉ cho Grid thường; virtual cố định chiều cao. Auto-fit lấy mẫu trong vùng đã render, không fetch hết backend. |
| AutoComplete/filter/dropdown | AutoComplete và ComboBox từ Core; ô lọc chuỗi có local distinct hoặc endpoint gợi ý riêng | Remote không tự lấy mọi dòng để tìm; cần datasource riêng serverFiltering:true. |
| Theme | Light/Dark/System, token màu/font/radius/density, Grid + popup Core | Ứng dụng tự lưu lựa chọn và kiểm tra custom CSS. |

## Tài liệu và migration

- [Server record grouping](server-record-grouping.md), [Grouped remote virtual](grouped-server-virtual.md)
- [Grid resize](grid-resizing.md), [Autocomplete](autocomplete.md), [Theme](theme.md)
- [Compatibility matrix](compatibility-matrix.md), [Kiểm thử](test-results.md)

Cả hai kiểu remote virtual đều cần dữ liệu server nhất quán, ID ổn định, trả đúng phạm vi; không coi snapshot token là bằng chứng nếu backend không thực sự giữ revision. Grouped virtual phân trang theo logical slots, khác paging theo record thông thường. Tổng và vị trí không lấy từ số hàng đang render. Native groupPaging, column virtualization, clipboard paste nâng cao và API workbook đặc thù chưa đầy đủ. Không tuyên bố 100% tương thích API thương mại.
