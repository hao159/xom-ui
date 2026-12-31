# Adaptive — bộ chọn thích ứng

DatePicker, DateTimePicker, DropDownList, MultiSelect, AutoComplete và ComboBox có thể mở dạng hộp thoại native trên màn hình nhỏ. Demo: `demo/adaptive.html`.

```js
const city = createDropDownList('#city', {
  adaptiveMode:'auto',
  adaptiveTitle:'Chọn địa điểm',
  adaptiveSubtitle:'Gõ để tìm hoặc chọn một dòng.',
  items:[{value:1,label:'Hà Nội'},{value:2,label:'TP. Hồ Chí Minh'}]
});
```

- `adaptiveMode:'none'` (mặc định): popup neo như trước. `'auto'`: khi viewport ngang không quá 768 CSS px và trình duyệt có native HTMLDialogElement.showModal, mở toàn màn hình khi rộng không quá 500px, và từ mép dưới ở 501–768px. Rộng hơn hoặc thiếu native dialog dùng popup neo.
- Focus hoặc click vào chính ô nhập và nút mở đều dùng giao diện thích ứng. Tiêu đề mặc định lấy tên accessible của ô nhập; `adaptiveTitle` và `adaptiveSubtitle` là text thuần, không HTML.
- Trong dialog vẫn là ô nhập thật, chip, lịch, danh sách và validation cũ, không nhân đôi ô nhập/form field. Tìm kiếm debounce, remote range, chọn bằng bàn phím/cảm ứng và nhập ngày strict vẫn giữ nguyên.
- Native modal làm nền inert, không dùng mô phỏng aria-modal. Tab đi trong dialog; Escape, nút Đóng hoặc chạm ngoài bảng đóng lại. Khi đóng, các node trở lại đúng widget; choice trả focus về ô nhập, date ưu tiên nút/ô vừa mở. Dialog lồng trong một dialog khác vẫn hoạt động.
- Khi xoay thiết bị trong vùng adaptive, bảng tự chỉnh chiều cao. Khi vượt ngưỡng desktop, đóng dialog; mở lại dùng popup thường. Hỗ trợ VisualViewport khi có để hạn chế bàn phím ảo che bảng. Kiểm thử Chromium giả lập màn hình/cảm ứng, chưa kiểm chứng bàn phím ảo trên máy thật hay mọi trình duyệt.
- Kích thước/neo popup desktop và autoWidth không chi phối sheet. Mở vẫn áp dụng fade đã cấu hình; đóng modal tức thời để giải phóng nền và focus. Breakpoint và layout là native của Xóm UI, không cam kết giống mọi ActionSheet hay các breakpoint của Kendo.

API public tham khảo hành vi: [Adaptive mode](https://www.telerik.com/kendo-jquery-ui/documentation/controls/dropdownlist/adaptive-mode). Không dùng mã nguồn, asset hoặc ActionSheet thương mại.

### Forced adaptive rendering
Use adaptiveMode: 'always' to open native bottom sheets at any viewport size, including desktop, on all six calendar/choice widgets, Grid, nested column menus and pager. Legacy Grid mobile: true maps to 'auto', mobile: 'phone' maps to 'always', mobile: false maps to 'none'; explicit adaptiveMode wins. Native focus restoration suppresses reopening previously focused sibling widgets.

Automatic adaptive calendar/choice inputs occupy the full visual viewport on small screens; medium screens retain the bottom sheet, wide screens use the anchored popup. The same control is moved, not duplicated. Grid content-only menus and forced sheets retain their layout.
