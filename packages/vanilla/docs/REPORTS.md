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
