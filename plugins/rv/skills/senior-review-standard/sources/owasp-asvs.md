# OWASP Application Security Verification Standard (ASVS) 4.0.3

- **Loại:** chuẩn bảo mật (danh sách yêu cầu kiểm chứng)
- **Tác giả/đơn vị:** OWASP Foundation, dự án OWASP ASVS
- **License:** CC BY-SA 3.0 (bản 4.0.3 ghi "Creative Commons Attribution ShareAlike 3.0"; ASVS 5.0 mới đổi sang CC BY-SA 4.0)
- **Phiên bản đối chiếu:** ASVS 4.0.3 (tag `v4.0.3_release`, 10/2021). ASVS 5.0.0 phát hành 05/2025 và **đánh số lại toàn bộ** requirement; số V… trong file này chỉ đúng với 4.0.3.
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://github.com/OWASP/ASVS/tree/v4.0.3/4.0/en (trang dự án: https://owasp.org/www-project-application-security-verification-standard/)

Cột L1/L2/L3 của ASVS: L1 là mức tối thiểu cho mọi ứng dụng; requirement chỉ có ở L2/L3 thì ghi rõ trong *Phạm vi*.

## SRC-ASVS-1 · V4.1.1, V4.1.3: kiểm soát truy cập ở tầng dịch vụ tin cậy, least privilege

- **Mục:** https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x12-V4-Access-Control.md#v41-general-access-control-design (V4.1.1, V4.1.3)
- **Rule:** SEC-1, SEC-19, SPEC-10
- **Diễn giải:**
  - V4.1.1: ứng dụng thực thi luật kiểm soát truy cập ở tầng dịch vụ tin cậy, nhất là khi có kiểm soát phía client vốn có thể bị vượt. FE ẩn nút/route không phải là kiểm soát truy cập (SEC-19, SPEC-10).
  - V4.1.3: least privilege, user chỉ truy cập được chức năng, dữ liệu, URL, controller, service mà họ có quyền cụ thể. Route nghiệp vụ mới thiếu guard vi phạm điều này (SEC-1).
- **Trích:** "Verify that the application enforces access control rules on a trusted service layer, especially if client-side access control is present and could be bypassed."
- **Phạm vi/phiên bản:** L1, L2, L3.

## SRC-ASVS-2 · V4.2.1: chống IDOR cho mọi thao tác CRUD

- **Mục:** https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x12-V4-Access-Control.md#v42-operation-level-access-control (V4.2.1)
- **Rule:** SEC-2
- **Diễn giải:**
  - Dữ liệu nhạy cảm và API phải được bảo vệ khỏi IDOR ở cả tạo, đọc, sửa, xoá bản ghi: tạo/sửa bản ghi của người khác, xem bản ghi của mọi người, xoá mọi bản ghi.
- **Trích:** "Verify that sensitive data and APIs are protected against Insecure Direct Object Reference (IDOR) attacks targeting creation, reading, updating and deletion of records"
- **Phạm vi/phiên bản:** L1, L2, L3. CWE-639.

## SRC-ASVS-3 · V4.1.2: thuộc tính dùng để phân quyền không được để người dùng sửa

- **Mục:** https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x12-V4-Access-Control.md#v41-general-access-control-design (V4.1.2)
- **Rule:** SEC-3, SEC-4
- **Diễn giải:**
  - Thuộc tính user/dữ liệu và chính sách mà kiểm soát truy cập dựa vào không được để end user thao túng, trừ khi được cho phép cụ thể. Lấy `userId` từ body/query để quyết định "của tôi" (SEC-3) hoặc để client gửi `role` (SEC-4) vi phạm điều này.
- **Trích:** "Verify that all user and data attributes and policy information used by access controls cannot be manipulated by end users unless specifically authorized."
- **Phạm vi/phiên bản:** L1, L2, L3.

## SRC-ASVS-4 · V5.1.2: chống mass assignment

- **Mục:** https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x13-V5-Validation-Sanitization-Encoding.md#v51-input-validation (V5.1.2)
- **Rule:** SEC-4
- **Diễn giải:**
  - Framework phải chống gán tham số hàng loạt, hoặc ứng dụng có biện pháp chống gán không an toàn (ví dụ đánh dấu field là private). Với NestJS, DTO + `whitelist` là biện pháp tương ứng (kit suy ra).
- **Trích:** "Verify that frameworks protect against mass parameter assignment attacks, or that the application has countermeasures to protect against unsafe parameter assignment"
- **Phạm vi/phiên bản:** L1, L2, L3. CWE-915.

