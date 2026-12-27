# Nghiệm thu Xóm UI — lịch sử kiểm thử

## 0.1.0 preview (bản bàn giao trước, không phải kết quả nghiệm thu 0.2.0)

**27/12/2026 · Linux cloud · Node.js 24.24.0 · Chromium headless 158 (Sparticuz).** Dữ liệu giả lập; không chạy trên ứng dụng production thực tế hoặc điện thoại vật lý.

## Kết quả cuối

| Lệnh / hạng mục | Kết quả thực |
|---|---|
| npm run build | PASS, classic script + ESM split chunks + CJS + CSS, thu thập 19 dependency notices. |
| npm test | 34/34 PASS, 0 fail, 0 skipped, ~55,5 giây. Audit Grid 10 (9 case và 1 test cha), Core 6, export 9, Grid 9. |
| npm run test:types | PASS TypeScript strict consumer declarations. |
| npm run test:package | PASS: đóng gói npm tarball thật, clean consumer cài 33 packages, import SSR Node ESM/CJS, types, bundle Chromium ESM explicit install, convenience jQuery entry, CJS browser bundling; 4 widget và Grid dùng đúng jQuery registry. |
| npm run test:integration | PASS (~16,9s): app classic thật tại 1440×900 và 390×844, 1.000 đơn mẫu, bốn Core form widget, local filter/sort/page, remote POST mock, default escaping/destroy, browser tải XLSX/PDF thật, mở file demo offline trực tiếp, khung mobile không tràn ngang toàn trang. |
| npm audit --omit=dev | 0 vulnerability đã biết trong cây production tại ngày kiểm, 17 production dependencies. Không phải chứng nhận bảo mật. |

Export data suite kiểm định file XLSX qua Python openpyxl, giữ kiểu số/ngày/boolean/text, không parse công thức người dùng; pdftotext xác nhận chữ Việt và qua nhiều trang. LibreOffice cũng đọc workbook mẫu. Browser integration xác nhận file .xlsx bắt đầu bằng chữ ký ZIP và PDF bằng %PDF; chưa test Microsoft Office bản desktop thật.

## Lỗi đã tái hiện và sửa trước bản bàn giao

- Trùng/nhầm jQuery registry: Kendo Core tạo wrapper theo prototype ancestry. Kiểm tra đúng registry; không ghi đè commercial Grid đã có. Giữ noConflict cho thư viện khác.
- Search và filter cùng cột đè nhau; cancelable events không chặn đúng; editor lỗi bỏ lại bản ghi; saveChanges bị hủy còn commit; autoSync gửi create rỗng/update thừa/đóng editor sau server reject. Đã có regression tests.
- Remote all-pages lấy thiếu khi total thay đổi: trả lỗi thay vì file thiếu dữ liệu. Giữ page hiện hành.
- Nested option state mất nhóm header; đã kiểm lại roundtrip.
- Thay ExcelJS runtime vì audit advisory bằng OOXML writer fflate. Không tải/import ZIP tới filesystem.

## Phạm vi chưa chứng nhận

Chưa thay Grid trên bất cứ app production nào, chưa test real browser Safari/Firefox/Edge, điện thoại thật, screen-reader/WCAG toàn diện, benchmark WAN, dữ liệu lớn ngoài phạm vi row virtualization đã kiểm (3.000 loaded rows). Không tuyên bố tương thích 100% API thương mại. Xem [Grid coverage](grid-coverage.md) và [Roadmap](roadmap-vi.md).

Final classic bundle SHA-256: e2115f6298d40b5a3a37f1a31aa24f419e827ec865d631cd1aa9233405a2be20. CSS SHA-256: 8d6c5c1067a5b7150f25b30d9da851ea3eec94bfafb1f19cd2c7c07dbc5e4fab.

## 0.2.0 release candidate

Remote server-row virtualization đã được bổ sung. Số liệu ở phần 0.1.0 là lịch sử, không dùng để thay thế nghiệm thu bundle mới. Xem [release notes 0.2.0](release-0.2.0.md) và kết quả test mới nhất khi hoàn tất.

**27/12/2026 · nghiệm thu v0.2.0, Linux cloud, Node.js 24.24.0, headless Chromium 158.**

| Lệnh / hạng mục | Kết quả |
|---|---|
| npm run build | PASS: classic JS, ESM, CJS, CSS và notices. |
| npm test | 41/41 PASS, 0 fail/skip, ~84,9 giây (34 regression hiện có + 7 remote virtual). |
| npm run test:types | PASS: TypeScript strict, bao gồm remote virtual API. |
| npm run test:package | PASS: tarball cài vào consumer sạch (33 packages); SSR ESM/CJS, TypeScript, registry và browser explicit/convenience/CJS import. |
| npm run test:integration | 2/2 PASS, ~27,4 giây; demo thường và remote 100.000 dòng tại 1440×900 và 390×844. |
| npm audit --omit=dev | 0 lỗ hổng đã biết tại thời điểm kiểm tra. |

Remote virtual kiểm thử HTTP thật với dữ liệu giả lập: nhảy đến index 50.000 và cuối danh sách, lọc TP.HCM còn 25.000, sắp xếp descending, cache tối đa 6 trang (600 dòng trong cấu hình demo), không request toàn bộ, CSV tải thật, trang mobile không tràn ngang. Test riêng kiểm tra stale response, malformed offsets/total/snapshot, partial/duplicate, timeout, keyboard, selection và config không hợp lệ. Hai ảnh render của demo đã xem lại. Nguồn synthetic/in-memory; không phải benchmark production DB, WAN, điện thoại vật lý, Safari/Firefox/Edge hay chứng nhận WCAG. Remote virtual chỉ đọc; clipboard/paste nâng cao, column virtualization, workbook API riêng và toàn bộ parity Grid thương mại còn ngoài phạm vi.
Classic bundle SHA-256: 56cee51150d59de5de8d33ec055b3a420bda43247c7b335fd9f5900ce7b504c8. CSS SHA-256: 5394f87c6d7b574553780d52353b6df777106913c03dabbdaa5aababda12d048.

