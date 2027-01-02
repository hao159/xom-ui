# DataSource — Tra cứu bản ghi và model native (Alpha.140)

Tra cứu theo ID hoặc vị trí trên **nguồn đã xác minh**, không phát sinh request. Numeric ID `1` và string ID `"1"` khác nhau; không dùng index trong DOM làm ID.

```ts
import { createDataSource, type DataRecordLookupOptions } from '@hao159/xom-ui-vanilla';

const ds = createDataSource({
  data: [{id:1, name:'An', amount:12}, {id:'1', name:'Bình', amount:25}],
  batch:true,
});
await ds.read();
const snapshot = ds.get(1); // detached copy; mutation does not write to source
const options: DataRecordLookupOptions = {model:true};
const row = ds.get(1, options);
if (row) {
  console.log(ds.at(0, options) === row); // true
  console.log(ds.indexOf(row)); // 0
  await row.set('amount', 13);
  console.log(row.get('amount'), row.dirty); // 13, true
  await row.cancel(); // batch enabled, no submitted transaction
}
```

## API và phạm vi

| Phương thức | Kết quả |
| --- | --- |
| `get(id)` | Snapshot detached của ID duy nhất, hoặc undefined; ID trùng throw. |
| `at(index)` | Snapshot detached của vị trí nguyên zero-based, hoặc undefined. |
| `get(id,{model:true})` / `at(index,{model:true})` | Stable, frozen native `RecordHandle<T>` đồng nhất với `record(id)`. Chỉ ID duy nhất đã được xác minh. `at` trả undefined khi ID thiếu hoặc mơ hồ. |
| `indexOf(recordOrId)` | Index xác định theo typed ID, snapshot do nguồn cấp hoặc handle còn hiệu lực. -1 khi không tìm thấy/khác nguồn/đã hết hạn. ID trùng throw. |
| `uidFor(id)` / `getByUid(uid)` | UID opaque do native cấp, detached lookup; không UID cho ID mơ hồ, thiếu hoặc đã hết hạn. |

Only the explicit literal `{model:true}` is accepted for model lookup. Unknown option keys, accessors and invalid option values are rejected rather than coerced. Invalid runtime ID (undefined, nonfinite number, unexpected type) returns undefined; invalid index returns undefined. No arbitrary mutable JavaScript Model properties or implicit server lookup.

- Local: canonical source order (including explicit in-place sort), not a filtered/paged Grid row index.
- Remote serverPaging: only the currently verified loaded page. An independent `readQuery` or `readWindow` does not change this lookup scope. Group leaves are records; group headers/footers do not consume record indices.
- Remote client operations with explicitly bounded complete collection: canonical verified collection, including records outside the current display page. Reuse of the same verified collection keeps the model and index; never fetch every page just to service a lookup.
- Remote loading/error/offline: no unverified lookup. Explicit stale offline view is separate (`offlineView()`). Remote draft changes through `RecordHandle` do not fabricate committed rows, counts or aggregates; a staged deletion may leave a committed snapshot but its model is unavailable until canceled.
- A live handle supports existing `get` / `set` / `patch` / `subscribe` / `cancel` and validated mutation/receipt contracts; lookup itself never writes. Optimistic mutation does not change identity. An explicit current ID (or plain caller record with that ID) is a new lookup, not a historical owned snapshot.

## Identity lifecycle and performance

The first lookup after a source collection is created indexes its typed IDs, canonical positions, ambiguity and issued provenance. Warm get/indexOf/at are O(1) in row count; returning a detached record still costs the size of that record. An actual collection change rebuilds the O(n) index; no extra work per repeated getter or local filter/page projection. Index and issued active handles are bounded by the loaded collection; discarded identities are retired.

Delete/recreate, local rollback of a replacement, explicit rebind and committed page change cannot re-authorize an older handle or tagged detached snapshot even if the same typed ID appears again. Committed server page transitions reconcile identity even if no subscriber or getter runs between pages. Same-page reload of a still-present unique ID preserves the handle; pending remote reads are unavailable, not a moment of authorization. Stale/unverified responses never publish. On dispose all previously issued handles are unavailable.

Measured in the isolated Node/Chromium test, 100,000 mixed typed IDs. Independent oracle: one cold build (100,001 ID probes), then 10,000 random get/indexOf/at triples (30,000 probes); Node warm ~151 ms. Chromium same size first lookup ~45 ms, 1,000 warm triples ~6.5 ms and 3,000 probes. Wall times depend on device; tests assert exact returned values and probe/identity bounds, not speed thresholds. Also tested actual loopback HTTP paging/grouping and batch receipt plus Chrome desktop and touch mobile: native Grid selection, typed numeric controls, edit/cancel and page transitions.

Run `npm run test:datasource-lookup` after `npm run build`. Demo: `npm run demo` and `/demo/datasource-lookup.html`. GitHub Pages uses a labeled static fixture, no live backend.

## Migration limits