## SRC-ASVS-5 · V3.3.1, V3.3.3: huỷ phiên khi logout/hết hạn, tuỳ chọn huỷ phiên khác sau đổi mật khẩu

- **Mục:** https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x12-V3-Session-management.md#v33-session-termination (V3.3.1, V3.3.3)
- **Rule:** SEC-5, SPEC-9
- **Diễn giải:**
  - V3.3.1 (L1): logout và hết hạn phải làm token phiên mất hiệu lực.
  - V3.3.3 (chỉ L2, L3): sau khi đổi mật khẩu thành công (kể cả qua reset), ứng dụng **cho người dùng tuỳ chọn** kết thúc mọi phiên khác, có hiệu lực trên toàn ứng dụng.
  - ASVS 4.0.3 không có requirement riêng buộc thu hồi token ngay khi đổi role/khoá tài khoản; phần đó của SEC-5 là kit suy ra từ A01 (lạm dụng JWT còn hiệu lực) và Session Management Cheat Sheet.
- **Trích:** "Verify that the application gives the option to terminate all other active sessions after a successful password change"
- **Phạm vi/phiên bản:** V3.3.1: L1–L3. V3.3.3: L2–L3.

## SRC-ASVS-6 · V2.2.1: chống tự động hoá ở xác thực (brute force, credential stuffing)

- **Mục:** https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x11-V2-Authentication.md#v22-general-authenticator-security (V2.2.1)
- **Rule:** SEC-7
- **Diễn giải:**
  - Biện pháp chống tự động hoá phải hiệu quả với thử mật khẩu lộ, brute force và tấn công khoá tài khoản. Các biện pháp nêu: chặn mật khẩu phổ biến, soft lockout, rate limit, CAPTCHA, tăng dần độ trễ, giới hạn IP, hạn chế theo rủi ro.
  - Requirement nhắc cả "account lockout attacks": khoá cứng tài khoản có thể bị dùng để DoS người dùng thật.
- **Trích:** "Verify that anti-automation controls are effective at mitigating breached credential testing, brute force, and account lockout attacks."
- **Phạm vi/phiên bản:** L1, L2, L3.

## SRC-ASVS-7 · V2.7.5, V2.7.6, V6.3.1: mã OTP/token phải ngẫu nhiên an toàn và chỉ lưu dạng băm

- **Mục:** https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x11-V2-Authentication.md#v27-out-of-band-verifier (V2.7.5, V2.7.6); https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x14-V6-Cryptography.md#v63-random-values (V6.3.1)
- **Rule:** SEC-7
- **Diễn giải:**
  - V2.7.6: mã xác thực ban đầu (OTP gửi ngoài kênh) sinh bằng bộ sinh số ngẫu nhiên an toàn, tối thiểu 20 bit entropy (6 chữ số ngẫu nhiên thường đủ).
  - V2.7.5: verifier ngoài kênh chỉ giữ bản băm của mã xác thực. Căn cứ cho "token reset lưu plain text" trong SEC-7.
  - V6.3.1: mọi số, tên file, GUID, chuỗi ngẫu nhiên cần khó đoán phải sinh bằng CSPRNG đã được phê duyệt. `Math.random()` không đạt.
  - V2.7.2/V2.7.3: mã ngoài kênh hết hạn sau 10 phút và chỉ dùng một lần.
- **Trích:** "Verify that the out of band verifier retains only a hashed version of the authentication code."
- **Phạm vi/phiên bản:** V2.7.5, V2.7.6, V6.3.1 chỉ ở L2, L3. Với ứng dụng L1, đây là khuyến nghị mạnh chứ không phải yêu cầu bắt buộc của ASVS.

## SRC-ASVS-8 · V2.5.5, V2.2.3: báo cho người dùng khi thông tin xác thực đổi

- **Mục:** https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x11-V2-Authentication.md#v25-credential-recovery (V2.5.5); https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x11-V2-Authentication.md#v22-general-authenticator-security (V2.2.3)
- **Rule:** SPEC-9
- **Diễn giải:**
  - Khi một yếu tố xác thực bị đổi hoặc thay, người dùng phải được thông báo (V2.5.5). Sau khi cập nhật thông tin xác thực (reset, đổi email/địa chỉ, đăng nhập từ nơi lạ) phải gửi thông báo an toàn, không chứa thông tin nhạy cảm (V2.2.3).
  - Dùng làm căn cứ khi tài liệu mô tả yêu cầu side effect gửi mail/notification mà code bỏ qua (SPEC-9).
