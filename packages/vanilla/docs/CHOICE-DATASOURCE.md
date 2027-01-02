# DataSource dùng chung cho danh sách lựa chọn

Xóm UI Vanilla Alpha.16 dùng trực tiếp DataSource native với DropDownList, MultiSelect, ComboBox và AutoComplete. Không dùng jQuery hay Kendo DataSource.

## Local: một nguồn, nhiều giao diện

```js
const ds = new DataSource({data:[
  {id:1,name:'Trà sen'}, {id:'1',name:'Cà phê'}
], batch:true});
const dropdown = createDropDownList('#picker',{
  dataSource:ds, dataTextField:'name', dataValueField:'id',
  retainRecords:true, value:1
});
const grid = createGrid('#grid',{
  dataSource:ds, columns:[{field:'id',title:'Mã'},{field:'name',title:'Tên'}]
});
await ds.update(1,{name:'Trà sen ướp lạnh'});
// Grid và dropdown cùng cập nhật. Hủy batch làm nhãn trở về trước khi sửa.
await ds.cancelChanges();
```

Danh sách lựa chọn dùng toàn bộ `ds.rows` local, không lấy riêng trang Grid đang xem. Query/filter/sort của Grid không vô tình lọc dropdown. Các thay đổi local hợp lệ (replace, add/update/remove, push, batch, cancel, sync) cập nhật nhãn và dữ liệu nguồn. Khi ID bị xóa, dropdown tự xóa lựa chọn; MultiSelect giữ các ID còn tồn tại. Không phát `onChange` giả. `retainRecords` giữ bản sao raw record local; sửa record lấy từ getRecord không sửa DataSource. Nếu dữ liệu không hợp lệ (trùng ID, thiếu label), danh sách bị xóa và gọi onError; lần cập nhật hợp lệ tiếp theo khôi phục.

## Remote: truy vấn độc lập giới hạn

```js
const ds = new DataSource({
  transport:{read:{url:'/api/products',method:'POST'}},
  filter:{field:'active',operator:'eq',value:true},
  sort:[{field:'name',dir:'asc'}]
});
const picker = createMultiSelect('#picker',{
  dataSource:ds, dataTextField:'name', dataValueField:'id',
  dataSourcePaging:{pageSize:50,scroll:{maxPages:4}},
  value:[123,456]
});
```

Adapter chụp filter và sort tại lúc binding (không tự thay đổi theo Grid), bỏ group/aggregate và nối bộ lọc base AND search AND cascade. Bổ sung ID làm tie breaker nếu chưa có. Server phải hỗ trợ descriptors native, strictType và ignoreCase; ID phải duy nhất, thứ tự ổn định, offset/take/total chính xác. Remote scroll yêu cầu revision để từ chối snapshot không nhất quán, như [Choice range](CHOICE-RANGE.md). `dataSourcePaging.pageSize` 1–200 (mặc định 50), `scroll`, `locateValue`, `autoLocate` là tùy chọn. Mapper index nếu có phải dùng đúng scope/filter/sort của adapter. Không tự tải toàn bộ danh sách để tìm index.

Dropdown/MultiSelect tự resolve nhãn ID ngoài trang bằng query OR bằng đúng ID và kiểu, giới hạn 200 IDs mỗi truy vấn (Alpha.141 hỗ trợ nhiều lô tuần tự khi MultiSelect explicit cap >200 hoặc null), AND scope gốc/cascade, không phụ thuộc chuỗi đang tìm. Không trả row ngoài scope; dữ liệu không khớp bị báo lỗi. Không tải raw remote records vào getRecord. Hai text widget vẫn dùng text value; không biến chúng thành bộ chọn ID.

`ds.readQuery(query,signal)` truy vấn độc lập theo descriptor đầy đủ, offset >=0, take 1–10000, an toàn đường dẫn, nhóm/filter/aggregate hợp lệ. Remote dùng requestStart/requestEnd kind window, hỗ trợ cancel/AbortSignal và schema; không thay đổi ds.query, ds.snapshot hay loading/error của Grid. `readWindow` vẫn dùng query hiện tại và gọi readQuery. Các cửa sổ remote độc lập; đóng popup/destroy hủy truy vấn liên quan.

## Đổi nguồn và vòng đời

```js
picker.setDataSource({dataSource:ds,dataTextField:'name',dataValueField:'id',
  dataSourcePaging:{pageSize:20,scroll:true}});
console.log(picker.getDataSource() === ds); // true
picker.destroy();
ds.dispose(); // chỉ chủ sở hữu gọi khi không còn widget sử dụng
```

Có thể gọi setDataSource(ds) để giữ mapping field hiện có (remote dùng default page options). Widget không dispose nguồn do ứng dụng cung cấp; chuyển nguồn/destroy gỡ subscription local, hủy các đọc đang chạy. Remote refresh đọc lại scope đã chụp; bind lại để lấy scope mới. Không dùng đồng thời items/read/paged khi truyền DataSource native. Native configuration objects are supported as of Alpha.203–204; no proprietary observable or unverified mutable remote model.

Use `dataSource:{data:rows}` or `dataSource:{transport:{read:{url:"/items",method:"POST"}},pageSize:20}` to create a widget-owned native DataSource. `widget.dataSource` and `getDataSource()` expose that exact instance. Replace atomically with `setDataSource({data:rows})` or `setDataSource({dataSource:{read:provider}})`; bare read remains the legacy Choice reader. Invalid config does not replace the old source. Only internally owned sources are disposed.

## Kiểm thử

