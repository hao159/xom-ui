# Xóm UI · Bộ biểu tượng SVG

52 biểu tượng nguyên bản trên lưới quang học 24×24, nét bo tròn 1,85 px. Không cần font icon, CDN, ảnh tải về hay thư viện icon ngoài. Cùng một đường vẽ cho ba theme Sáng / Tối / Tùy chỉnh.

## JavaScript / npm

```js
import { install, createIcon, iconNames, hasIcon } from '@hao159/xom-ui';
import '@hao159/xom-ui/style.css';
await install();

const button = document.querySelector('#export');
button.prepend(createIcon('file-excel', { size: 18 }));
// Nút vẫn có chữ hoặc aria-label; icon trang trí tự aria-hidden.
button.setAttribute('aria-label', 'Xuất Excel');

const standalone = createIcon('info', { size: 24, label: 'Thông tin' });
document.querySelector('#notice').append(standalone);
console.log(iconNames); // readonly catalog
if (hasIcon('filter')) console.log(createIcon('filter'));
```

## jQuery / script tag

```html
<link rel="stylesheet" href="/dist/hao-ui.css">
<script src="/dist/jquery.min.js"></script>
<script src="/dist/hao-ui.min.js"></script>
```

```js
$('#tools').append(HaoUI.createIcon('search', { size: 20 }));
$('#grid').haoGrid({
  dataSource: [{ id: 1, name: 'Hảo' }],
  columns: [
    { field: 'id' },
    { field: 'name' },
    { command: [
      {name:'edit', text:'Sửa'}, // mặc định biểu tượng bút
      {name:'destroy', text:'Xóa', icon:'trash', iconOnly:true}
    ]}
  ],
  toolbar: [
    'create', 'excel', 'pdf', 'search',
    {name:'preferences', text:'Cài đặt', icon:'settings', iconOnly:true,
      click() { console.log('Preferences'); }},
    {name:'csv', text:'Chỉ chữ', icon:false}
  ]
});
```

- `createIcon(name, options?)` trả về `SVGSVGElement`. Hỗ trợ `size` từ 8 đến 512, `label` khi hình đứng riêng, `className` là danh sách lớp và `document` khi tạo trong DOM khác. Tên phải có trong `iconNames`; tên lạ và kích thước sai sẽ báo lỗi. Không nhận markup, path, URL, HTML hay nội dung icon tùy ý.
- `directional:true` cho phép lật các biểu tượng điều hướng trái/phải khi hướng chữ RTL; icon dọc, dấu cộng và hình chức năng không bị lật.
- Màu mặc định là `currentColor`; chỉnh màu qua CSS hoặc theme, không phải qua chuỗi SVG.
- `iconOnly:true` áp dụng cho lệnh có icon mặc định hoặc được chọn trong catalog; chữ chuyển thành tên truy cập và tooltip. `icon:false` tắt icon mặc định. `iconClass` vẫn hỗ trợ lớp ứng dụng trước đây.
- Grid sử dụng SVG cho phân trang, tăng/giảm thứ tự, lọc, xóa lọc, menu, nhóm và chi tiết, tạo/sửa/xóa/lưu, báo lỗi/thử lại và xuất file. Checkbox giữ phần tử input thật, dấu chọn/indeterminate dùng SVG mask; lựa chọn bằng chuột, phím Space và công nghệ hỗ trợ không thay đổi.

## Widget Core chính thức

DatePicker, DateTimePicker, DropDownList, MultiSelect, AutoComplete, ComboBox dùng nghệ thuật SVG đồng bộ ở lịch, đồng hồ, chevron, tìm kiếm, clear x và nút bỏ chip. Ngày tháng, tìm kiếm popup và danh sách mở muộn cũng dùng bộ nét mới.

Bản đóng gói tự bật phần SVG Core qua CSS có phạm vi trên các lớp widget được hỗ trợ và popup lịch/danh sách liên quan. DOM, ARIA, tên icon và bộ đăng ký gốc của Core giữ nguyên. Không sửa code vendor hoặc thay biểu tượng toàn bộ thư viện. Khi đã có Core riêng trong ứng dụng, mặc định giữ nguyên artwork bên ngoài; muốn áp dụng kiểu Xóm UI thì bật rõ ràng:

```js
await install(window.jQuery, {coreIcons: true});
// Hoặc bản script tag:
HaoUI.applyCoreIcons(true);
// Hoàn tác artwork các widget; giữ nguyên dữ liệu và vòng đời.
HaoUI.applyCoreIcons(false);
```

Các mask là SVG data URL cố định sinh từ catalog, không tải tài nguyên qua mạng. Nếu chính sách CSP cấm SVG data URL hoặc môi trường không hỗ trợ CSS mask, có thể giữ biểu tượng Core gốc bằng `coreIcons:false` / `applyCoreIcons(false)`. Đối với checkbox Grid, đánh dấu <code>&lt;html data-hao-native-checkboxes="true"&gt;</code> nếu CSP không cho phép mask data URL; checkbox dùng hình gốc của trình duyệt. Chế độ forced-colors cũng dùng checkbox và icon Core gốc để tương thích độ tương phản. Nút chọn và chỉ báo của native HTML select, input date/time/search do trình duyệt vẽ, không phải thành phần Core; chúng không bị thay bằng icon giả.

## Demo và kiểm tra

```sh
npm run build
npm run demo
# http://127.0.0.1:4173/demo/icons.html
node --test tests/grid-icons.test.mjs
```

Demo có catalog, Grid thực sự thao tác được, 6 widget Core, theme Sáng/Tối và Lục Ngọc. Bộ kiểm thử Chromium xác nhận hình SVG, nhãn truy cập, tương tác Grid, phân trang, chọn dòng, chỉnh sửa, lọc, nhóm và chi tiết, theme, RTL artwork, trải nghiệm 390px, popup và opt-out. Không đồng nghĩa kiểm thử đầy đủ trên Safari/iOS hoặc mọi widget Core ngoài sáu widget chính thức.
