# Schema, model metadata và HTTP transport

Native Alpha.11 hỗ trợ bóc response HTTP và chuẩn hóa bản ghi trước khi hiển thị/lưu. Không phụ thuộc jQuery. Không nhập lớp ObservableObject/Model của Kendo. Ví dụ chạy: `/demo/schema.html`, npm run demo. Bản Pages preview chỉ cho thử local.

```js
import { DataSource, RecordSchema } from '@hao159/xom-ui-vanilla';
const model = {
  id:'id',
  fields:{
    id:{type:'number',required:true,readOnly:true},
    amount:{type:'number',required:true,validate:v=>v>=0||'Số tiền không âm'},
    date:{type:'date',required:true},
    paid:{type:'boolean',defaultValue:false,required:true},
    note:{type:'string',nullable:true}
  }
};
const ds = new DataSource({
  schema:{model,data:'payload.rows',total:'payload.total',
    aggregates:'payload.aggregates',groups:'payload.groups',revision:'payload.version',errors:'errors'},
  transport:{read:{url:'/api/orders',method:'GET',
    parameterMap:q=>({skip:q.offset,take:q.take,filter:q.filter,sort:q.sort,group:q.group,aggregate:q.aggregate})}},
  pageSize:25
});
await ds.read();
if(ds.snapshot.settled) console.log(ds.data(),ds.total());
```

## Model

- `schema.model.id` dùng stable ID (chuỗi không rỗng hoặc safe integer); nếu `idField` cũng cấu hình phải giống nhau. Model source không nhận ID trùng, thiếu, NaN, số ngoài khoảng an toàn. Schema không model không áp đặt ID mới ngoài quy tắc DataSource hiện có.
- `fields` là các thuộc tính model cấp đầu; từ Alpha.152 có thể đổi tên từ trường wire cấp đầu hoặc own-property path lồng nhau qua `from`. Không phải expression hoặc nested model. ID và response selector có thể là dotted own-property path, không cho __proto__/prototype/constructor. Thuộc tính ngoài schema được giữ.
- `type`: string nhận string; boolean nhận boolean hoặc 'true'/'false'; number nhận Number hữu hạn hoặc decimal ASCII không phân cách nhóm/exponent, từ chối roundtrip mất chữ số và vượt MAX_SAFE_INTEGER. Number không thay thế decimal arbitrary precision. Wire date nhận ISO YYYY-MM-DD (UTC midnight) hoặc UTC timestamp ISO có Z (tới 3 phần nghìn giây), từ chối ngày rollover; Date hợp lệ giữ mili giây. Dùng parse callback nếu backend dùng định dạng khác.
- `required` không cho undefined; null nếu nullable:true; string rỗng cần custom validate nếu không muốn chấp nhận. `defaultValue` chỉ áp dụng khi create, không tạo dữ liệu giả khi tải trang; giá trị mặc định được clone.
- `readOnly` chỉ áp dụng scalar đã có type, không cho sửa giá trị của record đang tồn tại; dữ liệu load/replace/push authoritative vẫn có thể đổi. ID luôn bất biến trong update. Native Grid popup/inline remote callback cũng validate model trước khi gọi save. Metadata chưa tự sinh mọi loại editor/field template, column editable/type vẫn do Grid config.
- `parse(value)` tùy biến từng field, trả lại giá trị có kiểu hợp lệ; nên thuần, idempotent. `validate(value,row)` chạy trên bản sao toàn row đã chuẩn hóa, trả true hoặc chuỗi lỗi/false. Không ghi vào bản ghi qua callback.
- `new RecordSchema({model}).create(input)`, `load(raw)`, `rows(raw)` trả record snapshot typed độc lập; `update(previous,patch)` chuẩn hóa phần thay đổi trước khi trả row/patch. Không observable model, không dirty event riêng từng property. Mutation dùng DataSource.

## Response / transport

- `schema.parse(raw)` chạy trước selectors; mỗi selector data/total/aggregates/groups/revision/errors là đường dẫn own-property hoặc callback. Default data, total, aggregates, groups, revision; errors chỉ khi cấu hình. errors khác null/false/rỗng báo lỗi. Tổng phải là số nguyên an toàn không âm, page đúng số hàng offset/take, nhóm trả đúng page leaf, aggregate yêu cầu metadata nếu query có aggregate. Không suy diễn total từ số hàng.
- `transport.read`: GET mặc định, POST JSON. URL HTTP(S), relative trong trình duyệt hoặc absolute; không URL credentials/hash/redirect. headers explicit, credentials same-origin mặc định, caller quyết định omit/include. GET encode query vào URLSearchParams: string thẳng, loại khác JSON; POST body JSON. parameterMap nhận query clone, trả plain object; không đổi descriptor nội bộ. Không tạo SQL từ query phía client.
- Chọn một trong `read` callback và `transport.read`; transport hoạt động với batch:true + commitBatch. Read response invalid hoặc HTTP lỗi đi qua requestEnd/error, snapshot không settled. AbortSignal được truyền qua fetch; request cũ không ghi đè query mới. Remote logical grouped virtual dùng provider riêng và chưa được schema tự decode.
- Không tự gửi CRUD riêng lẻ theo schema/transport. Remote write vẫn dùng commitBatch atomic hoặc Grid save/remove callback do app cấu hình. Local batch, replace, create, patch, push và staged remote validate trước mutation; lỗi giữa lô không ghi một phần. Recovered request giữ nguyên payload/ID, chỉ normalize materialized draft; nếu record cũ không có ở trang đã xác minh, server phải xác nhận.
- Kiểm thử 5 suites: typed local, validation all-or-nothing; GET/POST loopback 100.000, body lỗi/tổng sai/trùng ID/abort; remote atomic lost receipt; Chromium desktop/mobile demo. Backend thật, server auth, Firefox/WebKit và thiết bị thật chưa xác minh.

