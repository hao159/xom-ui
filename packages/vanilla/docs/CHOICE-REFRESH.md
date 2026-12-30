# Làm mới lựa chọn mà không đọc lại dữ liệu

DropDownList, MultiSelect, AutoComplete và ComboBox dùng chung cơ chế refresh. Từ alpha.129, có thể yêu cầu vẽ lại danh sách đã tải mà không đọc lại nguồn, không cấp phát query mới và không xoá trạng thái lọc/cuộn hiện tại.

```ts
import { createDropDownList, type ChoiceRefreshMode } from '@hao159/xom-ui-vanilla';
let displayUnit = 'kg';
const mode: ChoiceRefreshMode = 'repaint';
const products = createDropDownList('#product', {
  refreshMode: mode,
  items: [{ value: 1, label: 'Gạo' }, { value: '1', label: 'Nếp' }],
  itemTemplate: item => `${item.label} · ${displayUnit}`
});
displayUnit = 'bao';
await products.refresh();         // vẽ lại popup từ dữ liệu đã tải
products.repaint();              // vẽ lại đồng bộ, không đọc
await products.refresh({read:true});  // đọc lại nguồn có chủ đích
```

## Chọn chế độ tương thích

| API | Hành vi |
|---|---|
| `refresh({read:false})` | Chỉ redraw những mục đã tải, header nhóm và mẫu footer. |
| `repaint()` | Cơ chế redraw đồng bộ tương đương. |
| `refreshMode:'repaint'` và `refresh()` | Chế độ phù hợp với hành vi refresh được mô tả trong Kendo. |
| `refreshMode:'reload'` (mặc định) / `refresh()` không cấu hình | Giữ hành vi Xóm UI cũ: đọc lại term/trang hiện tại và phân giải nhãn ID chưa biết. |
| `refresh({read:true})` | Buộc đọc lại bất kể cấu hình. |

Giữ mặc định cũ để không làm hỏng ứng dụng đang dựa vào `refresh()` để tải dữ liệu. Khi di chuyển từ Kendo, cấu hình `refreshMode:'repaint'` hoặc truyền `read:false` rõ ràng. Đây không phải ánh xạ drop-in mặc định.

## Hành vi đã tải

- Từ khóa, caret, gợi ý đã tô sáng, giá trị đã commit, ID số/chuỗi, trang hiện tại, vùng cuộn, revision và cache remote vẫn giữ nguyên. Không gọi `onDataBound`, `onChange` hay `resolveValues` vì chỉ vẽ lại.
- Các option node thực tế được thay; không sử dụng node cũ trong `dataItem(node)` hay phát lệnh chọn qua node đã tháo. Lấy lại bằng `items()`. Header factory được giữ nguyên để bảo toàn listener/focus; footer và template nhóm được đánh giá lại.
- Với remote paging, vẽ lại trang đã xác minh; với virtual range, chỉ vẽ vùng đang thấy từ cache đã xác minh, giữ placeholder nơi chưa tải. Không gọi `ensure()` hoặc kéo toàn bộ dữ liệu; request đã được lịch/debounce từ thao tác tìm/cuộn có thể hoàn tất bình thường.
- Trạng thái loading, gated, lỗi và nút retry không bị giả thành kết quả trống. Chưa bind thì không tự bind. Popup đang đóng vẫn đóng. `refresh({read:true})` là hành động tải; nút retry cũng vẫn hoạt động.
- Không thay đổi dữ liệu nguồn hay ép cập nhật binding. Việc đổi records dùng `setDataSource` hoặc DataSource được caller sở hữu. Không vẽ lại toàn bộ 100.000 records bên ngoài viewport.
- Không chạy HTML template string hay thêm runtime dependencies.

Thử tại `demo/choice-refresh.html` hoặc [Static preview](../native-preview/choice-refresh.html): 4 bộ chọn local cùng dữ liệu mẫu 100.000 mục qua server fixture, đổi mẫu A/B bằng nút Vẽ lại và kiểm tra số lần đọc/phân giải/đổi giá trị/bind. Bản Pages dùng fixture trong tab, không kết nối hệ thống thật.

Tham khảo mô tả API công khai: [DropDownList.refresh](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/methods/refresh), [MultiSelect.refresh](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/methods/refresh), [AutoComplete.refresh](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/methods/refresh), [ComboBox.refresh](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/methods/refresh). Triển khai native độc lập, không dùng jQuery hay mã Grid thương mại. Desktop Chromium và kích thước cảm ứng giả lập không thay cho kiểm thử trên toàn bộ trình duyệt/thiết bị thật.
