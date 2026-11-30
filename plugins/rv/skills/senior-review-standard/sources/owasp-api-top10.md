# OWASP API Security Top 10:2023

- **Loại:** chuẩn bảo mật (danh mục rủi ro riêng cho API)
- **Tác giả/đơn vị:** OWASP Foundation, dự án OWASP API Security
- **License:** CC BY-SA 4.0 (trang "About OWASP" của bản 2023)
- **Phiên bản đối chiếu:** API Security Top 10 bản 2023
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://owasp.org/API-Security/editions/2023/en/0x11-t10/ (chuyển hướng sang api-security.owasp.org; mã nguồn: https://github.com/OWASP/API-Security/tree/master/editions/2023/en)

## SRC-OWASPAPI-1 · API1:2023 Broken Object Level Authorization (BOLA/IDOR)

- **Mục:** https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/#is-the-api-vulnerable
- **Rule:** SEC-2, SEC-3
- **Diễn giải:**
  - Mọi endpoint nhận ID của đối tượng và thao tác trên nó phải kiểm quyền ở mức đối tượng: user đăng nhập có quyền thực hiện hành động đó trên đúng đối tượng đó không.
  - **Lưu ý nguồn nêu rõ:** chỉ so user ID trong JWT với tham số ID là không đủ, chỉ xử lý được một phần nhỏ trường hợp. Vì vậy "lấy danh tính từ token" (SEC-3) không thay được kiểm sở hữu bản ghi (SEC-2).
  - Phân biệt: user có quyền gọi endpoint nhưng thao túng ID để chạm đối tượng của người khác là BOLA; user gọi được endpoint/chức năng lẽ ra không được gọi là BFLA (API5).
  - Cách phòng: dùng cơ chế phân quyền kiểm ở mọi hàm dùng input client để truy cập bản ghi; ưu tiên GUID ngẫu nhiên; viết test cho cơ chế phân quyền.
- **Trích:** "Every API endpoint that receives an ID of an object, and performs any action on the object, should implement object-level authorization checks."

## SRC-OWASPAPI-2 · API3:2023 Broken Object Property Level Authorization (lộ field, mass assignment)

- **Mục:** https://owasp.org/API-Security/editions/2023/en/0xa3-broken-object-property-level-authorization/#how-to-prevent
- **Rule:** SEC-4, SEC-13, SPEC-4
- **Diễn giải:**
  - API dễ bị tấn công khi: lộ thuộc tính nhạy cảm user không được đọc (trước gọi là Excessive Data Exposure, SEC-13/SPEC-4); hoặc cho user đổi/thêm/xoá giá trị thuộc tính nhạy cảm không được phép (trước gọi là Mass Assignment, SEC-4).
  - Cách phòng: tránh hàm serialize chung (`to_json()`), chọn đích danh thuộc tính trả về; tránh hàm tự bind input vào biến/đối tượng; chỉ cho đổi thuộc tính client được phép; có validate response theo schema; giữ dữ liệu trả về tối thiểu theo yêu cầu nghiệp vụ.
- **Trích:** "Avoid using generic methods such as `to_json()` and `to_string()`. Instead, cherry-pick specific object properties you specifically want to return."

## SRC-OWASPAPI-3 · API5:2023 Broken Function Level Authorization

- **Mục:** https://owasp.org/API-Security/editions/2023/en/0xa5-broken-function-level-authorization/#is-the-api-vulnerable
- **Rule:** SEC-1, SPEC-1
- **Diễn giải:**
  - Câu hỏi kiểm: user thường có gọi được endpoint admin không; có thực hiện được hành động nhạy cảm chỉ bằng đổi method (GET → DELETE) không; nhóm X có gọi được chức năng chỉ dành cho nhóm Y bằng cách đoán URL không.
  - Không được coi endpoint là thường hay admin chỉ dựa vào path; endpoint admin hay nằm lẫn dưới path thường như `/api/users`.
  - Cách phòng: module phân quyền nhất quán, deny-by-default, mọi controller admin kế thừa lớp kiểm quyền theo role; chức năng admin trong controller thường cũng phải tự kiểm role. Căn cứ cho "route admin mở cho member" (SPEC-1).
- **Trích:** "Don't assume that an API endpoint is regular or administrative only based on the URL path."

## SRC-OWASPAPI-4 · API2:2023 Broken Authentication

- **Mục:** https://owasp.org/API-Security/editions/2023/en/0xa2-broken-authentication/#is-the-api-vulnerable
- **Rule:** SEC-7, SEC-18
- **Diễn giải:**
  - Endpoint và luồng xác thực là tài sản cần bảo vệ; "quên mật khẩu/đặt lại mật khẩu" phải được đối xử như cơ chế xác thực.
  - API dễ bị tấn công khi: cho credential stuffing; cho brute force trên cùng một tài khoản mà không có captcha/lockout (SEC-7); gửi token xác thực hay mật khẩu trong URL (SEC-18); không validate token, chấp nhận JWT không ký (`alg: none`), không kiểm hạn JWT; lưu mật khẩu plain text/băm yếu; dùng token yếu, đoán được.
- **Trích:** "Permits attackers to perform a brute force attack on the same user account, without presenting captcha/account lockout mechanism."

## SRC-OWASPAPI-5 · API4:2023 Unrestricted Resource Consumption

- **Mục:** https://owasp.org/API-Security/editions/2023/en/0xa4-unrestricted-resource-consumption/#is-the-api-vulnerable
- **Rule:** SPEC-7, SEC-10
- **Diễn giải:**
  - API dễ bị tấn công khi thiếu hoặc đặt sai một trong các giới hạn: timeout, bộ nhớ, file descriptor, số process, **kích thước file upload tối đa** (SEC-10), số thao tác trong một request, **số bản ghi mỗi trang** (SPEC-7: thiếu giới hạn `limit`), hạn mức chi tiêu dịch vụ bên thứ ba (SMS/email).
- **Trích:** "Number of records per page to return in a single request-response"

## SRC-OWASPAPI-6 · API8:2023 Security Misconfiguration

- **Mục:** https://owasp.org/API-Security/editions/2023/en/0xa8-security-misconfiguration/#is-the-api-vulnerable
- **Rule:** SEC-14, SEC-21, SEC-22
- **Diễn giải:**
  - API có thể bị lỗi khi: thiếu hardening; thiếu bản vá; bật tính năng không cần (HTTP verb, tính năng logging) (SEC-21); thiếu TLS; không gửi directive bảo mật/cache cho client; **chính sách CORS thiếu hoặc đặt sai** (SEC-22); **thông báo lỗi chứa stack trace hoặc lộ thông tin nhạy cảm khác** (SEC-14).
- **Trích:** "A Cross-Origin Resource Sharing (CORS) policy is missing or improperly set"

## SRC-OWASPAPI-7 · API9:2023 Improper Inventory Management (điểm mù tài liệu, môi trường)

- **Mục:** https://owasp.org/API-Security/editions/2023/en/0xa9-improper-inventory-management/#is-the-api-vulnerable
- **Rule:** SPEC-13, SEC-21
- **Diễn giải:**
  - "Điểm mù tài liệu": không rõ API host chạy ở môi trường nào (production, staging, test, development), ai được truy cập, phiên bản nào; **không có tài liệu hoặc tài liệu không được cập nhật**; không có kế hoạch gỡ phiên bản cũ.
  - Endpoint test/debug lọt lên production và API không có trong tài liệu đều thuộc rủi ro này (SEC-21, SPEC-13).
- **Trích:** "There is no documentation or the existing documentation is not updated."
