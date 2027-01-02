# Tiền tố và hậu tố dùng chung (Alpha.139)

`InputAdornment` là cấu hình dùng chung cho NumericTextBox, AutoComplete, ComboBox, MultiSelect và DropDownList. Ô nhập chính vẫn giữ nguyên giá trị, validation, event và kiểu dữ liệu. Có thể dùng một cấu hình text/icon cho nhiều widget, hoặc dùng hàm tạo **DOM mới** cho mỗi lần dựng để thêm nút thao tác hay một widget con.

## Ví dụ 1: chọn đơn vị bên cạnh số

```ts
import { createNumericTextBox, createDropDownList, type InputAdornment } from '@hao159/xom-ui-vanilla';

const unitPicker: InputAdornment = {
  render(ctx) {
    const host = document.createElement('div');
    host.style.width = '112px';
    const unit = ctx.own(createDropDownList(host, {
      label: 'Đơn vị chiều dài', adaptiveMode: 'auto', filter: 'none',
      items: [{value:'mm', label:'mm'}, {value:'cm', label:'cm'}, {value:'m', label:'m'}],
      value: 'cm', onChange: value => console.log('Đơn vị:', value)
    }));
    return host;
  }
};
const length = createNumericTextBox('#length', {
  value: 12.345, decimals: 3, step: .001, format: '0.00', spinners: false,
  prefixOptions: {icon: {name:'gear', variant:'duotone'}, separator:false},
  suffixOptions: unitPicker
});
```

Chọn đơn vị không tự nhân/chia hoặc đổi số 12.345. Nếu nghiệp vụ cần chuyển đổi, app chủ động tính và gọi API giá trị sau khi xác minh. Lúc mất focus, mẫu hiển thị vẫn có thể làm tròn riêng, không đổi dữ liệu gốc ([định dạng số](NUMERIC-FORMAT.md)).

## Ví dụ 2: dùng cùng hành động cho nhiều widget

```ts
import { createAutoComplete, createComboBox, type InputAdornment } from '@hao159/xom-ui-vanilla';
function inspect(action: () => void): InputAdornment {
  return { separator: false, render(ctx) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Xem';
    button.setAttribute('aria-label', 'Xem chi tiết');
    button.addEventListener('click', action, {signal:ctx.signal});
    return button;
  }};
}
const people = [{value: 0, label: 'Hà Nội'}, {value: '0', label: 'Đà Nẵng'}];
const auto = createAutoComplete('#auto', {
  items: people, prefixOptions:{icon:'search'},
  suffixOptions: inspect(() => console.log(auto.value()))
});
const combo = createComboBox('#combo', {
  items: people, suffixOptions: inspect(() => console.log(combo.value()))
});
```

- text là chuỗi literal. template là chuỗi, Node hoặc callback cho **trang trí**; Node được clone, không sao chép listener và không tương tác. render là lựa chọn rõ ràng cho ứng dụng cần tương tác; không dùng cùng template/text. icon có thể đi cùng render. Chỉ render một lần khi tạo widget, không chạy lại khi gõ/cập nhật giá trị/đổi disabled.
- icon nhận 12 tên vector bản địa (search, check, calendar, clock, filter, plus, file, refresh, close, chevron, edit, gear), hoặc descriptor {name, variant} với outline/solid/duotone. Có thể truyền SVGSVGElement tự tạo bằng DOM; chỉ hình học SVG tĩnh giới hạn128 phần tử, không URL, mã thực thi hoặc foreignObject. Icon được sao chép và ẩn với AT, trang trí không tạo tab stop. separator mặc định true; false bỏ vạch ngăn.
- render(ctx) trả chuỗi literal hoặc Node/DocumentFragment mới, tách rời và cùng document, tối đa1024 phần tử/4096 Node. Không nhận lại Node từ lần render trước. Không thực thi template HTML, inline event attribute, embedded form/frame/script. App chịu trách nhiệm mã factory và các thay đổi DOM do chính nó thực hiện; không xem đây là sandbox HTML không tin cậy.
- ctx.side là prefix hoặc suffix. ctx.getState() trả snapshot immutable detached với disabled và readonly hiệu lực của chủ. ctx.signal abort đúng một lần khi hủy chủ hoặc dựng lỗi; đăng ký listener/timer/cleanup riêng qua signal. ctx.own(widget) chỉ trong factory, tiếp nhận widget mới tách DOM, element phải nằm trong Node được trả về. Thư viện đóng popup, truyền trạng thái khóa và gọi destroy một lần. Trạng thái disabled/readonly riêng của con lúc đăng ký được giữ khi chủ mở khóa. Không tự destroy widget đã giao quyền; không chuyển widget đã giao quyền sang chủ khác.
- Nội dung tương tác bị khóa (inert, aria-disabled, chặn tác vụ pointer/click/keyboard/input) khi chủ disabled/readonly. Widget con tham gia setFieldOptions; popup của con được đóng/abort hợp lệ. Ở popup thường, lớp con ưu tiên hơn popup cha ngay cả khi con portal sang body; Escape thuộc popup con. Adaptive dùng chính dialog con, không clone control. Tùy chọn về UI không được đổi dữ liệu hoặc tự gửi request; callback app tự quyết định.
- Đây là nội dung nằm trong ô input, **không phải input nghiệp vụ phụ của form**. Tên/form của controls lồng được loại bỏ hoặc tách owner; button submit/reset thành button thường, Enter ở input con không gửi form cha. Bản clone trang trí bị vô hiệu hóa. Vùng DOM mới được chuẩn hóa khi mount và khi mutation observer chạy hoặc trước tương tác; mã app cố tình chèn controls rồi submit ngay trong cùng call stack tự chịu trách nhiệm. Với API backend, app đọc value() của các widget cần thiết, không lấy ngầm từ adornment.
- Các options này chỉ thiết lập khi tạo widget; không thêm render/template vào patch field hoặc Grid column numericFilter. Bên ngoài app có thể dựng lại widget theo quy trình của mình.

Demo: `demo/input-adornments.html`. Kiểm thử `npm run test:input-adornments` dùng Chromium thực tế với desktop, touch 390px và 320px giả lập, popup thường/portal/nested dialog, keyboard và hành động click/tap, form, trạng thái khóa, async lookup bị hủy, DOM owner/cleanup; chưa xác minh máy thật/Safari/Firefox/assistive tech.

Đối chiếu hành vi public [NumericTextBox prefix options](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/numerictextbox/configuration/prefixoptions), [NumericTextBox prefix/suffix](https://www.telerik.com/kendo-jquery-ui/documentation/controls/numerictextbox/prefix-suffix), [ComboBox prefix options](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/prefixoptions), [AutoComplete suffix options](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/suffixoptions), [MultiSelect prefix/suffix](https://www.telerik.com/kendo-jquery-ui/documentation/controls/multiselect/prefix-suffix). Native có tương đương chức năng icon/đường phân cách/nội dung tương tác do app sở hữu, không dùng thư viện icon thương mại hoặc vận hành chuỗi HTML/SVG/Kendo template. Các mục umbrella vẫn **partial** vì tên icon và input HTML riêng của Kendo không tương đương trực tiếp.
