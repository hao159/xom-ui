# Server paging + grouping + aggregates (ordinary Grid)

Xóm Grid uses the licensed Core DataSource for ordinary record paging. With the five server operation flags, the backend filters, orders, groups and aggregates the **same filtered dataset**. The browser receives one record page and full-set aggregate values. This is **not** Telerik's separate native `groupPaging` protocol.

## Configuration

The following is a new, original example for a JSON POST endpoint. Existing GET, JSON, parameterMap and custom Core transport callbacks remain possible.

```js
const measures = [
  { field: 'amount', aggregate: 'sum' },
  { field: 'amount', aggregate: 'average' },
  { field: 'amount', aggregate: 'min' },
  { field: 'amount', aggregate: 'max' },
  { field: 'id', aggregate: 'count' }
];
$('#orders').xomGrid({
  dataSource: {
    transport: {
      read: { url: '/orders/report', type: 'POST', contentType: 'application/json', dataType: 'json' },
      parameterMap: (request, type) => type === 'read' ? JSON.stringify(request) : request
    },
    schema: {
      data: 'rows',
      groups: 'groups',
      total: 'total',
      aggregates: 'aggregates',
      model: {
        id: 'id',
        fields: {
          id: { type: 'number' },
          branch: { type: 'string' },
          stage: { type: 'string' },
          amount: { type: 'number' }
        }
      }
    },
    serverPaging: true,
    serverSorting: true,
    serverFiltering: true,
    serverGrouping: true,
    serverAggregates: true,
    pageSize: 50,
    group: [
      { field: 'branch', dir: 'asc', aggregates: measures },
      { field: 'stage', dir: 'asc', aggregates: measures }
    ],
    aggregate: measures
  },
  groupable: true,
  pageable: { refresh: true, input: true, pageSizes: [25, 50, 100] },
  sortable: { mode: 'multiple' },
  filterable: { mode: 'menu, row' },
  columns: [
    { field: 'id', title: 'Mã', aggregates: ['count'] },
    { field: 'branch', title: 'Chi nhánh' },
    { field: 'stage', title: 'Trạng thái' },
    {
      field: 'amount', title: 'Tiền', format: '{0:n0}',
      aggregates: ['sum', 'average', 'min', 'max'],
      groupHeaderColumnTemplate: 'Nhóm: #: sum #',
      groupFooterTemplate: 'Cộng nhóm: #: sum #',
      footerTemplate: 'Tổng toàn bộ: #: sum #'
    }
  ],
  toolbar: ['excel', 'pdf', 'csv'],
  excel: { allPages: true },
  exportMaxRows: 100000
});
```

The server receives the Core read descriptors, generally `skip`, `take`, `page`, `pageSize`, `filter`, `sort`, `group`, `aggregate`. If `group` is empty, return normal records under `schema.data`. A grouped result returns `schema.groups` with one tree level per group descriptor. Only the records in [skip, skip + take) appear in leaf arrays. Even when group fragments cross multiple pages, calculate group aggregates over every **matching** record under that group path, not just the page fragment. Calculate global aggregates over the whole filtered query.

For example, with two group levels and `pageSize: 2`, this illustrative response might represent two distinct records among five matches (only sum and count descriptors requested here):

```json
{
  "total": 5,
  "aggregates": { "amount": { "sum": 155 }, "id": { "count": 5 } },
  "groups": [
    {
      "field": "branch", "value": "HCM", "hasSubgroups": true,
      "itemCount": 4,
      "aggregates": { "amount": { "sum": 110 }, "id": { "count": 4 } },
      "items": [
        {
          "field": "stage", "value": "Open", "hasSubgroups": false,
          "itemCount": 3,
          "aggregates": { "amount": { "sum": 75 }, "id": { "count": 3 } },
          "items": [
            { "id": 1, "branch": "HCM", "stage": "Open", "amount": 20 },
            { "id": 2, "branch": "HCM", "stage": "Open", "amount": 25 }
          ]
        }
      ]
    }
  ]
}
```

The default group caption uses explicit `itemCount` or an available count aggregate for the grouped field when consistent with the loaded records. If neither exists and grouping is server-paged, it describes only the loaded fragment (for example `(2 loaded)`) rather than pretending it is a full-group count. `itemCount` is an optional extra for the ordinary record-paged contract, not a request for group paging.

## Templates and query behavior

