# Security and dependency notes

- Production dependencies are pinned and lockfile committed in source delivery.
- Initial ExcelJS experiment was removed before release because npm audit reported an unzipper Zip Slip advisory and a UUID bounds-check advisory. The package now uses a write-only OOXML XLSX generator with fflate; there is no workbook import/unzip-to-disk path in the public library.
- On 2026-12-27, `npm audit --omit=dev --json` after the dependency change reported **0 known vulnerabilities** for the resolved production tree (17 production dependencies). This is a point-in-time advisory scan, not a penetration test or guarantee.
- Default Grid display treats record values as text. Template interpolation does not use eval/new Function; developer callbacks and opt-in raw HTML are trusted extensions, not arbitrary user content. Review application CSP and third-party Core widget behavior when integrating.
- Consumer backends must authenticate and authorize every read and mutation, validate allowed fields and filter operators, parameterize queries, enforce page/row limits, validate numeric precision and timestamps, and handle idempotency as required by their own domain.
- XLSX text cells must not become formulas. CSV protects spreadsheet-leading formula characters; CSV is not a substitute for real XLSX. PDF export uses an embedded open font with Vietnamese support; see export notes for data and pagination limitations.
- This project does not contain the commercial Kendo Grid or activation bypasses. The Core and theme dependencies are their respective official permissively licensed packages; distribute their licenses/notices with built assets.