`npm run build && npm run test:choice-adapter` kiểm tra query độc lập, cancellation, local typed ID/mutation/rollback, real HTTP 100.000 bản ghi (90.000 active), Grid và choice độc lập, cuộn xa, abort stale, typed cascade, từ chối row sai scope và mobile touch viewport. Demo `demo/choice-adapter.html` chạy sau khi mở server demo; static preview chỉ dùng local.

## Retained native records (Alpha.156)

```ts
createDropDownList('#customer', {
  dataSource: customers,
  dataTextField: 'name', dataValueField: 'id',
  retainRecords: true, dataSourcePaging: { pageSize: 20 },
  template(item, context) {
    const customer = context.record as { email?: string } | undefined;
    return item.label + (customer?.email ? ' · ' + customer.email : '');
  }
});
```

The second template argument is shared with MultiSelect itemTemplate/tagTemplate, ComboBox and AutoComplete. `getRecord(id?)` is a snapshot, not a live editable model. On remote adapters, raw records originate solely from the accepted native DataSource page or bounded selected-ID resolver after scope/identity validation. The selected records stay available while selected; nonselected records are bounded to current page/range cache and inaccessible while gated/loading, after failure, eviction, source replacement or cascade scope change. Use retainRecords only when extra fields are needed because memory scales with retained page/range/selected records. Direct read/paged callbacks still return projected choices, not raw source records. No hidden extra HTTP or copying of Kendo implementation.

`widget.dataItem(undefined, {record:true})` returns the verified selected raw record; `widget.dataItem(widget.items()[0], {record:true})` returns a detached record for an owned current rendered option. `widget.dataItems({record:true})` returns the available selected raw records in selection order, omitting unresolved values. All require retainRecords; no new request.

## Alpha.197 — Source-owned model handoff

A widget bound to a native DataSource with `retainRecords:true` can use `dataItem(indexOrElement,{model:true})`, `dataItems({model:true})` or `getRecordModel(value)`. These return the exact source-owned native model, not a new observable fabricated from an independent Choice result. A local record must match the current whole retained record and typed business ID, or exact source index for a unique ID-less local row. Remote requires same verified revision, current committed page membership and no pending draft for that ID. Unloaded/changed/replaced/unverified/independent rows return undefined (omitted from MultiSelect), preserving raw detached access via `{record:true}`. Lookups never fetch or mutate automatically; option labels and plain arrays have no source-owned model.

## Alpha.198 — Raw item migration

A primitive native source can now be `dataSource:['Apples','Oranges']` or `dataSource:[0,'0',1]` (unique typed strings/finite numbers). It needs no field mapping and has no fake record/model. `dataItem(indexOrElement,{raw:true})` and `dataItems({raw:true})` return actual primitives, retained mapped objects, or canonical native Choice records from native items/read/paged callbacks. Existing default projected Choice and `{record:true}` object-only lookup remain unchanged. Mapped arrays/native DataSource still require `retainRecords:true`; opted-out raw data is undefined/omitted. For data-aware DropDownList dropdown index mode, raw index 0 refers to available option label, subsequent indexes to corresponding records; legacy projected/record index semantics unchanged. No lookup performs network requests. Source replacement retires raw scope. Duplicate typed IDs, mixed incompatible source arrays and accessor/sparse arrays reject before mount.

References: [DropDownList dataItem](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/methods/dataitem), [ComboBox dataItem](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/methods/dataitem), [AutoComplete dataItem](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/methods/dataitem), [MultiSelect dataItems](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/methods/dataitems).

## Alpha.218 direct raw item presentation

`itemTemplate` (MultiSelect) / `template` (DropDownList, AutoComplete, ComboBox) now accept native literal text, inert static Node, `{html:'<b>#: data.label #</b>'}` or projected callback returning text/Node/explicit safe HTML. To render actual retained data item, use `{record:true,html:'<strong>#: name #</strong>'}` or `{record:true,render:(data,ctx)=>...}`. Raw descriptor opts into detached verified record retention automatically; explicit `retainRecords:false` is incompatible, including source rebind. `data` is detached mapped record, exact primitive, or actual native projected Choice as available. No fabricated record for an unresolved value; fallback to the label. The ordinary callback still receives projected Choice plus context, now with `ctx.data` as well as existing `ctx.record`. Retained data uses the same verified bounded page/range/resolver scope and cannot mutate native source.

## Alpha.219 selected and summary presentation

MultiSelect `tagMode:'single'`, `tagTemplate:{single:ctx=>({html:'<strong>#: values.length # of #: maxTotal #</strong>'}),multiple:{record:true,html:'<b>#: name #</b>'}}` provides exact selected values, lazy detached selected `dataItems` (undefined unresolved positions), verified `currentTotal`/`maxTotal`, `selectionCount` and `resolvedCount`. Filtered remote currentTotal is loaded view count, maxTotal uses verified full provider totals reached in this source/cascade scope; unknown current total is null. Callbacks can read dataItems (lazy snapshots, no extra fetch); static markup uses own scalar paths. Existing expanded individual tags and remove control remain native. The direct raw item forms also support ordinary multiple tag mode. 100k selection uses bounded summary DOM.

DropDownList option label and value presentation support explicit `{html}` and `{record:true,html|render}` in addition to literal, inert Node and projected callbacks. Actual string/mapped label data is detached; actual selected value data is verified raw/primitive/projected when available. Unresolved raw value uses label fallback, never fictitious mutable model. Grid uses same safe descriptor snapshot for editor/filter; real null remains independent of typed zero/empty values.
