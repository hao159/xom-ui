# Xóm UI 0.4.0 — giao diện hiện đại, SVG và trạng thái dữ liệu

Bản preview nâng cấp tự chọn trên nền v0.3. Không thay đổi hợp đồng kinh tế/reporting đã nghiệm thu; giữ API jQuery và npm. Không dùng source Grid thương mại.

- **8 preset nguyên bản:** Hảo Classic, shadcn, HeroUI, Material, Ant Design, Fluent, Bootstrap, daisyUI-inspired. Có khác biệt về hình khối, độ dày viền, mật độ, focus, đường kẻ và nền, light/dark/system và token tùy chỉnh. Không nhập runtime React, Tailwind hoặc sao chép tài sản thương mại. [Tài liệu preset](theme-presets.md).
- **52 SVG icon nguyên bản:** Grid thao tác, public icon factory, hỗ trợ currentColor, RTL, accessible labels và Core mask có phạm vi. Với Core registry đã có sẵn, cần chủ động chọn thay icon; có native fallback trong forced colors/CSP. [Tài liệu icon](icons.md).
- **Empty state minh họa SVG:** trạng thái không có dữ liệu/không khớp, chờ/tải, lỗi/quyền truy cập, partial/idle được phân biệt, text an toàn, nút thao tác tùy chọn. Hỗ trợ Grid thường, remote phẳng/nhóm và helper/template công khai cho các bộ chọn Core. [Tài liệu empty state](empty-state.md).

Các design system là **tham khảo phong cách**, không phải bản sao chính thức hoặc đủ mọi component của framework gốc. Hợp đồng groupedRead vẫn riêng, chỉ đọc. Chưa có native commercial groupPaging/full API, column virtualization và clipboard/paste nâng cao. Xem [kiểm thử](test-results.md).
