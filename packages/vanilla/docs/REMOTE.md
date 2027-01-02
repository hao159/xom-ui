# Hợp đồng server — paging, filtering, grouping, aggregate, virtual

`DataSource` độc lập framework/transport; ứng dụng chịu trách nhiệm fetch, xác thực, CSRF, phân quyền, kiểm tra input, giới hạn page size và tính toán server. Không dùng query field làm SQL raw. Chỉ allowlist cột, operator, aggregate và parameterize values. Dữ liệu date JSON phải revive theo schema của ứng dụng.

```ts
const source = new DataSource<Order>({
  pageSize: 25,
  aggregate: [{ field: 'amount', aggregate: 'sum' }],
  read: async (q, signal) => {
    const r = await fetch('/api/orders', {
      method: 'POST', headers: {'Content-Type':'application/json'},
      body: JSON.stringify(q), signal
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const result = await r.json();
    return {...result, data: result.data.map(row=>({...row, date:new Date(row.date)}))};
  }
});
```

`Query<T>`: `{offset, take, sort:Sort[], filter:Filter|null, group:Group[], aggregate:Aggregate[]}`. Offset zero-based tính theo **leaf records**, không tính header nhóm. Response `ReadResult<T>`: `{data:T[],total:number,aggregates?:Record<field,Record<aggregate,value>>,groups?:GroupResult<T>[]}`. `data` là đoạn liên tiếp trong kết quả đã lọc/sort/group, chính xác `min(take,max(0,total-offset))`. `total` là số leaf records **sau lọc và trước phân trang**. Aggregate phải tính trước phân trang nếu hiển thị tổng. `GroupResult` gồm `{field,value,count,aggregates?,items,hasSubgroups}`; nếu `hasSubgroups` items là nested group; nếu false items là row. Với remote paged group, nhóm của trang hiện tại, count/aggregate do server xác định và phải có ý nghĩa nhất quán. Grid không tự suy ra số lượng nhóm server. Mô tả UI rõ ngày nào là page group/total group nếu hệ thống trả page segments.

Server sort ổn định, thêm unique identifier tie-break khi sort descriptor trùng giá trị. Không giữ dữ liệu server query trong cache không giới hạn. Remote flat scroll dùng `WindowStore` mặc định 100 rows/page, 5 pages LRU, 2 in-flight. Request ngoài viewport cancel ngay qua AbortSignal, epoch reset khi sort/filter thay đổi, callback provider dù bỏ qua signal cũng không thể ghi response stale vào cache. Giới hạn in-flight ứng dụng thực sự yêu cầu transport tôn trọng AbortSignal (server query có thể tiếp tục dù client hủy). Cache page không chia sẻ giữa grids; không hỗ trợ dữ liệu biến động snapshot-isolation qua nhiều page nếu server không cấp snapshot version. Remote grouped virtual với `virtual.groupedRead` có protocol riêng bên dưới; nếu không cung cấp groupedRead, Grid chuyển sang server paging khi có group. Demo dùng server thật loopback và dataset tổng hợp 100.000 rows; đây không phải backend sản xuất.

Remote CRUD truyền `GridEditOptions.save/remove`; callback commit server trước khi Grid tải lại. UI cancel trước submit không gửi request; sau submit phải xử lý race ở server. Server phải validate identity, fields, permissions, chống ghi trùng; grid không đảm nhận quyền dữ liệu. Remote CSV toàn bộ mặc định không bật; có thể dùng `csv.allPages:true,remoteAllLimit:500` cho nonvirtual record-paged đã xác minh và giới hạn (xem [CSV](GRID-CSV.md)). Với dữ liệu lớn dùng endpoint export được phân quyền, giới hạn và stream.


## Server grouped virtual logical-row protocol (0.2)

Khác leaf page thông thường. Endpoint riêng bắt buộc cung cấp `groupedRead(request,signal)`, không sử dụng protocol grouped page thương mại. Số logical row gồm group headers, records đang mở, subtotals của nhóm đang mở (nếu includeFooters). `total` = logical slots sau expansion; `recordTotal` = toàn số leaf sau lọc, không đổi theo expansion. `aggregates` global theo toàn bộ recordTotal, không phải viewport. Mọi group header/footer có complete path theo thứ tự `group` descriptors, count toàn group và đúng tập aggregate yêu cầu. Phần tử record có complete leaf path và `data` với id duy nhất, giá trị `field` khớp path. Các field dùng tên own-property ASCII word/dash/dollar/dot; cấm `__proto__`, `prototype`, `constructor`. Group scalar JSON string/finite number/boolean/null; Date ISO theo schema server/client; string tối đa 2.048. Aggregate `count` số integer không âm <= count, `sum` số hữu hạn, `average` số hữu hạn|null, `min/max` scalar hoặc Date. Không trả field/operator ngoài yêu cầu.

