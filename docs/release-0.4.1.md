# Xóm UI 0.4.1 — menu cột gọn hơn, filter đồng bộ

- Menu cột chia nhóm Sắp xếp, Nhóm, Cột, Lọc (chỉ hiện nhóm có tính năng được bật). Desktop dùng submenu bên cạnh, tự đổi bên nếu chật. Điện thoại hoặc viewport hẹp dùng drill-down với nút quay lại. Grid chỉ có bộ lọc vẫn mở trực tiếp bộ lọc.
- Khi cuộn trang, vùng cuộn chứa Grid hoặc cuộn ngang/dọc trong Grid, menu đóng theo anchor để không bị treo ở vị trí cũ. Cuộn danh sách trong submenu hay danh sách giá trị không đóng menu. Escape quay lại từ submenu, Escape lần nữa đóng; click ngoài đóng. Dùng Enter hoặc phím mũi tên để mở/điều hướng nhóm lệnh.
- Filter ngày mặc định dùng DatePicker/DateTimePicker của Core (tùy định dạng cột); văn hóa vi-VN hiển thị dd/MM/yyyy khi không có format khác. Filter Boolean, operator và AND/OR dùng DropDownList nếu widget được nạp. Các lựa chọn Boolean hiển thị Có/Không/Tất cả, nhưng descriptor khi lọc vẫn là true/false kiểu boolean. Các callback `ui` và `cell.template` tùy chỉnh tiếp tục chiếm ưu tiên. Nếu chỉ cài Grid mà thiếu widget Core tương ứng, điều khiển native vẫn hoạt động.
- Focus composite input gọn một vòng ở wrapper, không thêm khung dày vào input trong MultiSelect; lựa chọn đang focus có viền trong mảnh, keyboard và forced-colors được giữ.
- Có thể tùy chỉnh nhãn nhóm qua `messages.sort`, `messages.groupMenu`, `messages.columns`, `messages.Filter`, `messages.back`, `messages.columnMenu`; nhãn true/false qua `messages.True`, `messages.False`. Operator tùy chỉnh tiếp tục dùng cấu hình `filterable.operators`.

Kiểm thử qua Chromium, viewport máy tính/điện thoại giả lập. Không thay đổi contract DataSource, API Grid hoặc tên các widget.

Dùng `columns.filterable.dateFormat` hoặc `columns.filterable.cell.dateFormat` để chỉ định định dạng bộ lọc ngày khác với định dạng hiển thị của cột.

- DatePicker/DateTimePicker mặc định hỗ trợ nhập tay nghiêm ngặt theo format/culture đã chọn: chặn ký tự không phù hợp, kiểm tra ngày nhuận, giờ/phút và giới hạn; giá trị không hợp lệ không ghi đè dữ liệu hợp lệ. Hỗ trợ dán đúng format và chọn lịch. `strictInput: false` cho phép tắt trên từng widget; `dateInput: true` giữ trình nhập theo đoạn của Core.
- Grid thêm/sửa record dạng inline, in-cell, popup dùng các widget Core phù hợp: DatePicker/DateTimePicker, NumericTextBox, DropDownList cho `columns.values`; trường text/checkbox có style Grid. Giữ editor tùy biến, fallback native khi thiếu Core, xác thực kiểu, và cleanup popup/list.
- Cân đối padding theo chiều ngang/dọc trong tất cả 8 preset sáng/tối, giữ ba mức density và vùng tương tác cảm ứng. Hàng virtual giữ chiều cao tính toán cố định.

## Giấy phép

Xóm UI dùng Apache-2.0: được sử dụng, sửa đổi và phân phối trong cả sản phẩm thương mại và phi thương mại, kể cả ứng dụng đóng mã nguồn, theo điều kiện của license. Giữ các thông báo bản quyền, LICENSE, NOTICE và giấy phép dependency áp dụng khi phân phối. Không có mã Grid thương mại của Telerik, không được mạo nhận thương hiệu hoặc quyền sở hữu thành phần của họ.
