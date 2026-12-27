# Tích hợp jQuery và npm

Xóm UI không sao chép mã của Kendo UI Grid thương mại. Bốn control nhập liệu và `DataSource` được tích hợp từ bản **Kendo UI Core chính thức, Apache-2.0**. Xóm Grid là phần viết riêng, nhằm giảm công chuyển đổi dự án jQuery. Các tính năng Grid chưa tương đương hoàn toàn được ghi riêng ở tài liệu ma trận tính năng.

## 1. Dùng script thường, không cần bundler

Trong gói đã build, lấy cùng phiên bản thư mục `dist/` và giữ kèm các thông báo giấy phép:

```html
<link rel="stylesheet" href="./dist/xom-ui.css">
<input id="ngay">
<select id="tinh"></select>
<div id="bang"></div>

<script src="./dist/jquery.min.js"></script>
<script src="./dist/xom-ui.min.js"></script>
<script>
  XomUI.setCulture("vi-VN");
  $("#ngay").kendoDatePicker({ format: "dd/MM/yyyy" });
  $("#tinh").kendoDropDownList({
    dataSource: [{ id: 1, name: "Hà Nội" }, { id: 2, name: "Huế" }],
    dataTextField: "name",
    dataValueField: "id",
    filter: "contains",
    optionLabel: "Chọn tỉnh"
  });
  $("#bang").xomGrid({
    dataSource: [{ id: 1, name: "Hảo" }],
    columns: [{ field: "id", title: "Mã" }, { field: "name", title: "Họ tên" }]
  });
  const grid = $("#bang").data("xomGrid");
</script>
```

`$("#bang").kendoGrid(...)` cũng hoạt động khi chưa có một plugin cùng tên. `$("#bang").data("kendoGrid")` khi đó trả về đúng đối tượng Xóm Grid. Nếu dự án đã dùng một Kendo Grid được cấp phép, Xóm UI không ghi đè nó; hãy dùng tên `xomGrid` để tránh nhầm lẫn.

Chỉ tải **một bản jQuery**. Xóm UI giữ nguyên alias `$` nếu nó đã thuộc về thư viện khác. Dùng `XomUI.$` để truy cập đúng registry. Bản đóng gói không chèn thêm jQuery vào script chính. Các tham chiếu tự do `$` của Core được gắn với `window.jQuery` lúc build để tránh xung đột; không sửa file upstream. Kendo UI Core có thể tạo một jQuery subclass nội bộ; hai đối tượng constructor khác nhau trong trường hợp này là bình thường.

## 2. Dùng npm, ESM, TypeScript

Tên gói dự kiến là `@hao159/xom-ui`, hiện chưa công bố trên npm registry. Cài từ file tarball bàn giao:

```sh
npm install /duong-dan-den/hao159-xom-ui-0.5.0.tgz
```

Trong code chạy ở browser:

```js
import $ from "jquery";
import { install, createGrid, createDateTimePicker, createDataSource } from "@hao159/xom-ui";
import "@hao159/xom-ui/style.css";

async function mount() {
  const { kendo } = await install($, { culture: "vi-VN" });
  const source = createDataSource({
    transport: {
      read: { url: "/api/employees", dataType: "json" }
    },
    schema: { data: "items", total: "total" },
    pageSize: 20,
    serverPaging: true,
    serverSorting: true,
    serverFiltering: true
  });
  createGrid("#bang", {
    dataSource: source,
    pageable: true,
    sortable: true,
    filterable: true,
    columns: [{ field: "name", title: "Tên" }]
  });
  const dt = createDateTimePicker("#gio", {
    format: "dd/MM/yyyy HH:mm",
    interval: 15,
    value: new Date()
  });
  console.log(kendo.culture().name, dt.value());
}
mount();
```

Hoặc entry `@hao159/xom-ui/jquery` tự bắt đầu cài đặt trong browser; phải `await ready` trước khi gọi plugin. Với SSR, chỉ gọi `install` phía client sau khi DOM sẵn sàng, không gọi từ server. `ready` sẽ là `null` trên server.

Các biến live-export `kendo`, `DataSource`, `DatePicker`... chỉ có giá trị sau khi `await install()`. Các trường tương ứng của object `Runtime` trả về luôn đã khởi tạo. TypeScript có kiểu riêng cho các control này, DataSource và Grid, bổ sung kiểu cho plugin jQuery; có thể import trực tiếp các kiểu options mà không phải import toàn bộ declaration của Kendo thương mại.

## 3. Ngày/giờ, dropdown, dữ liệu

