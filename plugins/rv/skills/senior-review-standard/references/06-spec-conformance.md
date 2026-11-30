# 06. Đối chiếu tài liệu mô tả (SPEC-x)

Dành cho `rv-spec`. Câu hỏi duy nhất: **code trong diff có làm đúng điều tài liệu mô tả yêu cầu không?** Mỗi finding phải trích nguyên văn tài liệu (`evidence_doc`) và chỉ ra chỗ code lệch (`evidence_code`).

## Cách làm

1. Từ diff, lập danh sách **đơn vị hành vi** bị thay đổi:
   - BE: endpoint (method + path), event socket, job, migration.
   - FE: màn hình/route, form, bảng, action.
2. Với mỗi đơn vị, tìm đoạn tài liệu tương ứng trong các đoạn `rv-context` đã chọn. Không có tài liệu: ghi vào bảng đối chiếu là "không có tài liệu" và dừng ở đó với đơn vị này.
3. Đối chiếu theo các bảng SPEC-1..SPEC-12 bên dưới. Đọc **code thật** (controller + DTO + service + filter/interceptor) để biết response thực tế, không suy từ tên hàm.
4. Ghi một hàng vào bảng *Khớp tài liệu mô tả* cho mỗi đơn vị (Đạt / Lệch / Không có tài liệu), kể cả khi Đạt.

## Backend

| ID | Đối chiếu | Lỗi hay gặp | Mức mặc định |
|---|---|---|---|
| SPEC-1 | Method + path + quyền (role nào gọi được) | Path số ít/số nhiều lệch; thiếu guard role mà tài liệu yêu cầu; route admin mở cho member | 🔴 nếu mở quyền, 🟠 còn lại |
| SPEC-2 | HTTP status thành công và lỗi | Tài liệu ghi 200 nhưng `@Post()` mặc định 201 (vẫn là finding vì client so `=== 200` sẽ hỏng; kèm câu hỏi `doc-conflict` vì RFC 9110 khuyên POST tạo mới trả 201); `meta.code` khác HTTP status thật; lỗi nghiệp vụ trả 500 | 🟠 |
| SPEC-3 | Envelope response | Trả entity trần thay vì `{ data, meta }`; list thiếu `pagination`; DELETE trả `undefined` nên mất `data` | 🟠 |
| SPEC-4 | Field response: tên, kiểu, nullable, có/không có | Lộ field thừa (`password`, `deletedAt`); thiếu field tài liệu có; `null` vs vắng mặt; ngày sai format | 🔴 nếu lộ dữ liệu nhạy cảm, 🟠 còn lại |
| SPEC-5 | Request: field bắt buộc, ràng buộc (độ dài, enum, format), hành vi với `null`/field lạ | DTO lỏng hơn tài liệu (cho `null` lọt vào cột NOT NULL → 500); chặt hơn tài liệu (từ chối input hợp lệ) | 🟠 |
| SPEC-6 | Mã lỗi: đúng mã, đúng điều kiện, đúng thứ tự ưu tiên, đủ `extraInfo`/`field` | Dùng sai mã; thiếu `extraInfo.field` mà FE cần để hiện thông báo; kiểm tra sai thứ tự (báo "khoá tài khoản" trước khi kiểm mật khẩu) | 🟠 (🔴 nếu lộ thông tin bảo mật) |
| SPEC-7 | Phân trang, sort, filter, search | Thiếu giới hạn `limit`; sort field không theo whitelist tài liệu; search phân biệt hoa thường trái tài liệu | 🟠 |
| SPEC-8 | Business rule và state transition | Cho chuyển trạng thái tài liệu cấm; quên điều kiện nghiệp vụ (xoá phòng ban còn user) | 🔴 nếu hỏng dữ liệu, 🟠 còn lại |
| SPEC-9 | Side effect tài liệu yêu cầu | Đổi role/khoá tài khoản mà không thu hồi phiên như tài liệu ghi; không gửi mail/notification | 🟠 |

## Frontend

| ID | Đối chiếu | Lỗi hay gặp | Mức mặc định |
|---|---|---|---|
| SPEC-10 | Màn hình/route/quyền truy cập theo SRS | Menu/route hiện cho role không được phép; thiếu redirect khi chưa đăng nhập | 🔴 nếu lộ dữ liệu, 🟠 còn lại |
| SPEC-11 | Trường form, validation, message, UI state (loading/empty/error/disabled), hành vi sau submit | Validation FE khác BE/SRS; thiếu empty state; nút không disable khi submit; message hard-code khác SRS; không hiện lỗi field từ `extraInfo` | 🟠 (🟡 nếu chỉ là text) |
| SPEC-12 | Gọi API đúng contract | Sai tên field gửi đi; không xử lý mã lỗi SRS liệt kê; parse sai envelope; sai query param phân trang | 🟠 |

## Doc drift (SPEC-13)

Code đổi hành vi public mà tài liệu không đổi theo:
- thêm/đổi endpoint, field, error code, status mà `api-contract` không cập nhật;
- thêm env mà `.env.example`/README không có;
- quyết định nghiệp vụ mới (ví dụ chặn xoá khi còn dữ liệu con) không được ghi vào tài liệu.

Mức mặc định 🟠 với dự án có quy định "đổi API phải cập nhật contract", ngược lại 🟡. Đề xuất sửa phải nêu **đoạn tài liệu cần thêm/sửa**.

## Khi tài liệu tự mâu thuẫn hoặc lệch kiến trúc

Không ghi finding. Ghi vào danh sách `questions` (trả kèm findings) theo dạng:

```json
{ "type": "doc-conflict", "doc": "docs/api-contract.md:120", "other": "src/common/filters/global-exception.filter.ts:40", "question": "Contract nói lỗi validation trả 422 nhưng filter base trả 400. Theo bên nào?" }
```

## Output của rv-spec

```json
{
  "conformance": [
    { "unit": "POST /admin/users", "doc": "docs/api-contract.md:§7.2", "status": "lệch | đạt | không có tài liệu", "notes": "status 201 vs 200; thiếu extraInfo E60" }
  ],
  "findings": [ /* schema finding trong SKILL.md */ ],
  "questions": [ /* doc-conflict */ ]
}
```

## Nguồn

- Nguồn chính luôn là **tài liệu mô tả của dự án** (contract, SRS, ticket). Phần dưới chỉ là ngữ nghĩa chuẩn để hiểu tài liệu.
- RFC 9110 *HTTP Semantics* (ý nghĩa status code, idempotent method) — https://www.rfc-editor.org/rfc/rfc9110
- OpenAPI Specification — https://spec.openapis.org/oas/latest.html
