# Hướng dẫn chuyển từ Kendo UI for jQuery

## 1. Thứ tự an toàn

- Lập danh sách các widget đang dùng, phiên bản jQuery, phiên bản Kendo, cấu hình Grid và các extension nội bộ. Đừng thay JavaScript/CSS toàn hệ thống một lần.
- Bốn widget chọn ngày/chọn dữ liệu có trong Kendo UI Core miễn phí (Apache 2.0): DatePicker, DateTimePicker, DropDownList, MultiSelect. Ưu tiên giữ API của các widget này. Xác minh script culture, theme và những phụ thuộc khác (Validator, Window, NumericTextBox...).
- Chuyển từng Grid sang `.haoGrid()`. Mỗi Grid có thể dùng lại cấu hình DataSource trong phạm vi đã hỗ trợ. Dùng `.data("haoGrid")` để tránh va chạm tên khi migration.
- Giữ adapter hiện tại cho server, kiểm tra schema/transport/parameterMap, page, sort, filter, CRUD, lỗi mạng, quyền truy cập. Khi danh sách server lớn, không tự ý tải mọi bản ghi chỉ để render một trang.
- Kiểm tra tính năng nâng cao bằng ma trận hỗ trợ. Không suy luận rằng một configuration key được nhận nghĩa là đã có hành vi giống 100%.

## 2. Các tình huống kiểm tra bắt buộc

1. 0, 1, 50, 1.000 và 100.000 dòng; nguồn local và server theo từng page.
2. Text Unicode tiếng Việt, null, boolean, số âm, số thập phân, ngày/giờ theo timezone hệ thống, ngày nhuận và format dùng trong form.
3. Sort nhiều cột; tổ hợp lọc and/or; tổng số bản ghi; page reset khi filter đổi; filter và sort server phải thực hiện trước phân trang.
4. Các thao tác chọn dòng, lưu/bỏ thay đổi, thêm/xóa, lỗi backend 401/403/409/500; không mất dữ liệu nháp hoặc tạo bản ghi trùng.
5. Cột kéo thả, ẩn/hiện, khóa, kích thước tối thiểu; kiểm tra mobile và phóng to 200%.
6. Xuất XLSX/PDF đối với trang hiện tại hoặc toàn bộ kết quả theo tùy chọn thực sự hỗ trợ; dữ liệu tiền/ngày phải có kiểu đúng, không tự biến text người dùng thành công thức Excel.
7. Không dùng `eval` với template từ người dùng. Các template HTML do nhà phát triển cung cấp phải được tin cậy hoặc escape/sanitize phù hợp; kiểm tra chính sách CSP ứng dụng.
8. Quét license, dependency audit, đo hiệu năng và thử bằng bàn phím trước khi rollout.

## 3. Nguồn chính thức

- [Kendo UI Core, source và bảng tính năng](https://github.com/telerik/kendo-ui-core)
- [Kendo UI Core FAQ](https://www.telerik.com/kendo-ui/core-faq)
- [Kendo UI for jQuery API](https://www.telerik.com/kendo-jquery-ui/documentation/api/javascript/ui)

Xóm UI là triển khai Grid nguyên bản và đóng gói Core miễn phí. Không sao chép code Grid thương mại hay bỏ qua bất cứ cơ chế cấp phép nào. Ma trận tương thích là tài liệu sống theo kết quả test thực tế.
