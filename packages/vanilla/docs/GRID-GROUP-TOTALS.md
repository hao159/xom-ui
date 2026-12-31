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

- `groupable: {enabled?, sort?: {dir?: 'asc'|'desc'}, messages?, footer?, showFooter?, stickyHeaders?, stickyFooters?}`. Object bật vùng kéo cột mặc định, trừ khi `groupPanel:false` hoặc toolbar tắt. Giữ nguyên mặc định cũ: boolean/undefined có menu nhóm, panel cần `groupPanel:true`; false hoặc `enabled:false` tắt hành động nhóm của Grid (không đổi nhóm do app đã tạo).
- `columns[].groupable: boolean | {enabled?,sort?:{dir?}}`. Cột có hướng mặc định riêng sẽ ưu tiên trước Grid; không có dùng hướng Grid (asc mặc định). `false`/enabled:false ngăn tạo nhóm từ UI; không cấm dùng cột đó cho phép tổng hợp.
- `messages.empty, caption, add, remove, footer` là chuỗi hiển thị, không HTML. Giới hạn 200 ký tự, không ký tự điều khiển.
- `columns[].aggregates`: các tên count, sum, average, min, max; không trùng; tối đa 256 descriptors trên toàn bộ Grid. Khi kéo/thêm nhóm/menu cột tạo **nhóm mới**, mỗi descriptor mới mang tất cả khai báo aggregates của các cột (kể cả cột ẩn). Hướng, thứ tự và aggregates của nhóm có sẵn không bị ghi đè khi đảo chip, đổi hướng hoặc restore. DataSource có `group` khởi tạo/programmatic nên tự khai báo `aggregates` rõ ràng; không tự sửa một shared source.
- `groupable.footer:true` là tiện ích native bật hàng tổng mặc định. Chỉ cần một `groupFooterTemplate` cũng bật hàng tổng. `showFooter:true` giữ footer khi thu gọn chính group đó; mặc định false. Khi showFooter:true không đặt footer, bật hàng tổng mặc định. Đóng group cha vẫn ẩn toàn bộ nhóm con. Mỗi group đang hiện trên trang có footer riêng, kể cả khi trang chỉ chứa một đoạn trong group lớn.

## Ghim nhóm khi cuộn (Alpha.133)

```ts
groupable: {
  sort: { dir: 'asc' },
  footer: true,
  showFooter: true,
  stickyHeaders: true,
  stickyFooters: true
}
```

- Hai cờ boolean độc lập, mặc định false. `stickyFooters:true` cần `footer:true` (hoặc một `groupFooterTemplate`) để chỉ ghim footer đã xác minh; không tự tính tổng từ trang hiện tại. Cả hai cờ cùng dùng Grid cột nonvirtual conventional record page, local/HTTP; loại trừ virtual, logical `groupPaging`, stacked. Giữ chế độ cũ nếu không bật.
- Ghim chính hàng `tr` của Grid, không nhân bản button hay bản ghi, không phát thêm request hoặc thay đổi `items()`. Khi cuộn qua vùng nhóm, header rời khỏi vùng ghim và footer không vượt qua vùng nhóm tương ứng. Có thể ghim các nhóm lồng nhau theo thứ tự cha–con. Footer của mỗi trang là tổng **toàn nhóm đã lọc** đã xác minh, không phải tổng của đoạn trang.
- Tối đa bốn cấp đang ghim và 4.096 nhóm của trang. Không đủ chiều cao thì ưu tiên header, giữ chỗ cho ít nhất một hàng dữ liệu; giảm cấp ghim hoặc ngừng ghim, các hàng tự nhiên vẫn hiện. Nếu số nhóm vượt giới hạn, giữ layout bình thường và báo giới hạn.
- Nhấp/tap header đang ghim để thu gọn, hỗ trợ focus và Enter; cuộn ngang không làm nút của header đang ghim trượt ra ngoài vùng hiển thị. Dọn trạng thái ghim khi thay truy vấn, lỗi dữ liệu, đổi source, hoặc destroy; không tạo thêm sticky totals không có metadata.
- Điều khiển nhóm có spacing gọn và cân đối: nút icon 32×32 desktop, 44×44 ở mobile, padding ngang lớn hơn dọc; thao tác group chooser, menu và header conventional tối thiểu 44px chiều cao trên mobile. Grouped virtual vẫn giữ row height cố định.

