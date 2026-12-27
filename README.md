# Xóm UI

[Documentation & live demos](https://hao159.github.io/xom-ui/) · [GitHub source](https://github.com/hao159/xom-ui) · Apache-2.0

A jQuery-first, npm-installable UI toolkit for business applications. Xóm UI contains an **independently implemented data grid** and integrates the six official, free [Kendo UI Core](https://github.com/telerik/kendo-ui-core) form controls: DatePicker, DateTimePicker, DropDownList, MultiSelect, AutoComplete and ComboBox. It uses the public Core DataSource for local and remote data.

Xóm UI is not Telerik's commercial Grid, not a commercial license substitute for other premium widgets, and not affiliated with Progress/Telerik. No commercial Grid implementation or activation mechanism is included. See [license and notices](NOTICE) and [compatibility matrix](docs/compatibility-matrix.md) for the supported subset and known gaps. **0.5.0 is a preview, not a claim of total API parity.**

## Install the local package

The package is available from this repository and as a local npm tarball. **It has not been published to the npm registry.** For Git installs (requires Node.js 20+, npm and Git):

```sh
npm install github:hao159/xom-ui
```

For a reproducible local build, clone the repo, run `npm ci && npm pack`, and install the resulting tarball. The v0.5.0 release standardizes JavaScript names, CSS hooks and browser filenames under Xóm UI. See the [breaking-name migration guide](docs/release-0.5.0.md) when updating from v0.4.x.

```sh
npm install ./hao159-xom-ui-0.5.0.tgz
```

For direct classic JavaScript use (PHP, ASP.NET, plain HTML), copy the local build files into your application's static assets:

```html
<link rel="stylesheet" href="/assets/xom-ui/xom-ui.css">
<script src="/assets/xom-ui/jquery.min.js"></script>
<script src="/assets/xom-ui/xom-ui.min.js"></script>
<div id="orders"></div>
<input id="day">
<script>
  $("#orders").xomGrid({
    dataSource: {
      data: [
        { id: 1, name: "Nguyễn An", total: 120000 },
        { id: 2, name: "Trần Bình", total: 85000 }
      ],
      schema: { model: { id: "id", fields: {
        id: { type: "number", editable: false },
        name: { type: "string" },
        total: { type: "number" }
      } } },
      pageSize: 20
    },
    columns: [
      { field: "id", title: "Mã", width: 90 },
      { field: "name", title: "Khách hàng" },
      { field: "total", title: "Thành tiền", format: "{0:n0}" }
    ],
    pageable: true,
    sortable: true,
    filterable: true
  });

  $("#day").kendoDatePicker({ format: "dd/MM/yyyy" });
</script>
```

The Grid instance is exposed on `.data("xomGrid")`. The compatibility alias `.kendoGrid()` is only registered if a Grid with that name does not already exist. Prefer the unambiguous `.xomGrid()` in new applications.

## NPM / bundler

Use the public exports documented by [Core integration](docs/core-integration.md). Example (Vite/Webpack):

```js
import { install } from "@hao159/xom-ui";
import $ from "jquery";
import "@hao159/xom-ui/style.css";

await install($, { culture: 'vi-VN' });
$("#day").kendoDatePicker({ format: "dd/MM/yyyy" });
```

Load one instance of jQuery. Don't load a paid/duplicate Kendo bundle alongside the included Core; use the package's documented setup. All app data and API credentials stay in the caller's application.

## Form widgets

Bundled Core DatePicker and DateTimePicker accept manual keyboard entry and paste in the configured display format. Invalid dates/times or incomplete text are rejected with an accessible validation message; the last confirmed value is retained. See [date entry and validation](docs/core-integration.md).

```js
$("#day").kendoDatePicker({
  format: "dd/MM/yyyy",
  min: new Date(2020, 0, 1),
  max: new Date(2035, 11, 31)
});

$("#processedAt").kendoDateTimePicker({
  format: "dd/MM/yyyy HH:mm",
  timeFormat: "HH:mm",
  interval: 15
});

$("#branch").kendoDropDownList({
  dataSource: [{ id: 1, name: "TP.HCM" }, { id: 2, name: "Hà Nội" }],
  dataTextField: "name",
  dataValueField: "id",
  optionLabel: "Chọn chi nhánh",
  filter: "contains"
});

$("#tags").kendoMultiSelect({
  dataSource: ["Mới", "Hoàn thành", "Đã hủy"],
  placeholder: "Chọn trạng thái",
  filter: "contains"
});
```

Those controls are implemented by the official Apache-licensed Core; check upstream documentation for options and events.

## Server-side data

```js
$("#orders").xomGrid({
  dataSource: {
    transport: {
      read: { url: "/api/orders", type: "POST", contentType: "application/json" },
      parameterMap: options => JSON.stringify(options)
    },
    schema: { data: "data", total: "total", model: { id: "id" } },
    serverPaging: true,
    serverSorting: true,
    serverFiltering: true,
    pageSize: 25
  },
  columns: [{ field: "id", title: "Mã" }, { field: "name", title: "Tên" }],
  pageable: { pageSizes: [10, 25, 50] },
  filterable: true,
  sortable: true
});
```

Return `{ data: [...], total: 12345 }` from the backend after applying the descriptors. Always validate column names, allowed operators, IDs, auth and maximum page size on the server. Never concatenate raw filter values into SQL. Client validation is not an authorization boundary.

## Server-row virtualization (new in 0.2.0)

Enable explicit read-only range virtualization for large remote datasets using
`scrollable: { virtual: { remote: true, rowHeight: 36, cachePages: 4, snapshotField: "revision" } }`.
The Grid loads only the viewport's pages and a bounded cache, exposes
`virtualState()` and `scrollToIndex(index)`, and rejects mismatched/partial
ranges. This requires a compatible server response (stable IDs/order, exact
`skip` / `take` echoes and `total`), server-side paging, sorting and filtering,
and a bounded Grid height. Editing, details, grouping/aggregates and all-pages
export remain separate workflows. It is not the commercial Grid's drop-in
virtual-scrolling transport contract.

See [0.2.0 release notes and migration example](docs/release-0.2.0.md) and the
Grid-specific virtual-mode documentation for limits and integration behavior.

## Play with the demo

[Open the public documentation and interactive demos](https://hao159.github.io/xom-ui/). GitHub Pages is static-only: its remote-mode examples run a deterministic, in-browser fixture adapter, not a real HTTP backend. To exercise real local HTTP requests, run the demo server below.

```sh
npm ci
npm run build
npm run demo
```

Open the local address printed by the server. For a no-server example, open `demo/offline.html` directly after extracting/building the distribution. The sample has 1,000 fictional order records, four form widgets and local/remote modes. The mock server has no credentials and binds only to loopback, with in-memory CRUD; it is not a production backend.

For AutoComplete, ComboBox and filter lookups, see [filter suggestions](docs/autocomplete.md) and open /demo/autocomplete.html.

For feature and migration details: [compatibility matrix](docs/compatibility-matrix.md), [Grid coverage](docs/grid-coverage.md), [Core integration](docs/core-integration.md), [Excel/PDF](docs/export.md), [roadmap](docs/roadmap-vi.md). Use the migration checklist, not the similarity of an API name, to decide whether your application's particular features can be moved.

## Development and quality

```sh
npm ci
npm run build
npm test
npm run test:types
```

See the test results document for actual runs, environment, and known limits. No production application migration is certified by these test results.

## 0.3.0 — Reporting, theming and spreadsheet interactions

- [Server record grouping and aggregate contract](docs/server-record-grouping.md): ordinary Grid, server filter/sort/page, nested groups and authoritative totals. Native commercial `groupPaging:true` is not supported by the ordinary Grid.
- [Grouped virtual server contract](docs/grouped-server-virtual.md): optional read-only logical row adapter with bounded cache, expand/collapse, group and global aggregate validation. Requires a separate `groupedRead` endpoint or callback; not drop-in native Kendo groupPaging.
- [Light / Dark / System and custom theme](docs/theme.md): `XomUI.setTheme('dark')`, or color/font/radius/density configuration. The host application opts in.
- [Excel-style resizing](docs/grid-resizing.md): pointer/touch drag, keyboard, double-click autofit and row sizing in ordinary Grid. Virtual rows keep a fixed height.
- [Filter autocomplete](docs/autocomplete.md): official Core AutoComplete/ComboBox and local/dedicated-server value suggestions; no all-record fetch for remote suggestions.

Run `npm run demo` and open:
- `http://127.0.0.1:4173/demo/index.html` (normal Grid)
- `http://127.0.0.1:4173/demo/remote-virtual.html` (100,000 server records)
- `http://127.0.0.1:4173/demo/grouped-virtual.html` (grouped logical window)
- `http://127.0.0.1:4173/demo/theme.html`, `/demo/resize.html`, `/demo/autocomplete.html`

See [0.3.0 release notes](docs/release-0.3.0.md). Production backend compatibility, physical phones, other browsers and commercial API parity remain unverified. Use an application-specific migration QA fixture before replacing production widgets.

## 0.4.0 — Presets, SVG icons and empty states

- [Theme presets](docs/theme-presets.md): eight independently designed visual profiles (Xóm Classic, shadcn-inspired, HeroUI-inspired, Material, Ant, Fluent, Bootstrap, daisyUI-inspired). Light/dark/system, custom tokens. These are Xóm UI appearance presets, not imported React frameworks.
- [SVG icons](docs/icons.md): 52 original SVG icons, public safe factory and optional scoped Core icon replacements; Grid controls retain keyboard and accessible names. Demo: `/demo/icons.html`.
- [Empty states](docs/empty-state.md): illustrations and messages for distinct loading, no data, no results, permission/error and related states, configurable action/template. Demo: `/demo/empty-state.html`.

```js
XomUI.setTheme({preset:'shadcn', mode:'dark', tokens:{radius:10}});
XomUI.getThemePresets();
const icon = XomUI.createIcon('refresh', {size:20,label:'Làm mới'});
```

Open `/demo/theme.html` for the theme studio. See [0.4.0 release notes](docs/release-0.4.0.md). Prior releases remain unchanged.

## GitHub Pages

The site is built from the Markdown docs and bundled browser demos:

```sh
# Requires Pandoc, Node.js >=20, and npm.
npm ci
npm run build
npm run build:pages
npm run test:pages
```

Publish the generated `_site/` directory via GitHub Pages Actions (see
`.github/workflows/pages.yml`). All static links support the repository base
path. On Pages, a demo-only in-memory transport exercises the request/response
contracts without sending network requests to an API; the localhost demo server
continues to exercise actual HTTP. All demo data is fictional and edits are
ephemeral. The static fixture adapter is not an application backend.

## 0.4.1 — Compact column menus and typed filter widgets

[Release notes](docs/release-0.4.1.md): a viewport-aware compact column menu with desktop submenus and mobile drill-down, scroll dismissal to avoid stale anchors, Core date/boolean/operator widgets with Vietnamese localization, and restrained composite focus indicators.

This patch also includes strict format-aware manual date/time input, consistent typed Grid editors (inline/in-cell/popup), and tighter balanced spacing across all eight theme presets. See the release notes for API details.

**Commercial use:** Apache-2.0 allows use in proprietary/commercial applications and redistribution, including paid distributions, provided applicable license and notice obligations are fulfilled. Preserve the original notices and third-party license terms. Xóm UI is not affiliated with Telerik and includes no commercial Kendo Grid code.

## 0.5.0 — Unified Xóm UI branding

A breaking naming cleanup: the browser runtime is `XomUI`, the primary plugin
is `xomGrid`, and the bundled JS/CSS filenames and CSS hooks consistently use
`xom` prefixes. Upstream Kendo Core method names and the existing package
scope `@hao159/xom-ui` stay unchanged. See the [migration table and
example](docs/release-0.5.0.md) before upgrading an existing v0.4.x app.

Text/number filter-row inputs also filter as you type by default, with a 300 ms debounce, per-column configuration, and duplicate-request/IME guards. Remote virtual mode continues to request bounded filtered windows. See [live filters and suggestions](docs/autocomplete.md).
