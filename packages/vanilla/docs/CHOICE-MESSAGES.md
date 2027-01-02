# Một bộ ngôn ngữ cho các ô lựa chọn (Alpha.128)

[Demo trên trình duyệt](../native-preview/choice-messages.html). Các lựa chọn và Grid dùng chính widget native của Xóm UI. Bản chạy local có HTTP fixture 100.000 mục, Pages mô phỏng phân trang trong tab, không kết nối máy chủ sản xuất.

```ts
import {createDropDownList,createMultiSelect,createGrid,type ChoiceMessages} from '@hao159/xom-ui-vanilla';

const vi:ChoiceMessages={
  filterInputPlaceholder:'Tìm trong danh sách',
  noData:'Không có kết quả',
  clear:'Xóa giá trị',
  deleteTag:'Gỡ thẻ',
  downArrow:'Mở nhóm lựa chọn',
  selectAll:'Chọn mục',
  singleTag:'mục trong giỏ',
  loading:'Đang tải…',
  retry:'Thử lại',
  minLength:'Nhập thêm ký tự'
};

createDropDownList('#status',{
  items:statuses, messages:vi,
  placeholder:'Chọn trạng thái',
  filterPlacement:'popup', adaptiveMode:'auto'
});
createMultiSelect('#tags',{
  items:tags,messages:vi,clearButton:true,tagMode:'single',
  selectAll:true,checkboxes:true
});
createGrid('#orders',{
  dataSource:orders,
  choiceMessages:vi,
  columns:[
    'id',
    {field:'status',items:statuses,choiceMessages:{
      filterInputPlaceholder:'Tìm trạng thái',
      noData:'Không có trạng thái'
    }}
  ], filterMode:'both',editable:{mode:'popup'}
});
```

## Các khóa message công khai tương ứng

| Widget | Các khóa tài liệu Kendo tương ứng đã hỗ trợ native |
|---|---|
| DropDownList | filterInputPlaceholder, noData |
| ComboBox, AutoComplete | clear, noData |
| MultiSelect | clear, deleteTag, downArrow, noData, selectAll, singleTag |

Các khóa dùng đúng chức năng hiện hữu: clearButton bật nút xóa, singleTag cần tagMode single, selectAll cần opt-in, downArrow áp dụng nút mũi tên đang dùng. Native dùng cùng bộ `ChoiceMessages` cho cả bốn widget; khóa không liên quan widget hiện tại không tạo thêm control. Dùng lại object qua các component không thay đổi value/source/callback.

- DropDownList tách placeholder tìm kiếm khỏi placeholder trường. Nếu filter riêng, input tìm luôn mang nhãn này; inline chỉ đổi khi popup mở rồi khôi phục placeholder trường khi đóng. Veto, bàn phím hoặc setFieldOptions không làm sai giá trị.
- `noData` chỉ nhận text literal cho trạng thái nguồn/kết quả thật sự rỗng. `noDataTemplate` riêng có quyền ưu tiên. Đang tải, chưa đủ ký tự, lỗi mạng, retry dùng các khóa native riêng, không hiển thị nhầm trạng thái.
- `deleteTag` là tooltip nguyên văn; tên accessibility gồm cả tên mục để phân biệt. `downArrow` đặt title/aria-label cho nút thực. `singleTag` hiển thị số mục đang chọn + hậu tố tùy chỉnh.
- `selectAll` giữ label trong trạng thái checked/mixed/unchecked kèm số mục đã tải; checkbox hoặc button aria-pressed phản ánh đúng trạng thái. Native chỉ chọn mục đã tải đủ điều kiện, tuyệt đối không ngầm fetch cả 100.000 mục. Đó là giới hạn riêng của hành vi selectAll, không phải thiếu khóa thông báo.
- Native mở rộng: `open`, `remove`, `loading`, `retry`, `minLength`, `pagePrev`, `pageNext`. Hai alias cũ open/remove vẫn hoạt động; canonical MultiSelect downArrow/deleteTag nếu có sẽ ưu tiên. Chuỗi rỗng hợp lệ; nút vẫn có tên accessibility tối thiểu.
- `GridOptions.choiceMessages` cung cấp màu sắc ngôn ngữ chung cho các bộ lựa chọn trong filter/editor và page-size picker. `GridColumn.choiceMessages` ghi đè từng khóa cho riêng cột (editor, filter row/menu, operator và logic); pager dùng preset Grid. Các khóa không đổi kiểu dữ liệu, debounce, query hoặc quyền chỉnh sửa.
- Snapshot plain-object, chỉ nhận khóa typed và text; unknown key, accessors, non-string bị từ chối trước mount. Không dùng HTML, eval hay template của Kendo. Mutating object đã truyền hoặc bản copy getColumns không làm đổi trạng thái đang chạy.

Lưu ý: đây là đủ **các khóa messages được liệt kê trong API của bốn choice widget**, không đồng nghĩa toàn bộ Kendo hay toàn bộ localization/culture/template/bulk selection tương thích. Các API khác vẫn được đánh giá độc lập trong ma trận. Native defaults tiếng Việt giữ nguyên. Không đổi jQuery legacy.

Tài liệu công khai đối chiếu: [DropDownList messages](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/messages), [ComboBox messages](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/messages), [AutoComplete messages](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/messages), [MultiSelect messages](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/messages).
