# AutoComplete — nhiều mục trong một chuỗi

Demo: [Gợi ý nhiều từ](../native-preview/choice-separator.html).

```js
const meals = createAutoComplete('#meals', {
  items:[{value:1,label:'Trà sen'},{value:2,label:'Bánh mì'}],
  separator:[', ','; '],
  filter:'startswith', minLength:2, suggest:true,
  onChange:text=>console.log(text)
});
```

- Một delimiter literal hoặc mảng tối đa 32 delimiter literal không rỗng, mỗi delimiter tối đa 64 ký tự, không newline. Chuỗi rỗng hoặc mảng rỗng tắt tính năng. Không dùng regex; khi chồng lấp, ưu tiên delimiter dài hơn; chuẩn hóa về delimiter đầu tiên, kể cả khi setValue.
- Tìm kiếm bằng token tại con trỏ, không gửi cả danh sách lên provider. Lựa chọn từ menu thay token đang tìm, giữ nguyên các token trước và sau. Khi chọn qua menu ở cuối chuỗi, tự thêm delimiter chuẩn để tiếp tục nhập.
- Gợi ý inline chỉ khi con trỏ ở cuối toàn input, chọn suffix chưa nhập. Tab xác nhận preview, không tự thêm delimiter; Escape trở lại giá trị đã commit. IME, xóa chữ, thay dữ liệu và kết quả server cũ không tạo preview giả.
- `value()` và `bindingValue()` luôn là chuỗi khi separator bật, kể cả khi khai báo valuePrimitive:false. Không suy ra một ID từ nhiều token; không trả record giả. Muốn mảng ID, hãy dùng MultiSelect. `onChange` phát khi chuỗi commit thay đổi.
- Không có cú pháp quote/escape kiểu CSV; nhãn chứa chính delimiter sẽ được hiểu là nhiều token. Không dùng cho dữ liệu cần phân biệt delimiter nằm trong nhãn. Không phải parser email.
- `search(fullText)` chuẩn hóa và tìm token cuối; provider nhận đúng token. Remote paging/range vẫn giới hạn số dòng; không fetch-all. Source binding, query và primitive string độc lập.

Tham khảo hành vi public: [AutoComplete separator](https://www.telerik.com/kendo-jquery-ui/documentation/api/javascript/ui/autocomplete/configuration/separator). Native API độc lập, không dùng implementation Telerik.
