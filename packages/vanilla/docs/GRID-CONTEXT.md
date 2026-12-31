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
- Partial Kendo compatibility: native head/body context and lifecycle, not proprietary Grid command framework, all default group-command variants, optional XLSX/PDF toolbar command integration, checkbox selection or all default predefined commands. Use custom items to call optional report adapters.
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
- Native API vẫn **partial** so với Kendo: không proprietary command registry, tất cả built-in PDF/Excel/copy variants, HTML template hay long press. Action callback ứng dụng có trách nhiệm kiểm tra quyền server; menu không là authorization. Nhánh cấu hình không tự gọi mạng.
- Demo chọn **Menu phân cấp** hoặc `/demo/grid-context.html?nested=1`, dùng local/HTTP 100k; static Pages chỉ fixture local trong tab. `npm run test:grid-context` có cả fixture cũ và mới: browser desktop/mobile 390/844 RTL, side flip, veto/open/close/group, exact một HTTP query reorder và độc lập kiểm tra totals, stale/rebind/forged-row ownership, plain text và lifecycle. Chưa thử máy vật lý/toàn bộ trình duyệt.
