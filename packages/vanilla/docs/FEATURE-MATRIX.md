# Feature matrix — 0.3.0-alpha.171

| Hạng mục | Trạng thái alpha | Nghiệm thu |
|---|---|---|
| TypeScript ESM và classic IIFE, zero runtime dependencies | Có | tsc, npm consumer pack/install/import/typecheck; Chromium IIFE + ESM; `window.jQuery`, `window.kendo` undefined, không request runtime tương ứng |
| DataSource local AND/OR filter, sort, paging, group nhiều tầng, aggregate | Có | unit + browser local; aggregate full filtered dataset |
| Server paging/filter/sort/group + aggregate | Có, transport callback | unit stale/invalid/error/retry; demo HTTP 100k; browser paging & grouping |
| Remote flat virtual 100.000 rows | Có, cache pages & cancellation | unit cache/epoch; desktop+mobile Chromium jumps, DOM bounded; aggregate server trả kèm |
| Local grouped virtual | Có, fixed row height | browser 10k groups/collapse |
| Remote grouped virtual | Có, explicit logical endpoint + revision, bounded page cache, group headers/records/footer and global+group aggregates | 100k loopback grouped browser, 6 collapsed groups/100012 logical slots expanded, unit malformed/revision/stale/duplicate aggregate validation; fallback paging nếu thiếu groupedRead |
| Grid filter mode row/menu/both/none, debounce, IME text | Có | browser row/menu/filter; popup đóng khi scroll |
| Grid custom dropdown/date editors, thêm/sửa/hủy/xóa | Có | browser CRUD cancel, strict date; remote callback fixture HTTP create/update/delete/retry-after-commit/abort; chưa test production backend |
| Column resize/autoFit/reorder/show/hide + left/right pins | Có | column width/pinned offset measured, sticky header/filter/body/footer, responsive suspension; autoFit chỉ hàng đang render |
| Excel-style row sizing | Có nonvirtual, stable row ID | drag/keyboard/manual resize, autoFit wrapped content, cap map; không variable-height virtual |
| Inline/incell edit | Có ordinary grid | draft/validation/save/cancel, remote MutationContext retry/abort; không inline/incell virtual |
| Selection/keyboard navigation | Có, cơ bản | browser click/keyboard; chưa audit toàn bộ accessibility |
| CSV export | Local full/page, remote viewport/page, opt-in bounded full record-paged CSV | Browser download, configured BOM/delimiter/line separator, formula/limits, verified remote and status |
| Optional XLSX/PDF export | Có, module /reports nạp riêng; local all/page/selection, remote page/window hoặc explicit bounded record-paged all | Kiểm thử XLSX/PDF thật, Unicode, tải file Chromium và giới hạn tải remote |
| NumericTextBox | Có, locale strict, precision/round, min/max/step, format/factor, spinner, affix, readonly | Đã kiểm thử parser, test:numeric-options desktop/mobile; JavaScript Number không phải decimal kế toán |
| DatePicker/DateTimePicker | Có, local calendar + strict parse; ca làm việc, 4 mức chọn, templates, tuần ISO, 12h/24h | unit và test:date-options desktop/mobile/DST; còn mask, adaptive/time-list |
| Locale date/time aliases and combined formats | Có native strict Gregorian subset | d/D, g/G/f/F, t/T and explicit combined format; alternate parsing, supported fixed mask, Grid HTTP exact ISO; no proprietary cultures or timezone patterns |
| Independent DateTime date/time view events | Có native | Real desktop/adaptive touch calendar & clock, atomic veto, direct methods, strict date/minute commit and forced cleanup |
| Date and DateTime keyboard interception and roving calendar | Có native | Actual desktop and touch keyboard, separate widget/default veto, enabled cell traversal, time list, IME and committed selection |
| Popup configuration (six widgets) | Có native | All seven documented configuration options mapped: alternate anchor, appendTo, origin/position, fit/flip, adjustSize, nested animation; native viewport extension, actual geometry/HTTP/touch, modal and safe fallback. Standalone proprietary widget not claimed |
| DropDownList/MultiSelect/AutoComplete/ComboBox | Có, local/remote suggestions + debounce | browser dropdown/chip/free entry; remote callback API |
| Committed choice change events | Có native, typed snapshots; cascade differs | Chromium actual desktop/touch selection, typing, chip/clear/bulk, 100k bounded ranges; silent setters/metadata |
| Shared native model access | Verified local/remote ordinary view and UID | One handle across DataSource collection, page/group leaves, Grid DOM/selection and local indexed/append insert; no unverified remote writes |
| Shared safe HTML choice/adornment templates | Có native subset, explicit opt-in; arbitrary expressions remain partial | 10 choice presentation slots, prefix/suffix, desktop/touch, 100k HTTP far window, escaped values, invalid markup rejected; existing literal defaults retained |
| Themes xom, shadcn-inspired, HeroUI-inspired, Ant-inspired, Material-inspired, Fluent-inspired, Bootstrap-inspired, daisyUI-inspired | Có, độc lập palette, mode/density/tokens | Chromium screenshots light/dark; chưa audit toàn color combinations & accessibility |
| Mobile responsive & horizontal grid scroll | Có | 390×844 Chromium emulation; không claim thiết bị thật |
| Full Kendo API parity, wrappers framework, row spanning, remote virtual batch editing, tree-grid, hierarchy, drag-fill Excel, export remote toàn DB, advanced date locales | Chưa | roadmap; không có control giả |

Test môi trường Linux cloud Node 24, Chromium headless (Playwright); desktop viewport 1440×900, mobile viewport 390×844 emulated, scale factor 1. Không chạy thiết bị Android/iOS thật, WebKit/Safari, Firefox, production server, screen reader hoặc benchmark memory/FPS/throughput nhiều người dùng. Dữ liệu server trong demo là 100.000 fixture rows. 19 unit tests (gồm 300 truy vấn đối chiếu), TypeScript noEmit, npm isolated install, 3 Grid browser suites, 2 widget tests và 4 report tests. Xem package scripts để tái lập.

## Chênh lệch so với `@hao159/xom-ui` 0.5.0 (giữ nguyên bản jQuery)

Mốc đối chiếu là declaration/API công khai `src/index.d.ts`, `src/theme-presets.js` của 0.5.0; không khẳng định các API cũ đã được audit/test lại trong lần này.