Compare official Telerik references: [get](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/get), [at](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/at), [indexOf](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/indexof), [data](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/data). Xóm UI preserves existing detached defaults and adds explicit native model lookup, so get/at remain **partial**, not claiming proprietary Kendo ObservableObject/Model or MVVM compatibility. See [lifecycle](DATASOURCE-LIFECYCLE.md), [schema](DATA-SCHEMA.md), [server operations](SERVER-OPERATIONS.md), and [offline](OFFLINE.md).

### Share an actual editable model across DataSource and Grid

The explicit `{ model: true }` lookup option works on `get`, `at`,
`getByUid`, `data` and `view`. Every ordinary verified record resolves
to the same source-owned handle; the original detached getters remain
unchanged. A grouped view preserves detached group field, value, count and
aggregate metadata and places live handles only at actual page record leaves.

```ts
const model = { model: true } as const;
const h = source.get(42, model);
const byUid = h && source.getByUid(h.uid, model);
const allModels = source.data(model);
const pageOrGroupTree = source.view(model);
const inserted = await source.insert(0, { id: 43, amount: 100 }, model);
// Local append: await source.add({ id: 44, amount: 200 }, model)
if (inserted) await inserted.set('amount', 125);
// Grid: grid.dataItem(rowElement, model), grid.dataItem(43, model),
// grid.selectedDataItems(model) -- selected verified records only.
```

Model collections reject missing or duplicate stable row identity instead of
dropping it silently. Remote ordinary pages expose only verified loaded
records; changing pages retires unavailable UIDs. Virtual-only row leases
remain detached read-only snapshots; requesting a model returns undefined
rather than permitting an unverified write. No model lookup fetches data.
For a model-returning `add` or `insert`, only local sources are supported;
the exact created UID is captured before publishing change events. If a
reentrant subscriber removes/replaces the record, the successful operation
returns undefined rather than the replacement. Legacy mutation return values
remain unchanged. Group metadata and collection order are detached; model
writes run through the existing DataSource validation and transaction path.

## Alpha.196 — Native model access

`const models = dataSource.modelAccess()` returns a stable native view: `models.get(id)` returns the exact same sourced RecordHandle as `get(id,{model:true})`; `models.at(index)` also returns a scoped native model for a unique record with no business identity. This is equivalent to `at(index,{model:true,unidentified:true})`. The separate existing `at(index,{model:true})` and detached default are unchanged. Unidentified records use an opaque runtime UID, never a fabricated business ID. Simple local nonbatch records can safely set/patch nonidentity fields; remote, batch, model-ID and in-place-sort unidentified records are read-only. Scope loss, rebind and disposal retire the model. Ambiguous duplicate object references reject model lookup. No HTTP request is made by lookup.

References: [get](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/get), [at](https://www.telerik.com/kendo-jquery-ui/documentation/api/data/datasource/methods/at).

## Alpha.226: native model collection

The same stable `ds.modelAccess()` now exposes `data()`, `view()`, `getByUid(uid)` and `indexOf(model)`. Unique ID-less records use opaque runtime UIDs, not business IDs. Complete local data includes all records; view is the real current page with detached grouped metadata and model leaves (unlike the legacy full group tree). Verified server-grouped data returns group structure. The model collection array itself is detached; use model methods to change rows. Remote reads must settle, and remote ID-less rows are read-only and expire when their scope changes. Duplicate identities and foreign or stale handles never authorize a mutation. Existing detached data/view and explicit typed model mode remain unchanged. Remote data setter deliberately still unsupported.

## Alpha.227: exact model insertion and removal

`await ds.modelAccess().add(row)` or `await ds.modelAccess().insert(index,row)` appends/inserts and returns the exact created model. Existing schema-defined stable identity/defaults use unchanged typed insertion. In simple online local nonbatch, non-autoSync, non-inPlaceSort sources without required model identity, an omitted/null ID produces an opaque occurrence handle, never an invented business ID. Equal-looking records remain separate. The returned handle can be edited, looked up by UID/index and removed with `modelAccess().remove(model)`; foreign, retired, protected and ambiguous handles fail closed. Reentrant replacement cannot return another row. Safe bounded own-data insert clones input; legacy add/insert/remove unchanged. Remote indexed insertion remains unsupported.

## Alpha.228: authoritative remote create model handoff

`await ds.modelAccess().add(row)` also supports configured ordinary HTTP create (explicit or server-generated ID). The model is captured from the actual authoritative refreshed page, after the matching verified committed receipt and before public read-end/change callbacks; no model is synthesized from the submitted fields or receipt. If the confirmed new record is off-page, refresh fails, or a reentrant callback supersedes scope, the result is undefined. The verified receipt remains available; no extra read or automatic page change. For an uncertain create, `await ds.modelAccess().retryCreate()` retries the same immutable request and returns the verified model if loaded. It refuses all other mutation kinds or final outcomes. The ordinary remote indexed insertion and model-returning atomic batch draft are intentionally still unsupported. Native detached and batch APIs retain existing behavior.
