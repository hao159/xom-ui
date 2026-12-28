# Mẫu chuyển Grid duyệt đề nghị từ Kendo sang HTML native

Bản demo dùng **dữ liệu giả**: 12 đề nghị, 6 Pending, 4 Approved, 2 Rejected. [Mở demo](../native-preview/approval.html). Không dùng dữ liệu nội bộ thực tế. Không cần jQuery, npm hoặc bundler cho trang; script classic `XomUIVanilla` và CSS ứng với bản candidate, dùng URL tương đối. CDN public đã pin vẫn Alpha.2; không tự nhận bản này đã được public.

```js
const X = XomUIVanilla;
const filterFor = value => value === null ? null :
  {field:'status',operator:'eq',value,strictType:true};
const source = new X.DataSource({
  pageSize:5, filter:filterFor('Pending'),
  aggregate:[{field:'amount',aggregate:'sum'}],
  read:async (query,signal) => {
    const res=await fetch('/api/approval-orders',{
      method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify(query),signal
    });
    if(!res.ok) throw Error('Không tải được');
    return res.json();
  }
});
const status = X.createDropDownList('#status-choice',{
  items:[{value:'Pending',label:'Chờ duyệt'},
         {value:'Approved',label:'Đã duyệt'},
         {value:'Rejected',label:'Từ chối'}],
  optionLabel:'Tất cả', value:'Pending', adaptiveMode:'auto',
  onChange:value=>void source.filter(filterFor(value))
});
const grid = X.createGrid('#grid',{
  dataSource:source, columns:['id','title','status','amount'],
  filterMode:'none',pageable:true
});
```

- Đặt filter trong constructor trước khi Grid tự bind; request đầu tiên đã là Pending, không tải toàn bộ rồi lọc UI. Dropdown chỉ có một nguồn trạng thái; dùng một filter, không bật thêm filter menu cho cùng cột. Đổi trạng thái reset trang 1, chọn Tất cả gửi null. Ví dụ cố ý không minh họa kết hợp các bộ lọc cột khác.
- HTTP localhost: `npm run build && npm run demo`; mở `/demo/approval.html`. Static docs preview dùng provider fixture trong bộ nhớ, không gọi HTTP API. Số dòng/tổng tiền do backend fixture tính trên toàn kết quả lọc; dữ liệu trang hiện tại là slice. Backend thật phải xác thực, phân quyền, validate descriptor và chỉ dùng trường allowlist.
- CSV trên toolbar xuất **trang hiện tại**, giữ giá trị thô status (Pending/Approved/Rejected), không phải nhãn hiển thị và không phải toàn bộ remote dataset. Muốn full export, thực hiện ở backend.
- `grid.content`: phần tử scroll thật; `grid.footer`: tfoot thật. Dùng DOM native; không phải đối tượng jQuery.
- `grid.pager`: controller native, undefined khi tắt pageable, đang ở virtual hoặc đã destroy. `pager.page()` đọc trang, `await pager.page(2)` đổi trang, `pager.pageSize()` / `await pager.pageSize(10)`, `pager.totalPages()`, `await pager.refresh()`, `pager.element`. Cùng cơ chế query/veto của Grid, không làm lệnh khi busy/unsettled/đang edit. Các getter đọc snapshot, totalPages tối thiểu 1 ngay cả dataset rỗng. Không phải mọi API Kendo Pager độc lập.

Test trực tiếp Chromium desktop/mobile: query đầu, chuyển/clear filter, số lượng/aggregate, actual pager, CSV download, veto, invalid, virtual/disabled/destroy guards. Đây là regression fixture, chưa kiểm thử ứng dụng thật.