| Nhóm API 0.5.0 | Vanilla alpha / khác biệt |
|---|---|
| Runtime `install($,...)`, `$.fn.xomGrid`, các widget Core, `Runtime` | Chủ động bỏ. Dùng factory DOM ESM hoặc `XomUIVanilla` IIFE; không bridge API/observable jQuery. |
| DataSource transport/schema/model/parse, `serverPaging/Sorting/Filtering/Grouping/Aggregates`, model observable, `batch/autoSync`, `cancelChanges/hasChanges/sync`, lifecycle events | Query/remote callback typed và `subscribe`; hoạt động local CRUD trực tiếp; remote toàn quyền server. Không tương thích schema/transport, observable model hoặc batch synchronization, không Kendo model APIs. |
| Server group virtual `groupedRead`, logical grouped entries, expansion state, snapshot token, virtualAggregates | Có explicit native `groupedRead`, logical slots/header/footer, bounded cache, expansion path, snapshot revision, recordTotal/global/group aggregate consistency validation, stale cancellation. Không tương thích wire API cũ nguyên dạng (native offset thay skip, type shapes riêng). Fallback paging khi thiếu groupedRead; bỏ group quay lại flat virtual. |
| Remote CRUD qua DataSource transport | `GridEditOptions.save/remove` callback async có `AbortSignal` và MutationContext, server chịu trách nhiệm commit/validation; UI local CRUD và remote HTTP fixture create/update/delete, validation, same requestId retry after simulated lost response, no double commit, dispose abort; production durable server receipt/locking/auth chưa kiểm thử. |
| Export Excel/XLSX, PDF, CSV | CSV thật, chống formula injection cho string, local all/page, remote page/window hoặc full khi explicit bounded; XLSX/PDF thật qua module /reports tùy chọn, không tự tải toàn DB remote. Các tùy chọn advanced như selectedOnly, includeHidden chưa có. |
| Excel-like row/column resize & autosize, `rowResize`, restore row heights | Column resize kéo/keyboard, autoFit sampled visible cells và menu reorder; row sizing stable ID, drag/keyboard/autoFit nonvirtual; pins left/right, responsive suspension. Chưa serialize/restore layout theo storage/teardown; virtual chiều cao cố định. |
| Grid commands/search toolbar, locks, detail row, rowClass, `getOptions/setOptions`, events binding; inline/incell/popup editing | Toolbar Add/CSV/refresh, popup/inline/incell ordinary; column menu + pinned left/right. Chưa có master/detail, drag-reorder (hỗ trợ menu trái/phải), inline/incell virtual, binding/options restore, multi sort UI, cell-range selection, global search control, event compatibility. |
| Navigation/focus/selection | Keyboard row ↑/↓ và Enter/Space, column/row resize arrows, incell F2/Enter/Esc and focus restore, choice listbox Arrow/Enter/Esc, date calendar tab/Enter và Alt+Down; không có full spreadsheet range navigation, tab order/focus advanced hoặc audit screen reader. |
| Widget Core date formats/cultures/localization, detailed options; item templates/list virtualization | Strict six numeric masks and bounded localized Gregorian year/month/day/weekday grammar + minute/seconds entry, exact DateTime timestamp, local calendar; choice text/local+remote search, chips. Bổ sung culture cho tên tháng/thứ, ngày không cho phép, chọn tháng/năm, bước thời gian; choice virtual DOM cho danh sách đã nạp. Không hỗ trợ mọi format tùy ý, timezone/year-two-digit/named masks, toàn bộ bản dịch UI hay full Kendo mapping. |
| Theme 0.5.0 tám preset Xóm, Shadcn, HeroUI, Material, Ant, Fluent, Bootstrap, daisyUI; mode/system, theme tokens, contrast, get/resetTheme | Tám palette độc lập tương ứng có mode light/dark, compact/normal và CSS custom tokens; Có system auto mode, getTheme/resetTheme; chưa có custom contrast validation và đầy đủ fidelity của bản cũ. Aliases không tính thành thêm theme riêng. |

- CDN alpha.2: build standalone IIFE/ESM từ cùng core; manifest SHA-384, Pages demo và kiểm thử hai origin cùng nguồn file. Reports tùy chọn tải riêng.

## Alpha.3 – các hành vi mở rộng đã kiểm thử

- DataSource getter overload, get/at/indexOf/view/total/totalPages (remote chỉ page đã xác minh). Local atomic applyBatch, batch:true, getChanges/hasChanges/getDirtyIds/sync/cancelChanges; Grid edit tap/click, pending badge, lưu/hủy cả lô. Remote paged batch được hỗ trợ từ Alpha.4 theo transaction contract riêng.
- Grid advanced pager, search đa cột debounce + AND với filter, multi-sort, layout save/restore/reset có validation, selected IDs. Popup trigger đóng/mở đúng; nonvirtual scroll không redraw hàng và làm rơi pointer capture.
- Date/Choice readonly/focus/toggle, min/max atomic; Choice dataItem(s), loaded getItems, programmatic select/search, onOpen/onClose/onDataBound/onSelect.
- [Ma trận API Kendo cấp đầu](KENDO-API-AUDIT.md) đánh dấu từng API theo mức hỗ trợ, không tuyên bố tương thích toàn bộ.

## Alpha.4 – remote batch transaction

- Remote paged Grid với contract revision + commitBatch, staged records xuyên trang, committed totals riêng, UI retry/cancel theo receipt. HTTP fixture xác minh all-or-nothing, mất phản hồi, requestId reuse, conflict 2 clients, reject và khôi phục request sau dispose. [Contract](REMOTE-BATCH.md).
- Chưa hỗ trợ virtual batch; không gọi riêng từng HTTP mutation rồi tuyên bố atomic. Backend production phải có giao dịch DB và receipt bền vững.

## Alpha.5
- Cell selection page phẳng: stable IDs/fields, rectangle, pointer drag, Shift+keyboard, append.
- Clipboard: contiguous TSV, typed validation, atomic local/remote batch, error no partial write (không hỗ trợ virtual/grouped/cross-page).
- Test Chromium desktop/mobile emulation, Ctrl+C/V thật trên Chromium localhost với quyền clipboard và simulated ClipboardEvent bổ sung; chưa xác minh clipboard trên điện thoại.

## Alpha.6
- Fill handle lặp typed values xuống/phải, preview, Escape, mobile fallback; không tự suy diễn series.
- Selected CSV + optional XLSX/PDF scope selection, strict available records/columns; no remote fetch-all.
- onPaste veto, runtime disable/enable editor, public add/remove row (modal confirmation).

## Alpha.7
- Nonvirtual master/detail, safe Node/text async template + AbortSignal/dispose, child Grid độc lập, retry lỗi, ID expansion và page lifecycle.
- Typed local/paged remote group expand/collapse; giữ revision contract virtual; callback lifecycle theo path.

## Alpha.8
- Sticky row top/bottom, current flat nonvirtual page, stable IDs, viewport suspension; totals không đổi.
- Column pointer/keyboard reorder trong cùng pin region, local row reorder guard, layout callbacks, autofit nhiều cột.

## Alpha.9
- Checkbox value filter local toàn source + remote distinct provider, typed equality/count, OR tree, debounce/abort/retry và chọn xuyên trang.
- Menu init/open callbacks, filter veto. Fix hit area resize header (CI parity race).

## Alpha.10
- DataSource.create, initial page, data/fetch/skip/aggregates/add/indexed insert, local atomic external push.
- Typed requestStart veto, requestEnd paired, error/change/sync/push, cancellation/reentry/concurrent fetch/verified receipt.

| Native schema + HTTP GET/POST read | Có một phần migration | Strict typed model/data selectors, defaults/readonly/validation, atomic local/remote staging, loopback 100k và Chromium; chưa Observable Model/CRUD transport toàn bộ |

| Remote choice pages + resolver | Có (partial server virtual) | 100.000 fixture options, bounded page max 200, selected ID resolution, no fetch-all, keyboard/touch, source reset; chưa logical scroll toàn tập |

| Remote logical choice virtual | Có, partial migration virtual | Revision + total validation, cache/in-flight caps, 100k HTTP jump/keyboard/mobile and timeout; chưa selected-index valueMapper |

| Choice selected index mapper and UI options | Có native / scoped migration | Verified revision/typed ID, safe templates, clear/deselect, limited loaded bulk, desktop/mobile Chromium; no raw Kendo templates or fetch-all |

| Choice cascade | Có native parent link | Typed local/remote scope, source metadata, abort/clear/disable, chain, real HTTP 100k and mobile; native DataSource adapter đã có; raw remote model còn thiếu |

| Native DataSource dùng chung cho choices | Có native | Local live mutations, rollback, typed ID; independent bounded remote filter/search/cascade, selected labels, virtual range. Kendo observable/config và raw remote models chưa tương đương. |

| Grid persistence and sort/group/page events | Có native state, một phần setOptions migration | Versioned view state date codec, filter/search, layout, paging/selection/row sizes/pins/virtual anchor, conventional collapsed groups and page detail IDs; opt-in storage and shared scope; before-query veto; không serialize callbacks hoặc dynamic arbitrary config. |

| Grid edit event lifecycle | Có native | Popup/inline/incell, safe veto before mutation, mounted editor notification, actual cellClose stage/commit/discard, confirmed remove, uncertain batch replay; saveRow uses validated path. |

| Grid user navigation and binding | Có native interaction; partial binding | Row/cell pointer/keyboard/drag veto, actual focus and key capture, opt-in deferred autoBind, verified ordinary/local virtual bind with safe pause. Remote window binding event lifecycle remains partial. |

