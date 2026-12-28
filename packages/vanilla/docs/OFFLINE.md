# Remote offline cache (read-only)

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
- Grid hiển thị nhãn ngoại tuyến/chưa xác minh, số dòng theo bản lưu cuối; không cho đổi query trực tiếp trên Grid, sửa/xóa/thêm hoặc export. DataSource có thể đổi descriptor bằng API, lúc đó chỉ hiện cache nếu khớp. Không hỗ trợ virtual hoặc grouped remote cache. Không cache kết quả query nhóm.
- `online(true)` xóa màn cache và kích hoạt read mới; `fetch()` chờ request đang chạy. Trạng thái offline là do ứng dụng chọn, không tự suy đoán từ navigator.onLine. Khi reload muốn start offline, gọi online(false) trước khi bind Grid.
- Đây mới là read-only offline cache: **chưa có** offline create/update/delete, setter offlineData và journal đồng bộ tự động sau reconnect. Không tự replay giao dịch. Remote atomic batch vẫn dùng receipt riêng và không vào offline khi có draft.

Demo: `npm run demo` → `/demo/offline.html`. Dữ liệu mẫu, có nút offline, reconnect, reload trong chế độ offline, clear cache.
