# Checkbox filter theo giá trị

Alpha.9 thêm submenu **Lọc theo giá trị** bên cạnh bộ điều kiện cũ, không mở đồng thời hai panel dài. Search có debounce; chọn giá trị xuyên trang/search, chọn cả trang hiện tại, hiển thị count từng giá trị, bấm Lọc mới áp; không tự gửi request mỗi lần tick. Mỗi lựa chọn là typed value, không phải label.

```js
const grid = new Grid('#orders', {
  dataSource, distinctFilters:true,
  columns:['id','customer','city','amount'],
  onFilter:e=>{ console.log(e.field,e.filter); return true; }
});
grid.setDistinctFilter('city',['Hà Nội','Đà Nẵng']);
console.log(await grid.getDistinctValues('city',{term:'Hà',offset:0,take:50}));
grid.setDistinctFilter('city',[]); // chỉ xóa filter do cột này quản lý
```

Local đếm toàn source sau các filter khác; loại filter do chính field quản lý, giữ base filter từ app và global search. Không đếm riêng page hiện tại. Null và missing chung 1 nhóm (isnull); chuỗi rỗng khác. Số, string, boolean và Date dùng typed identity (Date khác timestamp number, chữ hoa/thường khác), OR eq strictType:true ignoreCase:false; không đổi semantics operator cũ. Local giới hạn 10.000 distinct sau search, tối đa 100 lựa chọn, page 50 mặc định. Non-scalar hoặc value >1000 ký tự không thể biểu diễn, báo lỗi rõ. Không có "chọn toàn bộ remote chưa tải"; chọn cả trang chỉ gồm values trang hiện tại.

## Remote provider

```js
const getDistinct = async (query, signal) => {
  const r = await fetch('/api/distinct', {
    method:'POST', headers:{'content-type':'application/json'},
    body:JSON.stringify(query), signal
  });
  if (!r.ok) throw Error('Không tải được danh sách');
  return r.json();
};
const grid=new Grid('#orders',{
  dataSource:remoteDataSource,
  columns:['id',{field:'city',distinct:getDistinct},'amount']
});
```

Query gồm field, filter (loại own grid filter), term, offset, take. Server kiểm tra quyền/field/filter và typed equality tương tự main read contract; kết quả `{items:[{value:'Hà Nội',count:1234}],total:6}`. total là **số unique values khớp search**, không phải count records. Count theo toàn filtered scope; sort ổn định theo label + typed key, page đủ, không duplicate, count số nguyên dương. Dùng transaction/snapshot backend phù hợp nếu dữ liệu thay đổi đồng thời; client không giả đảm bảo snapshot xuyên các request. JSON date cần provider revive Date và backend decode field type cho filter strictType. Không chuyển date thành string ngầm. Request abort/epoch, debounce, retry khi lỗi; stale response không được render. Không dùng fetch-all để suy ra số liệu. Remote không cấu hình callback thì menu checkbox không xuất hiện, các filter điều kiện vẫn hoạt động.

Demo `npm run demo` → `/demo/distinct.html` local và HTTP 100.000 records; static preview local only. Callback init/open dùng host native, onFilter có veto. Chromium test typed values, counts, search pages, abort/retry, exact server query, mouse/mobile và không overflow; không chứng nhận mọi nested Kendo options hoặc backend production.

## Autocomplete trong hàng lọc (Alpha.97)

```js
filterable:{
  mode:'both',
  distinctSuggestions:{mode:'both',minLength:2,take:20}
}
```

`distinctSuggestions.mode` là vị trí gợi ý (menu mặc định, row hoặc both), không phải vị trí filter của Grid. Cột chuỗi bật `distinct:true` trên local hoặc callback `DistinctRead` trên remote, giữ `items/suggestions` đã cấu hình riêng. Row tìm gợi ý có debounce, dùng chuỗi thật và vẫn lọc live theo operator hiện có; menu giữ bản nháp cho tới Áp dụng. Điều kiện từ cột khác/base/search được bảo toàn. Không có tự động quét toàn bộ bảng server. Ở row, đổi giá trị và đọc distinct là hai hoạt động riêng; chọn giá trị/nhập tự do/xóa đi qua cùng filter live, không phải request lặp vì vừa input vừa chọn. Dữ liệu gợi ý quá hạn hoặc ngữ cảnh đổi không được chọn. Hợp đồng server ở trên vẫn cần kiểm tra quyền và kiểu dữ liệu.