- AutoComplete separator: hỗ trợ chuỗi và mảng delimiter literal, active-token search và primitive binding; kiểm thử Chromium desktop/mobile, 100k provider. Không hỗ trợ quote/escape.

- Alpha.29: native Grid content/footer DOM; pager controller subset; fixture classic HTML duyệt đề nghị thực tế qua localhost HTTP, CSV current page.

- Alpha.30: opt-in dateInput masks, correct calendar/time parts, absolute bounds clamp, DatePicker autofill on blur; six native date formats and 12/24h, actual Chromium desktop/mobile and DST regression.

- Alpha.31: classic/modern calendar; time list numeric or hour/minute cadence, exact valid minute slots, valid manual off-grid values; seconds lanes added in Alpha.118.

- Alpha.32: exact native numeric editor (opt-in), popup/inline/incell; configurable resize handle; old raw number input unchanged.

- Alpha.33: actual Grid source replacement, guarded edit/draft, external ownership, deferred/remote/virtual/grouped provider, supersede cancellation.
- Alpha.34: actual CSV save/export lifecycle callback + optional XLSX/PDF native report callbacks, detached payload, veto, real binary/download checks. Excel/PDF proprietary workbook/drawing progress contracts remain partial.
- Alpha.35: independent highlight/clearHighlight with native DOM, stable typed row/cell identity and virtual far-index preservation; typed selection metrics/statusBarTemplate, current verified page only, incomplete warning and no fetch-all.
- Alpha.36: opt-in native Grid context menu head/body with actual pointer/keyboard/mobile explicit trigger, configured built-ins/custom actions and lifecycle veto, viewport positioning and stale-context cleanup. Group menus/submenus/default command catalogue remain partial.
- Alpha.37: locale-aware native local text search with canonical accents and case, strict typed distinct identities, current totals/virtual/export/choices consistency; remote config rejects explicitly. Grid header context menu survives unrelated body repaint after dialog close.
- Alpha.38: opaque typed record UID, stable local sort/update/page, actual Grid data-uid, safe detached local/verified remote lookup and retired UID on deletion/replacement; partial for missing identity and independent remote virtual.
- Alpha.39: opt-in local original-array sort/group writeback, stable full array order with filtering/paging, deferred descriptor guard, detached records and independent reads; partial for schema/observable and nonordinary arrays.
- Alpha.40: DataSource autoSync local and explicit atomic remote, single reserved mutation, coalesced sync, retained uncertain/rejected drafts, actual Grid edits and retry; partial for Kendo observable and per-row transport.
- Alpha.41: local logical groupPaging with typed nested expansion, actual bounded page shifts, recordTotal independent of logical total and full aggregates; partial for remote/virtual and persisted expansions.
- Alpha.42: explicit offline mode, bounded persisted exact flat remote page, typed cache and stale UI read-only, reject old requests and refresh on reconnect. Partial: no offline mutation journal/setter or virtual/grouped cache.
- Alpha.43: opt-in durable offline edits (exact cached flat page, native commands), persisted journal before staging and immutable canonical request before HTTP; explicit reconnect, reload and lost receipt retry, conflict/clear failure guards, actual desktop/mobile Grid. Partial for offlineData setter and generalized offline/transport.
- Alpha.44: offlineData getter/setter with explicit create/update/destroy markers and tombstones, atomic validated draft replacement, typed values and no marker leakage; offlineView retains merged display. Partial exact-page native scope.

- **OData type — partial:** native v2/v4 counted, paged GET, sort and filter, typed model; actual HTTP and Chromium interaction tests. No writes, server-driven continuation, grouping/aggregates, metadata-driven literal mapping or SignalR. See API reference.

- Grid loading panel/skeleton (native), messages subset and attribute-free encodeTitles=false (partial). Actual HTTP request lifecycle, virtual window, responsive Chromium and safe literal fallback.

- Native managed row, alternate and pinned template callbacks (partial migration): per-field literal/Node, safe custom classes, detached model and cleanup, identity/edit/selection/virtual geometry preserved. Not arbitrary full-row HTML.

- Grid adaptiveMode (partial): native modal mobile column menu, existing sort/filter/group/column actions and picker/editor sheets, desktop anchored fallback, responsive lifecycle. Independent toolbar tools and stacked display still pending.

- Grid stacked data layout and settings (partial): original owned row/card surface, safe responsive width tracks, view switch preserves data/UID/pager/filter/edit/group/detail, local and HTTP browser tests. Virtual, pin, cell range, row reorder and manual row resizing in stacked remain unsupported.

- AI helper methods: partial; native read-only query preview, explicit apply, no provider UI or proprietary command protocol.

- AI Assistant and SmartBox: partial, native search/provider modes, explicit query preview and abort fencing; no semantic search or proprietary service protocol.

- Five server flags: native all-server or bounded complete client collection, partial mixed mode.

- Alpha.53 mixed flags: bounded server filtering/sorting and global server aggregates (requires server filtering), local page/group. Server-paged partial unsupported.

- Alpha.54 bounded complete server grouping with required server filtering/sorting, verified full tree, authoritative order, local pagination. Kendo parity remains partial.

- Alpha.55 full server-paged metadata validation, no stale official totals, typed identity and detail focus repair.

- Alpha.56 non-batch HTTP transport mutation options, immutable prepared request + explicit exact retry, typed receipt, schema validation, Grid popup/inline/incell integration. Kendo transport remains partial.

- Alpha.57 shared HTTP transport parameterMap and typed synchronous URL factories, captured once for a mutation retry. Kendo callback transports/server-generated IDs and other nested semantics remain partial.

- Alpha.58 opt-in native server-generated create identity, typed receipt, no temporary row, strict retry, Grid popup/inline, and last verified receipt. Callback/observable Kendo semantics remain partial.

- Alpha.63 recursive visual column header bands (partial): leaf field semantics, native row/col spans, split on hide/reorder/pin, sticky fully pinned bands, stacked breadcrumbs. Group-level commands and report hierarchy remain unsupported.

- Alpha.64 native header group edge drag/touch/keyboard resize with per-leaf bounds and fixed leaves; stable detached group metadata and atomic show/hide. Group-level templates and multi-row report exports remain partial.

- Alpha.65 optional real XLSX grouped header bands, adjacent merges, final leaf AutoFilter and freeze; actual browser downloads, typed row/selection/remote page. Flat default and Kendo Workbook partial.

- Alpha.66 optional grouped PDF colSpan bands, fit-page width with vertical repeat headers, validation for oversize/incompatible horizontal paging, parsed PDF geometry and browser download/event/selection/remote page. Flat PDF still supports horizontal pagination; CSV remains flat. No Drawing Group parity.

- Alpha.67 persisted Grid drill-down (partial): version-1-compatible typed detail IDs and nested collapsed conventional group paths, missing path/ID result, prevalidation, one bounded HTTP read, async child lifecycle. No remote grouped logical/group-paging expansion, arbitrary config or child state.

- Alpha.68 cancellable group expand/collapse (partial Kendo event migration): before intent typed path/mode/source/cloned metadata and native DOM row, programmatic/pointer/keyboard veto across conventional (local/HTTP), local logical paging, remote logical virtual. Veto leaves revision/cache/request count intact, no synthetic post event; legacy path callback unchanged. No jQuery group object/raw items parity.

- Alpha.69 native Grid width (number px/CSS width string with responsive host cap) and noRecords (explicit boolean/object, safe text/Node template, context and dispose, verified empty only); legacy default Xóm empty icon remains enabled when omitted; no execution of proprietary template strings. Chromium desktop/mobile, actual HTTP and virtual zero.

