# DataSource: API và lifecycle

Alpha.10 thêm factory, accessor, indexed insert, push local và typed event lifecycle. Vẫn zero dependency, không yêu cầu jQuery/observable Model. Các getter trả clone, không lộ reference nội bộ.

```js
const ds=DataSource.create({
  data:[{id:1,name:'An',amount:100}],
  page:1,pageSize:10,batch:true,
  aggregate:[{field:'amount',aggregate:'sum'}],
  events:{
    requestStart:e=>console.log(e.kind),
    requestEnd:e=>console.log(e.requestId,e.outcome),
    change:e=>console.log(e.action,e.snapshot.settled)
  }
});
const unsubscribe=ds.on('sync',e=>console.log(e.operations));
await ds.insert(0,{id:2,name:'Bình',amount:200});
await ds.sync();
await ds.pushCreate({id:3,name:'Chi',amount:300});
console.log(ds.data(),ds.skip(),ds.aggregates());
unsubscribe();
```

`DataSource.create` nhận array, options, hoặc trả chính instance có sẵn. Initial page one-based; local clamp theo count. `data()` local toàn source, remote chỉ verified loaded page, chưa settled throw. `data(rows)` local replace khi không có batch draft. `add(row)` và `insert(row)` giữ append/remote batch staging; `insert(index,row)` local source index, batch giữ baseline để rollback. `fetch(callback?)` dùng settled page hoặc share in-flight logical read; callback chỉ khi settled, snapshot clone. `read()` chủ động refresh.

## Events

`on(type,handler)` trả unsubscribe, `off(type,handler?)` gỡ handler hoặc mọi handler của type, dispose hủy request và bỏ listeners. `events` constructor là shortcut đăng ký. `change` có action và snapshot (loading/error cũng quan sát được); `subscribe` vẫn giữ behavior cũ. Handler có thể thay đổi bản sao, không đổi data/query gốc. Lỗi handler được gửi `onListenerError`, không làm sai transaction.

Remote `requestStart` có requestId local, kind read/window/sync, query clone, preventDefault() hoặc return false. Veto không gửi provider; nếu refresh cùng verified query giữ page cũ, nếu query đổi thì clear và chưa settled. `requestEnd` một lần mỗi logical request đã start, gồm success/error/aborted/canceled/conflict/rejected/uncertain; abort/stale không là success. Logical page read có thể clamp sau deletion và gọi provider thêm một lần trong cùng logical request. Window request không đổi committed page; dispose/abort hủy window. Khi requestEnd success, committed page đã được xác minh. `error` cho lỗi thực/rejection/uncertainty, không phát như lỗi khi veto hoặc read abort. Reentrant start/superseded read không ghi stale snapshot. Remote grouped logical provider riêng vẫn contract GroupedWindowStore, không giả báo event của provider đó.

`sync` chỉ phát khi local batch commit hoặc remote receipt committed. Veto trước provider giữ draft; nếu retry uncertain bị veto giữ nguyên request ID/payload. Lost receipt vẫn uncertain, không lộ kết quả giả, retry đúng request. Sau receipt confirmed, read refresh có lifecycle riêng; refresh fail không hoàn tác giao dịch đã ghi.

## External local push

`pushCreate(row|rows)`, `pushUpdate(row|rows)` (stable ID tồn tại), `pushDestroy(id|ids)`, `pushInsert(index,row)`, `pushMove(id,index)` update atomically local, không tạo dirty draft, phát push event. Reject duplicate/missing ID hoặc batch đang dirty, không trộn external revision vào transaction. Remote push chưa tự sửa cache; app dùng authoritative refresh hoặc provider contract tương ứng. Không giả Model jQuery hoặc offline cache chưa triển khai.

Demo `npm run demo` → `/demo/datasource.html` local/HTTP fixture 100k, request log, veto/failure/retry. Static docs preview local only. Tests: typed unit, real HTTP, reentrant/abort/pairing, lost receipt exact retry, browser desktop/mobile emulation.

## App-owned realtime invalidation

[Data push](DATA-PUSH.md) documents the opt-in subscription, detached status, coalesced verified read and cleanup; no implicit retry or mutation.

- Alpha.140: [tra cứu ID/index và native RecordHandle](DATA-LOOKUP.md), detached/same-scope lifecycle and O(1) warm lookup.
