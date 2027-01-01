# DataSource · Đồng bộ theo sự kiện (Alpha.137)

Dùng SSE/WebSocket của ứng dụng để biết khi nào dữ liệu máy chủ thay đổi. DataSource nhận **tín hiệu vô hiệu hóa** trang hiện tại; không tin bản ghi, tổng tiền hoặc danh tính gửi theo sự kiện. Sau khi gộp tín hiệu, nguồn đọc lại qua transport.read đã cấu hình, với đúng paging, filter, sort, group và aggregate hiện tại. Không gửi create/update/destroy, không tải toàn kho, không tạo kết nối ẩn.

## Cách dùng (TypeScript / ESM; tương tự với CDN classic)

```ts
import { DataSource, createGrid } from '@hao159/xom-ui-vanilla';
interface Order { id: number; name: string; amount: number }
const source = new DataSource<Order>({
  pageSize: 25,
  aggregate: [{ field: 'amount', aggregate: 'sum' }],
  transport: {
    read: { url: '/api/orders', method: 'POST' },
    push: {
      subscribe({ signal, invalidate, error }) {
        const events = new EventSource('/api/orders/changes');
        events.addEventListener('changed', () => invalidate());
        events.onopen = () => invalidate(); // cover initial connect gap and reconnect
        events.onerror = () => error('Mất kết nối sự kiện');
        signal.addEventListener('abort', () => events.close(), { once: true });
        return () => events.close();
      },
      debounceMs: 250,
      maxWaitMs: 1200,
      onStateChange: s => console.log(s.phase, s.pending, s.refreshes)
    }
  }
});
const grid = createGrid('#orders', {
  dataSource: source,
  columns: [{ field: 'id' }, { field: 'name' }, { field: 'amount', type: 'number' }]
});
// source is externally owned; release when no longer needed:
grid.destroy();
source.dispose();
```

Subscribe được gọi **một lần sau lần đọc đầu tiên được xác minh**, không gọi khi autoBind:false chưa đọc. App chịu trách nhiệm xác thực, kết nối, nối lại và thông báo sau khi server đã commit; nếu có thể bỏ lỡ event giữa lần đọc đầu và mở stream, hoặc khi mất mạng, hãy invalidate ngay lúc kết nối (ví dụ trên) hoặc dùng cursor/replay đã xác minh ở backend. Nếu khởi tạo subscription lỗi, signal bị abort; sửa và tạo nguồn mới. Hàm subscribe trả void hoặc một cleanup đồng bộ; signal và cleanup được kích hoạt khi dispose, kể cả đổi Grid source do Grid sở hữu. Không dùng thông báo chứa URL, dữ liệu khách hàng hoặc field patch làm đầu vào cập nhật.

| API | Hành vi |
|---|---|
| transport.push: function / object | subscribe nhận `{signal, invalidate(), error(error?)}`. invalidate không nhận dữ liệu. |
| debounceMs | 100–5000ms, mặc định 250; thời gian yên và khoảng cách tối thiểu giữa các lần bắt đầu tự đọc. |
| maxWaitMs | Từ debounceMs đến 30000ms, mặc định max(1200, debounceMs). Giới hạn chờ khi liên tục có event và nguồn sẵn sàng; không vượt qua offline/draft/error/in-flight. |
| getPushState() | Bản sao status disabled, waiting, idle, pending, paused, refreshing, error; disposed trong callback cuối. pending chưa được lần đọc xác minh bao phủ; refreshes đếm chu kỳ tự đọc thử, không phải số HTTP request (trang cuối bị xóa có thể đọc trang hợp lệ lần hai). |
| onStateChange | Nhận trạng thái tách khỏi nội bộ, không cố định mỗi pha trung gian nếu hoàn thành ngay. |
| holdPush() | Trả hàm release idempotent. Chỉ hoãn tự đọc. Gọi trước khi chỉnh sửa ngoài Grid; nếu đang tự đọc, chờ hoàn tất trước khi mở editor. |
| retryPush() | Chỉ yêu cầu thử lại invalidation đang chờ; không tự tạo lại kết nối và không gửi transaction. |
| remotePushEnabled / isPushRefreshing() | Trạng thái opt-in và chu kỳ tự đọc hiện tại. |

Grid native tự giữ khóa hoãn trong editor popup, inline, incell và xác nhận xóa; nhả khi lưu/hủy/đóng/hủy Grid. Nguồn batch/HTTP CRUD chỉ tự đọc khi không còn draft, commit đang chạy, receipt mơ hồ, hoặc trạng thái cần giải quyết. Offline thì hoãn; khi reconnect, một lần đọc thường đã xác minh bắt đầu sau invalidation có thể bao phủ tín hiệu. Nếu event đến trong lúc đọc, tối đa một yêu cầu tiếp nối được gộp; query mới hủy kết quả cũ. Không tự đọc khi app dùng setQuery(...,{read:false}) và chưa bind lại. Đọc lỗi hoặc bị veto dừng tự thử lại kể cả event liên tục; người dùng Retry hoặc một lần đọc thường thành công mới mở lại. Không tự retry receipt hay discard draft. App cần duy trì kiểm tra quyền/tenant và optimistic concurrency ở backend.

