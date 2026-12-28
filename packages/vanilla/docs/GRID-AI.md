# Grid AI query helpers (Alpha.50)

Dùng provider của ứng dụng, không gửi dữ liệu hoặc gọi mô hình tự động. Không lưu API key trong trình duyệt. Xóm UI không cung cấp dịch vụ AI.

```js
const request = grid.getAIRequest('Xem đơn hàng có số tiền từ 100000');
// Chỉ khi user chọn gửi, chuyển request metadata sang backend của ứng dụng.
// Ví dụ response native do backend trả về:
const preview = grid.handleAIResponse({
  message: 'Đề xuất lọc đơn hàng',
  commands: [
    {kind:'filter', filter:{field:'amount',operator:'gte',value:100000}},
    {kind:'sort', sort:[{field:'amount',dir:'desc'}]}
  ]
});
// Hiện preview.query cho user kiểm tra, dùng textContent cho message.
// Sau khi người dùng bấm xác nhận:
const applied = await preview.apply();
```

- Request: vai trò user, nội dung prompt 1–2000 ký tự, cột hiện/được phép, tiêu đề, kiểu và khả năng filter/sort/group. Không có bản ghi, giá trị lọc hiện hữu, thông tin xác thực hay URL.
- Response: tối đa năm commands không trùng loại, chỉ filter/sort/group/aggregate/page. Filter thêm điều kiện AND với bộ lọc hiện có, không tự xóa điều kiện cũ. Kiểu dữ liệu đúng cột; ngày dùng `{date:'2026-12-28T00:00:00.000Z'}`. Không nhận raw HTML, SQL, function, URL, thao tác CRUD hoặc field ẩn. Message chỉ là text, không phải lệnh.
- `handleAIResponse` không làm thay đổi Grid: kiểm tra toàn bộ trước khi trả preview. Query trong preview là bản sao; sửa bản sao không sửa lệnh đã kiểm tra. `apply()` một lần, kiểm tra lại nguồn, query, field, trạng thái edit/offline và callback veto. Một query đã xác nhận mới đi qua luồng DataSource bình thường. Không dùng để vượt kiểm soát truy cập của backend. Nếu server đọc lỗi, phải xử lý lỗi như mọi truy vấn khác; không cam kết transaction rollback query.
- Chỉ Grid nonvirtual với snapshot đã settled, không draft/edit/mutation hoặc offline. Không tự gọi provider. Chưa có panel aiAssistant hay SmartBox, semantic search, proprietary command protocol, column changes, export/highlight/selection. Hai API cấp đầu là partial.
- Tham chiếu API công khai: [getAIRequest](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/getairequest), [handleAIResponse](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/handleairesponse). Mã độc lập.

