<div align="center">
  <img src="site/logo.svg" width="76" height="76" alt="Xóm UI logo">
  <h1>Xóm UI</h1>
  <p><strong>Data-rich interfaces. Familiar jQuery APIs. Open source.</strong></p>
  <p>Grid và bộ điều khiển giao diện cho ứng dụng quản trị, báo cáo và nghiệp vụ.</p>
  <a href="https://github.com/hao159/xom-ui/releases/tag/v0.5.0"><img src="docs/assets/release.svg" alt="Release v0.5.0 preview"></a>
  <a href="https://github.com/hao159/xom-ui/actions"><img src="docs/assets/tests.svg" alt="127 tests and 5 integration checks passed"></a>
  <a href="LICENSE"><img src="docs/assets/license.svg" alt="Apache-2.0 license"></a>
  <p>
    <a href="https://hao159.github.io/xom-ui/"><strong>Live demos · Tài liệu</strong></a>
    &nbsp;·&nbsp; <a href="https://github.com/hao159/xom-ui/releases/tag/v0.5.0">Download v0.5.0</a>
    &nbsp;·&nbsp; <a href="docs/compatibility-matrix.md">API coverage</a>
    &nbsp;·&nbsp; <a href="https://github.com/hao159/xom-ui/issues">Issues</a>
  </p>
</div>

