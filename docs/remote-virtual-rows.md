# Remote virtual Grid rows (opt-in)

This mode is for large, read-only, server-paged tables. It is separate from local/loaded-row virtualization. Rather than fetch an entire dataset, the Grid reads only the server pages needed by the viewport and overscan. The ordinary Core DataSource is retained as the application's query object, while isolated read-only Core DataSources provide the virtual page cache. No potentially stale primary DataSource view is rendered.

~~~js
$('#orders').xomGrid({
  height: 480,
  dataSource: {
    serverPaging: true, serverSorting: true, serverFiltering: true,
    pageSize: 100,
    transport: { read: { url: '/api/orders', dataType: 'json' } },
    schema: {
      data: 'data', total: 'total',
      model: { id: 'id', fields: {
        id: { type: 'number', editable: false },
        customer: { type: 'string' },
        amount: { type: 'number' }
      } }
    }
  },
  columns: ['id', 'customer', 'amount'],
  sortable: true, filterable: true,
  selectable: 'multiple,row', persistSelection: true, navigatable: true,
  pageable: { input: true, pageSizes: [20, 50, 100, 200], refresh: true },
  scrollable: {
    virtual: {
      remote: true, rowHeight: 36, overscan: 8,
      cachePages: 8, maxConcurrent: 2,
      snapshotField: 'revision' // optional consistency token
    }
  }
});
~~~

## Server contract

For a Core DataSource request with skip=300, take=100 and any current sort/filter descriptors, the endpoint must return this shape (with exactly 100 matching records in data):

~~~json
{
  "skip": 300,
  "take": 100,
  "total": 100000,
  "revision": "snapshot-42",
  "data": []
}
~~~

- **skip and take are mandatory integer response echoes**, not inferred from the request; they must exactly match the requested offset/page size. The Grid verifies the raw total, Core total, and exact expected row count: max(0, min(take, total - skip)). Offset mismatch, partial/extra page, invalid total, missing ID, and duplicate IDs across cached pages produce an error.
- The server filters and sorts the **entire** result before paging. Use a stable unique-ID tie breaker (e.g. customer then ID). Never filter/sort an already sliced page.
- If total changes between pages, or the configured optional revision token changes, the cache is invalidated and Retry is shown. Mixed pages from different revisions are not displayed. For mutable data, the server should provide snapshot-consistent paging or a revision token. Without one, same-total mutations cannot always be detected; echoes verify the contract, not the internal correctness of a malicious or broken endpoint.
- Non-default response fields: offsetField:'offset', takeField:'limit', totalField:'count', snapshotField:'revision'. Dotted field paths work. Raw metadata must use JSON numbers, not numeric strings. If schema.total is a function, explicitly configure totalField for the raw response. The revision token is a stable string or number.
- Core transport parameterMap, authentication headers and schema are retained for virtual reads. The primary DataSource still performs its normal initial/query read; a query change can issue that read plus the first virtual page. Both are bounded requests. Window reads never replace the primary DataSource view. Authentication, authorization and query validation remain the application's responsibility.
- Ordinary HTTP read config receives a timeout. A custom callback transport must settle its read/error callback. Slots remain occupied until actual completion, even across query changes/reconfiguration. A non-settling custom transport can stall new reads rather than allow unbounded requests.

## Options

| Option | Default | Scope |
|---|---:|---|
| remote | false | Explicit true in scrollable.virtual |
| rowHeight | 36 px | Fixed slot, 24–100 px; oversized cell content clipped |
| overscan | 8 | Extra slots, 0–50 |
| pageSize | 100 | Used when Grid constructs a DataSource without its own pageSize; actual size 20–500 |
| cachePages | 8 | LRU pages, 2–32; must fit viewport and overscan |
| maxConcurrent | 2 | 1–4 independent virtual page reads, including obsolete in-flight generations; primary DataSource can have one additional read |
| maxRows | min(500,000, floor(12,000,000 / rowHeight)) | Result cap bounded by conservative scroll height; larger totals fail closed |
| requestTimeout | 15,000 ms | 1,000–60,000 ms |
| offsetField / takeField | skip / take | Required server range echoes |
| totalField | schema.total string | Raw total response field |
| snapshotField | off | Optional consistency token |

~~~js
const grid = $('#orders').data('xomGrid');
grid.scrollToIndex(20000);       // zero-based index, not record ID
console.log(grid.virtualState()); // accepted total, page, cache, in-flight, generation
~~~

scrollToIndex returns true if a jump was accepted and schedules the asynchronous read; rows may not yet be loaded. scrollToItem(id) only resolves currently cached IDs. Keyboard navigation (including Ctrl+Home/End and PageUp/Down) loads the destination. The virtual pager reflects the first visible row, not the primary DataSource page. Near the tail the viewport may begin before the last page to fill the screen. Page size changes start a new generation; “All” is never offered. virtualState().total is the authoritative accepted virtual total; dataSource.total() follows the ordinary primary request lifecycle separately.

Selection uses stable IDs with persistSelection. Header select-all selects **loaded visible/overscanned rows**, not the whole remote result. Shift ranges require contiguous loaded rows in the rendered window; incomplete ranges are rejected. getSelectedData returns cached models only; selectedKeyNames preserves persistent IDs. Default export takes the current virtual page from the cache; selected-only export rejects when selected IDs are not cached. All-pages export is intentionally unavailable in this mode; use a dedicated authenticated server export endpoint.

## Unsupported combinations and limits

Editing, grouping, aggregate queries/rows, detail templates, endless transport, offline storage, remote data without explicit serverPaging/serverSorting/serverFiltering or unique schema.model.id, and unsupported transport configs are rejected. A bounded height and readable Core transport are required. Direct external writes are not supported; use a regular Grid for editing and refresh afterward. Column virtualization, variable-height rows, cross-query server snapshots managed by the client, and arbitrary unseen ID-to-offset lookups are out of scope. Do not override fixed row-height CSS.

## Regression evidence

The 100,000-row fixture generates records by server offset, without materializing or downloading the entire dataset. In a local HTTP Chromium mock, **7/7 new remote suites and 9/9 existing Grid suites passed** in 30.5 seconds. Verified: far jumps/tail, cache and concurrent-request bounds, remote sort/filter, stale delayed response rejection, inconsistent range/total/revision, empty and short results, page-size/state roundtrip, explicit autoBind, duplicate/partial pages, fixed-height slots despite oversized custom content, stale range selection, timeout/retry, persistent selection and keyboard navigation/export/incompatibility guards. Run:

~~~sh
node --test --test-concurrency=1 tests/grid-browser.test.mjs tests/grid-remote-virtual.test.mjs
~~~

No production database, physical device or million-row benchmark was run.

