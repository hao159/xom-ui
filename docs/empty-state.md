# Xóm UI · Empty state / No data

Built-in original SVG, with seven distinct data states, semantic status text, EN/VI labels, shared theme colors, and no image requests. The art is generated from small fixed SVG paths (not data supplied by the server). Theme mode/density can be configured using the existing Xóm UI tokens. The loading icon respects reduced motion.

## Grid — default, jQuery and npm

New Grids use the illustrated default if there are no records:

```js
$("#grid").haoGrid({
  dataSource: { data: [], pageSize: 20 },
  columns: [{ field: "name", title: "Tên sản phẩm" }],
  noRecords: {
    title: "Chưa có sản phẩm",
    description: "Thêm sản phẩm đầu tiên vào danh sách.",
    icon: "box",
    action: { label: "Thêm sản phẩm", onClick: ({ event, kind }) => openEditor() },
    states: {
      "no-results": { title: "Không có sản phẩm phù hợp", icon: "search" },
      error: { title: "Chưa tải được danh sách", action: {
        label: "Thử lại", onClick: () => $("#grid").data("haoGrid").dataSource.read()
      }}
    }
  }
});
```

The same options work with `createGrid` in classic `HaoUI` and npm, and with the `kendoGrid` alias where the independently implemented Hao Grid owns it. Commercial Grid plugins are not modified.

- `noRecords: false` hides the confirmed zero-record card only. Errors/pending/unknown responses remain visible.
- `noRecords: { icon: false, description: false }` uses text alone.
- `noRecords: { template: "Custom plain text" }` retains the historical, safe text behavior. A callback can explicitly return a DOM node. The library never interprets a returned or configured string as HTML here.
- Base `title`, `description`, `icon`, `action` settings apply to `empty` and `no-results`; use `states` to customize the others individually. `states` templates only affect confirmed zero-result states; use text/icon/action for errors/loading/permissions.

| State | Meaning |
|---|---|
| `empty` | Local view is empty or a successful remote read confirmed total 0 |
| `no-results` | Zero records with an active filter |
| `no-permission` | Read failed with HTTP 401 or 403. The library does not infer permissions from an empty list. |
| `error` | Failed read, invalid response or incompatible virtual configuration |
| `loading` | Read is pending and there is no available result |
| `idle` | Remote data has not been loaded; e.g. `autoBind:false` |
| `unavailable` | Page has no available records despite a positive reported total |

Existing rows, error messages, loading status, group headers/footers and virtual page placeholders are not replaced by a misleading no-data graphic. In bounded flat/grouped server virtualization, only a successfully validated zero-total window qualifies as empty. No built-in state changes filters, restarts requests, resets query, changes permissions, or writes records. Application-supplied button callbacks are explicit actions, invoked only when clicked (or keyboard activated).

## Reusable no-data card

Classic scripts:

```html
<link rel="stylesheet" href="/path/hao-ui.css">
<script src="/path/jquery.min.js"></script>
<script src="/path/hao-ui.min.js"></script>
<div id="orders-empty"></div>
<script>
  $("#orders-empty").haoEmptyState({
    kind: "empty", title: "Chưa có đơn hàng", icon: "box",
    action: { label: "Tạo đơn hàng", onClick: () => openNewOrder() }
  });
</script>
```

Npm:

```ts
import $ from "jquery";
import { install, createEmptyState, renderEmptyState } from "@hao159/xom-ui";
import "@hao159/xom-ui/style.css";
await install($, { culture: "vi-VN" });

const status = createEmptyState({ kind: "loading", compact: true });
document.querySelector("#status")?.append(status);
renderEmptyState("#orders-empty", { kind: "no-permission", locale: "vi" });
```

`createEmptyState(options, document?)` returns a standalone HTMLDivElement. `renderEmptyState(target, options)` replaces the target's children; target accepts selector, DOM element or jQuery. `$(target).haoEmptyState(options)` is chainable. Available icons: `box`, `search`, `shield`, `alert`, `clock`, `document`, or `false`. Text, action label and icon choices are safe by default (no dynamic markup/URL injection). Use `locale` for a language override, `compact` for small spaces, `announce:false` only when a surrounding application already announces the state.

## DropDownList, MultiSelect, ComboBox and AutoComplete

The four `HaoUI.create*` factory functions now use the safe illustrated popup template by default:

```js
const picker = HaoUI.createDropDownList("#supplier", {
  dataSource: [], optionLabel: "Chọn nhà cung cấp",
  emptyState: { title: "Chưa có nhà cung cấp", icon: "box",
    states: { "no-results": { title: "Không tìm thấy nhà cung cấp" } } }
});
```

For the **official Kendo UI Core** jQuery plugin directly, wrap options with the public helper:

```js
$("#supplier").kendoDropDownList(HaoUI.withPickerEmptyState({
  dataSource: [], optionLabel: "Chọn nhà cung cấp", filter: "contains"
}, { locale: "vi" }));
$("#products").kendoMultiSelect(HaoUI.withPickerEmptyState({
  dataSource: [], placeholder: "Chọn sản phẩm"
}));
```

In npm import `withPickerEmptyState` or `emptyStateTemplate` by name. `emptyStateTemplate({ ... })` produces a **function**, suitable for the public `noDataTemplate` slot; it escapes titles and never asks Core to compile user-supplied text as a template. This function uses a fixed state rather than automatic lifecycle classification. The DOM action callback is supported by `createEmptyState`, `renderEmptyState`, or Grid, but intentionally not inside picker listboxes (non-option interactive siblings would interfere with keyboard/selection semantics).

Factories honor `emptyState:false` to return to native behavior. Existing `noDataTemplate:false`, custom strings, and callbacks take precedence unchanged (the application remains responsible for the safety of its own Core templates). Labels, values, filtering and selection remain native. A read in progress/failed read is identified through the actual public DataSource lifecycle events; the helper updates the card only when the widget has mounted its no-data content. It won't force a popup open, initiate a retry, or alter a selected value. A supplied previously-loaded *external* remote DataSource whose total is zero and whose successful read was not observed is conservatively classified as idle until a successful read/change is observed. Native Core controls with no helper retain the untouched library defaults.

Public reference (official Core widget contract):
- [DropDownList noDataTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/nodatatemplate)
- [MultiSelect noDataTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/nodatatemplate)
- [ComboBox noDataTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox/configuration/nodatatemplate)
- [AutoComplete noDataTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete/configuration/nodatatemplate)

## Test and demo

```sh
npm run build
npm run demo
# open http://127.0.0.1:4173/demo/empty-state.html
node --test tests/empty-state.test.mjs
```

The demo uses mock HTTP states only (no personal data, no writes). Click “Không khớp”, “Đang tải”, “HTTP 500”, “HTTP 403”, or “Có dữ liệu”. Real network responses are exercised by the browser tests, including partial pages and virtual placeholders; real production servers and physical devices are not part of this test.
