# OWASP Top 10:2021

- **Loại:** chuẩn bảo mật (danh mục rủi ro ứng dụng web)
- **Tác giả/đơn vị:** OWASP Foundation, dự án OWASP Top 10
- **License:** CC BY-SA 4.0 (ghi ở trang "About OWASP" của bản 2021)
- **Phiên bản đối chiếu:** OWASP Top 10:2021. Đã có bản 2025 (https://owasp.org/Top10/2025/), số hạng mục và CWE ánh xạ khác; thẻ dưới đây chỉ nói về bản 2021.
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://owasp.org/Top10/2021/ (mã nguồn markdown: https://github.com/OWASP/Top10/tree/master/2021/docs/en)

## SRC-OWASP-1 · A01 Broken Access Control: các dạng lỗi thường gặp

- **Mục:** https://owasp.org/Top10/2021/A01_2021-Broken_Access_Control/#description
- **Rule:** SEC-1, SEC-2, SEC-3, SEC-22, SPEC-1, SPEC-10
- **Diễn giải:**
  - Liệt kê các dạng lỗi kiểm soát truy cập: vi phạm least privilege/deny by default; vượt kiểm tra bằng cách sửa URL, tham số, trạng thái nội bộ hay request API; xem/sửa tài khoản người khác bằng cách đưa định danh của nó (IDOR); API thiếu kiểm soát truy cập cho POST, PUT, DELETE; leo quyền (dùng chức năng khi chưa đăng nhập, hoặc dùng quyền admin khi chỉ là user); sửa JWT/cookie/hidden field để nâng quyền; CORS cấu hình sai cho phép origin không tin cậy gọi API; force browsing tới trang cần đăng nhập/trang đặc quyền.
  - Đây là căn cứ cho SEC-1 (route thiếu guard), SEC-2 (IDOR), SEC-3 (dữ liệu người dùng sửa được quyết định quyền), SPEC-1/SPEC-10 khi quyền trong tài liệu bị mở rộng.
- **Trích:** "Permitting viewing or editing someone else's account, by providing its unique identifier (insecure direct object references)"
- **Phạm vi/phiên bản:** A01 là hạng mục số 1 của bản 2021.

## SRC-OWASP-2 · A01 Broken Access Control: cách phòng

- **Mục:** https://owasp.org/Top10/2021/A01_2021-Broken_Access_Control/#how-to-prevent
- **Rule:** SEC-1, SEC-2, SEC-5, SEC-19
- **Diễn giải:**
  - Kiểm soát truy cập chỉ có hiệu lực trong code phía server (hoặc server-less API) nơi kẻ tấn công không sửa được kiểm tra. Kiểm tra ở FE không thay được kiểm tra ở BE (SEC-19).
  - Trừ tài nguyên công khai, mặc định từ chối (deny by default). Cài cơ chế kiểm soát một lần rồi dùng lại khắp ứng dụng.
  - Model phải ràng buộc quyền sở hữu bản ghi, không mặc định cho user tạo/đọc/sửa/xoá mọi bản ghi (SEC-2).
  - Phiên stateful phải bị huỷ trên server khi logout. JWT stateless nên sống ngắn để thu hẹp cửa sổ tấn công; JWT sống lâu thì nên theo chuẩn OAuth để thu hồi (SEC-5). Nguồn coi JWT ngắn hạn là biện pháp chấp nhận được, không bắt buộc thu hồi tức thời.
  - Ghi log lỗi kiểm soát truy cập, rate limit API; dev và QA nên có unit/integration test cho kiểm soát truy cập.
- **Trích:** "Model access controls should enforce record ownership rather than accepting that the user can create, read, update, or delete any record."

## SRC-OWASP-3 · A02 Cryptographic Failures: random không đạt chuẩn mật mã, khoá trong repo, hash yếu

- **Mục:** https://owasp.org/Top10/2021/A02_2021-Cryptographic_Failures/#description
- **Rule:** SEC-7, SEC-16
- **Diễn giải:**
  - Câu hỏi kiểm tra của A02 gồm: khoá mật mã mặc định/yếu/dùng lại, khoá bị commit vào repo mã nguồn (SEC-16); dùng nguồn ngẫu nhiên không thiết kế cho mục đích mật mã (SEC-7: OTP/token bằng `Math.random()`); dùng hàm băm lỗi thời (MD5, SHA1) hoặc hàm băm không mật mã khi cần hàm băm mật mã; dùng mật khẩu làm khoá khi không qua hàm dẫn xuất khoá.
- **Trích:** "Is randomness used for cryptographic purposes that was not designed to meet cryptographic requirements?"

## SRC-OWASP-4 · A03 Injection: điều kiện dễ bị tấn công và cách phòng

- **Mục:** https://owasp.org/Top10/2021/A03_2021-Injection/#how-to-prevent
- **Rule:** SEC-8, SEC-17
- **Diễn giải:**
  - Ứng dụng dễ bị injection khi: dữ liệu người dùng không được kiểm/lọc; query động hoặc lời gọi không tham số hoá được đưa thẳng vào interpreter; dữ liệu độc dùng trong tham số tìm kiếm ORM; dữ liệu bị ghép chuỗi vào SQL/command.
  - Cách phòng: tách dữ liệu khỏi lệnh. Ưu tiên API an toàn, query tham số hoá hoặc ORM. Validate phía server theo allow-list (không đủ một mình). Query động còn sót thì escape theo cú pháp của interpreter.
  - Tên bảng, tên cột (cấu trúc SQL) **không escape được**, nên tên cấu trúc do người dùng cung cấp là nguy hiểm. Đây là căn cứ cho `ORDER BY ${sort}` phải whitelist trong SEC-8.
  - Bản 2021 gộp XSS vào A03 (CWE-79 nằm trong danh sách CWE ánh xạ của A03), làm căn cứ chung cho SEC-17.
- **Trích:** "SQL structures such as table names, column names, and so on cannot be escaped, and thus user-supplied structure names are dangerous."
- **Phạm vi/phiên bản:** Nguồn không nói gì về escape ký tự đại diện `%`/`_` của `LIKE`; phần đó của SEC-8 là suy luận của kit.

## SRC-OWASP-5 · A04 Insecure Design: logic nghiệp vụ, giới hạn tài nguyên

- **Mục:** https://owasp.org/Top10/2021/A04_2021-Insecure_Design/#how-to-prevent
- **Rule:** SPEC-7, SPEC-8
- **Diễn giải:**
  - Dùng threat modeling cho các luồng xác thực, kiểm soát truy cập, logic nghiệp vụ; đưa ngôn ngữ và kiểm soát bảo mật vào user story; kiểm tra tính hợp lý (plausibility check) ở mọi tầng từ FE tới BE; giới hạn tài nguyên tiêu thụ theo user hoặc service; viết test cho use-case và misuse-case.
  - Ví dụ tấn công số 2: hệ thống đặt vé nhóm giới hạn 15 người trước khi đòi đặt cọc; kẻ tấn công thử đặt 600 ghế trong vài request. Đây là kiểu "quên điều kiện nghiệp vụ" mà SPEC-8 kiểm.
  - A04 ánh xạ CWE-840 (Business Logic Errors) và CWE-841 (Improper Enforcement of Behavioral Workflow).
- **Trích:** "Use threat modeling for critical authentication, access control, business logic, and key flows"

## SRC-OWASP-6 · A05 Security Misconfiguration: tính năng thừa, lộ stack trace, thiếu security header

- **Mục:** https://owasp.org/Top10/2021/A05_2021-Security_Misconfiguration/#description
- **Rule:** SEC-14, SEC-21, SEC-22
- **Diễn giải:**
  - Ứng dụng có thể bị lỗi khi: bật tính năng không cần (port, service, trang, tài khoản, quyền thừa) (SEC-21); xử lý lỗi trả stack trace hoặc thông báo lỗi quá chi tiết cho người dùng (SEC-14); server không gửi security header/directive hoặc đặt giá trị không an toàn (SEC-22); cấu hình bảo mật của framework, thư viện, DB không đặt giá trị an toàn.
  - Cách phòng: nền tảng tối giản, gỡ tính năng/mẫu/tài liệu không dùng; quy trình hardening lặp lại được, các môi trường cấu hình giống nhau với credential khác nhau.
- **Trích:** "Error handling reveals stack traces or other overly informative error messages to users."

## SRC-OWASP-7 · A06 Vulnerable and Outdated Components

- **Mục:** https://owasp.org/Top10/2021/A06_2021-Vulnerable_and_Outdated_Components/#how-to-prevent
- **Rule:** SEC-23
- **Diễn giải:**
  - Dễ bị tấn công khi không biết phiên bản mọi thành phần (kể cả dependency lồng nhau), dùng phần mềm có lỗ hổng/không còn hỗ trợ/lỗi thời, không quét lỗ hổng thường xuyên.
  - Cách phòng: gỡ dependency và tính năng không dùng; theo dõi liên tục phiên bản thành phần và nguồn CVE/NVD, dùng công cụ SCA; chỉ lấy thành phần từ nguồn chính thức qua kênh an toàn; theo dõi thư viện không còn được bảo trì.
- **Trích:** "Remove unused dependencies, unnecessary features, components, files, and documentation."

## SRC-OWASP-8 · A07 Identification and Authentication Failures

- **Mục:** https://owasp.org/Top10/2021/A07_2021-Identification_and_Authentication_Failures/#how-to-prevent
- **Rule:** SEC-5, SEC-6, SEC-7
- **Diễn giải:**
  - Điểm yếu xác thực gồm: cho phép brute force/credential stuffing; lưu mật khẩu plain text hoặc băm yếu; lộ session id trong URL; không huỷ đúng session/token khi logout hoặc hết thời gian không hoạt động (SEC-5).
  - Đăng ký, khôi phục tài khoản và API phải chống liệt kê tài khoản bằng cách trả **cùng một thông báo** cho mọi kết quả (SEC-6).
  - Giới hạn hoặc tăng dần độ trễ khi đăng nhập sai, nhưng cẩn thận không tạo ra tình huống từ chối dịch vụ; ghi log mọi lần thất bại và cảnh báo khi phát hiện tấn công (SEC-7).
- **Trích:** "Ensure registration, credential recovery, and API pathways are hardened against account enumeration attacks by using the same messages for all outcomes."

## SRC-OWASP-9 · A08 Software and Data Integrity Failures: deserialization, nguồn dependency, review

- **Mục:** https://owasp.org/Top10/2021/A08_2021-Software_and_Data_Integrity_Failures/#description
- **Rule:** SEC-4, SEC-11, SEC-23
- **Diễn giải:**
  - Đối tượng/dữ liệu được tuần tự hoá thành cấu trúc mà kẻ tấn công xem và sửa được thì dễ bị insecure deserialization (SEC-11).
  - Dựa vào plugin, thư viện, module từ nguồn không tin cậy là lỗi toàn vẹn; npm/Maven phải lấy từ repository tin cậy; dùng công cụ supply chain (OWASP Dependency Check, CycloneDX) để kiểm thành phần không có lỗ hổng đã biết (SEC-23).
  - A08 ánh xạ CWE-915 (mass assignment), căn cứ phụ cho SEC-4.
- **Trích:** "objects or data are encoded or serialized into a structure that an attacker can see and modify is vulnerable to insecure deserialization."

## SRC-OWASP-10 · A09 Security Logging and Monitoring Failures: rò rỉ qua log

- **Mục:** https://owasp.org/Top10/2021/A09_2021-Security_Logging_and_Monitoring_Failures/#description
- **Rule:** SEC-15
- **Diễn giải:**
  - Làm cho sự kiện log/cảnh báo hiện ra cho người dùng hoặc kẻ tấn công là rò rỉ thông tin. Dữ liệu log không được encode đúng thì có thể bị injection vào hệ thống log.
  - Phần cách phòng yêu cầu log được lỗi đăng nhập, lỗi kiểm soát truy cập, lỗi validate kèm đủ ngữ cảnh user. A09 không liệt kê loại dữ liệu cấm ghi log; danh sách đó nằm ở ASVS V7.1 và Logging Cheat Sheet.
- **Trích:** "You are vulnerable to information leakage by making logging and alerting events visible to a user or an attacker"

## SRC-OWASP-11 · A10 Server-Side Request Forgery (SSRF)

- **Mục:** https://owasp.org/Top10/2021/A10_2021-Server-Side_Request_Forgery_%28SSRF%29/#how-to-prevent
- **Rule:** SEC-9
- **Diễn giải:**
  - SSRF xảy ra khi ứng dụng lấy tài nguyên từ xa mà không validate URL người dùng cung cấp; kẻ tấn công ép server gửi request tới đích ngoài ý muốn, kể cả sau firewall/VPN.
  - Phía ứng dụng: validate input; ép schema, port, đích theo allow-list; không trả response thô về client; tắt redirect; cẩn thận DNS rebinding/TOCTOU.
  - Không chặn SSRF bằng deny-list hay regex: kẻ tấn công có sẵn payload để vượt.
- **Trích:** "SSRF flaws occur whenever a web application is fetching a remote resource without validating the user-supplied URL."

## SRC-OWASP-12 · A01: CWE ánh xạ cho path traversal, open redirect, lộ thông tin

- **Mục:** https://owasp.org/Top10/2021/A01_2021-Broken_Access_Control/#list-of-mapped-cwes
- **Rule:** SEC-2, SEC-9, SEC-13, SEC-18, SEC-20, SEC-22
- **Diễn giải:**
  - Bản 2021 xếp vào A01 các CWE: CWE-22 (path traversal, SEC-9), CWE-200 và CWE-201 (lộ thông tin nhạy cảm cho bên không được phép, kể cả qua dữ liệu gửi đi, SEC-13), CWE-601 (open redirect, SEC-20), CWE-639 (bypass phân quyền qua khoá người dùng kiểm soát, SEC-2), CWE-352 (CSRF, SEC-22), CWE-922 (lưu thông tin nhạy cảm không an toàn, SEC-18).
  - Thẻ này chỉ xác nhận việc phân loại; mức độ của từng rule vẫn theo kịch bản khai thác cụ thể.
