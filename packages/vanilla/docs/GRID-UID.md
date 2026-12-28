# Native record UID

```ts
const uid = ds.uidFor(42);
const row = uid ? ds.getByUid(uid) : undefined;
const tr = grid.items()[0];
const item = tr.dataset.uid ? ds.getByUid(tr.dataset.uid) : undefined;
```

Native opaque runtime UID, independent of user-supplied `uid` fields and typed primary key. A numeric ID 1 and string ID "1" never share a UID. All public lookups return detached copies; modify through DataSource mutation APIs. No server lookup, no credentials and no persistent UID across reloads.

- Local: unique stable ID in full source, including records outside current filter or page. UID stays stable across sort/filter/paging/update; local virtual rows also have `data-uid`. Explicit deletion retires UID immediately (including staged local delete); rollback restoring a deleted record allocates a new UID. Update rollback retains UID. A delete+create with same ID is a new identity. Replacing data retires all old UIDs, even if primary keys recur.
- Remote: only the current verified committed page. While loading, error, deferred or unsettled, lookup returns undefined. Same-page refresh keeps matching IDs; after page changes, IDs no longer in page are retired. Returning to an old page issues fresh UID. Remote draft modifications use separate getDraft; UID resolves committed record. No off-page fetch or remote independent/window-cache UID.
- Duplicate/missing/nonfinite primary identities do not receive a UID. Different sources have independently generated namespaces. `getByUid` unknown/retired returns undefined; disposed source follows existing disposed guard. Lookup map lazily built, no unbounded remote-page retention. Actual Grid rows use `data-uid`, never copy app-injected UID field.
- This is partial Kendo parity: native detached record rather than ObservableObject and no separate UID for model without unique ID or independent remote virtual window. Do not use runtime UID as server authorization or durable database ID.

Demo: `npm run demo` → `/demo/grid-uid.html`. Static preview uses fixture in local browser.

## Sort original array: inPlaceSort

```ts
const orders = [{id: 1, amount: 300}, {id: 2, amount: 100}];
const ds = new DataSource({data: orders, inPlaceSort: true});
await ds.sort([{field: 'amount', dir: 'asc'}]);
// orders[0] is the original record with id 2.
```

Default false leaves the supplied array untouched. True requires a mutable ordinary extensible dense JavaScript array of records with writable index slots, not an accessor, sparse, frozen or subclass array; Proxy arrays are unsupported. Remote sources and schema normalization cannot use this option. An initial configured sort or group, a committed explicit sort/group (including both in a single query), and replacement with an active sort/group reorder the full caller array, even rows outside the filter or page. Stable ties keep prior order. Clearing all sorting/grouping retains the current order, not the original insertion order. A deferred query `setQuery(...,{read:false})` waits for an explicit read/committed query before writing back; independent `readQuery`/`readWindow` never write back. If an array becomes invalid before the sort, the sort rejects without altering its slots; deferred failed read remains unsettled until retried. The original object references and values are preserved. Only ordering is written back: native source records still use detached copies, so CRUD, new/removed rows, caller field edits and schema are not silently synchronized. Use `replace` to rebind the input. This is limited native migration support, not a shared observable collection.

In the UID demo, select **Sắp xếp mảng gốc**, then click the amount header to see the original array reorder across both pages.