- Alpha.70 native Grid size small/medium/large, independent instance tokens, actual row/header/filter/toolbar/editor geometry; virtual row height fixed and explicit rowHeight wins; coarse touch toolbar/pager floor. Native Grid current getter/setter for leaf headers and rendered data cells (DOM or typed IDs), independent selection/focus, keyboard arrows/Home/End and Space selection, redraw restoration, unloaded remote virtual rejected without fetch-all. No jQuery or all Kendo keyboard shortcuts.

- Alpha.71: native Grid items/dataItem actual owned DOM record binding, ID-less records, detached snapshot, stale/foreign/nested/synthetic guard, bounded flat/grouped remote virtual. No jQuery selectors/observable Model; current rendered records only.

- Alpha.72: native scrollToItem typed record ID with actual local/remote virtual and grouped logical index resolver; bounded cache, stale abort, matched rendered identity, no fetch-all or automatic page/group change. Wrong uncached index may move window but returns false.

- Alpha.73: native editRow(rowOrId), editCell(td or ID/field), closeCell validated commit/stage and cancelRow active draft lifecycle; distant loaded remote virtual popup real HTTP, strict DOM ownership, no implicit remote lookup.

- Alpha.74: native DOM select getter/setter, exact mapped selected field values, row/cell actual clipboard keyboard/API headers and configurable safe delimiter, sparse blank holes, no hidden/off-window values. Remote virtual row copy bounded; cell mode flat nonvirtual.

- Alpha.75: native paste replace/insert toolbar and APIs, single value fills selected cells, rectangular top-left paste, atomic validated insert with caller ID/default factory, explicit onPasted detached type/items/cells/staged or committed; actual HTTP batch receipt retry and server duplicate rejection, flat settled page only.

- Alpha.76: native remote virtual dataBinding/dataBound windows with typed verified indexed entries incl. group/footer, partial/empty explicit, cancellable safe pause/resume and stale query fence, no identical redraw/placeholder-only/error event. Actual 100k flat/grouped Chromium HTTP.

- Alpha.77: native index-first reorder / detached columns field, compact pager switches and bounded default page sizes; desktop and simulated mobile HTTP test. Full nested pageable parity remains partial.

- Alpha.78: native user-only post-paint selection change (sender, actual rendered nodes, bounded aggregates), columnResize committed gestures with detached metadata/old/new width and cancel rollback; Chromium desktop/mobile fixture.

- Alpha.79: native record-reference DataSource index/remove, stale/foreign handle checks and local push record inputs, actual local batch/atomic push and desktop/mobile HTTP verified mutation. Remote pushes remain unsupported.

- Alpha.80: native choice items DOM across four widgets, owned option reference dataItem/select (getter, local predicate, numeric/DOM), stale detached clicks rejected. Browser grouped local and 100k remote virtual mobile bounded; raw dataItem and dropdown optionLabel index parity remain partial.

- Alpha.81: native overloaded value getter/setter for DatePicker/DateTimePicker (strict configured input), NumericTextBox (strict locale raw decimal), AutoComplete (text) and typed alias for other choices. Actual desktop/mobile calendar/spinner/search selection event checks; other choice value parity partial.

- Alpha.82: four choice widgets accept validated native `delay` and `enable` options with deterministic input/disable/close tests. Xóm's 300 ms default and separate cascade/autoBind behavior are preserved.

- Alpha.83: native choice suggestion-list height for all four widgets, including local virtual and remote range, touch/adaptive and source replacement. Integer 80–640px, viewport-safe cap, nested smaller sizes preserved.

- Alpha.84: native cancellable user option selection events with actual owned DOM, typed detached item, sender and null option label; synchronous veto, stale activation guard and silent programmatic values. Existing callbacks preserved; bulk/deselect independent.

- Alpha.85: actual cancellable opening before new popup/request on choices and calendar, compatible post-open callback. DateTime's combined date view supported; separate time-popup contract not yet native.

- Alpha.86 — remote bounded logical group paging: verified complete collection (up to caller cap 9999), optional server filtering/sorting/grouping/aggregates, exact logical totals and expandable headers without network reread; not true server-paged groupPaging, remains partial. See [guide](GROUP-PAGING.md).

- Alpha.87: actual cancellable closing and post-close callbacks across calendar/choices, separate selection semantics, forced teardown remains non-vetoable; DateTime separate time view remains partial.

- Alpha.88 — Pager bounded All: opt-in flat local or verified complete remote only, current ≤500, no implicit server fetch-all; drop All label when total grows. Text-only configured pager messages and compact responsive previous/next UI. True server-paged logical group contract still separate; Pager remains partial.

- QA fixture (Alpha.88): the synthetic 100k grouped HTTP provider caches only identical full query/revision trees (≤2 entries, ≤100k records and ≤10k group nodes each) and clears on mutation. This prevents repeated fixture sorting from exhausting the existing 15s grouped-client deadline. No production timeout, request width, runtime cache, rendering assertion, or matrix status changed. HTTP oracle and original desktop/mobile grouped binding browser assertions remain required.

- Alpha.89: explicit filter:none across the four choices, selectable loaded-prefix navigation or editable free text without per-keystroke requests; explicit native filtering operators retain bounded HTTP reads. Default contains preserved; unloaded remote typeahead is not supported.

- Alpha.90: NumericTextBox restrictDecimals prevents excessive cancellable localized typing at the caret, including zero/factor precision; paste and IME still fail exact commit without data loss. Existing false/default rounding unchanged.

### Alpha.91

Grid filterable vẫn partial: menu hai điều kiện typed AND/OR, nhãn toán tử, unary, bảo toàn filter cột khác và veto; fixture HTTP desktop/mobile và kiểm tra cuộn ngoài thực tế. Không tuyên bố full Kendo nested filters.

- Alpha.92: MultiSelect maxSelectedItems nullable alias and accessible selection-cap states, keyboard/removal and off-page ranges; at Alpha.92 the independent remote 200-ID selection cap remained, so it was then partial (extended in Alpha.141).

### Alpha.93

Grid filterable vẫn partial: thêm opt-in autocomplete từ distinct local toàn bộ nguồn hoặc provider HTTP tường minh, giới hạn term/take, loại filter riêng cột, debounce/hủy stale, giữ draft và áp dụng tường minh. Alpha.93 chưa hỗ trợ auto-distinct row filter; Alpha.97 thêm tùy chọn riêng. Nested Kendo options còn partial.

### Alpha.94

Choice dataBound — native sender/context; verified local/remote, paged/range binding. Chromium desktop + emulated touch: source mutation, accepted empty, stale/error, reentry/destroy, no minLength or paint-only event. Native autoBind default and bounded remote modes unchanged.

- Alpha.95 — read-only ordinary server-paged logical groups through explicit `groupedPageRead`; bounded 1–1000 entries per request, verified revision/global aggregates/counts and typed paths/IDs, nested expansion and stale/cancel fencing. Actual 100,000-row HTTP fixture desktop and touch. Matrix unchanged: partial because schemas, mutation/offline, virtual and persisted expansion are excluded.

### Alpha.96

DatePicker/DateTimePicker/NumericTextBox change — actual sender/context and stable prior/current/source after committed changes, detached Date snapshots; no invalid/no-op/IME event. Existing silent programmatic APIs and explicit emit opt-in preserved. Chromium desktop/mobile-emulated actual keyboard/calendar/time/spin tests; not all physical/mobile browsers, date formats or Kendo model semantics.

### Alpha.97

Grid row distinct autocomplete — opt-in menu/row/both, mặc định menu; bounded typed raw string suggestions, explicit remote provider và filter context, live row debounce/clear/veto, giữ free text và chặn stale; menu vẫn draft + Áp dụng. Grid filterable vẫn partial, không fetch-all hoặc giả lập mọi cấu hình Kendo.

### Alpha.98

Reactive native footerTemplate for four choice controls: actual instance/context and verified filtered totals, separate loaded page/range, null unknown state, safe text/Node, source and request reactivity without paint-only duplicates. Real Chromium desktop/mobile-emulated local, 100k HTTP paged and range, stale cancellation, empty/error/gated, reentrant callback. No Kendo template evaluator or entire remote collection fetch.