- **Trích:** "Verify that if an authentication factor is changed or replaced, that the user is notified of this event."
- **Phạm vi/phiên bản:** L1, L2, L3.

## SRC-ASVS-9 · V5.3.4, V5.3.5: query tham số hoá; escape theo ngữ cảnh khi không có cơ chế an toàn

- **Mục:** https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x13-V5-Validation-Sanitization-Encoding.md#v53-output-encoding-and-injection-prevention (V5.3.4, V5.3.5)
- **Rule:** SEC-8
- **Diễn giải:**
  - Truy vấn dữ liệu (SQL, HQL, ORM, NoSQL) phải dùng query tham số hoá, ORM, entity framework hoặc được bảo vệ khỏi injection bằng cách khác (V5.3.4).
  - Nơi không có cơ chế tham số hoá, dùng encode/escape theo ngữ cảnh (ví dụ SQL escaping) (V5.3.5).
- **Trích:** "Verify that data selection or database queries (e.g. SQL, HQL, ORM, NoSQL) use parameterized queries, ORMs, entity frameworks"
- **Phạm vi/phiên bản:** L1, L2, L3.

## SRC-ASVS-10 · V12.3.1, V5.2.6, V12.6.1: path traversal và SSRF

- **Mục:** https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x20-V12-Files-Resources.md#v123-file-execution (V12.3.1); https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x13-V5-Validation-Sanitization-Encoding.md#v52-sanitization-and-sandboxing (V5.2.6); https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x20-V12-Files-Resources.md#v126-ssrf-protection (V12.6.1)
- **Rule:** SEC-9
- **Diễn giải:**
  - V12.3.1: metadata tên file người dùng gửi không được dùng trực tiếp với filesystem; dùng URL API để chống path traversal.
  - V5.2.6: chống SSRF bằng validate/sanitize dữ liệu không tin cậy (tên file, trường URL) và allow-list giao thức, domain, path, port.
  - V12.6.1: server cấu hình allow-list tài nguyên/hệ thống được phép gửi request tới.
- **Trích:** "Verify that user-submitted filename metadata is not used directly by system or framework filesystems"
- **Phạm vi/phiên bản:** L1, L2, L3.

## SRC-ASVS-11 · V12.1.1, V12.2.1, V12.4.1, V12.5.2: upload file

- **Mục:** https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x20-V12-Files-Resources.md#v121-file-upload (V12.1.1); https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x20-V12-Files-Resources.md#v122-file-integrity (V12.2.1); https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x20-V12-Files-Resources.md#v124-file-storage (V12.4.1); https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x20-V12-Files-Resources.md#v125-file-download (V12.5.2)
- **Rule:** SEC-10
- **Diễn giải:**
  - V12.1.1 (L1): không nhận file lớn có thể làm đầy bộ nhớ hoặc gây DoS.
  - V12.2.1 (L2, L3): file từ nguồn không tin cậy phải được kiểm đúng loại dựa trên **nội dung** file.
  - V12.4.1 (L1): file từ nguồn không tin cậy lưu ngoài web root, quyền hạn chế.
  - V12.5.2 (L1): request trực tiếp tới file đã upload không bao giờ được thực thi như HTML/JavaScript. Căn cứ cho "phục vụ file từ cùng domain có thể chạy script".
- **Trích:** "Verify that direct requests to uploaded files will never be executed as HTML/JavaScript content."
- **Phạm vi/phiên bản:** Kiểm loại theo nội dung (V12.2.1) chỉ bắt buộc từ L2.

## SRC-ASVS-12 · V5.2.4, V5.5.3, V5.5.4: eval và deserialization dữ liệu không tin cậy

- **Mục:** https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x13-V5-Validation-Sanitization-Encoding.md#v52-sanitization-and-sandboxing (V5.2.4); https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x13-V5-Validation-Sanitization-Encoding.md#v55-deserialization-prevention (V5.5.3, V5.5.4)
- **Rule:** SEC-11
- **Diễn giải:**
  - V5.2.4: tránh `eval()` và các tính năng thực thi code động. Không có lựa chọn khác thì input người dùng phải được sanitize hoặc sandbox trước khi chạy.
  - V5.5.3: tránh hoặc bảo vệ việc deserialize dữ liệu không tin cậy, cả trong code tự viết lẫn thư viện (JSON, XML, YAML parser).
  - V5.5.4: parse JSON bằng `JSON.parse`, không dùng `eval()`.
  - ASVS 4.0.3 không có requirement riêng về regex do người dùng cung cấp (ReDoS); xem SRC-OWASPCS về evil regex và SRC-CWE về CWE-1333.