[Demo ghim nhóm local + HTTP](../demo/grid-sticky-groups.html). Đã thử geometry ở Chromium desktop 1280×900 và mobile giả lập 390×844: hai cấp header/footer; đoạn ranh giới; scroll ngang; mouse/tap/Enter; lỗi metadata và đổi trang, không thêm request vì cuộn. Không khẳng định tương đương mọi chế độ Kendo hoặc đã thử Safari/Firefox/điện thoại thật.

## Mẫu footer

`GridGroupFooterTemplate<T>` là chuỗi literal hoặc callback đồng bộ nhận `GridGroupFooterContext<T>`: `path` các field/giá trị typed đầy đủ, `count` toàn nhóm, `field` cột hiện tại, `aggregates` nhóm, `values` của đúng cột, `collapsed`. Mỗi context clone riêng. Không đưa cả record ngoài trang vào callback. Các giá trị aggregates chỉ chứa các descriptor được yêu cầu ở cấp nhóm đó; group.count là số record, count aggregate chỉ đếm giá trị không null theo DataSource.

Trả chuỗi bằng textContent hoặc một Node cùng document, mới tạo và chưa gắn vào cây; Node được clone để tránh lấy DOM của ứng dụng. Không thực thi template HTML/string hoặc callback bất đồng bộ. Nếu mẫu lỗi, hàng dùng tổng mặc định đã xác minh, báo `onError`; không thay source. Dùng `values.sum ?? '—'` với nhóm không khai báo sum.

## Mẫu header và tổng theo cột (Alpha.148)

[Demo đầu nhóm có tổng theo cột](../demo/group-totals.html?headers=1). Mỗi ô tổng nằm trong chính table và đi theo thứ tự cột hiện tại, không phải một bảng/overlay riêng.

```ts
const grid = createGrid<Order>('#orders', {
  dataSource: source,
  columns: [
    { field: 'id', width: 150, aggregates: ['count'],
      groupHeaderColumnTemplate: ({ values }) => `Số đơn: ${values.count ?? '—'}` },
    { field: 'city',
      groupHeaderTemplate: ({ value, count }) => `Khu vực ${value} · ${count} đơn` },
    { field: 'amount', type: 'number', aggregates: ['sum'],
      groupHeaderColumnTemplate: ({ values }) =>
        values.sum == null ? '—' : new Intl.NumberFormat('vi-VN').format(Number(values.sum)) + ' ₫'
    }
  ],
  groupable: true
});
```

- `groupHeaderTemplate`: mẫu của **cột đang được dùng để nhóm**, xuất hiện cạnh nút mở/thu thực của hàng nhóm, kể cả khi cột nhóm bị ẩn. Nếu nhiều cấp, mỗi cấp dùng đúng field nhóm của mình. Ưu tiên cao hơn `groupHeaderColumnTemplate` của **cột đầu tiên đang nhìn thấy**.
- `groupHeaderColumnTemplate`: mẫu tại mỗi cột thực đang nhìn thấy của hàng nhóm. Nếu không có mẫu riêng cho field nhóm, mẫu của cột đầu tiên xuất hiện cạnh toggle; cột còn lại chỉ render mẫu đã cấu hình. Ẩn/hiện, đổi vị trí, resize, ghim trái/phải đều theo cột thật. Cố định nút toggle và focus khi mở/thu bằng chuột, touch, Enter; cột khác không có nút mở nhóm nhân bản. Chỉ hàng header không làm tăng số record, selection, export hoặc page totals.
- `GridGroupHeaderTemplate<T>` là chuỗi literal tối đa 2.000 ký tự hoặc hàm đồng bộ trả chuỗi/Node trình bày phù hợp. `GridGroupHeaderContext<T>`: `kind` (group/column), `path`, `field` (field nhóm), `value` (giá trị typed), `columnField` (field khai báo mẫu), `depth`, `count` toàn nhóm, `aggregates`, `values` của đúng cột khai báo mẫu, `collapsed`. Clone riêng từng callback; không đưa record ngoài trang, không sao chép nhánh nhóm không giới hạn. Chỉ metric mà query.group ở đúng cấp đã yêu cầu; `values.sum ?? '—'` nếu không có. Không suy ra từ data trang.
- Node tách rời cùng document được dựng lại qua tập thẻ trang trí inert có giới hạn độ sâu, kích thước và thuộc tính (text/span/strong/small/định dạng tương tự/SVG nguyên bản đã validate). Không cho script, HTML string, input, link, tải tài nguyên, listener hay custom element. Async bị từ chối, lỗi template báo `onError` và dùng nhãn mặc định hoặc metric thật thay thế. Nếu metadata chưa xác minh, không gọi template và không hiện tổng/count của một phần trang thay thế; khi server trả thiếu metric, DataSource báo lỗi tải. Scope mới và kết quả cũ không trộn.
- Mẫu nhãn `groupHeaderTemplate` đã thử ở local/HTTP conventional, groupPaging local/server, grouped local/HTTP virtual và sticky header conventional. Virtual giữ chiều cao row cố định, label dài bị cắt; không thêm HTTP vì template. Mẫu **theo cột** hỗ trợ conventional local/HTTP và logical groupPaging nonvirtual. Chưa hỗ trợ aligned virtual, stacked hoặc cùng stickyHeaders (row chuyển vị trí và cell pin dễ bị lệch); cấu hình không tương thích bị từ chối trước mount, không giả lập overlay. Sticky footer conventional có thể dùng cùng aligned header. Kendo raw HTML/template expressions, ngữ cảnh items tùy ý, full nested options vẫn partial. Các callback được gọi khi render, không nên gọi mutation/source query trong callback.
- Kết quả server thật vẫn do server chịu trách nhiệm. Test loopback HTTP kiểm tra exact nested path/count/sum bằng fixture độc lập, page nhỏ 4 trên 60 record, lọc 20, thiếu metric, không đọc khi collapse conventional; logical/virtual read bị giới hạn theo protocol, bỏ response cũ dù provider không honor abort. Chromium desktop và mobile giả lập; chưa đo Safari/Firefox hay điện thoại thật.