- `columns.aggregates`: list of aggregate names to include in each Grid-owned group descriptor. When a user groups a column via the Grid UI, the global aggregate descriptors also become group aggregate descriptors. Existing group descriptor aggregates are retained/deduplicated. If you pass an already constructed Core DataSource, configure its initial group descriptors yourself; Xóm Grid does not silently reconfigure that shared object.
- `groupHeaderTemplate` on the actual grouping column controls the entire group header and takes precedence over per-column header templates. A `groupHeaderColumnTemplate` on an ordinary visible column is placed in a header cell; the first visible cell also holds the group caption and toggle. This is a single-table implementation, not a claim of pixel-identical commercial Grid layout.
- `groupHeaderTemplate`, `groupHeaderColumnTemplate`, `groupFooterTemplate` receive aggregate keys applicable to the column (for instance, `sum`, `average`) plus `field`, `value`, `items`, `group`, `aggregates`, `data`, `loadedCount`, `countIsPartial`. Cross-column summary access is `aggregates.amount.sum` or `data.amount.sum`; `data.amount.group` references the group. A string template accepts restricted field interpolation, not arbitrary embedded JavaScript. Function templates are trusted application callbacks.
- `footerTemplate` always describes the global aggregate result when `serverAggregates:true` and the backend calculates full-query totals. It receives same-column metrics and the complete aggregate map as `data` and `aggregates`.
- Kendo Core permits mixed client/server flags, but client operations on a server-paged source only see that page. Use all five server flags for full-query reporting.
- Sorting, filtering and regrouping through the Grid UI reset to page one; collapse state is kept across ordinary pages but reset when report descriptors change. External dataSource calls retain the Core API.
- `excel/pdf/csv: { allPages: true }` runs a separate bounded read and preserves the live grid's query and page. It checks expected total, actual row count, and response validity; a total change, truncated answer or malformed reply is rejected. The exporter flattens group records rather than exporting visual subtotal rows; if a backend caps the request below `exportMaxRows`, use a dedicated server report/export endpoint. Cross-page data consistency with concurrent updates requires a backend snapshot.

## Defensive handling

For Grid-owned Core DataSources with server grouping/aggregates and JSON reads, an internal schema reader guard checks the actual configured schema (string paths and function accessors, after any app-provided schema.parse):
 
- Safe integer total and expected number of records on the current page.
- Tree level/field, subgroup flags, nonempty group items, sibling group uniqueness and record membership by group path.
- Requested aggregate metrics exist and have valid numeric/count/date/null types. The browser cannot prove that a well-formed number was computed correctly by your database; backend tests remain essential.
- Unique record IDs, if a model ID is configured. Use stable unique IDs for selection/export.
- If a query becomes obsolete while reading, remove the stale result and wait for the current query.
- Invalid reports clear rows, pager info and numeric footers and show a retryable error instead of an authoritative-looking partial figure. A report modified locally (add/remove/change/sync) suppresses server aggregate templates and rejects report export until a valid server read refreshes it. This avoids presenting old totals as current after an edit; use Refresh after saving pending changes.

Shared external DataSources keep their identity and callbacks unmodified. After a shared read, the Grid validates its processed result, and it checks raw data when ordinary schema field paths are used (not when a caller-defined parser/accessor would need to be executed twice). For custom external parsers, caller-side schema error handling is necessary to reject malformed transport replies before Core processes them. For strongest pre-processing protection, pass the configuration object to the Grid rather than an externally constructed instance. This validation is for ordinary JSON reports, not a general XML/OData adapter. Grouped server reporting reads and exports were verified; production database implementation and concurrent write consistency are not certified.

## Native GroupPaging vs explicit grouped virtual mode

The official commercial Grid's `dataSource.groupPaging:true` changes paging to count collapsed group headers, inserts descendants into that logical list as groups expand, and requests descendants from the server by group filters. Nested group expansion can make a further count request. This differs from ordinary record paging, where the page is a fixed slice of records no matter which captions are collapsed. Xóm Grid currently rejects the native flag in ordinary mode rather than pretending to support that protocol. The separately documented grouped virtual adapter is an explicit bounded logical-row protocol for similar user behavior; it does not reuse proprietary server adapters or promise native wire compatibility. Use this ordinary configuration when the backend already provides Kendo's documented server grouping response.

Public references (Telerik documentation, independently implemented Grid, no paid source):
- [DataSource schema and server group/aggregate response formats](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/configuration/schema)
- [DataSource server-side operation flags](https://www.telerik.com/kendo-jquery-ui/documentation/framework/datasource/datasource-operations)
- [Grouping and aggregates](https://www.telerik.com/kendo-jquery-ui/documentation/controls/grid/grouping/aggregates)
- [Group templates](https://www.telerik.com/kendo-jquery-ui/documentation/controls/grid/templates/group-templates)
- [Native GroupPaging protocol](https://www.telerik.com/kendo-jquery-ui/documentation/controls/grid/grouping/group-paging)

## Evidence

Run `node --test tests/grid-server-report.test.mjs`. The isolated real Chromium + HTTP suite passed eleven cases: record paging across nested groups, per-group/global five operations, UI sort/filter/regroup, template contexts, partial count label, malformed replies (nine types) and retry, schema function parse and query state roundtrip, external DataSource identity, superseded page, actual CSV download and changed-total export rejection, zero and short final pages, dirty-edit aggregate suppression, and explicit native groupPaging rejection. Use the release test report for packaged and regression verification.
