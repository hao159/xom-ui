# Grid · Cấu hình nhóm và tổng đã xác minh

Native alpha.132 · Xóm UI độc lập, không jQuery/Kendo runtime dependency.

Thêm cấu hình dạng object cho grouping, tổng theo cột và footer thật. Dùng cùng DataSource, bộ lọc, paging, sort và lifecycle hiện có. Không sửa trực tiếp các group descriptors người gọi đã khai báo.

```ts
import { DataSource, createGrid } from '@hao159/xom-ui-vanilla';
import '@hao159/xom-ui-vanilla/style.css';

interface Order { id: number; city: string; status: string; amount: number }
const source = new DataSource<Order>({
  pageSize: 20,
  read: async (query, signal) => {
    const response = await fetch('/api/orders', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(query), signal
    });
    if (!response.ok) throw Error('Không tải được đơn hàng');
    return response.json();
  },
  aggregate: [{ field: 'amount', aggregate: 'sum' }]
});

createGrid<Order>('#orders', {
  dataSource: source,
  groupable: {
    enabled: true,
    sort: { dir: 'desc' },
    messages: { empty: 'Kéo cột vào đây', add: 'Thêm nhóm' },
    footer: true, showFooter: true
  },
  columns: [
    { field: 'id', groupable: false, aggregates: ['count'] },
    { field: 'city' },
    { field: 'status', groupable: { sort: { dir: 'asc' } } },
    { field: 'amount', type: 'number', groupable: false,
      aggregates: ['sum', 'average'],
      groupFooterTemplate: ({ values, count }) =>
        `Tổng ${values.sum ?? '—'} · ${count} đơn`
    }
  ],
  pageable: true
});
```

## Tùy chọn và thứ tự ưu tiên

- `groupable: {enabled?, sort?: {dir?: 'asc'|'desc'}, messages?, footer?, showFooter?}`. Object bật vùng kéo cột mặc định, trừ khi `groupPanel:false` hoặc toolbar tắt. Giữ nguyên mặc định cũ: boolean/undefined có menu nhóm, panel cần `groupPanel:true`; false hoặc `enabled:false` tắt hành động nhóm của Grid (không đổi nhóm do app đã tạo).
- `columns[].groupable: boolean | {enabled?,sort?:{dir?}}`. Cột có hướng mặc định riêng sẽ ưu tiên trước Grid; không có dùng hướng Grid (asc mặc định). `false`/enabled:false ngăn tạo nhóm từ UI; không cấm dùng cột đó cho phép tổng hợp.
- `messages.empty, caption, add, remove, footer` là chuỗi hiển thị, không HTML. Giới hạn 200 ký tự, không ký tự điều khiển.
- `columns[].aggregates`: các tên count, sum, average, min, max; không trùng; tối đa 256 descriptors trên toàn bộ Grid. Khi kéo/thêm nhóm/menu cột tạo **nhóm mới**, mỗi descriptor mới mang tất cả khai báo aggregates của các cột (kể cả cột ẩn). Hướng, thứ tự và aggregates của nhóm có sẵn không bị ghi đè khi đảo chip, đổi hướng hoặc restore. DataSource có `group` khởi tạo/programmatic nên tự khai báo `aggregates` rõ ràng; không tự sửa một shared source.
- `groupable.footer:true` là tiện ích native bật hàng tổng mặc định. Chỉ cần một `groupFooterTemplate` cũng bật hàng tổng. `showFooter:true` giữ footer khi thu gọn chính group đó; mặc định false. Khi showFooter:true không đặt footer, bật hàng tổng mặc định. Đóng group cha vẫn ẩn toàn bộ nhóm con. Mỗi group đang hiện trên trang có footer riêng, kể cả khi trang chỉ chứa một đoạn trong group lớn.

## Mẫu footer

`GridGroupFooterTemplate<T>` là chuỗi literal hoặc callback đồng bộ nhận `GridGroupFooterContext<T>`: `path` các field/giá trị typed đầy đủ, `count` toàn nhóm, `field` cột hiện tại, `aggregates` nhóm, `values` của đúng cột, `collapsed`. Mỗi context clone riêng. Không đưa cả record ngoài trang vào callback. Các giá trị aggregates chỉ chứa các descriptor được yêu cầu ở cấp nhóm đó; group.count là số record, count aggregate chỉ đếm giá trị không null theo DataSource.

Trả chuỗi bằng textContent hoặc một Node cùng document, mới tạo và chưa gắn vào cây; Node được clone để tránh lấy DOM của ứng dụng. Không thực thi template HTML/string hoặc callback bất đồng bộ. Nếu mẫu lỗi, hàng dùng tổng mặc định đã xác minh, báo `onError`; không thay source. Dùng `values.sum ?? '—'` với nhóm không khai báo sum.

## Hợp đồng local và server

- Local: group metadata đến từ toàn bộ tập sau lọc, trước paging. Chỉ render records trang hiện tại. Đổi trang không đổi count/subtotal của group; lọc thực sẽ tạo metadata mới. Không lấy tổng từ các record đang nhìn thấy. Group header và event mở/đóng trong chế độ footer dùng count toàn nhóm đã xác minh.
- Remote thông thường: mỗi hành động tạo/đổi nhóm dùng query.group với descriptors và đúng một request trong trường hợp bình thường. Server phải trả `groups` có cây tương ứng page (leaves khớp data), **count và aggregates trên toàn nhóm sau lọc**. DataSource kiểm chứng đường dẫn, ID, count bounds, kiểu và sự đầy đủ của aggregate đã yêu cầu; server vẫn chịu trách nhiệm con số chính xác về dữ liệu thật. Nếu thiếu sum/mismatch, trả lỗi tải; Grid không hiện footer giả hoặc tổng page thay thế. Mở/thu gọn nhóm đã tải không cần request riêng cho footers (thêm, bỏ hoặc đổi descriptor vẫn cần server read). Tổng `snapshot.aggregates` toàn query độc lập với tổng nhóm.
- Không thêm mỗi footer vào `data`, `items()` record, tổng records, selection, CSV/Reports hoặc offset/take. Bounded complete remote không cần thêm HTTP khi cache đã xác minh đáp ứng.
- Các cấu hình footer mới chỉ hỗ trợ layout cột nonvirtual conventional record page. Không kết hợp với logical groupPaging, virtual (local/remote) hoặc stacked layout; từ chối rõ khi khởi tạo, thay source/layout không tương thích. Giao thức `groupedRead.includeFooters` cũ không đổi. Sort direction, panel và khai báo aggregates vẫn dùng được nếu các chế độ cũ hỗ trợ group.
- Chưa hỗ trợ custom group comparator, sticky group headers/footers, Kendo string templates, full nested group/header templates, hoặc toàn bộ API thương mại. Ma trận top-level columns/groupable vẫn partial. Không tự nhận full Kendo parity.

Demo local + HTTP: [group-totals.html](../demo/group-totals.html). Bản GitHub Pages dùng fixture trong trình duyệt, không truy cập backend.

Đối chiếu hành vi từ tài liệu chính thức [groupable](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/groupable), [columns](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/columns) và [group aggregates](https://www.telerik.com/kendo-jquery-ui/documentation/controls/grid/grouping/aggregates); hiện thực native và API callback riêng.