### Alpha.99

Native group row expand/collapse pre-events expose sender/context, owned row, detached typed associated group, synchronous veto/defaultPrevented. Bounded loaded child tree with completeness flag, no unseen rows/fetch-all. Ordinary server logical group paging post fires only after exact verified committed expansion; invalid, stale, canceled, destroyed sources produce no post. Conventional, local logical, bounded complete remote, ordinary server logical and virtual modes exercised; no proprietary jQuery object or implicit full group collection.

- Alpha.106 — flat virtual Grid keyboard traversal across native bounded windows: page steps, exact first/last verified record and current visible column, independent selection, repeated pending keys and cancellation. Grouped virtual traversal was not included in that milestone.

- Alpha.107 — grouped virtual logical keyboard traversal across actual headers, records and remote subtotal footers; bounded verified HTTP windows, preserved group expansion focus and ignored-abort guards; no fake record selection. Full Kendo keyboard/scrollable options remain partial.

- Alpha.108 — actual remote flat/grouped virtual record UID leases: bounded rendered identity, independent shared-DataSource Grid scopes, no stale/off-window lookup or synthetic header/footer UID; ordinary local/paged UID unchanged. Missing/duplicate IDs and observable-model semantics stay partial.

- Alpha.109 — canonical DropDownList/ComboBox change event with actual committed parent-change cascade exception (user and parent API commit), typed duplicate-text identity, immutable sender/context, direct setter/initial/provider silence, legacy onChange compatibility; two event rows promoted.

Static/interactive choice headerTemplate (DropDownList, ComboBox, MultiSelect, AutoComplete): safe literal text/static cloned Node or trusted once-mounted detached DOM factory, no model argument, real retained action, keyboard and touch, actual 100k HTTP range/filter and desktop portal/mobile adaptive; unsafe ownership rejected, no raw HTML-string template evaluation (four rows remain partial).

Persistent local row pins: object initial typed top/bottom, location and detached predicate, complete local flat query-independent visible rows, exact aggregate/page exports, policy/delete/source pruning, safe view-state restore and real desktop/mobile Chromium. Boolean remains page-scoped. Remote/grouped/virtual, dedicated pin-column/context-menu and persistent cell-range/row reorder remain partial.

Schema-aware inPlaceSort: local original mutable array remains raw references, with detached normalized typed decimal/date sort keys; stable order, full input not page/filter, atomic membership/reentry validation, explicit replace, actual desktop/touch Grid sort and aggregate proof. Native for local Array sorting; schema/CRUD observable synchronization separately scoped.

Authoritative local push batches: array insert and move with explicit numeric-ID disambiguation, opt-in upsert, typed detached push event sender/context/items/order, no dirty/sync, strict validation before commit, real desktop/touch filtered/grouped totals. Remote notifications still require authorized authoritative read (including bounded collection); Kendo push rows remain partial.

DatePicker/DateTimePicker configuration.value: actual detached civil day/exact epoch-ms initialization, unchanged projected input and popup preserve hidden precision/DST fold, same-minute bounds and no-event initialization, default null, real desktop/touch and Grid filters/edits. Native config.value; seconds formats expanded but arbitrary timeFormat remains partial; interval seconds added in Alpha.118.

Positive finite NumericTextBox factor: exact canonical decimal BigInt product/division, one raw half-away/truncate quantization, signed bounds, localized full edit precision and unchanged raw/percent format; reject unrepresentable stored/edit values before commit. Actual desktop/touch, tiny/large factors and bounded HTTP Grid raw receipt; native in positive safe Number domain.

Alpha.116: MultiSelect canonical pre-default header selectAllChange with sender/this, checked, cancellation/custom policy, atomic typed eligible scope, checked/mixed accessible keyboard/touch header, cap and reentry/source fences. Legacy post preserved. Actual 100k HTTP page/range stays bounded. Event native; selectAll config partial because loaded scope, never fetch-all.

Alpha.117: Grid rowReorder canonical pre/veto event, live owned row elements and immutable typed IDs, page/full coordinate proof, native columns/rows object config, selected same-page local blocks via atomic pushMoveAt, legacy post/API retained; pointer, keyboard and emulated touch. No cross-grid, remote, group, virtual, off-page partial move. Both API rows remain partial.

Alpha.118: DateTimePicker interval native classic minute step and modern independent hour/minute/second cadence; zero/omitted per displayed units, dependent bounded 144 option DOM, actual desktop/touch draft and exact commit, gap/fold/bounds and unchanged precision. Native cadence, not proprietary wheel or freeform formats.

Alpha.119: Grid canonical user-origin columnLock/Unlock events with actual leading frozen geometry, sender/this/detached metadata, lockable UI policy, responsive requested vs effective and layout persistence. Field/index direct APIs preserve legacy callbacks and canonical silence. No extra remote reads in ordinary/far virtual. Two event rows native; sticky methods/events remain partial, not equivalent proprietary model.

Alpha.120: independent actual two-edge sticky columns retain original order, reverse release, native stickable field/index methods and user post events, fixed lock precedence, responsive suspension and persisted requested state. Legacy pin compatibility, actual desktop/touch and bounded far remote virtual. Nested headers/row/detail/stacked and column virtualization remain explicitly unsupported; no proprietary table copy.

### Shared input architecture
Alpha.121 reuses typed appearance/field/lifecycle/value-event contracts across native inputs and Grid-owned filter/editor controls; see **Shared native input contracts** in API.md. External shared DataSource choice queries remain independent and caller-owned. No new Kendo compatibility rows promoted for this native architecture work.

Alpha.122 adds atomic field-only `setFieldOptions/getFieldOptions` live reconfiguration across Date/DateTime/Numeric and all four choices, including actual adaptive popup title/style, requested flags and detached snapshots; appearance-only changes preserve active input/draft. Date `setOptions` alias stays partial because broader Kendo dynamic option/reset/recreation semantics differ.

- Grid date/time fields: independent validated dateEditor/dateFilter presets across popup/inline/incell and row/menu; strict typed Date/no-op preservation and bounded HTTP checks. Arbitrary Kendo nested editor/template options remain partial.

- DropDownList: opt-in separate popup/adaptive search input, real HTML filterInput and filterTitle, typed committed display independent of local/HTTP filtering. Inline compatibility preserved; broad filter configuration remains partial.

- NumericTextBox: effective options field and validated atomic live numeric settings, exact current raw value/step, no dirty draft or IME reinterpretation, shared field patch and native DOM preserved; only supported native formats and explicit runtime subset.

- Alpha.126: [nested column menu](GRID-COLUMN-MENU.md), nhóm/sort visibility list, flags và labels; không bao gồm mọi Kendo component type hoặc toolbar.

- Alpha.127: [typed toolbar composition](GRID-TOOLBAR.md), lệnh native thực, custom action abort/dedupe và bảo toàn luồng batch. Chưa toàn bộ ToolBar.items, overflow và template.

- Alpha.128: [shared ChoiceMessages](CHOICE-MESSAGES.md), toàn bộ khóa messages được liệt kê cho DropDownList, ComboBox, AutoComplete, MultiSelect cùng preset/override Grid, native no-data/clear/filter/tag/bulk labels; các hành vi selectAll/culture/template vẫn đánh giá riêng.

- **Choice refresh:** `refreshMode:'repaint'`, `refresh({read:false})`, `repaint()` trên DropDownList, MultiSelect, AutoComplete, ComboBox. Vẽ lại option/group/footer từ projection đã tải, không bind/read/resolve; giữ state, viewport và legacy reload.

- **DataSource queryData:** gộp thay thế toàn bộ query, một ordinary remote request, typed object/array, filter array AND, error/veto/stale rejection; bounded initial page size khi bỏ paging. Top-level Kendo query vẫn partial do khác cách gọi và unbounded paging.

- **CSV native config**: BOM/lineSeparator/delimiter/filename/formula protection and explicit reject/truncate report; remote full opt-in limit clip-free, no proxy. Legacy defaults unchanged when csv omitted.