- **Trích:** "Verify that the application avoids the use of eval() or other dynamic code execution features."
- **Phạm vi/phiên bản:** L1, L2, L3.

## SRC-ASVS-13 · V7.4.1: thông báo lỗi chung chung cho lỗi không lường trước

- **Mục:** https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x15-V7-Error-Logging.md#v74-error-handling (V7.4.1)
- **Rule:** SEC-14
- **Diễn giải:**
  - Khi có lỗi không lường trước hoặc lỗi nhạy cảm về bảo mật, hiển thị thông báo chung, có thể kèm ID duy nhất để bộ phận hỗ trợ điều tra. Không trả stack/SQL/tên bảng.
  - V7.4.3 (L2, L3): có handler "chốt chặn cuối" bắt mọi exception chưa xử lý.
- **Trích:** "Verify that a generic message is shown when an unexpected or security sensitive error occurs"
- **Phạm vi/phiên bản:** V7.4.1: L1, L2, L3.

## SRC-ASVS-14 · V7.1.1, V7.1.2: không log credential, dữ liệu thanh toán, dữ liệu nhạy cảm

- **Mục:** https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x15-V7-Error-Logging.md#v71-log-content (V7.1.1, V7.1.2)
- **Rule:** SEC-15
- **Diễn giải:**
  - V7.1.1: không log credential hoặc chi tiết thanh toán. Session token chỉ được ghi ở dạng băm không đảo ngược.
  - V7.1.2: không log dữ liệu nhạy cảm khác theo luật riêng tư địa phương hoặc chính sách bảo mật liên quan. Phạm vi "PII" vì thế phụ thuộc chính sách dự án, không phải mọi PII đều cấm.
- **Trích:** "Verify that the application does not log credentials or payment details. Session tokens should only be stored in logs in an irreversible, hashed form."
- **Phạm vi/phiên bản:** L1, L2, L3.

## SRC-ASVS-15 · V2.10.4, V6.4.1: secret không nằm trong source/repo

- **Mục:** https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x11-V2-Authentication.md#v210-service-authentication (V2.10.4); https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x14-V6-Cryptography.md#v64-secret-management (V6.4.1)
- **Rule:** SEC-16
- **Diễn giải:**
  - V2.10.4: mật khẩu, kết nối DB và hệ thống bên thứ ba, seed, secret nội bộ, API key phải được quản lý an toàn, không nằm trong source code hay repository.
  - V6.4.1: dùng giải pháp quản lý secret (key vault) để tạo, lưu, kiểm soát truy cập và huỷ secret.
  - Việc biến `NEXT_PUBLIC_*`/`VITE_*` bị nhúng vào bundle FE không nằm trong ASVS; đó là hành vi của build tool (xem docs Next.js/Vite).
- **Trích:** "API keys are managed securely and not included in the source code or stored within source code repositories."
- **Phạm vi/phiên bản:** V2.10.4 và V6.4.1 chỉ ở L2, L3 trong ASVS 4.0.3.

## SRC-ASVS-16 · V5.3.3, V5.2.1: chống XSS bằng escape theo ngữ cảnh và sanitize HTML

- **Mục:** https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x13-V5-Validation-Sanitization-Encoding.md#v53-output-encoding-and-injection-prevention (V5.3.3); https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x13-V5-Validation-Sanitization-Encoding.md#v52-sanitization-and-sandboxing (V5.2.1)
- **Rule:** SEC-17
- **Diễn giải:**
  - V5.3.3: escape theo ngữ cảnh (ưu tiên tự động) chống reflected, stored, DOM-based XSS. Dùng `dangerouslySetInnerHTML`/`innerHTML` là bỏ qua cơ chế escape tự động.
  - V5.2.1: HTML không tin cậy từ WYSIWYG editor hoặc tương tự phải được sanitize bằng thư viện/tính năng framework.
- **Trích:** "Verify that all untrusted HTML input from WYSIWYG editors or similar is properly sanitized with an HTML sanitizer library or framework feature."
- **Phạm vi/phiên bản:** L1, L2, L3.

## SRC-ASVS-17 · V3.2.3, V8.2.2, V3.1.1, V13.1.3: nơi lưu token phía trình duyệt, token trong URL

