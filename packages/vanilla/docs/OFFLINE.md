# Remote offline cache and optional durable editing

```ts
const ds = new DataSource({
  read: loadOrders,
  pageSize: 25,
  offlineStorage: 'orders:tenant-42:user-17:v1'
});
await ds.read();            // store one verified flat page
ds.online(false);           // do not call the network
const cached = ds.offlineData();
ds.online(true);            // schedule a new verified read
await ds.fetch();            // wait for verification
```

Mặc định không lưu dữ liệu vào thiết bị. `offlineStorage` phải bật rõ ràng và chỉ hỗ trợ nguồn remote, Grid nonvirtual. Chuỗi là key localStorage được thêm tiền tố `xom-ui:offline:v1:`; hãy dùng key riêng cho tenant, tài khoản, nguồn và schema. Không lưu dữ liệu nhạy cảm nếu chính sách tổ chức không cho phép. Việc logout cần gọi `clearOfflineData()` và đổi key khi đổi tài khoản. Browser storage không mã hóa, không là ranh giới bảo mật; một script cùng origin hoặc người dùng có thể sửa cache. Cache luôn được xem là chưa xác minh.

Custom adapter dùng `getItem():string|null`, `setItem(value:string):void`, tùy chọn `removeItem():void` để ứng dụng tự quản lý sessionStorage hoặc bộ nhớ. Chỉ dùng adapter đồng bộ trả chuỗi định dạng của thư viện, không dùng Kendo object format; không gửi nội dung cache đi đâu. Cache một trang phẳng đã đọc thành công, gồm query chính xác, records, total cũ, timestamp; Date/undefined được bảo toàn bằng codec có kiểu. Giới hạn 2 triệu ký tự, độ sâu 32, 200k nodes và thời hạn 24 giờ. Cache lỗi/expired không được hiển thị như dữ liệu hợp lệ; quota write lỗi không làm mất kết quả server hiện tại, trang mới chỉ ở bộ nhớ.

- `online(false)` hủy read/window đang chạy, chặn phản hồi muộn và không gửi HTTP mới. Không chuyển offline khi có batch chưa giải quyết. Query khác cache sẽ trả trang trống, không dùng dữ liệu cũ cho bộ lọc hoặc trang khác. Independent reads bị từ chối.
- `snapshot.offline=true`, `settled=false`, `cachedAt` nếu có cache, `offlineStorageError` nếu lỗi. `snapshot.data` có thể dùng để xem, nhưng không được coi là dữ liệu mới. Không có aggregates/revision; `total()`, `get`/UID và xuất dữ liệu chính thức không sử dụng cache. `offlineData()` trả bản sao record của đúng query; `clearOfflineData()` xóa cache.
- Grid hiển thị nhãn ngoại tuyến/chưa xác minh, số dòng theo bản lưu cuối; mặc định không cho đổi query trực tiếp trên Grid, sửa/xóa/thêm hoặc export. DataSource có thể đổi descriptor bằng API, lúc đó chỉ hiện cache nếu khớp. Không hỗ trợ virtual hoặc grouped remote cache. Không cache kết quả query nhóm.
- `online(true)` xóa màn cache và kích hoạt read mới; `fetch()` chờ request đang chạy. Trạng thái offline là do ứng dụng chọn, không tự suy đoán từ navigator.onLine. Khi reload muốn start offline, gọi online(false) trước khi bind Grid.
- Mặc định là read-only offline cache. Muốn sửa ngoại tuyến, bật thêm journal như phần dưới. Không tự replay giao dịch khi mở lại ứng dụng. Remote atomic batch không vào offline khi có draft online thông thường.

Demo: `npm run demo` → `/demo/offline.html`. Dữ liệu mẫu, có nút offline, reconnect, reload trong chế độ offline, clear cache.

## Sửa ngoại tuyến có journal bền vững (opt-in)

```ts
const ds = new DataSource({
  read: readOrders,
  batch: true,
  commitBatch: saveOrdersAtomically,
  offlineStorage: 'orders:tenant-42:user-17:v1',
  offlineEdits: true
});
await ds.read();
ds.online(false);
await ds.update(42, { amount: 160000 }); // durable queued operation, no HTTP
await ds.sync();                       // still queued, no HTTP while offline
ds.online(true);                       // explicit reconnect attempts atomic receipt
await ds.sync();                       // coalesces the same in-flight request
```

Requires existing remote atomic batch contract with a verified server revision and idempotent transaction receipts. Offline edits are explicit, never enabled by the cache alone. For a string cache key the journal uses a separate prefix `xom-ui:offline-journal:v1:`; custom cache adapters must use a separate `offlineJournal` adapter. Use an application-scoped key unique to account, tenant, source and schema. Persisted data is not encrypted or trusted authorization; the server must validate identity, authorization, values, revision and receipt. Use only one writer for each journal key: stale writer detection compares current raw storage before writes but browser localStorage has no atomic cross-tab compare-and-swap. For concurrent sessions, use unique keys or an application-managed transactional adapter.