Đối chiếu migration: schema/transport đã tiệm cận cấu hình Kendo nhưng còn partial ở ma trận tổng vì chưa Observable Model, full CRUD transport, offline autosync, logical grouped schema và toàn bộ nested options.

- Alpha.140: [tra cứu ID/index và native RecordHandle](DATA-LOOKUP.md), detached/same-scope lifecycle and O(1) warm lookup.

## Alpha.152 — ánh xạ tên trường API rõ ràng (`from`)

Xem [demo schema alias](../demo/schema.html?alias=1). Đọc tên thuộc tính API không trùng model, nhưng giữ ID, trạng thái Grid và descriptor nội bộ theo model. Ví dụ API trả `{"record_id":0,"profile":{"name":"An","region":"Đông"}}`; model là `{"id":0,"customer":"An","profile":{"region":"Đông"}}`.

```js
let ds;
ds = new DataSource({
  schema: {model:{id:'id',fields:{
    id:{from:'record_id',required:true},
    customer:{from:'profile.name',type:'string',required:true},
    amount:{from:'total_amount',type:'number'}
  }}},
  transport: {
    read:{url:'/orders',method:'POST',parameterMap:q=>ds.toWireQuery(q)},
    update:{url:'/orders/update',method:'PATCH',parameterMap:req=>({
      requestId:req.requestId,kind:req.kind,id:req.id,
      row:ds.toWireRecord({customer:req.row.customer}),
      previous:ds.toWireRecord({customer:req.previous.customer})
    })}
  }
});
// Grid columns use 'customer', not 'profile.name'.
// Explicit read mapper maps filter/sort/group/aggregate field names.
// Outgoing patch: {profile:{name:'An mới'}} only; no unrelated region write.
```

- Inbound wire alias is removed after extraction; unrelated siblings and fields remain. Aliases are applied on load/create/update before typed field parse/validation. A canonical and raw key may coexist only for exactly equal values (before normalization); type-sensitive conflict fails closed. ID 0 and string '0' remain distinct. Generated identity, batch/remote receipt and validation rules remain authoritative. Missing wire value follows existing required/default rules. Existing shallow patch semantics for explicitly supplied unmapped nested fields do not change.
- A `from` path is at most 256 chars/8 levels, own enumerable plain data only, no unsafe prototype keys, array traversal, overlapping wire paths or canonical-field/ID collisions. Mapped records/explicit DTOs use JSON-like values and Date, with a 32-level/65,536-node structural bound; functions, accessors, symbols, sparse/custom arrays, nonplain objects, cycles and invalid numeric/date values are rejected. Provider data and caller records are not mutated.
- `RecordSchema.toWireRecord(partial)` / `DataSource.toWireRecord(partial)` are explicit detached DTO helpers. Map only fields provided, no defaults or implicit whole-record update. Supplying raw mapped keys alongside canonical fields is rejected; keep returned wire DTO outside model. `toWireQuery(query)` maps named sort, nested filter, group and global/group aggregate descriptors; `DataSource.toWireQuery()` defaults to its current query, without changing it or making a request. Wire aggregate/group response field names normalize before verification; duplicate aliases and canonical keys reject.
- Transport, idempotency request/receipt IDs, raw/canonical mutation behavior, OData mapping and logical grouped APIs are **not** implicitly rewritten. Use explicit caller-owned mapping and validate/authorize each server field/operation; app must choose allowed write fields. The field-map helper does not grant database authorization or rename arbitrary Response envelopes. No implicit nested observable model, Kendo serialization/reverse aliases, arbitrary expressions, or auto-sync. Overall `schema`/`transport` audit remains partial.
- Tests: actual Chromium desktop/mobile (touch viewport), independent HTTP authority exact filter/aggregate/group descriptors, edit of numeric ID 0 leaves string ID '0' and region untouched, wrong typed HTTP receipt rejected → retry identical idempotency body commits only once, alias-conflict page rejected and explicit reread recovers. Additional pure typed/path/collision/own accessor/cycle tests. No physical phone/backend deployment claimed. Official migration reference: [Kendo DataSource schema/model fields](https://www.telerik.com/kendo-jquery-ui/documentation/api/javascript/data/datasource/configuration/schema#schemamodel).
