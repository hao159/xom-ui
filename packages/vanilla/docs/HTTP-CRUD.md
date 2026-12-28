# Native non-batch HTTP CRUD (Alpha.57)

Existing `transport.read` and atomic `commitBatch` remain independent. Configure normal server-paged reads with any of `transport.create`, `transport.update`, `transport.destroy`. Missing operations are unavailable, not silently simulated. Direct DataSource add/insert(row), update(id, patch), remove(id) perform one immediate HTTP mutation and refresh the current authoritative page.

```js
const source = DataSource.create({
  schema: {model: {id:'id', fields:{
    id:{type:'number', required:true, readOnly:true},
    name:{type:'string', required:true},
    amount:{type:'number', required:true, validate:v=>typeof v==='number' && v>=0}
  }}},
  transport:{
    read:{url:'/api/records',method:'POST'},
    create:{url:'/api/records/create',method:'POST'},
    update:{url:'/api/records/update',method:'PATCH',
      parameterMap:(request,kind)=>({payload:request,kind})},
    destroy:{url:'/api/records/delete',method:'DELETE'}
  }
});
await source.read();
await source.update(1,{amount:120});
```

URL string shorthand defaults POST/PATCH/DELETE respectively. Each operation can specify a static URL or synchronous URL factory (called with a detached query/request, and mutation kind), explicit allowed method (create POST; update POST/PATCH/PUT; destroy POST/DELETE), headers, credentials and its own synchronous JSON-object parameterMap. HTTP(S), no URL credentials, fragments or redirected requests. Read-only HTTP URL validation is unchanged; user-specified backend still enforces authorization, CSRF and optimistic concurrency. A supplied stable ID must be nonempty string <=512 chars or safe integer. Server-generated identities and legacy callback-style transports are not implemented. OData remains read-only with static URL and fixed parameter mapping.

A shared optional `transport.parameterMap(data, operation)` receives the detached typed query for `read` or the typed mutation request for `create`, `update`, `destroy`. An operation's own `parameterMap` overrides the shared mapper. Both return a synchronous plain object. Example:

```js
const options = {transport: {
  parameterMap: (data, operation) =>
    operation === 'read' ? data : {payload: data},
  read: {url: q => '/api/orders?view=' + encodeURIComponent(q.take), method:'POST'},
  create: {url: '/api/orders', method:'POST'},
  update: {url: r => '/api/orders/' + encodeURIComponent(r.id), method:'PATCH'},
  destroy: {url: r => '/api/orders/' + encodeURIComponent(r.id), method:'DELETE'}
}};
```

Mutation URL factory and mapper are evaluated once before the attempt; the resolved URL, HTTP method, headers and serialized body are reused unchanged on uncertain retry. Changing a factory's captured state cannot redirect a previously prepared retry. Read factories are evaluated per new read. A factory receives a clone, so mutating its input cannot alter source state or the immutable attempt. Provider-side authorization remains mandatory. A syntactically valid URL is not proof of a trusted endpoint.

## Receipt contract

Every mutation carries fresh `requestId` (128-bit random), `kind` ('create'|'update'|'destroy'), stable typed `id`, `row` (normalized full new record or null for delete), `previous` (canonical loaded record or null for create). JSON serialized once after parameterMap; the `Idempotency-Key` header always equals requestId. A server MUST atomically compare the previous record, reject changed idempotency payloads and persist final receipt per request ID, authorize independently, and reply:

```json
{"requestId":"<same-id>","id":1,"status":"committed"}
```

Status is committed (HTTP success required), rejected, or conflict. Typed ID and request ID must match; optional message <=1024 characters. Receipt JSON is capped at 64 KiB. Missing/invalid receipt, timeout, fetch failure or malformed response is uncertain even if HTTP status suggests a known result. A verified rejection/conflict does not mutate local data. No local optimistic write; invalidates official snapshot until refresh.

- `getMutationState()` exposes idle/sending/uncertain/rejected/conflict with requestId, operation and ID when pending.
- `retryMutation()` is an explicit exact request-ID/body retry, only uncertain. Never automatically retries; never prepares a new ID for uncertain mutation. `dismissMutation()` only after definite rejection/conflict; refresh before new edits.
- Committed receipt is final; read refresh can fail without resending or re-applying. Last page clamps after deletion. In-memory attempt only; before reload/dispose with uncertain status, retain request ID externally and reconcile using your backend. No automatic offline journal for this transport.
- Grid nonvirtual popup/inline/incell uses transport operations; create requires a stable-ID factory `editable.create`. Pending locks other mutations, toolbar offers explicit retry/dismiss; separate older Grid save/remove callbacks remain available when transport CRUD not configured. Remote batch, OData, virtual, offline, bounded client execution and atomic multi-operation mixing rejected. No full Kendo DataSource API equivalence.

## Actual demo and tests

Run `cd packages/vanilla && npm ci && npm run build && npm run demo`; open `/demo/http-crud.html` locally. Uses the real synthetic HTTP fixture. Type **lost receipt** as a record name to simulate response loss after commit and retry same id; **reject** yields a definitive receipt. The static Pages preview cannot perform HTTP mutations, so it does not pretend to offer a live backend.

`npm run test:http-crud` verifies real HTTP create/update/destroy, schema, typed ID, parameterMap, cancellation, page clamp, immutable attempts, browser desktop/mobile popup and explicit retry.
