# Feature matrix — 0.2.0-alpha.1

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
| Column resize/autoFit/reorder/show/hide | Có | browser resize/reorder + typed API; autoFit chỉ hàng đang render |
| Selection/keyboard navigation | Có, cơ bản | browser click/keyboard; chưa audit toàn bộ accessibility |
| CSV export | Có, local full/page; remote viewport/page | browser download; Unicode/quotes/formula unit |
| Optional XLSX/PDF export | Có, module /reports nạp riêng; local all/page, remote viewport/page | Kiểm thử XLSX/PDF thật, Unicode, tải file qua Chromium và giới hạn tải remote; xem REPORTS.md |
| DatePicker/DateTimePicker | Có, local calendar + strict parse | unit leap/rollover/time; browser calendar chọn ngày |
| DropDownList/MultiSelect/AutoComplete/ComboBox | Có, local/remote suggestions + debounce | browser dropdown/chip/free entry; remote callback API |
| Themes xom, shadcn-inspired, HeroUI-inspired, Ant-inspired, Material-inspired, Fluent-inspired, Bootstrap-inspired, daisyUI-inspired | Có, độc lập palette, mode/density/tokens | Chromium screenshots light/dark; chưa audit toàn color combinations & accessibility |
| Mobile responsive & horizontal grid scroll | Có | 390×844 Chromium emulation; không claim thiết bị thật |
| Full Kendo API parity, wrappers framework, row spanning, pinned columns, batch editing, tree-grid, hierarchy, drag-fill Excel, export remote toàn DB, advanced date locales | Chưa | roadmap; không có control giả |

Test môi trường Linux cloud Node 24, Chromium headless (Playwright); desktop viewport 1440×900, mobile viewport 390×844 emulated, scale factor 1. Không chạy thiết bị Android/iOS thật, WebKit/Safari, Firefox, production server, screen reader hoặc benchmark memory/FPS/throughput nhiều người dùng. Dữ liệu server trong demo là 100.000 fixture rows. Unit 14 suites + 4 report suites + TypeScript noEmit + npm isolated install + 2 browser suites desktop/mobile/IIFE and grouped HTTP + mutation lifecycle. Xem package scripts để tái lập.

## Chênh lệch so với `@hao159/xom-ui` 0.5.0 (giữ nguyên bản jQuery)

Mốc đối chiếu là declaration/API công khai `src/index.d.ts`, `src/theme-presets.js` của 0.5.0; không khẳng định các API cũ đã được audit/test lại trong lần này.

| Nhóm API 0.5.0 | Vanilla alpha / khác biệt |
|---|---|
| Runtime `install($,...)`, `$.fn.xomGrid`, các widget Core, `Runtime` | Chủ động bỏ. Dùng factory DOM ESM hoặc `XomUIVanilla` IIFE; không bridge API/observable jQuery. |
| DataSource transport/schema/model/parse, `serverPaging/Sorting/Filtering/Grouping/Aggregates`, model observable, `batch/autoSync`, `cancelChanges/hasChanges/sync`, lifecycle events | Query/remote callback typed và `subscribe`; hoạt động local CRUD trực tiếp; remote toàn quyền server. Không tương thích schema/transport, observable model hoặc batch synchronization, không Kendo model APIs. |
| Server group virtual `groupedRead`, logical grouped entries, expansion state, snapshot token, virtualAggregates | Có explicit native `groupedRead`, logical slots/header/footer, bounded cache, expansion path, snapshot revision, recordTotal/global/group aggregate consistency validation, stale cancellation. Không tương thích wire API cũ nguyên dạng (native offset thay skip, type shapes riêng). Fallback paging khi thiếu groupedRead; bỏ group quay lại flat virtual. |
| Remote CRUD qua DataSource transport | `GridEditOptions.save/remove` callback async có `AbortSignal` và MutationContext, server chịu trách nhiệm commit/validation; UI local CRUD và remote HTTP fixture create/update/delete, validation, same requestId retry after simulated lost response, no double commit, dispose abort; production durable server receipt/locking/auth chưa kiểm thử. |
| Export Excel/XLSX, PDF, CSV | CSV thật, chống formula injection cho string, local all/page, remote page/window; XLSX/PDF thực qua module /reports tùy chọn; không tải toàn bộ DB remote. Các tùy chọn advanced như selectedOnly, includeHidden chưa có. |
| Excel-like row/column resize & autosize, `rowResize`, restore row heights | Column resize kéo/keyboard, autoFit sampled visible cells và menu reorder; **row sizing per-id, row resize như Excel, lưu layout/column/row state chưa có**, virtual chiều cao cố định. |
| Grid commands/search toolbar, locks, detail row, rowClass, `getOptions/setOptions`, events binding; inline/incell/popup editing | Toolbar Add/CSV/refresh, popup editor; column menu căn bản. Chưa có pinned/locked, master/detail, drag-reorder (hỗ trợ menu trái/phải), inline/incell, binding/options restore, multi sort UI, cell-range selection, global search control, event compatibility. |
| Navigation/focus/selection | Keyboard row ↑/↓ và Enter/Space, column resize arrows, choice listbox Arrow/Enter/Esc, date calendar tab/Enter và Alt+Down; không có spreadsheet cell keyboard navigation, tab order/focus advanced hoặc audit screen reader. |
| Widget Core date formats/cultures/localization, detailed options; item templates/list virtualization | Strict date 3 format + minute precision, local calendar; choice text/local+remote search, chips. Chưa có arbitrary format/culture/disabled-date callback, decade/year navigation, date time intervals, widget virtual list/group/template, full Kendo option/validation mapping. |
| Theme 0.5.0 tám preset Xóm, Shadcn, HeroUI, Material, Ant, Fluent, Bootstrap, daisyUI; mode/system, theme tokens, contrast, get/resetTheme | Tám palette độc lập tương ứng có mode light/dark, compact/normal và CSS custom tokens; system auto mode, custom contrast validation, get/resetTheme, full previous layout fidelity chưa có. Aliases không tính thành thêm theme riêng. |
