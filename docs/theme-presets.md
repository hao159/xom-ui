# Appearance presets: 8 phong cách

Các preset Xóm UI là **thiết kế CSS nguyên bản lấy cảm hứng từ design system công khai**. Đây không phải tích hợp React/Tailwind, không có mã nguồn, logo, icon hoặc tài sản của các thư viện đó, không cam kết pixel-perfect hay API tương thích. Không cần dependency mới.

| Preset | Phong cách | Hình học và cấu trúc |
|---|---|---|
| `xom` | Xóm Classic | Teal, đường kẻ rõ và mật độ cân đối. |
| `shadcn` | Shadcn-inspired | Trung tính đen-trắng, radius vừa, header cùng nền, hàng không sọc, đường ngang. |
| `heroui` | HeroUI-inspired | Bo lớn, nền field mềm, chip tonal, khoảng cách cân đối và bóng nhẹ. |
| `material` | Material-inspired | Nền tonal tím ấm, nút tròn, nét chân input, bảng ít đường kẻ. |
| `antd` | Ant Design-inspired | Xanh enterprise, font nhỏ hơn, density compact, viền bảng, cell thông tin gọn. |
| `fluent` | Fluent-inspired | Neutral, bo góc nhỏ, Segoe UI fallback, nét focus ở chân control. |
| `bootstrap` | Bootstrap-inspired | Xanh công việc, accent rõ, hàng sọc vừa, form viền và vòng focus mềm. |
| `daisyui` | daisyUI-inspired | Nền kem/cam trong sáng tối, nút đậm, bo lớn và bảng có đường kẻ. |

Mỗi preset có Light/Dark/System; không chỉ đổi màu mà còn đổi font, độ bo, mật độ, nút, nền header/toolbar/field, sọc dòng, chiều dày nét ngăn cột và bóng đổ. Các lựa chọn định dạng không thay đổi rowHeight của local/remote virtual Grid. Các CSS override chỉ chạy khi một theme đã được bật. Từ v0.4.1, cả tám preset cân lại khoảng cách: cột ngang thoáng hơn, giảm padding dọc, nút và hàng không virtual gọn hơn. HeroUI mặc định chuyển từ spacious sang comfortable, vẫn giữ hình dáng và palette riêng.

## Chọn và tùy chỉnh từ jQuery / npm

```js
// Classic browser, window.XomUI
XomUI.setTheme({ preset: 'shadcn', mode: 'dark' });
const list = XomUI.getThemePresets();
console.log(list.map(p => [p.id, p.name, p.light.accent, p.dark.accent]));
XomUI.setTheme({
  preset: 'heroui',
  mode: 'system',
  tokens: { density: 'compact', radius: 12 },
  dark: { accent: '#bba4ff' }
});
console.log(XomUI.getTheme().preset); // heroui
```

```ts
import $ from 'jquery';
import {install,getThemePresets,setTheme, type ThemePreset} from '@hao159/xom-ui';
import '@hao159/xom-ui/style.css';
const profiles = getThemePresets();
const selected: ThemePreset = profiles[0].id;
await install($,{theme:{preset:'antd',mode:'dark'}});
setTheme({preset:selected,mode:'light'});
```

CommonJS và convenience entry `@hao159/xom-ui/jquery` có cùng API. `getThemePresets()` an toàn khi SSR; trả danh sách bất biến gồm id, tên, mô tả và thông tin preview hai mode. `getTheme()` bổ sung `preset` bên cạnh mode, resolvedMode và tokens. Nếu không chọn preset, `xom` là mặc định; cách dùng `setTheme('dark')` / `setTheme('light')` cũ giữ nguyên Classic.

CSS-only (không cần JS, không đọc storage):

```html
<html data-xom-ui-theme="system" data-xom-ui-preset="shadcn">
```

Khi gọi API, theme được áp dụng theo document để popup mount vào body cùng palette. `resetTheme()` phục hồi cả hai attribute trước đó; không sửa layout/body, không tự lưu lựa chọn. Đổi preset bằng API để đảm bảo các override đi cùng. Palette override được kiểm tra trước khi áp dụng; xem [tài liệu theme](theme.md).

## Nguồn tham khảo công khai

- [shadcn/ui – Theming](https://ui.shadcn.com/docs/theming): token ngữ nghĩa, nền trung tính, radius nhất quán.
- [HeroUI – Theming](https://heroui.com/en/docs/react/getting-started/theming): token field mềm, hover và tùy chỉnh.
- [Material Design 3 – Shape](https://m3.material.io/styles/shape/overview-principles) và [Material UI – Palette](https://mui.com/material-ui/customization/palette/): tonal color, thang độ bo, hình dạng.
- [Ant Design – Customize Theme](https://ant.design/docs/react/customize-theme/): token doanh nghiệp, kết hợp dark/compact.
- [Fluent 2 – Design Tokens](https://fluent2.microsoft.design/design-tokens) và [Color](https://fluent2.microsoft.design/color/): màu trung tính, accent có chủ đích, typography/focus.
- [Bootstrap – Color Modes](https://getbootstrap.com/docs/5.3/customize/color-modes/) và [Tables](https://getbootstrap.com/docs/5.3/content/tables/): bảng sọc, chế độ màu.
- [daisyUI – Themes](https://daisyui.com/docs/themes/): palette cá tính, radius và màu ngữ nghĩa tùy chỉnh.

## Demo / nghiệm thu

```sh
npm run build
npm run demo
# http://localhost:4173/demo/theme.html
node --test tests/theme-browser.test.mjs tests/theme-presets.test.mjs tests/theme-density.test.mjs
npm run test:types
npm run test:package
```

Theme Studio dùng Grid thực và 6 Core widget thực, đổi profile tại chỗ. Test kiểm 16 cặp preset/mode, các cặp foreground/background, focus/selection, popup, tùy chỉnh, System và trạng thái giữ nguyên. Test 390px là viewport mô phỏng Chromium, không phải iPhone vật lý. Không chứng nhận WCAG đầy đủ; chưa kiểm Safari, Firefox hoặc stylesheet ứng dụng ngoài.
