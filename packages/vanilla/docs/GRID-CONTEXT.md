# Grid context menu

Native context menu is opt-in, independently implemented. The original flat actions remain supported; see Alpha.144 below for group chips and nested branches. Right-click a data cell/row or column header; keyboard users focus a row/header/cell and press Shift+F10 or Menu. On touch, an application can use a regular button and `openContextMenu(element)`; no interception of normal touch scrolling or long-press.

```ts
const grid = createGrid('#orders', {
  dataSource: orders, columns: ['id','customer','amount'],
  selectable: 'multiple', editable: true,
  contextMenu: {
    head: ['sortAsc','sortDesc','separator','columnMenu','autoFit'],
    body: ['select','edit','destroy','highlight','clearHighlight',
      {name:'details',text:'Chi tiết nhanh',action: c => console.log(c.id)}],
    open: c => { if (c.area === 'body' && c.id === 0) c.preventDefault(); },
    select: c => { if (c.name === 'destroy') c.preventDefault(); }
  }
});
grid.openContextMenu(grid.items()[0]); // optional viewport {x,y}
grid.closeContextMenu();
```

- `contextMenu:true` enables default head/body actions; an explicit list configures the area, false disables it. Built-ins: separator, sortAsc/sortDesc/clearSort, columnMenu, autoFit, create/edit/destroy, select/copySelection, highlight/clearHighlight, exportCSV. Default menu omits unavailable actions; explicit lists show disabled when unavailable. Incompatible areas omit unsupported commands. Built-ins call existing Grid methods, not a separate mutation path. Delete still requires confirmation, remote edit/create/delete require configured transport or batch, copy requires cell selection and clipboard; CSV remains bounded.
- Custom items `{name,text,action,disabled?}` support synchronous or asynchronous actions with a detached row, stable typed id, field, area and actual target element. Text is literal, no HTML evaluation. Immutable option copy, duplicate/invalid commands rejected. Do not use stale DOM after an asynchronous action; resolve stable IDs again.
- `open`, `select`, `close` are synchronous cancellable callbacks (false or preventDefault). `activate`/`deactivate` are notifications. Selection or close veto prevents action. Forced close on scroll, resize, render, query, source switch or destroy cannot be vetoed; this avoids stale row actions. Focus restores on Escape or action when the anchor exists; outside click does not steal focus. Arrow Up/Down, Home/End, Escape, Enter and Tab work; disabled items skipped.
- Menu fits viewport and retains native browser menu outside owned record/header or inside editors, links, nested grids. A context target never silently changes selection before the explicit command. Mobile explicit trigger is supported; native long press is not intercepted.
- Partial Kendo compatibility: native head/body context and lifecycle, not proprietary Grid command framework, all default group-command variants, checkbox selection or all default command semantics. Alpha.145 below adds optional report and clipboard/row reorder tools.
- Demo: `npm run demo` → `/demo/grid-context.html`. Static Pages preview uses in-browser mock provider only.

## Alpha.144 — menu nhóm và submenu

Dựa theo mục public [contextMenu.groups](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/contextmenu/groups) và [contextMenu.head.items](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/contextmenu/head/items), Xóm UI cung cấp submenu native cho cả head, body và group-panel chip. Không nạp mã/HTML/icon bundle của Kendo.

```ts
createGrid('#orders', {
  dataSource: ds, columns: ['id','city','status','amount'],
  groupable: true, groupPanel: true,
  contextMenu: {
    head: [{name:'sort', text:'Sắp xếp', items:['sortAsc','sortDesc','clearSort']}],
    body: [{name:'row', text:'Bản ghi', items:['edit','select',
      {name:'details', text:'Chi tiết', action:c=>console.log(c.id)}]}],
    groups: [{name:'position', text:'Đổi vị trí nhóm',
      items:['moveGroupPrevious','moveGroupNext']},
      {name:'info', text:'Thông tin nhóm', action:c=>console.log(c.group?.descriptor)}],
    open:e=>{ if(e.menuPath?.length && !canOpenSubmenu(e.menuPath)) e.preventDefault(); },
  }
});
```