- **Mục:** https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x12-V3-Session-management.md#v32-session-binding (V3.2.3); https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x16-V8-Data-Protection.md#v82-client-side-data-protection (V8.2.2); https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x12-V3-Session-management.md#v31-fundamental-session-management-security (V3.1.1); https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x21-V13-API.md#v131-generic-web-service-security (V13.1.3)
- **Rule:** SEC-18
- **Diễn giải:**
  - V3.2.3: token phiên chỉ lưu trong trình duyệt bằng cách an toàn như cookie được bảo vệ đúng **hoặc HTML5 session storage**. ASVS 4.0.3 không cấm tuyệt đối web storage; nó không nhắc `localStorage`.
  - V8.2.2: dữ liệu lưu trong browser storage (localStorage, sessionStorage, IndexedDB, cookie) không chứa dữ liệu nhạy cảm.
  - V3.1.1 và V13.1.3: không để lộ session token/API key trong URL. Căn cứ cho "token in ra URL".
- **Trích:** "Verify the application never reveals session tokens in URL parameters."
- **Phạm vi/phiên bản:** L1, L2, L3. Vì V3.2.3 chấp nhận session storage, SEC-18 đúng khi gắn điều kiện "khi dự án quy định cookie httpOnly".

## SRC-ASVS-18 · V5.1.5: redirect chỉ tới đích trong allow-list

- **Mục:** https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x13-V5-Validation-Sanitization-Encoding.md#v51-input-validation (V5.1.5)
- **Rule:** SEC-20
- **Diễn giải:**
  - Redirect/forward chỉ cho phép đích nằm trong allow-list, hoặc hiện cảnh báo khi chuyển tới nội dung có thể không tin cậy.
- **Trích:** "Verify that URL redirects and forwards only allow destinations which appear on an allow list, or show a warning when redirecting to potentially untrusted content."
- **Phạm vi/phiên bản:** L1, L2, L3. CWE-601.

## SRC-ASVS-19 · V14.2.2, V14.3.2, V10.2.3: gỡ tính năng thừa, tắt debug ở production

- **Mục:** https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x22-V14-Config.md#v142-dependency (V14.2.2); https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x22-V14-Config.md#v143-unintended-security-disclosure (V14.3.2); https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x18-V10-Malicious.md#v102-malicious-code-search (V10.2.3)
- **Rule:** SEC-21, SEC-23
- **Diễn giải:**
  - V14.2.2 (L1): gỡ mọi tính năng, tài liệu, ứng dụng mẫu, cấu hình không cần. Endpoint test/seed đăng ký ở production là "tính năng không cần" (SEC-21); dependency không cần cũng thuộc diện này (SEC-23).
  - V14.3.2 (L1): tắt chế độ debug của web/app server và framework ở production.
  - V10.2.3 (chỉ L3): mã nguồn không chứa backdoor như tài khoản/khoá hard-code, tính năng debug không an toàn hoặc ẩn.
- **Trích:** "Verify that all unneeded features, documentation, sample applications and configurations are removed."
- **Phạm vi/phiên bản:** V14.2.2, V14.3.2: L1–L3. V10.2.3: chỉ L3.

## SRC-ASVS-20 · V14.5.3, V4.2.2, V13.2.3, V14.4: CORS allow-list, CSRF, security header

- **Mục:** https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x22-V14-Config.md#v145-http-request-header-validation (V14.5.3); https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x12-V4-Access-Control.md#v42-operation-level-access-control (V4.2.2); https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x21-V13-API.md#v132-restful-web-service (V13.2.3); https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x22-V14-Config.md#v144-http-security-headers (V14.4.x)
- **Rule:** SEC-22
- **Diễn giải:**
  - V14.5.3: header `Access-Control-Allow-Origin` dùng allow-list chặt các domain tin cậy và không chấp nhận origin `null`.
  - V4.2.2: chức năng đã xác thực phải có cơ chế anti-CSRF mạnh. V13.2.3: REST service dùng cookie phải chống CSRF bằng double submit cookie, CSRF nonce hoặc kiểm `Origin`.
  - V14.4.x: các header bảo mật cần có (CSP, `X-Content-Type-Options: nosniff`, HSTS, Referrer-Policy, frame-ancestors/X-Frame-Options). Helmet là cách phổ biến để đặt các header này (kit suy ra).
  - V13.2.3 chỉ áp cho service dùng cookie; API chỉ nhận bearer token trong header `Authorization` không thuộc phạm vi CSRF của requirement này.
- **Trích:** "Verify that the Cross-Origin Resource Sharing (CORS) Access-Control-Allow-Origin header uses a strict allow list of trusted domains and subdomains"
- **Phạm vi/phiên bản:** L1, L2, L3.