- Each native create/update/delete/applyBatch validates the cached exact page and writes the full normalized operation journal **before** changing memory. Storage failure rejects without accepting the change. Only stable IDs on loaded rows can update/delete; inserts require caller-provided stable IDs. All changes stay queued, no HTTP or verified totals, `sync` offline does not send. `offlineView()` returns an overlay of pending commands (created rows included, deleted rows omitted); `offlineData()` includes marked records and tombstones. Grid shows draft values and queued create/delete entries; counts and export remain unverified/disabled.
- Opening a source with a valid journal restores it into offline state, including original query, original revision, rows and pending operations. It does not read or send until explicit reconnect. Expired cached pages cannot accept more edits; journal remains recoverable. A corrupt journal blocks initialization without overwriting it. `clearOfflineData` blocks while unresolved journal exists; explicit cancel removes a staged or definitively rejected/conflicted journal only.
- Explicit `online(true)` persists a canonical immutable transaction ID and payload **before** sending; then uses atomic commit and verified refresh. Concurrent sync calls share the request. No unrelated query, mutation or read is allowed while journal unresolved. If the answer is lost, persisted uncertain request must retry exactly the same ID and byte-equivalent JSON after reload; cannot cancel. If receipt succeeds but journal removal fails, conservatively retain uncertainty and retry the same receipt. Conflict/rejection is stored, not auto-retried; caller cancels and refreshes after inspecting the issue. Storage quota or changed journal before send blocks HTTP.
- `hasOfflineChanges()` identifies unresolved journal, `canEditOffline()` tells whether queued edits are currently permitted. An offline source can display stale edits without treating them as server state. Do not clear the account's data until unresolved writes have been explicitly resolved; dispose after logout. No implicit auto-replay on constructor or network event.
- Still partial for Kendo: single flat remote page, explicit atomic provider, no virtual/grouped offline dataset, no arbitrary unvalidated full-dataset replacement.

HTTP fixture with real receipts: `npm run demo:remote-batch` → `/?offlineEdits=1` (or `/?offlineEdits=1&mode=popup`). Try offline edit, create/delete, reopen, reconnect with lost reply, reopen and retry. Fixture only, no production data.

## offlineData() và offlineData(rows): snapshot có dấu thay đổi

Khi bật `offlineEdits`, `offlineData()` trả bản sao của cả trang gốc và bản nháp: bản ghi mới có `__state__:'create'`, sửa có `'update'`, xóa giữ bản ghi gốc và `'destroy'` (tombstone), bản ghi không đổi không có marker. Bản ghi tạo rồi xóa trước khi gửi không còn trong snapshot. Dùng `offlineView()` nếu chỉ muốn hiển thị các bản ghi còn tồn tại, không có tombstone. Read-only mode cũ không thêm marker.

```ts
ds.online(false);
const marked = ds.offlineData();
const row = marked.find(r => r.id === 42);
if (row) {
  row.amount = 160000;
  row.__state__ = 'update';
}
await ds.offlineData(marked);
```

Setter thay thế **toàn bộ bản nháp chưa từng gửi** cho đúng trang đã cache. Không gửi HTTP. Yêu cầu mọi bản ghi gốc đều có mặt, ID ổn định phân kiểu, không trùng, không sửa âm thầm nếu thiếu marker. Xóa cần marker destroy cùng bản ghi gốc; không được xóa bằng cách bỏ hàng. Create cần ID mới. Update so sánh giá trị theo kiểu (Date, number, string…), phải giữ toàn bộ field gốc; dùng explicit undefined nếu provider hỗ trợ. JSON thuần có thể bỏ qua undefined hoặc chuyển Date thành chuỗi, nên giữ array có kiểu khi cần bảo toàn những giá trị này, hoặc dùng provider có codec riêng. Chỉ field thay đổi được chuyển thành patch và kiểm tra schema/readonly. Marker là metadata dành riêng, không gửi vào payload server. Nếu dữ liệu nghiệp vụ có field `__state__`, không bật offline editing trên page đó; dùng offlineView để xem dữ liệu thô, journal cũ vẫn có thể giải quyết.

Toàn bộ snapshot được kiểm tra trước khi ghi durable journal. Lỗi dữ liệu, quota hoặc storage bị đổi giữ nguyên bản nháp trước đó. Setter không chạy online, lúc đang gửi hoặc sau giao dịch chưa xác định/conflict/rejected. Truyền bản gốc không marker để chủ động bỏ bản nháp chưa gửi; không áp dụng cho giao dịch đã gửi. Sau reload getter giữ marker/tombstone và reconnect dùng đúng quy tắc receipt hiện có. Đây là snapshot của **một trang đã cache**, không phải toàn bộ dữ liệu server.

Trong demo HTTP `/?offlineEdits=1`, mở mục “offlineData() · trạng thái bản ghi” để đọc và áp dụng snapshot JSON đơn giản của fixture.