```json
{"offset":0,"take":100,"sort":[],"filter":null,"group":[{"field":"city","dir":"asc","aggregates":[{"field":"amount","aggregate":"sum"}]}],"aggregate":[{"field":"amount","aggregate":"sum"}],"expandedGroups":[[{"field":"city","value":"Huế"}]],"includeFooters":true,"requestId":"xvg-2-3","revision":"dataset-v1-query-hash"}
```

Response phải echo `offset`, `take`, `requestId`; `revision` string ổn định với snapshot+query (không phụ thuộc offset/expansion); cung cấp `total`, `recordTotal`, `aggregates`, `rows` có chính xác `min(take,max(0,total-offset))` entries. Ví dụ query 3 records, 2 nhóm, mở Huế: total 5, recordTotal 3, rows lần lượt header Huế, record Huế 1, record Huế 2, footer Huế, header Đà Nẵng. Không footer cho nhóm đóng. Parent mở thì bắt đầu group con hoặc record leaf; kết thúc đúng footer khi includeFooters true. Khi query không đổi, count/aggregate header/footer phải giống nhau, kể cả mở/đóng. Request đầu không revision, khóa revision từ metadata thành công; tiếp theo echo revision. Nếu server không còn snapshot, trả lỗi hoặc revision mới để client fail closed; người dùng bấm Refresh xin revision mới. Không trộn page từ hai revision. Đóng group xóa expansion descendant, tối đa 256 theo mặc định; không fetch-all để xác định vị trí nhóm. Context provider giữ server-side index/snapshot khi dataset lớn; demo tính cây trên fixture server nhưng gửi đúng range nhỏ. Client cache 5 pages mặc định, mỗi page 100 logical slots, 2 requests song song sau handshake, timeout mặc định 15s, stale/aborted responses không được ghi cache. Validate adjacency trong mỗi page và cached neighbor, duplicate record IDs, global recordTotal/aggregates dưới revision, bounded group metadata across expansion. Client chỉ có thể xác thực cấu trúc/metadata consistency; server chịu trách nhiệm giá trị aggregate số liệu thực chính xác xuyên toàn tập.

## Mutation callback contract (0.2)

```ts
editable:{
  create:()=>({id:Date.now(), name:'', amount:0}),
  save:async(row,previous,signal,ctx)=>{
    const r=await fetch('/orders/mutation',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...ctx,row,previous}),signal});
    if(!r.ok)throw Error('Unable to save');
  },
  remove:async(row,signal,ctx)=>{
    const r=await fetch('/orders/mutation',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...ctx,row,previous:row}),signal});
    if(!r.ok)throw Error('Unable to delete');
  }
}
```

`MutationContext.requestId` UUID cấp mỗi payload, retry cùng payload trong dialog dùng cùng UUID, thay payload tạo UUID mới. `kind` create/update/delete. UI chặn double submit khi đang chờ, ngăn đóng dialog trong mutation; destroy cancels signal, stale callback không refresh Grid đã dispose. Hủy trước submit không gọi server. HTTP fixture loopback minh họa một transaction synchronous validation/optimistic previous check/idempotency receipt, replay cùng payload sau lỗi response post-commit, reject changed key payload. Đây chỉ là fixture một process, không phải durable receipt store hoặc service production. Production cần xác thực/authorization, server validation, unique identity, optimistic versioning, receipt ghi trong cùng DB transaction, TTL/retention phù hợp; transport phải tôn trọng AbortSignal và server đã commit thì không thể undo bằng abort. Không retry vô hạn hoặc gửi create mới với ID trùng. `getExportData` chỉ xuất local all hoặc page/logical viewport đã settled, không dùng server fetch-all; remote caller thực hiện bulk export riêng.

Alpha.132 opted-in conventional group footers render the **full filtered group** count and requested aggregate values from the verified server group tree; no extra fetch, no page-only subtotal, no footer in records/offset/take. Missing requested group metadata fails verified read. UI-created groups include configured column aggregate descriptors; explicit programmatic DataSource groups remain caller-controlled. See [Grid group totals](GRID-GROUP-TOTALS.md). Virtual/logical group paging wire formats stay unchanged and do not accept the new footer layout.