## SRC-ASVS-21 · V14.2.1, V14.2.4: dependency cập nhật, nguồn tin cậy

- **Mục:** https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x22-V14-Config.md#v142-dependency (V14.2.1, V14.2.4)
- **Rule:** SEC-23
- **Diễn giải:**
  - V14.2.1 (L1): mọi thành phần được cập nhật, nên dùng dependency checker lúc build.
  - V14.2.4 (L2, L3): thành phần bên thứ ba lấy từ repository định sẵn, tin cậy, được bảo trì liên tục.
- **Trích:** "Verify that all components are up to date, preferably using a dependency checker during build or compile time."
- **Phạm vi/phiên bản:** V14.2.1: L1–L3. V14.2.4: L2–L3.

## SRC-ASVS-22 · V13.2.1, V13.1.4: method REST hợp lệ với user; phân quyền ở URI và ở tài nguyên

- **Mục:** https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x21-V13-API.md#v132-restful-web-service (V13.2.1); https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x21-V13-API.md#v131-generic-web-service-security (V13.1.4)
- **Rule:** SEC-1, SEC-2, SPEC-1
- **Diễn giải:**
  - V13.2.1 (L1): method HTTP được bật phải hợp lệ với user/hành động, ví dụ chặn user thường dùng DELETE/PUT trên API được bảo vệ. Căn cứ cho phần "quyền (role nào gọi được)" của SPEC-1.
  - V13.1.4 (L2, L3): quyết định phân quyền đặt ở cả URI (controller/router) và tầng tài nguyên (quyền theo model). Guard ở route (SEC-1) không thay thế kiểm tra sở hữu bản ghi (SEC-2).
- **Trích:** "Verify that enabled RESTful HTTP methods are a valid choice for the user or action"

## SRC-ASVS-23 · V5.1.3, V5.1.4, V13.2.2: validate input theo allow-list và schema

- **Mục:** https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x13-V5-Validation-Sanitization-Encoding.md#v51-input-validation (V5.1.3, V5.1.4); https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x21-V13-API.md#v132-restful-web-service (V13.2.2)
- **Rule:** SPEC-5, SPEC-11
- **Diễn giải:**
  - V5.1.3: mọi input (form, REST request, URL param, header, cookie…) được validate theo allow-list.
  - V5.1.4: dữ liệu có cấu trúc phải có kiểu mạnh và validate theo schema định nghĩa sẵn (ký tự cho phép, độ dài, pattern, quan hệ giữa field).
  - V13.2.2: có validate JSON schema trước khi nhận input.
  - Validate ở FE (SPEC-11) chỉ là UX; validate bắt buộc nằm ở server (kit suy ra, xem V4.1.1).
- **Trích:** "Verify that structured data is strongly typed and validated against a defined schema including allowed characters, length and pattern"
- **Phạm vi/phiên bản:** L1, L2, L3.

## SRC-ASVS-24 · V11.1.1, V11.1.5: luồng nghiệp vụ đúng thứ tự, có giới hạn nghiệp vụ

- **Mục:** https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x19-V11-BusLogic.md#v111-business-logic-security (V11.1.1, V11.1.5)
- **Rule:** SPEC-8
- **Diễn giải:**
  - V11.1.1: chỉ xử lý luồng nghiệp vụ của cùng một user theo đúng thứ tự bước, không cho nhảy bước. Căn cứ cho "cho chuyển trạng thái tài liệu cấm".
  - V11.1.5: có giới hạn hoặc validate logic nghiệp vụ để chống các rủi ro nghiệp vụ đã xác định qua threat modeling.
- **Trích:** "Verify that the application will only process business logic flows for the same user in sequential step order and without skipping steps."
- **Phạm vi/phiên bản:** L1, L2, L3.

## SRC-ASVS-25 · V11.1.4: chống gọi quá mức, rút dữ liệu hàng loạt

- **Mục:** https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x19-V11-BusLogic.md#v111-business-logic-security (V11.1.4)
- **Rule:** SPEC-7
- **Diễn giải:**
  - Có kiểm soát chống tự động hoá để chặn gọi quá mức như rút dữ liệu hàng loạt, request logic nghiệp vụ, upload file, DoS. API list không giới hạn `limit` cho phép rút toàn bộ bảng trong một request (kit suy ra).
- **Trích:** "Verify that the application has anti-automation controls to protect against excessive calls such as mass data exfiltration"
- **Phạm vi/phiên bản:** L1, L2, L3.