### Alpha.132
- Native groupable object, per-column sort direction, group messages, column aggregate declarations on new UI groups; preserves explicit descriptors, old boolean options and veto.
- Verified conventional group footer with literal/Node per-column template, expanded/collapsed behavior, whole filtered counts and subtotals across record pages (local and HTTP; never page sums). No new logical rows in existing virtual/groupPaging protocol. Custom comparator, sticky groups in virtual/logical/stacked modes and arbitrary commercial templates remain partial.

### Alpha.133
- Independent sticky group headers and verified footers within actual grouped record-page segments, with nested bounds, viewport budget, no new HTTP reads, mouse/touch/keyboard, and horizontal scroll. Conventional local/HTTP only; logical/virtual/stacked remain outside scope.
- Balanced grouping control spacing and 32px desktop/44px mobile square icon targets; compact row toggle; existing virtual fixed heights unchanged.
- Real Chromium geometry, boundary, read counts, touch, keyboard and snapshot verification: `npm run test:grid-sticky-groups`. Groupable umbrella remains partial.

### Alpha.134
- Native DatePicker/DateTimePicker shared `DateMessages.dateInput`: localized, variable-length display-only segments while preserving strict numeric mask/value and actual keyboard/clipboard/touch caret behavior; accessible `weekColumnHeader`. Nested detached Grid per-column/editor/filter overlays and no raw markup. Weekday token not supported; top-level messages still partial.
- Grid popup save now validates current native widget drafts before stale browser custom validity can block submission. Required/type/range/widget/custom validation all gate actual writes; corrected first click and keyboard path tested against loopback HTTP.

### Alpha.135
- Native canonical Grid rowReorder same-grid and group-scoped external target event: oldIndex=-1 external, target sender/this, real source and destination DOM, typed IDs, detached records, page/full insertion index, veto and stale guards. No implicit external writes. Event semantics complete for supported client row interactions; reorderable umbrella stays partial for group/virtual/remote persistence and broader drag/drop configuration.
- Pointer/touch/keyboard and optional click-move-click; 44px mobile canonical handles. Stable same-grid push transaction + legacy post unchanged.

### Alpha.136
- Native `grid.saveAsExcel()` / `grid.saveAsPDF()` with optional first-party report registration, real binary file and one cancellable native event, same completion Promise in PDF event; local page/all/selection and bounded verified nonvirtual server record all-pages. Explicit limit 1–10,000 and 250,000 cells; one independent read or verified complete cache, exact query/page/revision/ID/global aggregate/visible group subtotal checks, no stale download, no hidden default or formula execution. Actual Chromium desktop/touch, independently parsed XLSX & PDF. Reports configs and event payload remain partial for proprietary workbook/drawing/proxy, unlimited remote and virtual/logical all; not full Kendo parity.

## Alpha.137 · server invalidation

Native app-owned push subscription for ordinary server record pages. Coalesced verified query refresh, editor/draft/offline/uncertain holds, no polling or failed retry storm. See [Data push](DATA-PUSH.md). Direct Kendo pushed Model/SignalR, logical/virtual/complete modes remain partial.

## Alpha.138 · Numeric display patterns

Native documented n/f/c/p/e/E, custom required/optional digits, localized grouping/decimal/currency/percent, sign sections/quoted and escaped literals, exact Decimal-BigInt display rounding and exponent carry. Pure shared formatter and exact optional Grid numericFilter. Bounded syntax, native Intl and raw safe Number domain; no proprietary template language. [Numeric format](NUMERIC-FORMAT.md).

Alpha.139: 437 native / 157 partial / 22 N/A giữ nguyên; 8 mục prefix/suffix của NumericTextBox, AutoComplete, MultiSelect và ComboBox được nâng hành vi native thực tế (SVG variants, DOM actions, nested widget owner/state/popup/abort/form isolation). Vẫn partial do input HTML template/font/icon riêng; native DropDownList cũng dùng cùng contract. [Shared adornments](INPUT-ADORNMENTS.md).

Alpha.140: 437 native / 157 partial / 22 N/A giữ nguyên. `get(id,{model:true})` / `at(index,{model:true})` tái sử dụng native model theo typed ID trong phạm vi đã xác minh; mặc định detached nên hai mục vẫn partial. Index warm O(1), handle/snapshot retired khi đổi page/xóa/tạo lại/cancel/rebind; HTTP và browser với oracle 100.000 record thực tế. [Guide](DATA-LOOKUP.md).

Alpha.141: 438 native / 156 partial / 22 N/A. Promote only explicit `multiselect.configuration.maxSelectedItems`: null bỏ cap tổng, numeric >200 và zero đúng; legacy mặc định remote200 không đổi. Transport resolver ≤200 IDs/lô, tối đa 4 lô tự động, 1–20 explicit; chip review 40/page, typed IDs, atomic metadata and no fetch-all. [Guide](CHOICE-LIMIT.md).

Alpha.142: 438 native / 156 partial / 22 N/A giữ nguyên. DatePicker/DateTimePicker format, parseFormats, culture thêm tên tháng/thứ Gregorian Intl, token d/M, literal giới hạn và validation chống mơ hồ; Grid dateEditor/dateFilter và helper dùng chung. Giữ sáu mask số, DateTime epoch-ms, DST; không hỗ trợ mask chữ, năm hai chữ số, timezone token/standard format hay toàn bộ culture Kendo. [Guide](DATE-LOCALIZED.md).

Alpha.143 — ordinary deferred Grid state restoration before the initial read: `autoBind:false` with saved-only read, strict verified `setQuery`, no default fallback, explicit retry, shared source opt-in/supersession. Real Chromium desktop/touch and independent 100k HTTP oracle. `getOptions/setOptions` retain partial status (safe version-1 view state, no arbitrary executable/runtime configuration; initial virtual/logical group paging excluded). Matrix 438 native / 156 partial / 22 N/A.

Alpha.144 — Grid group-chip context menu and bounded recursive `items` submenu tree across header/body/groups; native move-group commands reuse cancellable descriptor query; actual compact group chips, true desktop side flip/RTL and touch drill-in/back, verified 100k server groups plus typed ownership and per-panel lifecycle. `contextMenu` remains partial (native action callbacks, not all Kendo predefined tools or command registry). Matrix 438 native / 156 partial / 22 N/A.

Alpha.145 — documented Grid ContextMenu command catalogue complete under native capability guards: explicit clipboard with/without headers (old no-header remains), local-only selected-row reorder arm/commit, optional registered Excel/PDF exports, per-instance named command aliases and shared safe SVG. Real desktop/touch exact clipboard, independent XLSX/PDF parsing and 100k remote cap, stale/disabled/veto and no external reorder. Matrix unchanged 438 native / 156 partial / 22 N/A: contextMenu remains partial for legacy header default, native registry and no remote row reorder/executable templates.

Alpha.146 — ComboBox initial index is independently native: default no index (-1), local and bounded callback result, targeted ordinary server page, verified virtual first/far page; eager first binding shares its proof, typed identity preserved, stale/invalid/timeout zero false selection. DropDownList retains partial (null option/index convention). 439 native / 155 partial / 22 N/A.

Alpha.147 — DropDownList mapped optionLabel data, detached raw-model context in native label/value renderer, bounded inert output, Grid choiceEditor and boolean row/menu choiceFilter with exact null clear and required validation. Matrix remains 439 native / 155 partial / 22 N/A (no proprietary HTML/template syntax or legacy null/index claims).

Alpha.148 — native groupHeaderTemplate / groupHeaderColumnTemplate with whole verified path/count/aggregates, grouping field wins first visible column, actual aligned nonvirtual cells, hide/pin/order, logical/virtual single-label mode and sticky conventional. Matrix 439 native / 155 partial / 22 N/A (columns remains partial: no raw HTML/records or aligned virtual/stacked/stickyHeaders). [Guide](GRID-GROUP-TOTALS.md).

