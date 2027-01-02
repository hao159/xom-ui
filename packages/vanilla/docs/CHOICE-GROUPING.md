# Choice — nhóm và tiêu đề cố định

DropDownList, MultiSelect, AutoComplete, ComboBox. Demo: `demo/choice-group.html`.

```js
const city = createDropDownList('#city', {
  items:[
    {value:1,label:'Hà Nội',group:'Miền Bắc'},
    {value:2,label:'Đà Nẵng',group:'Miền Trung'},
    {value:3,label:'Hải Phòng',group:'Miền Bắc'}
  ],
  groupTemplate:group=>String(group),
  fixedGroupTemplate:group=>'Đang xem: '+group
});
const cities = createComboBox('#cities', {
  dataSource:[{id:1,name:'Hà Nội',region:'Miền Bắc'}],
  dataValueField:'id',dataTextField:'name',dataGroupField:'region',
  groupTemplate:group=>String(group)
});
```

## Dữ liệu và thứ tự

- `Choice.group` tùy chọn: string, number hữu hạn hoặc null. Thiếu metadata = dòng không nhóm. Null hiển thị “Chưa phân nhóm”; chuỗi rỗng có nhãn riêng. Số 0 và chuỗi "0" là hai nhóm khác nhau; callback nhận đúng kiểu. Không thay thế ID của món.
- `dataGroupField` / tham số thứ năm của `mapChoices` đọc own-property path trên record, không dùng expression/prototype. Giữ nguyên liên kết raw record theo ID. Local và read không phân trang gom các nhóm theo thứ tự xuất hiện đầu tiên, giữ thứ tự bên trong nhóm. Không đổi dữ liệu nguồn.
- Nếu gắn native DataSource đã có đúng một group descriptor, mặc định lấy field đó tại thời điểm bind. Có thể khai báo `dataGroupField` rõ. Local vẫn theo thứ tự nhóm xuất hiện trong rows; remote adapter thêm group field vào đầu sort độc lập, rồi sort hiện tại và ID tie-breaker. Không thay đổi query/snapshot của Grid đang dùng chung.
- Paged/remote range nhận `Choice.group` trong từng item và giữ nguyên thứ tự server. Provider chịu trách nhiệm sắp thứ tự ổn định (kể cả nhóm có key khác kiểu); revision phải như hợp đồng range hiện hành. Không chèn group object vào data page hoặc giả tổng số. Không tải thêm page chỉ để suy ra biên nhóm.

## Hiển thị

- `groupTemplate` và `fixedGroupTemplate` nhận group value; hỗ trợ text/Node và callback. Text literal không phải HTML; Node clone trang trí, không submit form field. Mặc định hiển thị nhãn group.
- Danh sách thường/phân trang hiển thị header và role=group cho mỗi chuỗi nhóm. Header không thể chọn và không tính vào index/dataItem/getItems.
- Header cố định theo **dòng dữ liệu đầu tiên trong vùng nhìn**. Khi cuộn, đổi title tương ứng; khi chưa tải, lỗi, không có kết quả hoặc dòng đầu không có group metadata thì ẩn, không giữ nhãn cũ.
- Với local virtual và remote range, đánh dấu group tại đầu nhóm bằng nhãn inline bên trong chiều cao hàng cố định; fixed header ở ngoài khung cuộn. Không thêm pixel vào logical height, không đổi aria-posinset hoặc vị trí optionLabel null, không ảnh hưởng mapper. Nếu chưa biết dòng trước do cache, không giả ranh giới; fixed header vẫn dùng item đã tải.
- Khi sang page thường, nhóm đầu page hiển thị header kể cả nhóm tiếp nối page trước. Khi người dùng chọn/deselect và không đổi query, giữ cuộn trong phạm vi có thể.
- Hỗ trợ adaptive modal, typed selection, search debounce, disabled, template và bộ nhớ đệm giới hạn theo cấu hình.

Chưa nhận cây group lồng cấp/nested Kendo DataSource group response, aggregate trong group picker hay cú pháp template thương mại. Kết quả remote đã kiểm thử với provider fixture 100k và adapter native; chưa xác minh mọi backend. Tài liệu đối chiếu hành vi public: [Grouping](https://www.telerik.com/kendo-jquery-ui/documentation/controls/dropdownlist/grouping), [Fixed group template](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/fixedgrouptemplate).

## Alpha.217 direct group presentation

All four Choice widgets support direct explicit `groupTemplate:{html:'<strong>#: context.label #</strong>'}` or callback `(group,ctx)=>({html:'<em>#: context.label #</em>'})`. The same native mode works for `fixedGroupTemplate`. Literal strings and trusted Node callbacks keep previous behavior; `ctx.group` is the typed scalar, `ctx.label` is the native fallback (including null), and `ctx.kind` distinguishes group boundary/current fixed header. Explicit safe markup snapshots at construction and never evaluates expressions or assets. Callback result is validated; stale reentrant source paints cannot replace current group. Actual ordinary/paged/logical range geometry and selection remain owned by Choice.
