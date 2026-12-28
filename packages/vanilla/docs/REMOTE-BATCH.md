# Remote batch editing — Alpha.4

Chỉnh sửa nhiều trang rồi lưu trong **một giao dịch**. Xóm UI không thể tự bảo đảm atomicity của cơ sở dữ liệu từ JavaScript; ứng dụng phải cung cấp contract transaction thật ở backend. Demo HTTP dưới đây là fixture một process với dữ liệu giả trong bộ nhớ, không phải API production.

## Khởi tạo

```ts
import { DataSource, createGrid } from '@hao159/xom-ui-vanilla';

async function post(url, payload, signal) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload), signal
  });
  if (!response.ok) throw new Error('Không xác nhận được phản hồi máy chủ');
  return response.json();
}
const ds = new DataSource({
  batch: true,
  pageSize: 20,
  read: (query, signal) => post('/orders/read', query, signal),
  commitBatch: (request, signal) => post('/orders/atomic-batch', request, signal)
});
const grid = createGrid('#orders', {
  dataSource: ds,
  columns: ['id', 'name', { field: 'amount', type: 'number' }],
  editable: {
    mode: 'incell',
    create: () => ({ id: newStableId(), name: '', amount: 0 })
  }
});
```

Ứng dụng tạo stable ID hợp lệ, không trùng. Không dùng đồng thời `editable.save/remove` per-row để mô phỏng atomic batch. Với remote, bật `batch:true` **và** cung cấp `commitBatch`. Grid hỗ trợ paged nonvirtual, popup/inline/incell. Virtual remote batch chưa hỗ trợ; constructor từ chối thay vì giả vờ an toàn.

## Read contract

```json
{"data":[{"id":1,"name":"Đơn 1","amount":100}],"total":60,"aggregates":{"amount":{"sum":183000}},"revision":"v42"}
```

`revision` là token opaque, tối đa 256 ký tự, xác định cùng snapshot với rows, count, group và aggregates. Mọi mutation ảnh hưởng dataset phải đổi revision. Page phải có đúng các stable ID duy nhất. Nếu cung cấp group metadata, group leaf IDs phải khớp đúng page, không được trả lại toàn bộ tập đã lọc trong mỗi page. Không được đọc cột/total ở hai revision hoặc trả stale replicas sau commit. `DataSource.snapshot` là dữ liệu **đã lưu**. Không chỉnh total, group, sort, aggregates hoặc phân trang bằng phép toán local chưa được server xác nhận. Sau commit xóa hết trang cuối, read xác minh sẽ chuyển sang trang cuối mới.

Bản nháp được giữ riêng theo ID và có thể qua các trang cùng revision. Grid hiện overlay hàng sửa, đánh dấu pending delete, liệt kê thêm/sửa/xóa trong khay bản nháp; bản ghi mới chưa có trong phân trang đến khi commit. Không sắp xếp, lọc hoặc tính tổng lại từ draft; đó là chủ ý. `getDraft(id)` trả draft; `get()/at()/view()` trả committed snapshot. Xuất dữ liệu bị chặn khi vẫn có remote draft.

## Atomic write contract

Request được freeze tại lần gọi `sync()` đầu tiên:

```json
{
  "requestId": "ea173905d8c241f8b2b5df32861d6790",
  "baseRevision": "v42",
  "operations": [
    {"kind": "update", "id": 1, "patch": {"amount": 125}},
    {"kind": "create", "row": {"id": 901, "name": "Đơn mới", "amount": 9}},
    {"kind": "delete", "id": 2}
  ]
}
```

Response xác nhận, cùng requestId:

```json
{"requestId":"ea173905d8c241f8b2b5df32861d6790","status":"committed","revision":"v43"}
```

`status` chỉ nhận `committed`, `conflict`, `rejected`. Hai trạng thái sau phải có đảm bảo *chưa ghi bất kỳ operation nào*, kèm revision hiện tại; có thể thêm `message`. Provider biểu diễn definitive response bằng JSON này; HTTP/network lỗi không có receipt matching phải coi là chưa rõ kết quả.

Backend chịu trách nhiệm:

1. Xác thực và phân quyền tại từng operation. Kiểm tra ID, allowed fields, validation, limits, tenant, dữ liệu nhạy cảm. Không dựa vào kiểm tra UI.
2. Trong cùng transaction DB, tra receipt theo (tenant, người dùng / client scope, requestId), kiểm tra hash canonical payload. Request ID đã có + payload giống => trả **receipt cũ**; payload khác => từ chối, không áp dụng.
3. Nếu chưa có receipt, lock revision/data, kiểm tra baseRevision, validate toàn lô theo thứ tự; xung đột hoặc bất kỳ lỗi nào => không có ghi nửa chừng. Nếu commit, ghi data, revision mới và receipt bền vững trong cùng transaction. Receipt retention phải dài hơn cửa sổ retry của app.
4. Trả committed receipt chỉ sau DB commit. Nếu client timeout ngay sau commit, retry cùng requestId vẫn trả receipt ban đầu, kể cả khi revision hiện tại đã tăng.

Không gửi mỗi operation một HTTP call độc lập. Không tự động tạo requestId mới khi mất response.

## Vòng đời

| phase | Người dùng có thể làm |
|---|---|
| idle / staged | Sửa dữ liệu đã tải ở cùng revision, thêm/xóa, lưu hoặc hủy |
| syncing | Một request đang xử lý; sync đồng thời dùng cùng Promise |
| uncertain | Thử lưu lại bằng payload/requestId cũ; không chỉnh, không hủy |
| conflict / rejected | Giữ draft để xem; hủy có chủ đích, tải lại, sửa theo dữ liệu mới |
| receipt committed | Xóa draft, read lại authoritative page; lỗi read sau commit không trở thành lỗi ghi |

`ds.applyBatch(ops)` stage nguyên tử cả lô trên client. `grid.saveChanges()` hoặc `ds.sync()` gửi batch. `grid.cancelChanges()` hoặc `ds.cancelChanges()` chỉ bỏ draft khi không có kết quả chưa xác nhận. `ds.getBatchState()`, `ds.pendingCount()`, `ds.getChanges()`, `ds.getDirtyIds()`, `ds.getDraft(id)` đọc trạng thái.

Không tự lưu draft lên localStorage. Nếu ứng dụng cần survive reload, lưu `ds.getPendingTransaction()` theo chính sách bảo mật của ứng dụng sau uncertain (trước khi hủy instance), tạo remote source mới cùng identity/backend, gọi `recoverRemoteTransaction(savedRequest)`, rồi người dùng chủ động gọi sync lần nữa. Recover không gửi mạng tự động, không đổi requestId. Khi revision khác, UI không phủ giá trị có thể lỗi thời lên committed data. Request có thể chứa dữ liệu nghiệp vụ riêng tư; bảo vệ và xóa sau xác nhận.

## Chạy test thật

Tại `packages/vanilla`:

```bash
npm ci
npm run build
npm run demo:remote-batch
npm run test:remote-batch
```

Demo local HTTP (không phải static GitHub Pages). Tests gọi HTTP thật vào fixture: stage nhiều page, roll back batch không hợp lệ, commit đúng một lần khi response mất hoặc receipt sai, retry cùng payload, requestId reuse, conflict 2 clients, recover sau dispose, popup constructor rejects virtual, Chromium UI edit/create/delete/commit/retry/conflict/cancel trên desktop và thao tác chuyển trang mobile emulation. Chưa kiểm thử DB production hoặc thiết bị vật lý.
