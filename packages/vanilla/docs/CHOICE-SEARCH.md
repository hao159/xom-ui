# Choice — tìm kiếm, highlight, gợi ý và phím tắt

Áp dụng DropDownList, MultiSelect, AutoComplete và ComboBox. Demo: `demo/choice-search.html`.

```js
const city = createComboBox('#city', {
  items: [{value:1,label:'Hà Nội'},{value:2,label:'Hải Phòng'}],
  filter:'startswith', minLength:2, enforceMinLength:false,
  debounceMs:250, highlightFirst:true, suggest:true,
  onKeyDown:e=>{ if(e.key==='ArrowDown'&&e.ctrlKey)return false; },
  onChange:text=>console.log(text),
});
```

- `enforceMinLength:true` chặn mọi từ khóa ngắn hơn `minLength`, kể cả rỗng. Bỏ qua option giữ hành vi strict của Xóm UI cũ. Đặt `false` cho phép mở/xóa về rỗng để xem danh sách, nhưng vẫn chặn từ khóa ngắn không rỗng. Paged/range chỉ đọc page/window theo hợp đồng đã cấu hình, không tự tải tất cả. Từ khóa thiếu hiển thị thông báo, có thể thay qua `messages.minLength`.
- `filterTitle` là title của ô nhập tìm kiếm và tên accessible nếu chưa khai báo `label`. Xóm UI dùng chính ô tìm/chọn; không có filterInput jQuery riêng.
- `highlightFirst:true` đánh dấu dòng đầu tiên không disabled đã tải, cập nhật aria-activedescendant. Không thay đổi selected ID, không phát change. Cuộn ảo ưu tiên page đầu đã tải, không đọc các page khác chỉ để tìm highlight; khi tự di chuyển viewport không kéo về đầu.
- `suggest:true` cho AutoComplete/ComboBox: khi nhập thêm ký tự ở cuối, dùng nhãn prefix hợp lệ đầu tiên trong kết quả hiện hành; phần đuôi được chọn để tiếp tục gõ. Không gợi ý trong lúc IME, delete, caret giữa token hiện tại hoặc response cũ. Không điền từ khóa chỉ match giữa/cuối chuỗi. `value()` là giá trị đã commit, không phải text preview mặc định. Với `suggestMode:"commit"`, suggestion prefix hợp lệ được commit ngay và binding cập nhật; phần đuôi vẫn được bôi chọn. Không đổi mặc định preview.
- Enter hoặc Tab xác nhận; Escape đóng và khôi phục giá trị trước. ArrowRight/End để nhận phần đuôi. Chạm/nhấp lựa chọn cũng xác nhận. Blur đơn thuần không tự commit phần đuôi còn được chọn. Tùy chọn `highlightFirst` và `suggest` độc lập; khi bật cả hai, highlight theo suggestion hợp lệ.
- `widget.suggest(text)` đặt preview và vùng chọn vào input thực, không phát change hoặc tự commit; `widget.suggest(text,{commit:true})` commit lập trình. Dùng `setValue` nếu chỉ cần đổi dữ liệu lập trình. Chỉ hỗ trợ hai text widget, không dùng với ID dropdown.
- `onKeyDown(event)` chạy trước handler của widget (bỏ qua IME). Trả false hoặc gọi preventDefault để hủy hành vi mặc định. Đây là API native thay cho event riêng Kendo; không truyền sender/jQuery object. Không tự giả lập các phím DOM.

Tài liệu đối chiếu hành vi: [enforceMinLength](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/enforceminlength), [suggest](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/suggest), [custom keys](https://www.telerik.com/kendo-jquery-ui/documentation/accessibility/custom-keyboard-navigation). Không sao chép implementation.

Native AutoComplete suggestion works on an active separator token, preserving every subsequent token. Rebinding restores the exact typed draft and caret; confirmation commits as before. The default remains preview-first. Explicit `suggestMode:"commit"` commits the verified full active token immediately; subsequent tokens are retained, exact ComboBox typed ID is selected, no additional read or synthetic change event.