[![Xóm UI: live data grid with column actions and typed filter menu](docs/assets/grid-preview.webp)](https://hao159.github.io/xom-ui/demo/index.html)

**Xóm UI** is a jQuery-first toolkit for business web applications, with an independently implemented Data Grid and official, Apache-licensed [Kendo UI Core](https://github.com/telerik/kendo-ui-core) widgets and DataSource. Use it with a plain HTML/PHP/ASP.NET page, or an npm bundler. No React runtime or JavaScript framework is required.

## Highlights

| Data Grid | Forms & appearance |
| --- | --- |
| Local and remote CRUD, paging, filtering, sorting, grouping and aggregates | DatePicker, DateTimePicker, DropDownList, MultiSelect, AutoComplete, ComboBox |
| Bounded virtual scrolling, including a 100,000-record demo and expandable server-backed groups | Strict manual date/time entry, typed cell editors, debounced filter input |
| Column/row resizing, auto-fit, reorder, locking, keyboard controls | Eight independently designed themes, light/dark/system, custom tokens |
| Excel (.xlsx), PDF and CSV export; Vietnamese date and number formatting | 52 original SVG icons, seven configurable illustrated empty states |

## Download & install

### Ready-to-use release

Get the [v0.5.0 GitHub Release](https://github.com/hao159/xom-ui/releases/tag/v0.5.0). Choose the browser bundle or the npm tarball; source archives are also available.

| Asset | Use it for |
| --- | --- |
| [`xom-ui-0.5.0-browser.zip`](https://github.com/hao159/xom-ui/releases/download/v0.5.0/xom-ui-0.5.0-browser.zip) | Classic HTML/JS with prebuilt CSS, JavaScript, licenses and an offline demo |
| [`hao159-xom-ui-0.5.0.tgz`](https://github.com/hao159/xom-ui/releases/download/v0.5.0/hao159-xom-ui-0.5.0.tgz) | npm-compatible package, ESM, CommonJS and TypeScript |
| [`SHA256SUMS`](https://github.com/hao159/xom-ui/releases/download/v0.5.0/SHA256SUMS) | Verify downloaded release assets |

**Not published to npm registry.** Install the downloaded tarball with npm:

```bash
npm install ./hao159-xom-ui-0.5.0.tgz
```

Or install directly from the GitHub release tag (requires Git and Node.js 20+):

```bash
npm install github:hao159/xom-ui#v0.5.0
```

### Quickstart · HTML / jQuery

Extract the browser ZIP and copy the complete `dist/` folder into your project. Open `demo/offline.html` to try the included example.

```html
<link rel="stylesheet" href="./dist/xom-ui.css">
<script src="./dist/jquery.min.js"></script>
<script src="./dist/xom-ui.min.js"></script>

<div id="orders"></div>
<script>
  XomUI.setCulture('vi-VN');
  XomUI.setTheme({ preset: 'shadcn', mode: 'light' });

  $('#orders').xomGrid({
    dataSource: [
      { id: 1, customer: 'Nguyễn An', total: 120000 },
      { id: 2, customer: 'Trần Bình', total: 85000 }
    ],
    columns: [
      { field: 'id', title: 'Mã đơn' },
      { field: 'customer', title: 'Khách hàng' },
      { field: 'total', title: 'Thành tiền', format: '{0:n0}' }
    ],
    pageable: true,
    sortable: true,
    filterable: { mode: 'row', rowDebounce: 300 }
  });
</script>
```

### Quickstart · npm / ESM

```js
import $ from 'jquery';
import { install } from '@hao159/xom-ui';
import '@hao159/xom-ui/style.css';

await install($, { culture: 'vi-VN' });
$('#orders').xomGrid({ dataSource: orders, columns: ['id', 'name'] });
```

Load only one jQuery instance. See [npm integration, typed APIs and form widgets](docs/core-integration.md) for setup and examples. The Grid instance is available as `$('#orders').data('xomGrid')`.

## Explore the components

[![Xóm UI virtual Grid: 100,000 sample records, filter row and bounded caching](docs/assets/virtual-preview.webp)](https://hao159.github.io/xom-ui/demo/remote-virtual.html)

| Demo | What to try |
| --- | --- |
| [Grid & forms](https://hao159.github.io/xom-ui/demo/index.html) | Add/edit records, column menus, typed filters, grouping & export |
| [Virtual Grid: 100k](https://hao159.github.io/xom-ui/demo/remote-virtual.html) | Jump to any row, type a filter, inspect bounded cache |
| [Grouped virtual Grid](https://hao159.github.io/xom-ui/demo/grouped-virtual.html) | Expand nested groups, scroll logical rows and verify totals |
| [Excel-style resizing](https://hao159.github.io/xom-ui/demo/resize.html) | Drag column/row borders, double-click auto-fit |
| [Autocomplete & suggestions](https://hao159.github.io/xom-ui/demo/autocomplete.html) | Searchable controls and server-filter suggestions |
| [Theme Studio](https://hao159.github.io/xom-ui/demo/theme.html) | Eight profiles, light/dark/system, custom colors, radius and density |
| [SVG icons](https://hao159.github.io/xom-ui/demo/icons.html) · [Empty states](https://hao159.github.io/xom-ui/demo/empty-state.html) | Original icon set, error/loading/no-data illustrations |

The hosted demos use synthetic, in-browser fixtures; GitHub Pages does not host an application backend. Run the local demo server for real localhost HTTP requests.

## Documentation

| Topic | Guide |
| --- | --- |
| Get started / upgrade | [Core integration](docs/core-integration.md) · [v0.5.0 naming migration](docs/release-0.5.0.md) |
| Grid | [Coverage](docs/grid-coverage.md) · [Compatibility matrix](docs/compatibility-matrix.md) · [Resizing](docs/grid-resizing.md) |
| Server data | [Paging, grouping, aggregates](docs/server-record-grouping.md) · [Remote virtual rows](docs/remote-virtual-rows.md) · [Grouped virtual contract](docs/grouped-server-virtual.md) |
| Controls | [Filter and lookup suggestions](docs/autocomplete.md) · [Export](docs/export.md) |
| Themes | [Tokens & appearance](docs/theme.md) · [Presets](docs/theme-presets.md) · [Icons](docs/icons.md) · [Empty states](docs/empty-state.md) |
| Engineering | [Security notes](docs/security-notes.md) · [Test results](docs/test-results.md) · [Roadmap](docs/roadmap-vi.md) |

**Upgrading from 0.4.x?** The new canonical API is `XomUI`, `xomGrid`, `xomEmptyState` and `xom-ui.*` files. Existing Kendo Core widget names remain unchanged. See the [0.5.0 migration table](docs/release-0.5.0.md).

## Development

```bash
git clone https://github.com/hao159/xom-ui.git
cd xom-ui
npm ci
npm run build
npm run demo
```

Open the local URL printed by the server (default port 4173). For verification:

```bash
npm test
npm run test:types
npm run test:integration
npm run test:package
```

**v0.5.0 validation:** 127/127 tests and 5/5 HTTP integration checks passed, with Chromium browser and npm consumer smoke tests, TypeScript, and a clean runtime dependency audit at validation time. These are specific tested scenarios, not certification of every browser or production migration.

## Scope & license

Xóm UI is a **preview**, not a full replacement for every commercial Kendo API. The Data Grid is independently implemented; the form widgets and DataSource come from the official open-source Kendo UI Core. Xóm UI is not affiliated with Progress/Telerik and contains no commercial Grid code, premium bundles or license-bypass mechanism. The `kendoGrid` compatibility alias is only registered if that plugin is absent. Prefer `xomGrid` in new applications.

Read-only remote virtual modes require their documented backend contracts; native commercial group paging, advanced clipboard and other compatibility gaps are listed in the [matrix](docs/compatibility-matrix.md). Validate page size, filters, sorting, authentication and authorization on the server; client checks are not security boundaries.

Licensed under [Apache-2.0](LICENSE), including commercial use and redistribution subject to the license terms. Preserve applicable copyright notices, [NOTICE](NOTICE) and third-party license terms. See the generated `dist/THIRD_PARTY_LICENSES.txt` for the bundled dependencies and `dist/licenses/`.

<div align="center">
  <strong>Built for practical web applications.</strong><br>
  <a href="https://hao159.github.io/xom-ui/">Explore the docs</a> · <a href="https://hao159.github.io/xom-ui/api/">API Reference (legacy v0.5.0)</a> · <a href="https://github.com/hao159/xom-ui/issues">Report an issue</a>
</div>
