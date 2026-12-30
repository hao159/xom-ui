# Optional Reports (XLSX/PDF)

The TypeScript/DOM core remains small and does not load the report engine. Import the separate optional entrypoint only where the application needs binary exports.

```ts
import { createGrid } from '@hao159/xom-ui-vanilla';
import { attachGridReports, exportGridExcel, exportGridPdf } from '@hao159/xom-ui-vanilla/reports';
import '@hao159/xom-ui-vanilla/style.css';

const grid = createGrid('#orders', { dataSource: orders, columns: ['id', 'customer', 'amount'] });
const detach = attachGridReports(grid, {
  excel: { fileName: 'orders.xlsx', scope: 'page' },
  pdf: { fileName: 'orders.pdf', title: 'Báo cáo đơn hàng', landscape: true },
  onError(error) { console.error(error); }
});
// Or bind your own buttons:
await exportGridExcel(grid, { scope: 'page', fileName: 'orders.xlsx' });
await exportGridPdf(grid, { scope: 'page', download: false }); // Uint8Array
// On teardown: detach(); grid.destroy();
```

**Scope:** `page` exports the current local or server page / bounded virtual window; `all` only works for local data. Server exports never fetch the complete remote database. For a full remote report, implement a dedicated server job with explicit authorization and resource limits.

For non-Grid data, use `createExcel({ rows, columns, ...options })` and `createPdf(...)` to return actual XLSX/PDF bytes, or `saveExcel` and `savePdf` to download in a browser. `columns` may be field strings or typed descriptors. Use explicit `exportValue` / `pdfValue` callbacks rather than running DOM cell renderers. XLSX preserves numeric, boolean and date cell types; strings starting with formulas are inert. PDF embeds a licensed font covering Vietnamese; use explicit custom TTF data or opt in to replacement for unsupported glyphs.

Official Core/Kendo and jQuery are not imported. The report implementation reuses Xóm UI's independently authored OOXML and PDF routines with permissive fflate, jsPDF, AutoTable dependencies prebundled in a separate artifact. Font license and actual bundled dependency notices: `dist/REPORT_LICENSES.txt`, `dist/report-licenses/`, `docs/export-font-OFL.txt`. The classic browser optional file is `dist/xom-ui.reports.iife.js`, global `XomUIVanillaReports`; load after the core script. The lightweight core is not enlarged by the optional report bundle. No external font/network requests.

Test `npm run test:reports` for real ZIP/OOXML, PDF text, browser downloads and no jQuery/Kendo globals.

## Export lifecycle events (alpha.34)

Use Grid callbacks to customize a detached export snapshot before generating the file.

```ts
const grid = createGrid('#orders', {
  dataSource: orders,
  columns: ['id', 'customer', 'amount'],
  onCsvExport(e) { e.fileName = 'orders.csv'; },
  onExcelExport(e) {
    e.options.sheetName = 'Orders';
    e.options.fileName = 'orders.xlsx';
    e.columns = e.columns.filter(c => c.field !== 'id');
  },
  onPdfExport(e) {
    e.options.orientation = 'landscape';
    e.options.title = 'Báo cáo đơn hàng';
  }
});
attachGridReports(grid);
await grid.saveAsCSV({scope:'page', download:false});
```

- CSV toolbar and `saveAsCSV` use the same synchronous event. For native CSV-only formatting and explicitly bounded remote all-pages (not Reports XLSX/PDF), see [Grid CSV](GRID-CSV.md). Mutate `csv` or `fileName`; `preventDefault()` / returning false prevents download and returns null. `exportCsv` and `exportSelectedToCSV` remain raw, side-effect-free helpers. Custom CSV strings are trusted application output; retain formula escaping when modifying them.
- Optional Reports events receive `sender`, `scope`, detached `rows`, `columns`, and `options`. Changes affect the file, not Grid records. Direct adapter calls and attached toolbar invoke exactly once; veto suppresses download but preserves the existing Uint8Array return contract. Explicit download:false cannot be overridden by event. Callbacks are synchronous; thrown/rejected callbacks do not download.
- No full remote database reads. Scope 'all' remains local-only, server export must be a separately authorized app operation. Active editing and unsynced remote batch block export.
- Excel event uses native typed report model, not Kendo Workbook. PDF event does not offer Kendo Drawing Group or page progress promise. Those two are partial compatibility, not full parity.

