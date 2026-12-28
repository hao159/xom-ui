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
