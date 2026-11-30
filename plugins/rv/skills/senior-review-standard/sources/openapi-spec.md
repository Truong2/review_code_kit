# OpenAPI Specification (OAS)

- **Loại:** đặc tả chính thức (định dạng mô tả HTTP API)
- **Tác giả/đơn vị:** OpenAPI Initiative (Linux Foundation)
- **License:** Apache License 2.0
- **Phiên bản đối chiếu:** OAS 3.2.1 (bản `latest` tại ngày đọc). Ngữ nghĩa các object dùng ở dưới (Operation, Responses, Parameter, Request Body, Schema) giống 3.0/3.1 ở những điểm được nêu; khác biệt lớn nhất giữa các bản là cách biểu diễn `null` (3.0 dùng `nullable`, từ 3.1 dùng JSON Schema `type: [..., "null"]`).
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://spec.openapis.org/oas/v3.2.1.html

Dự án không dùng OpenAPI thì các thẻ này chỉ là ngữ nghĩa tham chiếu khi đọc `api-contract.md` viết tay: contract mô tả method + path, quyền, request, các response, schema field.

## SRC-OAS-1 · Operation Object và Security Requirement Object: một thao tác gồm method, path, cơ chế bảo mật

- **Mục:** https://spec.openapis.org/oas/v3.2.1.html#operation-object; https://spec.openapis.org/oas/v3.2.1.html#operation-security; https://spec.openapis.org/oas/v3.2.1.html#security-requirement-object
- **Rule:** SPEC-1
- **Diễn giải:**
  - Operation Object mô tả **một** thao tác API trên một path (gắn với một method trong Path Item), kèm tham số, request body, responses, security.
  - Field `security` của operation khai báo cơ chế bảo mật dùng được, ghi đè `security` cấp gốc; mảng rỗng gỡ yêu cầu bảo mật, `{}` làm bảo mật thành tuỳ chọn. Một Security Requirement Object liệt kê nhiều scheme thì phải thoả **tất cả**.
  - OAS chỉ biểu diễn scheme và scope; "role nào gọi được" thường nằm ở `description` hoặc quy ước riêng của dự án, nên SPEC-1 phải đọc cả phần mô tả quyền của contract (kit suy ra).
- **Trích:** "A declaration of which security mechanisms can be used for this operation."

## SRC-OAS-2 · Responses Object và Response Object: status code và payload kỳ vọng

- **Mục:** https://spec.openapis.org/oas/v3.2.1.html#responses-object; https://spec.openapis.org/oas/v3.2.1.html#response-object
- **Rule:** SPEC-2, SPEC-3, SPEC-6
- **Diễn giải:**
  - Responses Object ánh xạ HTTP status code tới response kỳ vọng. Tài liệu không buộc phủ mọi status, nhưng được kỳ vọng phủ response thành công và **các lỗi đã biết**. `default` dùng cho các code không khai báo riêng.
  - Response Object mô tả header và `content` (payload theo media type, có schema). Envelope `{ data, meta }` của dự án là một schema response; trả entity trần là lệch schema (SPEC-3).
  - Lỗi đã biết mà contract liệt kê (mã lỗi, điều kiện) là một phần của contract; code trả lỗi khác là lệch (SPEC-6) (kit suy ra).
- **Trích:** "documentation is expected to cover a successful operation response and any known errors."

## SRC-OAS-3 · Schema Object và Data Types: kiểu, `null`, field bắt buộc

- **Mục:** https://spec.openapis.org/oas/v3.2.1.html#schema-object; https://spec.openapis.org/oas/v3.2.1.html#data-types; https://spec.openapis.org/oas/v3.2.1.html#handling-null-values
- **Rule:** SPEC-4, SPEC-5
- **Diễn giải:**
  - Schema Object định nghĩa kiểu dữ liệu vào/ra; mặc định là superset của JSON Schema Draft 2020-12, keyword giữ nguyên ngữ nghĩa JSON Schema.
  - Kiểu dữ liệu dựa trên JSON Schema: "null", "boolean", "object", "array", "number", "string", "integer". `null` là một **kiểu riêng**: field có giá trị `null` khác field vắng mặt (keyword `required` của JSON Schema quyết định field có phải có mặt hay không). Căn cứ cho "`null` vs vắng mặt" ở SPEC-4.
  - Keyword/format không ngầm đòi kiểu: `pattern`, `format: date-time` chỉ áp cho string, giá trị kiểu khác coi như hợp lệ. Muốn ràng kiểu phải có `type`. Đây là cách contract lỏng hơn ý định (SPEC-5).
- **Trích:** "JSON Schema keywords and formats do NOT implicitly require the expected type. Use the type keyword to explicitly constrain the type."

## SRC-OAS-4 · Parameter `required` và Request Body `required`

- **Mục:** https://spec.openapis.org/oas/v3.2.1.html#parameter-required; https://spec.openapis.org/oas/v3.2.1.html#request-body-required
- **Rule:** SPEC-5, SPEC-7, SPEC-12
- **Diễn giải:**
  - Parameter có `required`: với tham số ở path, field này bắt buộc và phải là `true`; ở chỗ khác (query, header, cookie) mặc định `false`. Request body `required` mặc định `false`.
  - Tham số phân trang/sort/filter (SPEC-7) và tên field FE gửi (SPEC-12) là parameter/schema của contract; FE gửi sai tên hoặc thiếu tham số bắt buộc là lệch contract (kit suy ra).
- **Trích:** "If the parameter location is "path", this field is REQUIRED and its value MUST be true."

## SRC-OAS-5 · Info `version` và Versions/Deprecation: contract là tài liệu có phiên bản

- **Mục:** https://spec.openapis.org/oas/v3.2.1.html#info-version; https://spec.openapis.org/oas/v3.2.1.html#versions-and-deprecation
- **Rule:** SPEC-13
- **Diễn giải:**
  - `info.version` là phiên bản của **tài liệu** OpenAPI, tách biệt với phiên bản đặc tả OAS và phiên bản API. Field/tính năng có thể được đánh dấu Deprecated nhưng vẫn là một phần của đặc tả.
  - Kit suy ra: contract là tài liệu được version hoá; đổi hành vi public (endpoint, field, error code) mà không đổi contract (và version của nó nếu dự án dùng) là doc drift (SPEC-13). OAS không quy định quy trình review.
- **Trích:** "The version of the OpenAPI document (which is distinct from the OpenAPI Specification version or the version of the API being described"
