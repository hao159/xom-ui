# Native non-batch HTTP CRUD (Alpha.58)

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

URL string shorthand defaults POST/PATCH/DELETE respectively. Each operation can specify a static URL or synchronous URL factory (called with a detached query/request, and mutation kind), explicit allowed method (create POST; update POST/PATCH/PUT; destroy POST/DELETE), headers, credentials and its own synchronous JSON-object parameterMap. HTTP(S), no URL credentials, fragments or redirected requests. Read-only HTTP URL validation is unchanged; user-specified backend still enforces authorization, CSRF and optimistic concurrency. A supplied stable ID must be nonempty string <=512 chars or safe integer. Server-generated create is opt-in below; legacy callback-style transports are not implemented. OData remains read-only with static URL and fixed parameter mapping.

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

## Server-generated identity (opt-in)

```js
const source = new DataSource({
  schema: {model:{id:'id',fields:{id:{type:'number',required:true,readOnly:true},name:{type:'string',required:true}}}},
  transport:{
    read:{url:'/api/orders',method:'POST'},
    create:{url:'/api/orders',method:'POST',serverGeneratedId:true}
  }
});
await source.read();
await source.add({name:'Order'});
console.log(source.getLastMutationReceipt()?.id);
```

- `create.serverGeneratedId: true` permits a new record with its top-level identity omitted (or null in JavaScript). Explicit client identity is rejected; no temporary Grid ID or optimistic row is invented. `RecordSchema.createDraft()` validates/defaults non-ID fields; the generated ID field is validated only upon the receipt. Other custom validators must tolerate missing ID for the create draft. Dotted identity paths are not supported in this mode.
- The request carries `kind:'create', id:null, previous:null`, and `row` without the ID field. The server allocates a stable unique typed ID atomically and returns it with the same requestId and committed status. Rejected/conflict generated receipts use `id:null`. Never conflate a numeric ID with its string representation. A malformed, wrong-type, or already-loaded conflicting ID makes the attempt uncertain. The exact request ID, URL, headers, and body are retryable only explicitly, not regenerated.
- `getLastMutationReceipt()` returns the last **verified** final receipt (with operation kind); an uncertain new attempt does not replace the prior verified receipt. After confirmed create the canonical ID is available even if refresh fails or the record is on another page. The server still owns allocation uniqueness globally; client checks collisions only against the original verified loaded page. Re-read to find the canonical record; do not infer server-generated values from the form draft.
- Grid popup/inline/incell creation can omit the client ID factory when this option is enabled. The ID field is excluded from the editor even if a column is marked editable. Existing row editing preserves typed identity. Inline commit callbacks receive the authoritative loaded row if present, otherwise draft fields plus confirmed ID. The ordinary stable client-ID path is unchanged.
- Actual local demo: `/demo/http-generated.html` (append `?mode=inline` for inline). `lost receipt`, `wrong receipt`, and `collision receipt` exercise the fixture's ambiguous create response; `reject` demonstrates definitive rejection.

## Receipt contract

Every mutation carries fresh `requestId` (128-bit random), `kind` ('create'|'update'|'destroy'), stable typed `id` (null only for generated create), `row` (normalized full new record, generated draft without ID, or null for delete), `previous` (canonical loaded record or null for create). JSON serialized once after parameterMap; the `Idempotency-Key` header always equals requestId. A server MUST atomically compare the previous record, reject changed idempotency payloads and persist final receipt per request ID, authorize independently, and reply:

```json
{"requestId":"<same-id>","id":1,"status":"committed"}
```

Status is committed (HTTP success required), rejected, or conflict. Request ID must match; standard ID must match, generated create must meet the assigned typed identity contract; optional message <=1024 characters. Receipt JSON is capped at 64 KiB. Missing/invalid receipt, timeout, fetch failure or malformed response is uncertain even if HTTP status suggests a known result. A verified rejection/conflict does not mutate local data. No local optimistic write; invalidates official snapshot until refresh.

