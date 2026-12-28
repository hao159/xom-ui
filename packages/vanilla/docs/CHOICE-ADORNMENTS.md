# Choice — tiền tố, hậu tố, chip và nhãn rỗng

Demo: `demo/choice-adornments.html`.

```js
const products = createMultiSelect('#products', {
  items:[{value:1,label:'Trà sen'},{value:2,label:'Bánh mì'}],
  prefixOptions:{icon:'search'}, suffixOptions:{text:'món',separator:false},
  summarizeAfter:1, tagMode:'multiple', value:[1,2]
});
const city = createDropDownList('#city', {
  items:[{value:0,label:'Hà Nội'},{value:'0',label:'Đà Nẵng'}],
  optionLabel:{label:'Chưa chọn'},
  optionLabelTemplate:'— Chọn hoặc bỏ chọn —',
  valueTemplate:item=>`Địa điểm: ${item.label}`,
});
```

## Adornments

`prefixOptions` / `suffixOptions` cho MultiSelect, AutoComplete, ComboBox (native cũng có thể dùng với DropDownList). Hỗ trợ text, biểu tượng SVG có sẵn của Xóm UI (`search`, `check`, `filter`, `calendar`, `clock`, `plus`, `file`, `refresh`, `close`, `chevron`), và template dạng text/Node/callback. `separator:false` bỏ vạch phân cách. Nội dung Node được clone và trưng bày (không sao chép event listeners, phần Node trang trí inert); string không được phân tích như HTML. Form controls bên trong bản clone trang trí bị vô hiệu hóa và bỏ name/form để tránh gửi dữ liệu phụ. Không hỗ trợ mọi tên icon hoặc template/button của Kendo. Ô nhập thật không bị thay thế. MultiSelect có tiền/hậu tố giữ chip trên hàng riêng và tiền/hậu tố cùng hàng tìm kiếm; hỗ trợ màn 320px và adaptive.

## Chip tóm tắt

- `summarizeAfter:2`: khi vượt 2 giá trị, giữ 2 chip đầu và thêm chip +N. Số nguyên 0–10000; 0 tóm tắt toàn bộ.
- `summarizeAfter:null` (hoặc bỏ qua) giữ tất cả chip. `tagMode:'single'` luôn dùng một chip đếm; `'multiple'` mặc định.
- Nhấn chip đếm để xem chip riêng trong vùng có cuộn; nhấn Thu gọn để trở lại. Không thay đổi dữ liệu, không phát change khi chỉ mở/thu. Vẫn dùng onDeselect/veto, maxSelected và ID typed; 0 khác "0". Readonly cho xem nhưng không xóa; disabled khóa thao tác.
- `tagTemplate` vẫn dùng cho chip riêng. Chip đếm dùng nội dung native; chưa callback ngữ cảnh tổng số theo Kendo. Khi xóa chip hoặc clear ở màn nhỏ không tự mở lại dialog.

## DropDownList

- `optionLabel` nhận string không rỗng hoặc `{label:string}`. Mục rỗng luôn có giá trị native null, không tạo ID giả hoặc thay đổi số dòng đã tải. Nó nằm cố định đầu popup, không chiếm index, không ảnh hưởng total/posinset của remote range. Cả khi không có kết quả, lựa chọn rỗng vẫn dùng được.
- Nhấn mục rỗng hoặc dùng Alt+ArrowUp rồi Enter để bỏ chọn. ArrowDown từ control chưa mở có thể tới mục rỗng rồi tới dòng đầu; ArrowUp từ dòng đầu quay lại mục rỗng. onChange chỉ khi giá trị thay đổi. Đây là hành vi clear, không gửi onSelect một dataItem giả.
- `optionLabelTemplate` text/Node/callback hiển thị trong popup và khi chưa chọn. `valueTemplate(item)` hiển thị giá trị đã chọn lúc control không focus. Khi tương tác quay lại ô nhập thật và tìm kiếm bình thường. Trình bày không thay đổi ID/value; template clone là trang trí, không có tương tác riêng.
- API native không nhận arbitrary Kendo model cho optionLabel. Index, binding raw record và toàn bộ template syntax Kendo là phạm vi khác. Nếu app tự đặt name cho input, FormData đọc text của input; lấy ID qua value() để gửi dữ liệu nghiệp vụ.

Tham khảo hành vi public: [summarizeAfter](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/summarizeafter), [tagMode](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/tagmode), [templates](https://www.telerik.com/kendo-jquery-ui/documentation/controls/dropdownlist/templates). Không dùng triển khai hoặc asset thương mại.