- Ngày tháng mặc định theo culture toàn ứng dụng. Culture `vi-VN` được đăng ký nhưng không tự đổi locale của trang đang chạy. Gọi `setCulture("vi-VN")` hoặc truyền culture khi cài đặt. Chọn `format` và `parseFormats` phù hợp; không dùng chuỗi ngày phụ thuộc locale để gửi API.
- Giá trị `Date` là ngày giờ theo timezone của browser, không phải một timezone do Xóm UI tự áp đặt. Với dữ liệu có thời điểm chính xác, xác định rõ UTC/offset với backend; với ngày lịch không có giờ, gửi riêng YYYY-MM-DD theo quy tắc nghiệp vụ.
- DatePicker hỗ trợ min/max, lịch, ngày bị vô hiệu hóa, phân tích chuỗi ngày và các tùy chọn Core chính thức. DateTimePicker có popup lịch/giờ, format, khoảng thời gian, min/max. Với Core đóng gói, Xóm UI mặc định kiểm tra nghiêm định dạng khi nhập tay (xem dưới); giá trị gán bằng API và lịch vẫn thuộc Core.
- **Nhập tay ngày/giờ:** theo đúng `format`, ví dụ `dd/MM/yyyy HH:mm` (27/12/2026 14:00). Ô dạng số chặn chữ và dấu phân cách sai vị trí; cho phép xóa/sửa đoạn và nhập ngày hợp lệ, kể cả dán từ clipboard. Khi xác nhận bằng Enter hoặc rời ô, kiểm tra chính xác chuỗi theo culture/format, ngày nhuận, giờ/phút, min/max và `disableDates`. Với format có tên tháng/ngày hoặc AM/PM, Core phân tích chính xác khi xác nhận. Nếu sai, giữ giá trị đã xác nhận trước đó (không ghi model mới) và hiển thị thông báo, `aria-invalid`, native `setCustomValidity`; hãy xác nhận giá trị hợp lệ để bỏ lỗi. Form tùy chỉnh nên kiểm tra `input.checkValidity()` trước khi lưu. Khi người dùng chưa hoàn thành nhập và chưa blur/Enter, giá trị widget vẫn là giá trị đã xác nhận như Core; ứng dụng lưu bằng handler đặc biệt cần xác nhận hoặc validate chuỗi hiện tại trước khi đọc giá trị. `parseFormats` vẫn hỗ trợ gán giá trị qua API Core, nhưng không mở rộng định dạng nhập tay mặc định. Nếu cần hành vi nhập tự do cũ, đặt `strictInput:false` cho từng widget; `dateInput:true` dùng bộ nhập theo đoạn chính thức của Core thay cho lớp này. Core bên ngoài không bị đổi mặc định; có thể opt-in bằng `install($,{strictDateInput:true})`.
- DropDownList và MultiSelect dùng trực tiếp Core DataSource: hỗ trợ nguồn local/remote, lọc, nhóm, template, value/text field, cascading DropDownList, item ảo, giới hạn lựa chọn tương ứng theo tài liệu của từng widget. API và hành vi cụ thể theo phiên bản Core đã khóa.
- Lưu ý `value(...)` bằng code và hành động người dùng có hành vi sự kiện khác nhau trong Core; việc đưa dữ liệu programmatic không giả lập sự kiện `change`.
- Ví dụ API hợp lệ phải có kiểm tra quyền, phân trang, validate filter/sort/schema và ghi dữ liệu phía server. UI không thay thế kiểm tra bảo mật backend. Chỉ cho cấu hình template, callback và transport từ mã ứng dụng đáng tin cậy, không lấy code/template trực tiếp từ người dùng hoặc bản ghi API.

## 4. Phiên bản và giấy phép

- `kendo-ui-core@2026.4.1214`, Apache-2.0.
- `@progress/kendo-theme-default@14.12.0`, giấy phép trong gói cho phép sử dụng Apache-2.0 đối với người dùng không có giấy phép thương mại; không cung cấp giấy phép cho thành phần Kendo thương mại.
- jQuery 3.6.4 được khóa và kiểm thử. Core công bố dependency jQuery 1.10–3.6.x; những phiên bản cũ không phải mục tiêu kiểm thử, không khuyến nghị dùng mới. jQuery 3.7/4 không nằm trong dependency range đã xác nhận.
- Giấy phép của thư viện gốc, các phụ thuộc export và font đi kèm được giữ trong `LICENSE`, `NOTICE`, `dist/THIRD_PARTY_LICENSES.txt`, `dist/licenses/`. Khi dùng CDN nội bộ hoặc tái phân phối hãy giữ các file này.

Nguồn tài liệu chính thức:
- [Kendo UI Core](https://github.com/telerik/kendo-ui-core)
- [Kendo UI for jQuery widgets API](https://www.telerik.com/kendo-jquery-ui/documentation/api/javascript/)
- [Kendo UI themes](https://github.com/telerik/kendo-themes)

Tên Kendo/Telerik thuộc chủ sở hữu tương ứng; Xóm UI là dự án độc lập, không có liên kết hay chứng nhận chính thức.

## 5. Kiểm tra cục bộ

```sh
npm ci
npm run build
npm run test:types
npm run test:core
npm run test:package
npm run demo
```

`CHROMIUM_PATH=/usr/bin/chromium npm run test:core` để chỉ định Chromium đã cài trên Linux. Các test browser sử dụng dữ liệu mẫu, HTTP localhost và timezone Asia/Ho_Chi_Minh; không truy cập dữ liệu thật hay dịch vụ thanh toán. Các kiểm tra này xác nhận các luồng cụ thể, không phải chứng nhận toàn bộ browser/thiết bị hay toàn bộ API Kendo thương mại.