## 0.3.0 release — nghiệm thu thực tế

**27/12/2026 · Linux cloud · Node.js 24.24.0 · headless Chromium 158.** Các bản trước giữ nguyên; dữ liệu demo là dữ liệu giả lập.

| Hạng mục | Kết quả |
|---|---|
| npm run build | PASS classic, ESM split, CJS, CSS và notices. |
| npm test | **83/83 PASS**, 0 fail/skip; 67,7 giây. Gồm 41 test 0.2 + 11 server report, 6 grouped virtual, 9 resizing, 7 autocomplete, 9 theme (1 test cha và 8 test). |
| npm run test:types | PASS strict TypeScript, remote group, resize, theme và các public widget. |
| npm run test:package | PASS clean tarball install (33 dependencies), ESM/CJS SSR, strict consumer types và actual Chromium explicit/convenience/CommonJS. |
| npm run test:integration | **5/5 PASS**, 14,8 giây; normal/flat virtual/grouped/resize desktop-mobile, exact grouped mock fixture. |
| npm audit --omit=dev | 0 vulnerabilities tại thời điểm kiểm. |

Grouped demo: 100.000 đơn giả lập, 100.040 logical slots khi mở đủ 20 nhóm; nhảy hàng 50.023, cache 200 slots; sum 5.995.000.000 VND mẫu, lọc TP.HCM còn 25.000 đơn và sum 1.498.750.000 VND mẫu. Kiểm tra nested expand/collapse, sort/filter, bounded requests, không tràn trang trên mobile. Các test nhóm thông thường xác minh 5 aggregate operations và dữ liệu đủ toàn query; stale/malformed bị từ chối. Grouped virtual dùng `groupedRead` riêng, read-only; không phải native commercial groupPaging.

Theme thực tế kiểm Light/Dark/System với popup date/time/dropdown/multiselect và AutoComplete/ComboBox, custom palette, font/radius/density, editor, error states, không làm lệch fixed virtual rows. Resize thực tế kiểm pointer và touch, keyboard, auto-fit và hàng chọn, state theo ID; hàng variable-height không dùng cùng virtual. Autocomplete kiểm local distinct, endpoint riêng bounded và stale response, fail/destroy, typed filter operators. Ảnh demo final đã xem lại trực tiếp từ bundle v0.3.

Không chạy ứng dụng production thực tế, mobile vật lý, Safari/Firefox/Edge, WAN thực hay chứng nhận WCAG. Không publish npm.
Classic bundle SHA-256: dccac10162346dff8b53093233a3f8c678e042dd75996a3848f574053638c8d5. CSS SHA-256: 0800bb58ea51cb312e198add86256ac9992e45a39f639017999c64c452fbfda2.

## 0.4.0 release — nghiệm thu thực tế

**27/12/2026 · Linux cloud, Node.js 24.24.0, headless Chromium 158.** Dữ liệu giả lập.

| Hạng mục | Kết quả |
|---|---|
| npm run build | PASS: classic/ESM/CJS/CSS, notices. |
| npm test | **114/114 PASS**, 0 fail/skip, 107,8 giây. Gồm 83 test 0.3, 14 preset, 7 icon, 7 empty-state và 3 grouped race. |
| npm run test:types | PASS strict TypeScript; API preset, icon, empty state. |
| npm run test:package | PASS clean tarball (33 packages), ESM/CJS SSR, installed strict types, real Chromium explicit/convenience/CJS, preset/icon/empty smoke. |
| npm run test:integration | **5/5 PASS**, 18,5 giây: normal, flat/grouped 100k, resize và fixture exact totals, desktop/mobile. |
| npm audit --omit=dev | 0 vulnerabilities tại thời điểm kiểm tra. |

Bản hợp nhất đã kiểm 8 preset trong cả 16 chế độ sáng/tối, 6 Core widgets và popups, đổi mode khi popup mở, giữ geometry virtual rows; 52 SVG original, accessible names, event/control lifecycle, CSS masks Core và native forced-color/checkbox fallback. 7 empty-state tests phân biệt empty, no-results, idle/loading, partial, error/permission; ảnh trình duyệt final cho mọi preset, icon gallery, empty state sáng/tối đã xem lại.

Regression phát hiện Core DataSource có thể báo nhầm hasChanges khi descriptor group thay đổi trước khi đọc HTTP xong. Guard mới nhận dạng group containers dựa trên dạng response read-start và identity, kiểm leaf model isNew/dirty/deleted, loại phản hồi cũ và fail closed nếu không xác định được. 3 kiểm thử xác định tái hiện lỗi và xác minh thay đổi thật chưa lưu vẫn bị chặn. Không chuyển native groupPaging thành được hỗ trợ.

Chưa kiểm trên app production, Safari/Firefox/Edge, mobile vật lý, WAN hoặc toàn bộ WCAG. Đây là bản preview nguyên bản lấy cảm hứng từ các design system, không nhập React framework hay tuyên bố thương mại API parity, chưa publish npm.
Classic bundle SHA-256: 1d741fb979c5b8f8e0b21da88d995bf2c60e7249b932a76bd557d071b4901a86. CSS SHA-256: a40d5478cb1df3f0a7ee7643ad99323d08ab393273253f4257de0a27545f2202.