## Grouped Excel headers (Alpha.65)

```ts
const grid = createGrid('#orders', {
  dataSource: orders,
  columns: [
    {field:'id',title:'Mã'},
    {title:'Khách hàng',columns:[
      {field:'customer',title:'Tên khách'},
      {title:'Giao nhận',columns:['city','status']}
    ]},
    {title:'Thanh toán',columns:['amount','paid']}
  ]
});
await exportGridExcel(grid, {
  groupedHeaders: true, title:'Báo cáo đơn hàng',
  scope:'page', fileName:'orders.xlsx'
});
// Also supported by createExcel/saveExcel with nested ReportColumnGroup definitions.
```

- `ExcelOptions.groupedHeaders` defaults to false, preserving existing flat
  exports. True generates real OOXML horizontal merge cells for adjacent
  exported leaves sharing the same declared group identity. Identically
  titled distinct groups never merge; gaps and reordered columns are split.
- Each leaf name remains intact on the final header row (unmerged), so Excel
  AutoFilter references that row. The freeze pane includes the optional title,
  all band rows and the leaf row. Shallower paths leave upper cells empty.
- Grid adapters derive header paths from the detached declared group metadata
  and the actual export-column snapshot. The optional `ReportColumn.headerPath`
  contains ordered `{id:string,title:string}` bands (maximum five); named IDs
  must have consistent title/parent; `xom-direct:` is reserved for automatically
  generated group identities. A direct `ReportColumnGroup` uses
  `{title,columns,hidden?,exportable?}`. Direct nested definitions with a
  conflicting explicit leaf path fail instead of inventing a layout.
- The existing event receives detached flat leaves including their paths;
  column removal/reordering/override changes the real worksheet geometry.
  `preventDefault()` suppresses download. No change to typed values, formula
  escaping, scope, selection, or prohibition on full remote exports. CSV remains flat, and PDF remains flat by default. This is not a proprietary Workbook object.
- Demo: `/demo/column-bands.html` → Xuất Excel nhóm.

## Grouped PDF headers (Alpha.66)

```ts
await exportGridPdf(grid, {
  groupedHeaders:true, orientation:'landscape',
  scope:'page', fileName:'orders.pdf'
});
// Or createPdf/savePdf with nested ReportColumnGroup / explicit headerPath.
```

- `PdfOptions.groupedHeaders` defaults to false. When at least one group
  exists, true produces real PDF table column spans by contiguous group ID
  and a complete leaf row, including after an export event changes order
  or drops leaves. The same nested groups and path validation apply as XLSX.
- Grouped bands must fit a single printable width. Widths are fit using the
  same leaf sizing constraints as flat fit-page mode, down to 28 pt per leaf
  where necessary, while long labels wrap. If the table cannot fit at that
  minimum, or header height leaves insufficient space for a data line, export
  rejects with a clear error. Choose a larger/landscape paper, shorter titles,
  or fewer columns.
- Horizontal grouping across separate page sections is not implemented.
  With actual group bands, `horizontalPageBreak:true` explicitly rejects;
  omit the option or set it false for grouped PDF. Ordinary flat PDF retains
  its existing horizontal pagination and repeated identifier options.
  Vertical pagination and `repeatHeaders` remain available.
- Verified by parsing the actual generated PDF text positions and page
  dimensions (Poppler): band/leaf geometry, vertical repetition, every data
  value once, flat default, no out-of-page text, and invalid group rejection.
  Actual Chromium downloads and event/veto/selection/100k remote page tests
  preserve the existing scoped export contract. Not a Kendo Drawing Group.
- Demo: `/demo/column-bands.html` → Xuất PDF nhóm.