Đối chiếu [group header](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/columns.groupheadertemplate), [group header column](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/columns.groupheadercolumntemplate) và [group templates](https://www.telerik.com/kendo-jquery-ui/documentation/controls/grid/templates/group-templates). Xóm UI dùng API và cách render native độc lập.

## Hợp đồng local và server

- Local: group metadata đến từ toàn bộ tập sau lọc, trước paging. Chỉ render records trang hiện tại. Đổi trang không đổi count/subtotal của group; lọc thực sẽ tạo metadata mới. Không lấy tổng từ các record đang nhìn thấy. Group header và event mở/đóng trong chế độ footer dùng count toàn nhóm đã xác minh.
- Remote thông thường: mỗi hành động tạo/đổi nhóm dùng query.group với descriptors và đúng một request trong trường hợp bình thường. Server phải trả `groups` có cây tương ứng page (leaves khớp data), **count và aggregates trên toàn nhóm sau lọc**. DataSource kiểm chứng đường dẫn, ID, count bounds, kiểu và sự đầy đủ của aggregate đã yêu cầu; server vẫn chịu trách nhiệm con số chính xác về dữ liệu thật. Nếu thiếu sum/mismatch, trả lỗi tải; Grid không hiện footer giả hoặc tổng page thay thế. Mở/thu gọn nhóm đã tải không cần request riêng cho footers (thêm, bỏ hoặc đổi descriptor vẫn cần server read). Tổng `snapshot.aggregates` toàn query độc lập với tổng nhóm.
- Không thêm mỗi footer vào `data`, `items()` record, tổng records, selection, CSV/Reports hoặc offset/take. Bounded complete remote không cần thêm HTTP khi cache đã xác minh đáp ứng.
- Các cấu hình footer mới chỉ hỗ trợ layout cột nonvirtual conventional record page. Không kết hợp với logical groupPaging, virtual (local/remote) hoặc stacked layout; từ chối rõ khi khởi tạo, thay source/layout không tương thích. Giao thức `groupedRead.includeFooters` cũ không đổi. Sort direction, panel và khai báo aggregates vẫn dùng được nếu các chế độ cũ hỗ trợ group.
- Chưa hỗ trợ custom group comparator, sticky groups trong logical/virtual/stacked mode, Kendo string templates, full nested group/template parity, hoặc toàn bộ API thương mại. Ma trận top-level columns/groupable vẫn partial. Không tự nhận full Kendo parity.

Demo local + HTTP: [group-totals.html](../demo/group-totals.html). Bản GitHub Pages dùng fixture trong trình duyệt, không truy cập backend.

Đối chiếu hành vi từ tài liệu chính thức [groupable](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/groupable), [columns](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/columns), [sticky groups](https://www.telerik.com/kendo-jquery-ui/documentation/controls/grid/grouping/sticky-groups) và [group aggregates](https://www.telerik.com/kendo-jquery-ui/documentation/controls/grid/grouping/aggregates); hiện thực native và API callback riêng.
