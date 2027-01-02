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
- Chỉ Grid nonvirtual với snapshot đã settled, không draft/edit/mutation hoặc offline. Không tự gọi provider. Ở Alpha.50 chưa có panel aiAssistant hay SmartBox; xem Alpha.51 bên dưới. Chưa có semantic search, proprietary command protocol, column changes, export/highlight/selection. Hai API cấp đầu là partial.
- Tham chiếu API công khai: [getAIRequest](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/getairequest), [handleAIResponse](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/methods/handleairesponse). Mã độc lập.


## Alpha.51: trợ lý và SmartBox

[Demo SmartBox](../native-preview/grid-smart.html) sử dụng provider minh họa xác định, không gọi mô hình. Local có HTTP fixture dữ liệu; Pages preview vẫn chạy trong tab.

```js
const grid = createGrid('#orders', {
  dataSource: source, columns: ['id','customer',{field:'amount',type:'number'}],
  search: {fields:['customer']},
  ai: {
    provider: async (request, signal) => {
      // Gọi backend của ứng dụng ở đây nếu đã cấu hình và user chọn Gửi.
      // Ví dụ cấu trúc native sử dụng:
      return {commands:[{kind:'sort',sort:[{field:'amount',dir:'desc'}]}]};
    },
    title: 'Trợ lý truy vấn',
    promptSuggestions: ['Đơn có số tiền cao nhất']
  },
  smartBox: {activeMode:'Search',searchSettings:{enabled:true}}
});
```

- `ai`: toolbar Trợ lý AI, provider bắt buộc (hoặc false). Giới hạn tùy chọn title/placeholder/promptSuggestions; tối đa 8 đề xuất, click chỉ điền văn bản.
- `smartBox`: Search thường dùng Grid search và trường search đã cấu hình; chế độ AIAssistant dùng provider riêng `aiAssistantSettings` hoặc kế thừa `ai`. Chọn activeMode hợp lệ; searchSettings.enabled mặc định true. Khi SmartBox có Search, input toolbar tìm kiếm riêng được thay thế, tránh trùng. Không hỗ trợ SemanticSearch, lịch sử, proprietary service hoặc các nested Kendo settings khác; hai API vẫn partial.
- Chỉ gửi khi nhấn Gửi yêu cầu. Đổi input/chế độ, đóng hoặc thay source sẽ hủy provider; response cũ bị bỏ qua kể cả provider không tuân thủ AbortSignal. Snapshot/source/query/column thay đổi trong lúc chờ làm preview mất hiệu lực; stale không gây read. Provider lỗi hoặc response không hợp lệ có trạng thái thử lại. Không hiển thị lỗi thô từ provider; chỉ message literal và preview JSON.
- Preview và nút xác nhận tách biệt, thao tác query qua DataSource hiện hữu và callback veto. Dialog native top-layer desktop/mobile, keyboard Escape, visual viewport và focus restore. Không xử lý CRUD, auto-export, agent tools hay tự gọi endpoint. AI chỉ nonvirtual, SmartBox Search-only có thể dùng với Grid khác nếu search hiện có hỗ trợ. Backend phải thực thi quyền truy cập, không tin bộ lọc FE làm bảo mật.
- Tham chiếu [ai](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/ai) và [smartBox](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/smartbox). Mã độc lập.
