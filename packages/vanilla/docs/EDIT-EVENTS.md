# Grid · Vòng đời chỉnh sửa và bảo vệ thao tác

Alpha.18 bổ sung event native cho popup, inline, incell, xóa và batch save. Tham khảo tài liệu công khai [beforeEdit](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/beforeedit), [edit](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/edit), [save](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/save), [cancel](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/cancel), [cellClose](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/cellclose), [remove](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/remove) và [saveChanges](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/events/savechanges), nhưng không sao chép mã hay mô hình jQuery.

```js
const grid = createGrid('#orders', {
  dataSource: orders, columns: ['id','customer','amount'],
  editable: {mode:'incell', validate: row =>
    row.amount < 0 ? {amount:'Số tiền phải không âm'} : null},
  onBeforeEdit(e) { if (e.row.id === 1) e.preventDefault(); },
  onEdit(e) { console.log(e.fields, e.container); },
  onSave(e) { if (e.row.amount > 1000000) return false; },
  onCancel(e) { /* return false để giữ editor */ },
  onCellClose(e) { console.log(e.type, e.phase); },
  onRemove(e) { if (e.id === 1) return false; },
  onSaveChanges(e) { console.log(e.dirtyIds, e.retry); }
});
```

- `onBeforeEdit`: trước tạo editor; row là bản sao draft khởi đầu (create factory nếu thêm), fields, mode, isNew, previous. Veto ngăn editor; addRow/editRow/editCell trả false.
- `onEdit`: editor đã mount; container DOM thật, row/previous/fields bản sao. Có thể cấu hình UI qua host, không cập nhật DataSource chỉ bằng sửa event.row.
- `onSave`: sau kiểm tra input/form và hàm validate của ứng dụng, trước mutation; row là giá trị đề xuất, chưa đảm bảo schema/backend chấp nhận. Veto giữ nguyên editor cả incell, không gửi request. Nếu schema không hợp lệ, phiên edit tiếp tục cùng thông báo lỗi. Không giả vờ lưu xong.
- `saveRow()`: chạy đúng luồng như nút Lưu; Promise<boolean>, false nếu veto, validate, lỗi/abort hoặc không có active editor; true nếu đã stage batch hoặc mutation được xác nhận. Staged không phải đồng nghĩa ghi DB. Lỗi đọc lại sau mutation không tự gửi mutation lần hai.
- `onCancel`: chỉ khi hủy editor rõ ràng (nút, Escape, API/close popup), veto để giữ draft. Payload row khởi đầu, không đọc giá trị input sai format. Destroy hoặc source đổi query tự hủy editor không phát cancel giả.
- `onCellClose`: chỉ incell và đúng lifecycle: `type:'save'` với `phase:'staged'|'committed'` sau thao tác thành công; `type:'cancel',phase:'discarded'` sau chấp thuận hủy, trước dọn DOM. Không phát khi mất receipt hoặc validate/veto lỗi; không có veto ở cellClose sau khi đã commit.
- `onRemove`: sau xác nhận nút Xóa, trước mutation. Hủy hộp xác nhận không gọi event; veto giữ hộp thoại, không xóa.
- `onSaveChanges`: trước batch sync, nhận clone dirtyIds và retry flag. Veto giữ nguyên pending/uncertain, không gửi request hoặc discard. Khi response thất lạc, exact requestId/payload vẫn dùng cho lần retry.

Event veto đồng bộ (return false hoặc preventDefault); không thực thi promise/async rule như veto. Không cho reenter editor/query cùng callback; exception trong veto chặn thao tác, exception observer báo lỗi không đảo ngược mutation. Cần server-side authorization/validation/optimistic concurrency riêng. Không phát dataBinding/dataBound/changing/navigate giả; chúng chưa tương đương đầy đủ.

Kiểm thử `npm run test:edit-events`: Chromium popup/inline/incell desktop & mobile, local batch và HTTP fixture thật, veto không mutation, validation, after-save cellClose, explicit cancel, remove và uncertain retry đúng payload. Demo `demo/edit-events.html` chỉ dùng network fixture khi chạy demo server.