- Group menu yêu cầu panel đang hoạt động. Với object config, `groups:true` mở hai lệnh di chuyển, array tùy chọn, `groups:false`, array rỗng hoặc bỏ qua giữ hành vi cũ. `contextMenu:true` cũng bật menu nhóm mặc định nếu có group panel. Chuột phải vào chip, Shift+F10/Menu trên nút nhóm, hoặc nút ellipsis thực tế (tap). Khi cả hai lệnh di chuyển luôn có trong cấu hình, ellipsis thay hai nút mũi tên để giảm độ dài chip; nếu danh sách tùy chỉnh thiếu lệnh hay nhóm con có điều kiện disabled, giữ hai nút cũ. Giữ nút sort/xóa nhóm.
- `moveGroupPrevious/moveGroupNext` thay đổi thứ tự descriptor thực tế, bảo toàn direction/aggregates, dùng cùng luồng `onGroup`/DataSource query và không thay dữ liệu. Boundary disabled. Không chạy command nếu query/source thay đổi, edit/draft đang chặn truy vấn hoặc nguồn chưa xác minh, chip không còn chính chủ.
- Mỗi branch là `GridContextSubmenu` với name, literal text, items, disabled tùy chọn. Không có action trên branch. Mỗi leaf có action hoặc tên command; tên duy nhất trong một area, tối đa bốn tầng submenu, 50 phần tử mỗi danh sách, 100 tổng mỗi area. Từ chối mảng thưa/vòng lặp, getter, unknown properties, duplicate name/command và branch rỗng. Disabled callback trả boolean đồng bộ. Không biến text thành HTML.
- Mỗi context có area `head | body | groups`, field/ID/row như trước; group context có `group:{index,descriptor}` detached, row/ID null. `menuPath` tùy chọn là đường dẫn **parent submenu** trước leaf (leaf name trong select), hoặc đường dẫn submenu đang open/close/activate/deactivate; root không có field này. Các callback nhận clone của row, group, path. `open` và `close` chạy cho mỗi panel, synchronous veto; close-all kiểm tra từ sâu tới root trước khi tháo, deactivate theo thứ tự sâu→root. Force invalidate không hỏi veto; không chạy action cũ sau rebind/destroy/query/row redraw.
- Desktop mở panel bên cạnh (flip/clamp theo viewport), RTL đảo hướng logical arrow. Không gian hẹp drill-in một panel với nút Quay lại; item touch 44px trên viewport/coarse pointer không bị CSS scale. Arrow Up/Down, Home/End, Enter, hướng mũi tên tiến/lùi, Escape, focus restore; sau đổi nhóm thành công khôi phục focus vào chip mới nếu người dùng chưa chuyển tương tác. Ngoài menu/scroll page/resize dọn toàn bộ. Scroll trong menu không phải scroll page. Container translate/positive scale có thể đo hệ tọa độ; rotation/shear không được hỗ trợ.
- Native API vẫn **partial** so với Kendo: A144 chưa có proprietary command registry, tất cả built-in PDF/Excel/copy variants, HTML template hay long press; Alpha.145 bên dưới hoàn thiện bộ công cụ theo luật native. Action callback ứng dụng có trách nhiệm kiểm tra quyền server; menu không là authorization. Nhánh cấu hình không tự gọi mạng.
- Demo chọn **Menu phân cấp** hoặc `/demo/grid-context.html?nested=1`, dùng local/HTTP 100k; static Pages chỉ fixture local trong tab. `npm run test:grid-context` có cả fixture cũ và mới: browser desktop/mobile 390/844 RTL, side flip, veto/open/close/group, exact một HTTP query reorder và độc lập kiểm tra totals, stale/rebind/forged-row ownership, plain text và lifecycle. Chưa thử máy vật lý/toàn bộ trình duyệt.

## Alpha.145 — bộ công cụ và lệnh đặt tên