## Phạm vi và tương thích

Hỗ trợ ordinary server record paging (all server flags), gồm lọc/sắp xếp/nhóm/tổng hợp, read-only hoặc atomic remote batch hoặc HTTP CRUD đã cấu hình, offline exact-page cache. Mặc định invalidation mode không dùng với Grid virtual, logical groupPaging hoặc bounded clientReadLimit; cấu hình không tương thích bị từ chối. Alpha.216 cung cấp mode revision riêng cho complete all-client bounded collection. Khi nhiều Grid chia sẻ cùng nguồn, mỗi editor giữ một hold, chỉ đọc khi tất cả nhả. Local pushCreate/Update/Destroy/Insert/Move giữ nguyên và phát event push theo hành vi cũ; đọc lại trang từ server sử dụng change action push chứ không phát event với danh sách bản ghi bị thay đổi suy đoán.

Đối chiếu [Kendo DataSource transport](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/transport): native này dùng invalidation, không áp dụng trực tiếp model được đẩy tới client như Kendo. Không có SignalR riêng, jqXHR hoặc Kendo ObservableObject; transport và push APIs vẫn ghi partial trong bảng đối chiếu.

Demo **Đơn hàng trực tiếp** chạy bằng dữ liệu mẫu độc lập trên Pages (không kết nối API thật). Kiểm thử riêng dùng SSE + HTTP loopback thực, oracle độc lập; desktop Chromium và giả lập điện thoại cảm ứng, chưa đo thiết bị thật.

## Alpha.214: direct authorized complete collection deltas

The three native methods `pushCreate(rows, proof)`, `pushUpdate(rows,{revision:proof,upsert:true})`, `pushDestroy(refs,proof)` accept a caller-attested revision pair only with a settled, fully verified bounded all-client HTTP collection (`serverPaging:false`, `clientReadLimit:1..9999`, no server operations). Proof has exactly own `baseRevision` matching the current complete collection and distinct `revision`, nonrepeating provider tokens. Caller must authenticate and sequence server events; this is not server authorization or cryptographic proof. No outbound read/write, no draft, exact projected totals and page clamp, stale/no proof fails closed. On missing event/gap/read error or mixed/server-paged collection, refresh authoritative data instead. Local default unchanged.

Alpha.215 adds complete source `pushInsert(index,rows,proof)`, `pushMove(index,refs,proof)`, `pushMoveAt(index,refs,proof)`. Source index uses original collection, not current visible page; final move position excludes removed items. Numeric/numeric legacy form unchanged; use array or explicit `pushMoveAt` for numeric ID. Expanded logical groups and exact aggregates recompute without transport, stable surviving UID and page clamp. Recent 256 accepted push tokens reject replay reuse; provider must issue nonrepeating tokens and handle gaps. No-op does not advance revision; refresh if provider advanced.

## Alpha.216: app-owned revision transport

```ts
const source = new DataSource<Order>({
  serverPaging:false, clientReadLimit:999,
  transport:{read:{url:'/api/entire-authorized-collection',method:'GET'},
    push:{mode:'revision',subscribe(ctx){
      const stream=new EventSource('/api/authorized-collection-events');
      stream.onmessage=e=>{void ctx.apply(JSON.parse(e.data));};
      stream.onerror=()=>ctx.error('Disconnected');
      ctx.signal.addEventListener('abort',()=>stream.close(),{once:true});
      return ()=>stream.close();
    }}}
});
```

App must authenticate payload and ensure revision sequence; example assumes server scopes and validates messages. Typed `DataPushDelta<Order>` kinds create/update/destroy/insert/move, with exact `revision:{baseRevision,revision}`. `ctx.apply` true only if committed; false on stale/gap/malformed/held/in-flight/unsupported mode triggers coalesced read, not guessed rows. Updates default append-on-missing for this new stream path; pass `upsert:false` for strict, and complete record data when creating unknown IDs. Direct update retains strict default. Never write through the event stream. The push event includes detached before-delete/after-change records, typed IDs, real sender/this, exact optional revision metadata, canonical create/update/destroy plus native move. Invalidation does not emit guessed items. Default ordinary server-page invalidation unchanged; explicit mode revision requires verified complete bounded all-client collection; no virtual/mixed/server-paged delta. App owns auth/reconnect; on reconnect invalidate to close gaps. Dispose aborts and cleans once. Transport umbrella remains partial because proprietary jqXHR/Observable Model/SignalR and other options aren't copied.