- `getMutationState()` exposes idle/sending/uncertain/rejected/conflict with requestId, operation and ID when pending.
- `retryMutation()` is an explicit exact request-ID/body retry, only uncertain. Never automatically retries; never prepares a new ID for uncertain mutation. `dismissMutation()` only after definite rejection/conflict; refresh before new edits.
- Committed receipt is final; read refresh can fail without resending or re-applying. Last page clamps after deletion. In-memory attempt only; before reload/dispose with uncertain status, retain request ID externally and reconcile using your backend. No automatic offline journal for this transport.
- Grid nonvirtual popup/inline/incell uses transport operations; ordinary create requires a stable-ID factory `editable.create`; generated create may omit it. Pending locks other mutations, toolbar offers explicit retry/dismiss; separate older Grid save/remove callbacks remain available when transport CRUD not configured. Remote batch, OData, virtual, offline, bounded client execution and atomic multi-operation mixing rejected. No full Kendo DataSource API equivalence.

## Actual demo and tests

Run `cd packages/vanilla && npm ci && npm run build && npm run demo`; open `/demo/http-crud.html` locally. Uses the real synthetic HTTP fixture. Type **lost receipt** as a record name to simulate response loss after commit and retry same id; **reject** yields a definitive receipt. The static Pages preview cannot perform HTTP mutations, so it does not pretend to offer a live backend.

`npm run test:http-crud` verifies real HTTP create/update/destroy, schema, typed ID, parameterMap, cancellation, page clamp, immutable attempts, browser desktop/mobile popup and explicit retry.

## Callback-style transports (Alpha.59)

Instead of URL configuration, supply an operation function receiving
`{ data, signal, success, error }`, or `{ handler, timeoutMs }`.
A generated-ID create also accepts `serverGeneratedId: true` on the wrapper.
The callback owns parameter mapping and network execution; root `parameterMap`
continues to apply only to HTTP-configured operations. Do not combine a callback
wrapper with URL, headers or HTTP method config.

```js
const ds = new DataSource({
  transport: {
    read: ({data, signal, success, error}) =>
      fetch('/api/orders', {
        method: 'POST', signal,
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(data)
      }).then(r => {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }).then(success, error),
    create: {
      serverGeneratedId: true,
      timeoutMs: 15000,
      handler: async ({data, signal, success, error}) => {
        try {
          const r = await fetch('/api/orders/create', {
            method: 'POST', signal,
            headers: {'Content-Type': 'application/json',
              'Idempotency-Key': data.requestId},
            body: JSON.stringify(data)
          });
          const receipt = await r.json();
          if (!r.ok && receipt.status === 'committed') throw new Error('Unverified receipt');
          success(receipt);
        } catch (e) { error(e); }
      }
    }
  }
});
```

Explicitly call success/error; a returned promise's resolution alone does not
settle the operation. The default timeout is 30 seconds (integer 1–120000 ms).
Abort and timeout are propagated via a per-attempt signal. First settlement wins,
and data/response are cloned; handlers must return structured-cloneable values.
Mutation error, timeout, or invalid receipt is uncertain, never a reason to
automatically resend. Explicit retry uses identical request data and requestId;
the callback must use an idempotent destination and must not mutate its external
routing between retries. It is impossible to freeze a closure or verify a custom
callback's external side effects. Only validated receipts establish outcomes.
OData remains HTTP-only. This is not legacy jQuery jqXHR compatibility.

### Alpha.228 native model result

Use `await source.modelAccess().add(fields)` to receive the exact source-owned native RecordHandle only when the matching committed create receipt is followed by a verified page containing its typed ID. Off-page or failed/superseded refresh returns undefined. For an uncertain create only, `await source.modelAccess().retryCreate()` repeats the original request and captures the verified current model if available; ordinary `retryMutation()` remains unchanged. No automatic retry, page change, or extra lookup request.
