# Xóm UI: Light / Dark / System và giao diện tùy chỉnh

Xóm UI thêm hệ màu độc lập, sử dụng biến màu của Default Theme chính thức dành cho Core Apache-2.0 và CSS tự viết cho Xóm Grid. Tất cả là mã CSS/JS, không có tài sản Kendo thương mại.

## Dùng nhanh với jQuery

Sau khi nạp `xom-ui.css`, jQuery và `xom-ui.min.js`:

```html
<link rel="stylesheet" href="/dist/xom-ui.css">
<script src="/dist/jquery.min.js"></script>
<script src="/dist/xom-ui.min.js"></script>
<script>
  XomUI.setTheme('dark');
  // 'light' | 'dark' | 'system'
  $('#orders').xomGrid({ dataSource: [{id:1, name:'Hà Nội'}], columns:['id','name'] });
  $('#date').kendoDatePicker({ format:'dd/MM/yyyy' });
</script>
```

**Không gọi setTheme:** mặc định giữ nguyên giao diện và cấu hình trang cũ. Chủ đề chỉ áp dụng khi được chọn.

## Dùng với npm (ESM, TypeScript)

```ts
import $ from 'jquery';
import { install, setTheme, getTheme, resetTheme, type ThemeOptions } from '@hao159/xom-ui';
import '@hao159/xom-ui/style.css';

const runtime = await install($, { theme: 'system', culture:'vi-VN' });
setTheme({mode:'dark', tokens:{accent:'#9cdbdf', radius:12, density:'compact'}});
console.log(getTheme()); // {mode, resolvedMode, tokens}
runtime.setTheme('light'); // cùng API
resetTheme(); // phục hồi các khai báo trước khi gọi API
```

CommonJS có cùng các hàm `require('@hao159/xom-ui')`; cửa ngõ `@hao159/xom-ui/jquery` cũng export các hàm theme. Import bên SSR không truy cập DOM; setTheme cần document, getTheme trả null khi chưa có theme. Đối với app build CSS riêng, stylesheet `@hao159/xom-ui/grid.css` cũng chứa theme Grid.

### Chọn màu, font, kích thước

```ts
const config: ThemeOptions = {
  mode:'system',
  tokens:{accent:'#7050ca',radius:14,fontSize:15,fontFamily:'Arial, sans-serif',density:'comfortable'},
  light:{surface:'#ffffff',surfaceAlt:'#f5f4fa',text:'#1d2841',muted:'#4c5d73'},
  dark:{accent:'#c0a9ff',surface:'#182434',surfaceAlt:'#223247',text:'#edf3fa',muted:'#b7c6d8'}
};
setTheme(config);
```

- `tokens` áp dụng vào mode được chọn nếu Light/Dark, hoặc cả hai mode nếu System. `light` và `dark` ghi đè các giá trị tương ứng.
- Mỗi lần `setTheme` thay thế toàn bộ bộ tùy chỉnh trước, không tích lũy. Nếu chỉ muốn đổi một token, giữ lại các token dự án cần hoặc truyền config đầy đủ.
- `system` theo media query `prefers-color-scheme`. Không cần listener riêng hay khởi tạo lại widget, kể cả khi popup đang mở.
- API không dùng localStorage, cookie, server hay tự học lựa chọn. Ứng dụng tự quyết định lưu cấu hình ở đâu và lúc nào.
- `resetTheme()` phục hồi attribute và các CSS custom properties mà API đã thay; không ghi đè một property đã được app sửa sau đó. Không xóa một theme HTML khai báo sẵn nếu API chưa từng chạy.

| Token | Phạm vi |
|---|---|
| accent | Màu chủ đạo của nút, selection, dấu báo và tương tác. |
| surface, surfaceAlt | Hai mặt nền chính: Grid, header, control, menu, calendar, popup. |
| text, muted, border | Chữ, chữ phụ, đường kẻ và viền. |
| danger, warning, success, info | Các trạng thái lỗi, chỉnh sửa, cảnh báo và màu ngữ nghĩa Core. |
| fontFamily | Danh sách font CSS có tên/phẩy/quote bình thường; không dùng hàm CSS. |
| fontSize | 12–20 px. |
| radius | 0–24 px; bo control được tính theo tỷ lệ của radius. |
| density | compact (30px), comfortable (34px), spacious (38px): chiều cao tối thiểu control desktop. Hàng Grid giữ khoảng ngang thoáng hơn khoảng dọc; nội dung dài / font lớn được phép mở rộng. |