Hoàn thiện danh sách công cụ trong [Kendo Grid ContextMenu public API](https://www.telerik.com/kendo-jquery-ui/documentation/controls/grid/context-menu) bằng API native đã có của Xóm UI. Không phụ thuộc jQuery hoặc registry toàn cục.

```ts
import { createGrid } from '@hao159/xom-ui-vanilla';

const grid = createGrid('#orders', {
  dataSource: ds, columns: ['id','customer','amount'],
  selectable:'multiple', allowCopy:true,
  contextMenu:{
    copySelectionHeaders:true, // migration opt-in; mặc định cũ không tiêu đề
    commands:{
      inspect(c){ console.log(c.id, c.row, this.dataSource.query); }
    },
    body:[
      'select',
      {name:'copyMenu',text:'Sao chép',items:['copySelection','copySelectionNoHeaders']},
      {name:'move',text:'Đổi vị trí hàng',command:'reorderRow',icon:'gear'},
      {name:'export',text:'Báo cáo',items:[
        {name:'xlsx',text:'Excel',command:'exportExcel',icon:{name:'file',variant:'solid'}},
        'exportPDF'
      ]},
      {name:'details',text:'Xem chi tiết',command:'inspect',icon:'search'}
    ]
  }
});
// Khi ứng dụng cần report, đăng ký rõ ràng; không kéo Reports vào core:
const {enableGridReports}=await import('@hao159/xom-ui-vanilla/reports');
const disableReports=enableGridReports(grid);
```

- `GridContextNamedItem` dùng `command` bằng tên built-in hoặc tên trong `contextMenu.commands`. Cùng schema name/text/disabled và icon SVG native với custom action/branch. Alias không đồng thời khai báo action/items. Registry riêng mỗi Grid, sao chép cấu hình (không override built-in; tối đa 100 command ID hợp lệ). Callback receives native Grid qua `this`, context typed detached. Event select vẫn có name của item, thêm `command` khi alias. Không đánh giá string code/HTML, không global prototype. Icon dùng cùng hợp đồng an toàn của input (native names/variants hoặc SVG trang trí đã kiểm tra), không cho script/event attributes hay URL tải ngoài. Thay object registry/icon gốc sau khi dựng không thay cấu hình đang dùng.
- `copySelectionNoHeaders`: chỉ dữ liệu được chọn, không tiêu đề. `copySelectionWithHeaders`: kèm dòng tên cột. `copySelection` giữ mặc định cũ không header; đặt `copySelectionHeaders:true` để kèm tiêu đề như Kendo. Dùng cùng clipboard native, selection đã xác minh, delimiter/cell limit và chống công thức, không đọc thêm hàng ẩn/off-page. Selection/DOM thay đổi khi menu mở thì hủy action cũ, không chép dữ liệu mới ngoài ý định.
- `reorderRow`: cần bật row reorder và hàng hợp lệ theo luật hiện tại (local flat unsorted/unfiltered nonbatch, chọn hàng nếu cần); menu chỉ **arm** hàng/block. Bước thứ hai bấm hàng đích hoặc Enter/Space vào hàng đích; Escape hủy. Cùng rowReorder veto + atomic source move, không tự thay thứ tự ngay khi chọn menu. Action từ menu chỉ nội bộ Grid này kể cả có opt-in group transfer; thao tác drag ngoài menu giữ contract A135. Remote không cho reorder.
- `exportExcel/exportPDF`: dùng `saveAsExcel/saveAsPDF` và report config/export event hiện có. Nếu chưa đăng ký optional Reports, command explicit disabled; default menu bỏ command không khả dụng. Không tự import/download hay gọi backend khi mở menu. Provider bị gỡ, query/scope thay đổi hoặc export active hủy action cũ. Export remote all phải có cap hợp lệ như API report; không fetch-all ngầm, không tuyên bố export ngoài page nếu chưa xác minh.
- Native per-item disabled callback trên alias được kiểm tra lại trước chọn và sau veto/close; quyền server vẫn do app xử lý. Không phát actual command khi veto, stale, provider mất hoặc selection không còn khớp.
- Demo **Công cụ**, `/demo/grid-context.html?tools=1`: bấm Bật báo cáo để đăng ký report, dùng nút Menu ô đầu trên touch. Test real Chromium: exact clipboard bytes cho typed IDs, formula và header/no header; XLSX parse ZIP/XML độc lập, PDF đọc bằng pdftotext; actual row selected block, keyboard, veto, cross-source reject; remote 100k over-limit all không đọc thêm, page PDF có dữ liệu đúng; registry invalid/snapshot, SVG safety, disable và unregister. Các fixture A144 và report/clipboard/row transfer cũ vẫn chạy.
- Toàn bộ các tên công cụ được liệt kê đều có native implementation dưới điều kiện capability tương ứng. Native migration keeps explicit copy header and per-Grid registry; action capability bounds and no executable templates remain.

### Viewport observer lifecycle

An already-open, current body context menu on a settled ordinary flat page retains its exact owned row across a redundant initial ResizeObserver notification when the opening viewport geometry is unchanged and no binding paint is pending. Actual geometry changes, scrolling and source/query invalidation continue to retire the old menu/anchor. This prevents the initial menu from disappearing before its command can be used, without extending the lifetime of stale records.

### Alpha.237 — real touch hold and adaptive context sheet

Native context menu supports documented menu areas, built-ins, scoped command aliases and lifecycle. A primary 550ms touch hold opens an eligible owned row/head/group target, while taps retain ordinary behavior. Movement beyond 12px, multi-contact, scroll, stale query/source/row, viewport change or veto retire the pending gesture. The one matching release click is suppressed even if a native modal retargets it to its backdrop; the next explicit pointer press remains normal. Set touch:false to disable the new hold gesture. Adaptive auto at <=768px or always uses an actual top-layer context dialog, same menu roles and nested drill/back, escape/veto/focus, 44px touch actions; desktop anchored panels remain. Existing local client reorder and optional report bounds remain; no executable proprietary grammar.
