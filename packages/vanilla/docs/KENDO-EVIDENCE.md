# Gate bằng chứng cho ma trận API

Ma trận theo 616 định danh cấp đầu đã đóng băng trong KENDO-API-INVENTORY.json. Không tính tỷ lệ tương thích toàn bộ từ bảng này; mỗi API còn có thể có nhiều cấu hình lồng nhau.

- KENDO-API-EVIDENCE-BASELINE.json đóng băng trạng thái Alpha.26 và được kiểm tra SHA-256. Không sửa baseline để hợp thức hóa tăng hạng.
- KENDO-API-EVIDENCE.json gồm key `component.kind.name`, trạng thái, file test, tên test chính xác, assertion đã đối chiếu và giới hạn. Mọi API tăng hạng kể từ baseline phải có mục tương ứng.
- KENDO-API-AUDIT.json và trang ma trận Markdown phân biệt `named-test`, `component-suite-only`, `none`. Chỉ các mục named-test có tên assertion cụ thể; các mục cũ được ghi thẳng là chưa đối chiếu riêng, không coi suite rộng tương đương full parity.
- `node scripts/kendo-audit.mjs --check` kiểm tra định danh, baseline, test name/file, script CI và docs sinh đúng. Gate không tự chứng minh nội dung assertion hoặc thay thế browser/cross-browser/production validation.
- `npm run test:audit-evidence` kiểm thử âm: bỏ ledger của một promotion, đổi tên test giả và sửa baseline đều phải thất bại. Không sửa tệp thật trong các phép thử đó.
- Khi triển khai thêm: kiểm thử thật, ghi giới hạn nested option, thêm evidence theo ID hiện có, sinh lại ma trận. Backfill các mục cũ sau khi đối chiếu assertion, không nâng trạng thái dựa vào tên API hoặc test tồn tại.

Đây là gate về bằng chứng, không phải chứng nhận tương thích với Telerik.