Color token phải là màu đục `#RGB` hoặc `#RRGGBB`. API từ chối màu chữ/chữ phụ có độ tương phản dưới 4,5:1 trên hai nền, màu sai cú pháp, giá trị font/radius/density ngoài giới hạn và cấu hình không biết, trước khi thay đổi DOM. Tự tính màu chữ trên nút chính, màu dấu báo/viền và màu hover/selected. Đây là kiểm tra các cặp màu token và trạng thái đã nghiệm thu, không phải chứng nhận WCAG cho mọi layout hoặc custom CSS.

## CSS-only / tích hợp giao diện riêng

Chỉ cần đặt attribute trên HTML (không cần JS):

```html
<html data-xom-ui-theme="system">
```

Khi theme đã được bật, ứng dụng có thể dùng biến `--xom-ui-surface`, `--xom-ui-surface-alt`, `--xom-ui-text`, `--xom-ui-muted`, `--xom-ui-border`, `--xom-ui-accent`, `--xom-ui-accent-text`, `--xom-ui-on-accent`, `--xom-ui-radius`, `--xom-ui-font-family`, `--xom-ui-font-size` để thiết kế layout riêng:

```css
.my-app-panel {
  background: var(--xom-ui-surface, #ffffff);
  color: var(--xom-ui-text, #182534);
  border: 1px solid var(--xom-ui-border, #d2dce7);
  border-radius: var(--xom-ui-radius, 8px);
}
```

Các token CSS có thể ghi đè bằng stylesheet của app (ví dụ trên HTML với selector có specificity tương đương hoặc inline style); nếu đổi trực tiếp màu chủ đạo, cần đổi các màu dẫn xuất/on-accent tương ứng. Dùng `setTheme` để tính chúng tự động. `getTheme` mô tả token của API hoặc mặc định HTML, không đọc lại các override CSS tùy ý của app.

**Phạm vi:** một theme cho một document. Core popup thường mount dưới body, do đó cùng palette được áp dụng cả popup đã mở. Theme không thay font, background, layout hay color-scheme của body/HTML do app sở hữu; shell của demo dùng CSS riêng. Các widget Kendo khác trong cùng document cũng có thể kế thừa token Core; nếu app cần tách biệt dùng iframe/document riêng. Không giả lập theme per-widget, vì dễ làm popup khác màu khi mount ra ngoài container. Virtual scrolling giữ nguyên rowHeight do Grid cấu hình; density chỉ thay các control/header/pager và hàng không virtual. Cỡ control quan trọng ở mobile được giữ tối thiểu 44px; các ô ngày trong calendar và nút header nhỏ tuân theo cấu trúc riêng, chưa chứng nhận accessibility toàn diện.

## Demo & kiểm thử

```sh
npm run build
npm run demo
# Mở http://localhost:4173/demo/theme.html
node --test tests/theme-browser.test.mjs
npm run test:types
npm run test:package
```

Theme Studio có 3 mode, 5 swatch + custom accent, 3 density, radius, font size/family và mã API. Demo có Grid CRUD, 4 form widget và các trạng thái disabled/readonly/invalid. Test Chromium thực ở desktop/mobile, chuyển theme khi widget đang mở, reset không xóa khai báo app, các API typed và SSR. Ảnh chụp lấy từ trang demo chạy thật, dữ liệu giả. Không dùng dữ liệu production. Chưa kiểm Firefox, Safari/iOS vật lý, high contrast toàn bộ hoặc thiết kế CSS riêng của ứng dụng.

## Phong cách có sẵn

Xem [8 appearance presets](theme-presets.md) và API `getThemePresets()` để chọn thêm phong cách thiết kế.
