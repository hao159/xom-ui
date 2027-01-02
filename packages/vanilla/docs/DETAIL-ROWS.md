# Grid phân cấp và dòng chi tiết

Alpha.7 hỗ trợ master/detail thật trong Grid nonvirtual. `detailTemplate` là callback tự xây Node hoặc text an toàn, hoặc trả Promise của chúng. Không parse chuỗi thành HTML. Nếu tạo child Grid, widget, subscription, hãy trả `{content,dispose}`; thư viện hủy AbortSignal và gọi dispose đúng một lần khi unmount. Nếu provider bỏ qua abort và trả content cũ sau khi bị collapse, dispose result cũ, không gắn vào DOM. Khi lỗi có retry trên dòng. Không dùng variable-height details trong virtual Grid.

```js
const grid = new Grid('#orders', {
  dataSource, columns: ['id','customer','amount'],
  detailTemplate: async (row, {signal}) => {
    const response = await fetch('/orders/'+encodeURIComponent(row.id)+'/lines', {signal});
    if (!response.ok) throw Error('Tải chi tiết thất bại');
    const lines = await response.json();
    signal.throwIfAborted();
    const slot = document.createElement('div');
    const child = new Grid(slot, {
      dataSource: lines, columns: ['product','quantity','price'],
      height: 180, toolbar:false, pageable:false
    });
    return {content:slot, dispose:()=>child.destroy()};
  },
  onDetailInit: e => console.log('mounted', e.id),
  onDetailExpand: e => console.log('expanded', e.id),
  onDetailCollapse: e => console.log('collapsed', e.id)
});
grid.expandRow(1);
grid.collapseRow(1);
console.log(grid.getExpandedRows());
```

Master ID phải duy nhất và ở page hiển thị; giữ trạng thái mở theo ID nếu vẫn có trong page. Khi page/filter đổi loại bỏ các ID không còn tải, khi nhóm bị collapse giải phóng child ẩn, khi mở lại nhóm sẽ mount lại. Mỗi snapshot mới abort và remount các detail còn mở để không dùng dữ liệu cũ (kể cả local update hoặc refresh). Thay đổi kích thước/layout trên cùng record không re-init child. `onDetailExpand/Collapse` ghi hành động explicit, không phát lại vì DOM render; `onDetailInit` sau mỗi mount thành công. Child key navigation, selection và column pin độc lập.

## Nhóm typed theo đường dẫn

```js
await dataSource.group([{field:'city',dir:'asc'}, {field:'status',dir:'asc'}]);
grid.collapseGroup([{field:'city',value:'Hà Nội'}]);
grid.expandGroup([{field:'city',value:'Hà Nội'}]);
grid.collapseGroup([{field:'city',value:'Hà Nội'},{field:'status',value:'new'}]);
```

Path đi đúng thứ tự group descriptor, conventional group phải tồn tại ở dữ liệu đã tải. Date, chuỗi ISO, số và chuỗi số là giá trị khác nhau ở local. Remote paged dùng đúng kiểu từ response, không tự đoán ngày ISO. Remote logical virtual giữ hợp đồng groupScalar, revision và expansion hiện tại. Callbacks `onGroupExpand`/ `onGroupCollapse` nhận clone path sau thay đổi, không veto. Group expand không làm thay đổi aggregate hoặc record total. Không nhầm với tree-data tự tải mọi nút.

Demo: `npm run demo` → `/demo/detail.html`. Preview static chỉ fixture browser. Kiểm thử thực Chromium desktop/mobile emulation, child Grid keyboard, hide/resize/pin, page/group, HTTP detail retry/abort, stale disposal và text không chạy HTML. Chưa đo physical mobile, Firefox/WebKit, backend production.
