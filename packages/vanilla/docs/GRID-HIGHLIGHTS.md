# Grid highlight và tổng hợp vùng chọn

Hai trạng thái độc lập. Đánh dấu vàng chỉ là ghi chú trực quan, không thay đổi dữ liệu, quyền sửa, selection hay truy vấn.

```ts
const grid = createGrid('#orders', {
  dataSource: orders,
  columns: ['id','customer','amount','paid'],
  cellSelection: 'multiple',
  cellAggregates: ['count','sum','average','isTrue'],
  statusBarTemplate: ({aggregates}) => `Tổng: ${aggregates.sum ?? '—'}`
});
grid.highlight(grid.items()[0]); // native HTMLTableRowElement
grid.highlight([grid.items()[0].cells[2],grid.items()[1].cells[2]]);
console.log(grid.highlight()); // currently rendered highlighted elements
grid.clearHighlight(); // selection remains unchanged
```

- `highlight(elements)` replaces annotations after validating **all** elements are attached data rows/cells belonging to this Grid. It rejects nested Grid, header, command/spacer and foreign/stale DOM; cap 10,000. Getter returns currently rendered elements, not off-screen IDs. Marks follow typed record identity/field through sort/page/virtual scrolling and reset on source replacement; explicit clear removes off-screen marks too. Annotations are not export, selection, persistent state or data transformations.
- `cellAggregates: true` enables eight metrics: count (all selected data cells including null), sum/average/min/max (finite numbers only, not strings), earliest/latest (valid Date only), isTrue/isFalse (exact booleans). An explicit array enables a subset. Undefined values for omitted metrics; no matching numbers/dates return null. Numeric totals use compensated floating-point addition; not decimal/accounting arithmetic. Overflow is null, not Infinity.
- `getSelectionAggregates()` gives a detached summary with `aggregates, complete, unloadedRows`. For nonvirtual row selection, compute current verified page and visible data columns. Cell selection requires the existing settled flat page. Persisted IDs outside the page are not fetched or counted; bar displays explicit loaded-page warning. No fake full database totals. During load/error/deferred state, the bar is hidden and no stale aggregate is exposed.
- `statusBarTemplate` receives that typed summary and returns literal text or a detached DOM Node. No HTML evaluation. App-owned DOM templates are responsible for their own content. Default bar formats in vi-VN, fits mobile, works in dark/light themes. Without `cellAggregates` a template enables all metrics; explicit false disables. Currently not supported with virtual selection or checkbox-only selection; use ordinary nonvirtual loaded rows/cells.
- Demo: `npm run demo` → `/demo/grid-highlights.html`. GitHub Pages preview runs fixture providers locally in the browser, no actual HTTP API request.