Alpha.149 — opt-in ComboBox typed ID and independent text, strict 0/'0'/''/null, native form and shared DataSource/cascade, bounded explicit one-ID resolver with pending state; existing text default preserved. Matrix 439 native / 155 partial / 22 N/A (Kendo default/implicit prefetch and raw MVVM still partial). [Guide](CHOICE-BINDING.md#combobox-id-thật-alpha149).

Alpha.151 — strict yy two-digit year, independent 100-year pivot (default 2029), scalar/dateInput numeric and localized date grammars, same displayed historical identity and actual DateTime/DST, Grid editor/filter. Matrix 439 native / 155 partial / 22 N/A, no expanded arbitrary Kendo pattern claim. [Guide](DATE-LOCALIZED.md).

- Alpha.152 — safe explicit `DataField.from`, nested own-property wire paths, typed record/ID normalization, canonical read group/aggregate names and detached `toWireRecord`/`toWireQuery` helpers for caller-owned mapping; exact desktop/touch loopback Grid edit/filter and immutable typed idempotent receipt regression. Overall schema/transport remain partial (no automatic mutation serializer or observable nested model). [Guide](DATA-SCHEMA.md#alpha152--ánh-xạ-tên-trường-api-rõ-ràng-from).

- Alpha.153 — native classic/modern/tabbed column menus and explicit global `toolbar:['columns']` visibility, loaded-page auto-size, Grid-owned filter/search clear with base-filter preservation, veto and debounce fencing. Actual desktop/touch HTTP; no Kendo raw template/complete Toolbar parity. Overall columnMenu/toolbar remain partial.

- Alpha.154: owned nested pager pageSize, independent adaptive mode, bounded nearest unseen page buttons and morePages labels; existing source size and veto preserved; actual Chromium HTTP and touch. Standalone Pager and arbitrary nested templates remain partial.

- Alpha.155: native calendar footer shortcut records with exact date, relative day and clear, shared by Grid date controls. Real Gregorian calendar/time, bounds, closing veto, lifecycle and touch; arbitrary footer templates remain partial.

- Alpha.156: opt-in detached raw mapped records for native remote DataSource adapters and common choice item/tag template context; scoped actual HTTP, selected ID resolver and bounded virtual cache. Existing projected Choice contract unchanged; Kendo raw observable/template grammar remains partial.

- Alpha.157: native editable confirmation bool, literal text, detached row callback, per-action labels, explicit direct delete retaining veto and transactional HTTP. Arbitrary editor templates and other nested options remain partial.

- Alpha.158: raw record retrieval using explicit dataItem(indexOrNode, {record:true}) and dataItems({record:true}) across native choices with retained records; no extra HTTP, detached selected records, bounded cache/scope, legacy projected getters unchanged.

- Alpha.159: Grid editable mode shorthand, initial readonly and explicit update/destroy policy across native user and imperative Grid operations, including paste/fill and actual zero HTTP writes. Native lock semantics stronger than Kendo UI-only readonly. Other editing configuration remains partial.

Alpha.160 — selected rendered rows resize together via native pointer/touch/keyboard, per-row fit on double-click, typed identities, atomic row-size cap and remote page layout without HTTP. Grid resizable primary capabilities native; legacy defaults and virtual constraints remain explicit.

Alpha.161 — legacy Grid mobile boolean/phone and shared forced adaptive bottom-sheet mode on desktop/mobile. Actual nested menu, filter, pager and editor, real six-widget controls, sibling focus cleanup. Mobile primary API native; modern adaptiveMode umbrella remains partial.

Alpha.162 — six shared native popup animation configurations support composable fade/zoom/directional slide, bounded timing, verified geometry/reopen, reduced motion and safe rejection. Matrix 447 native / 147 partial / 22 N/A. Adaptive closing remains synchronous, no arbitrary proprietary effect engine.

Alpha.181: `await combo.setVerifiedValue(id)` for `valueMode:"field"` loads a verified bounded first page when unbound or filtered, optionally resolves one exact typed ID, and commits silently. Missing/disabled IDs leave prior selection unchanged; `setFieldValue` remains the direct resolver-only path, `setValue` the loaded-ID setter, and custom text uses `text`. Legacy text ComboBox unchanged.

Alpha.182: mapped ComboBox supports `verifyInitialValue:true` with `value` and `whenInitialSelection()`; a pending value remains null until the authoritative bounded selection succeeds; missing or disabled ID stays null. `autoBind:true` does not duplicate initial reads. Exact typed identity and cascade scope preserved; legacy defaults unchanged.

Alpha.183: DropDownList `indexMode:"dropdown"` enables zero-based dropdown positions including optionLabel at position zero and default first selection. `select()` and `select(index|ownedNode|predicate)` use the same positions; deferred unbound selects do not fetch; a predicate is confined to the currently verified nonvirtual page. `dataItem(index)` stays a data index. Legacy default `indexMode:"data"` unchanged, option label remains a null sentinel. Matrix 476 native / 118 partial / 22 N/A.

Alpha.184: `bindingValue({record:true})` and `subscribeBinding(listener,{record:true})` give DropDownList/MultiSelect native primitive-vs-whole-record model projection, with `retainRecords:true` on mapped DataSource. Primitive IDs are exact typed values, record arrays preserve selected order and remain unavailable until every requested record verifies. Detached full records update on non-label source changes without emitting a widget change. Existing projected Choice binding unchanged.

Alpha.185: the explicit raw binding path also supports AutoComplete and ComboBox: AutoComplete primitive value is its text, ComboBox primitive retains selected typed ID and custom-text policy. Whole verified model is detached, preserves typed selection and active draft/caret on same retained local DataSource updates, clears after removal, and remote failure/recovery invalidates/restores object subscription. Legacy no-options binding retains its prior behavior.

Alpha.186: AutoComplete/ComboBox `suggest:true, suggestMode:"commit"` immediately commits the first enabled verified matching prefix (mapped ComboBox exact typed selected ID), while selecting the completion suffix for continued typing. Active token preserves following tokens; stale reads and nonprefix matches never commit. Automatic commit is silent for change callbacks; native binding observes the committed value. Default `suggestMode:"preview"` preserves old uncommitted suggestion behavior. Matrix 482 native / 112 partial / 22 N/A.

Alpha.201: native source-wide MultiSelect selectAll with opt-in explicit source scope, 100k complete local typed selection, bounded chip DOM, complete verified remote page/range and revision/member fences. Incomplete remote default unavailable; preventable event allows explicit provider-specific selection (no implicit fetch-all). Loaded legacy retained.

Alpha.202–204: Grid native inline DataSource ownership, strict plain own config preflight, constructor failure cleanup; Choice all four initial and atomic replacement config object, canonical source field, caller/owned lifecycle fences and gated pending HTTP abort. Source-wide bulk retains verified first-binding reuse without implicit network.

Alpha.205–207: all six widget popup configuration rows native (510 native /84 partial /22 N/A). Exact alternate anchor identity, explicit viewport and fit-only adjustment, original nested open/close animation configuration, real DateTime both views, bounded HTTP, adaptive/reduced-motion, modal and owner lifecycle.

Alpha.208–210: DropDownList and ComboBox `filter` native (512 native /82 partial /22 N/A). Explicit all documented string operators and none with native prefix migration, bounded complete callback, verified exact HTTP page/range target and revision, typed DataSource cascade, trailing debounce and abort guards; unchanged existing defaults and no fetch-all.

Alpha.211: DatePicker/DateTimePicker footer native (514 native/80 partial/22 N/A), explicit safe static/callback templates, detached today scalar context, real selection/closing/stale guard, 44px touch and exact Grid HTTP; unchanged prior footer actions/literal strings.

Alpha.212: DatePicker/DateTimePicker month native (516 native/78 partial/22 N/A), all three direct string/callback template slots with explicit safe modes, range semantics, currentDate/dates detached metadata, exact live/selected Day and Grid HTTP static presets.

Alpha.213: DatePicker/DateTimePicker messages native (518 native/76 partial/22 N/A), all eight actual segment placeholders incl derived weekday, exact keyboard civil/12h/yy/no-op, accessible week header, strict invalid weekday and exact Grid HTTP; dateInput/format/culture still bounded and partial.

Alpha.214: native complete remote revision-attested push create/update/destroy (521 native/73 partial/22 N/A), bounded all-client scope with exact current token and zero hidden read/write, typed IDs/UID, whole projection and page clamp. Server-shaped/paged notification uses authoritative invalidation/read, not unsafe guessed rows.

Alpha.215: native complete remote indexed push insert/move (523 native/71 partial/22 N/A), exact typed original-source order, logical group paging expansion/prune/clamp and independent totals, 256 recent revision replay guard, no hidden read/write; partial server/mixed sources require refresh.

Alpha.216: native committed push event (524 native/70 partial/22 N/A); explicit complete all-client revision-mode transport applies all five typed operations with actual detached revision/event payload, otherwise coalesced authoritative reread, exact hold/error/retry/abort/dispose. Default ordinary server-page invalidation, legacy strict direct update and existing drafts unchanged. Transport umbrella remains partial.

Alpha.217: native groupTemplate across DropDownList/MultiSelect/AutoComplete/ComboBox (528 native/66 partial/22 N/A), direct safe static HTML and callback result, frozen typed scalar context, actual ordinary/virtual group and fixed header; safe reentrant paint and HTTP100k bounded geometry, legacy literals preserved.

Alpha.218: native item/template across all four Choice widgets (532 native/62 partial/22 N/A), direct literal/inert Node/safe HTML and explicit raw descriptor/callback with verified detached data and primitive type, actual bounded HTTP and safe source rebind, existing projected callback unchanged.

Alpha.219: native MultiSelect tagTemplate and DropDownList optionLabelTemplate/valueTemplate (535 native/59 partial/22 N/A), exact direct raw/HTML presentation, lazy detached single summary dataItems/values/currentTotal/maxTotal, actual 100k bounded summary, safe scope and caret, Grid direct presets and real HTTP typed filter. No fabricated raw records or executable proprietary grammar.


## Alpha.220 — Localized native dateInput

With `dateInput:true`, all bounded Gregorian date patterns including named months (`MMM`/`MMMM`), variable numeric dates, quoted/escaped literals and long `D` aliases now edit in the same native input. Focus shows fixed-width canonical numeric segments; a named month displays its locale label when valid. Select it with keyboard/touch; type its two-digit month number, use Up/Down, or cycle locale names by initial letter. Whole-date paste still requires a strict matching pattern; a manually typed numeric substitution is not accepted for a named month. The committed display uses the exact original format; immutable DateTime precision and DST behavior remain unchanged. Explicit inputMode wins. Native Grid dateFilter/dateEditor use this same behavior; standalone proprietary DateInput and non-Gregorian/timezone formats are separate.


## Alpha.221 — Native custom timeFormat

`DateTimePicker` now supports bounded `H/HH` or `h/hh`, `m/mm`, optional `s/ss`, and ASCII `t/tt` (A/P or AM/PM), with separated, quoted or escaped literals. Exactly one hour/minute, at most one second; a 12-hour clock requires a period and 24-hour clock forbids one. For example `format: "yyyy-MM-dd H.mm.ss", timeFormat: "tt h 'h' m"` displays the main date as 2028-02-29 16.05.06 and the list time as PM 4 h 5. Explicit combined input and list formats are independent, as in the public [timeFormat contract](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/datetimepicker/configuration/timeformat); if format is date-only, legacy coupling/default remains. The strict parser, segmented mask, classic popup list and modern seconds editor share one grammar, retaining exact hidden precision on unchanged display. No timezone/era/fractional-second tokens or proprietary culture scripts.


## Alpha.222 — Transactional native date setOptions

`widget.setOptions(patch, {valueMode:'initial'})` validates a detached prospective configuration before publishing any state. All exposed native DateOptions/DateTimeOptions can be changed: culture, date/clock formats, alternate parser formats, yy pivot, segmented editing/correction, value/min/max, allowEmpty, daily time range, interval/cadence, calendar view and component type, special/disabled dates, messages/templates, callbacks, popup placement/animation/adaptive properties and shared field options. Default preserves current value as before. Explicit `value:Date|null` wins; `valueMode:'initial'` restores the cloned construction value if provided, otherwise retains current, matching the public DatePicker/DateTimePicker priority. No synthetic change; invalid mixed patch leaves input, raw text, caret, current Date and popup unchanged. Changing the parser/mask while a dirty draft or IME is active requires completing it first or supplying explicit replacement/reset. Messages-only mask updates preserve the selected segment. Ordinary calendar changes retain widget/input and open view; changing popup options safely retires the old overlay, closes exactly once, and applies new configuration on next open. Detached stale calendar/time controls cannot select. Native strict bounds, supported grammar and caller callback side effects are not universal Kendo parity.


## Alpha.223 — Direct virtual configuration

All four native Choice widgets accept `virtual:{range:true,itemHeight:36,maxHeight:216,maxPages:4}` with a revisioned `paged.read` or remote native DataSource. Geometry/cache limits are detached; the direct configuration merges with explicitly supplied compatible paging geometry, rejecting conflicts or accessors before mount. Local rebind renders the loaded list; a new remote source restores the same range configuration. Existing `virtual:true` and object geometry without `range:true` retain loaded-page windowing, including existing paged/scroll settings. Exact 100k logical scroll is not a fetch-all; server revisions and page count must be verified. Direct value mapper remains a separate migration path.


## Alpha.224 — Direct native index valueMapper

AutoComplete/ComboBox `virtual:{itemHeight:40,valueMapper: async (value,query,signal)=>({index,revision:query.revision})}` implicitly selects revisioned logical range (default `mapValueTo:'index'`). In AutoComplete and legacy text ComboBox, value is the exact committed single text; in `valueMode:'field'` ComboBox it is a typed string/number ID. A baseline verifies total/revision; unloaded value mapping returns zero-based index or null; one bounded target page proves exact enabled item and revision before selected metadata is published. `whenInitialSelection()` awaits initial or programmatic text mapping; `await setFieldValue(id)` verifies typed field setters. `resolveVirtualValue()` explicitly retries current value; free text remains committed without a fabricated selected item. Opening locates the verified index without a duplicate mapper when the same source/revision proof survives; cache and request limits remain enforced. Source change, active query, user input, close, disable/readonly or disposal fences stale callbacks. Multi-token AutoComplete strings do not identify one selected item; existing separator search remains unchanged. No Kendo/MVVM callback runtime.


## Alpha.225 — Complete native virtual mapper

`AutoComplete` and `ComboBox` now support both native mapper modes. `virtual:{mapValueTo:'dataItem',valueMapper:async(value,query,signal)=>({item,revision:query.revision})}` takes the app-authoritative exact raw record or primitive at the verified unfiltered revision. A null result is absence. The native mapper validates exact typed value/label, record/cascade/base DataSource scope, disabled state, revision and bounded own-data shape; getters, cycles, unsafe keys and oversized records are rejected. No target-page fetch or invented logical index: the popup opens at the ordinary first viewport and the selected raw record is detached. `dataItem(undefined,{model:true})` never fabricates an authoritative mutable DataSource model from the mapper payload. Explicit retainRecords:false remains honored. A newer observed revision suppresses stale mapper raw data and silently re-verifies selection; held/late responses cannot publish across source/draft/readonly/cascade transitions. Index mode continues to verify the actual target page before selection; both modes remain optional. Existing virtual:true loaded-window behavior, native paged.scroll and text ComboBox defaults are unchanged; use direct virtual.range:true or the mapper to opt into revisioned logical server virtualization. AutoComplete with multiple separator tokens still uses bounded active-token search; it has no single selected dataItem.
