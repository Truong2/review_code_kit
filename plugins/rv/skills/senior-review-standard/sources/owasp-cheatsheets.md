# OWASP Cheat Sheet Series

- **Loại:** hướng dẫn thực hành bảo mật (bộ cheat sheet)
- **Tác giả/đơn vị:** OWASP Foundation, dự án OWASP Cheat Sheet Series
- **License:** CC BY-SA 4.0 (file LICENSE.md của repo OWASP/CheatSheetSeries)
- **Phiên bản đối chiếu:** bản đang xuất bản trên cheatsheetseries.owasp.org (nhánh `master` của repo) tại ngày đọc. Cheat sheet được sửa liên tục, không có số phiên bản; nội dung có thể đổi sau ngày đọc.
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://cheatsheetseries.owasp.org/

## SRC-OWASPCS-1 · Authorization: deny by default, kiểm quyền ở mọi request

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html#deny-by-default; https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html#validate-the-permissions-on-every-request
- **Rule:** SEC-1, SPEC-1
- **Diễn giải:**
  - Ứng dụng luôn phải ra quyết định cho phép hoặc từ chối; áp tư duy deny-by-default khi phát triển và mỗi khi mở chức năng/tài nguyên mới. Nên cấu hình tường minh thay vì dựa vào mặc định của framework.
  - Quyền phải được kiểm ở mọi request, bất kể request đến từ đâu. Cơ chế kiểm nên cấu hình được ở mức toàn ứng dụng (global) thay vì gắn lẻ từng method: chỉ cần sót một chỗ là kẻ tấn công có đường vào. Vì vậy SEC-1 chỉ là lỗi khi auth **không** global, hoặc route bị đánh dấu public nhầm.
- **Trích:** "Adopt a "deny-by-default" mentality both during initial development and whenever new functionality or resources are exposed by the app."

## SRC-OWASPCS-2 · Authorization: lookup ID bị đoán/sửa vẫn không truy cập được

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html#ensure-lookup-ids-are-not-accessible-even-when-guessed-or-cannot-be-tampered-with
- **Rule:** SEC-2, SEC-3
- **Diễn giải:**
  - Ứng dụng thường lộ định danh nội bộ (số tài khoản, khoá chính) qua query, path, hidden field. Làm ID khó đoán (ngẫu nhiên) thường **không đủ**: user không được truy cập tài nguyên chỉ vì đoán/sửa được ID.
  - Khi có thể, lấy đối tượng dựa hoàn toàn trên danh tính user đã xác thực (thông tin trong JWT hoặc session phía server) thay vì ID client gửi (SEC-3).
  - Kiểm quyền ở mọi request cho **đúng đối tượng** được truy cập: có quyền với một loại đối tượng không có nghĩa có quyền với mọi đối tượng loại đó (SEC-2).
- **Trích:** "Perform access control checks on *every* request for the *specific* object or functionality being accessed."

## SRC-OWASPCS-3 · Authorization: kiểm quyền đúng chỗ, không dựa vào kiểm tra phía client

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html#verify-that-authorization-checks-are-performed-in-the-right-location
- **Rule:** SEC-19, SPEC-10
- **Diễn giải:**
  - Kiểm tra quyền phía client chấp nhận được để cải thiện UX nhưng không bao giờ được là yếu tố quyết định cho phép/từ chối, vì logic client dễ bị vượt. Kiểm tra phải ở server, gateway hoặc serverless function.
- **Trích:** "Developers must never rely on client-side access control checks."

## SRC-OWASPCS-4 · Insecure Direct Object Reference Prevention: cách giảm thiểu IDOR

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html#mitigation; https://cheatsheetseries.owasp.org/cheatsheets/Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html#verifying-access-controls
- **Rule:** SEC-2, SEC-3
- **Diễn giải:**
  - Kiểm quyền cho từng đối tượng user cố truy cập. Khi tra theo khoá chính, tra trong tập dữ liệu user được phép (ví dụ `currentUser.projects.find(id)` thay vì `Project.find(id)`). Với TypeORM, cách tương đương là `where: { id, ownerId: user.id }` (kit suy ra).
  - Tránh để ID trong URL/body khi có thể; xác định user hiện tại từ thông tin session (SEC-3).
  - ID phức tạp/ngẫu nhiên (UUID) chỉ là lớp phòng thủ bổ sung, không thay kiểm soát truy cập.
  - Mục *Verifying access controls*: tạo User A, User B, đăng nhập A rồi sửa tham chiếu tới đối tượng của B; làm cho cả đọc, tạo, sửa, xoá, export, thao tác admin. Đây là cách dựng kịch bản khai thác cho SEC-2.
- **Trích:** "Avoid exposing identifiers in URLs and POST bodies if possible. Instead, determine the currently authenticated user from session information."

## SRC-OWASPCS-5 · Mass Assignment: định nghĩa và giải pháp chung (DTO)

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/Mass_Assignment_Cheat_Sheet.html#definition; https://cheatsheetseries.owasp.org/cheatsheets/Mass_Assignment_Cheat_Sheet.html#general-solutions
- **Rule:** SEC-4, LG-21
- **Diễn giải:**
  - Framework tự bind tham số request vào biến/đối tượng; kẻ tấn công gửi thêm tham số dev không định cho, ghi đè field không mong muốn (ví dụ `isAdmin`). Đó là mass assignment. Spread DTO vào entity (`{ ...dto }`) có cùng hậu quả khi DTO lỏng (kit suy ra).
  - Giải pháp kiến trúc: dùng DTO, không bind input thẳng vào domain object; DTO chỉ chứa field user được phép sửa. Cheat sheet còn nêu allow-list/block-list cho từng framework.
- **Trích:** "Only the fields that are meant to be editable by the user are included in the DTO."

## SRC-OWASPCS-6 · Authentication: thông báo lỗi chung, chống liệt kê tài khoản

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html#authentication-responses; https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html#error-codes-and-urls
- **Rule:** SEC-6, SPEC-6, LG-17
- **Diễn giải:**
  - Login, reset password, khôi phục mật khẩu phải trả thông báo lỗi chung bất kể user/mật khẩu sai, tài khoản không tồn tại, hay tài khoản bị khoá/vô hiệu. Đăng ký cũng nên cân nhắc cách làm tương tự.
  - Thời gian xử lý khác nhau ("quick exit" khi user không tồn tại) là một discrepancy factor, cho phép tấn công theo thời gian. HTTP status khác nhau (200 so với 403) cũng làm lộ tài khoản dù thông báo giống nhau.
  - Ví dụ phản hồi sai nguồn đưa ra: "Login failed; account disabled." Báo trạng thái khoá trước khi xác minh mật khẩu là đúng dạng này, nên đây là căn cứ cho thứ tự kiểm ở LG-17, SEC-6, SPEC-6.
  - **Ngoại lệ nguồn nêu rõ:** thông báo chung là đánh đổi UX; quyết định dùng hay không tuỳ mức độ quan trọng của ứng dụng và dữ liệu. Nơi không trả được thông báo chung vì UX thì dùng CAPTCHA; chống brute force cũng giảm khả năng liệt kê ở quy mô lớn.
- **Trích:** "an application must respond with a generic error message regardless of whether:"

## SRC-OWASPCS-7 · Authentication: login throttling, account lockout

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html#login-throttling; https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html#account-lockout
- **Rule:** SEC-7
- **Diễn giải:**
  - Giới hạn số lần thử; account lockout chặn đăng nhập một thời gian sau N lần sai.
  - Bộ đếm lần sai gắn với **tài khoản**, không chỉ với IP nguồn, để chống thử từ nhiều IP.
  - Cân bằng ngưỡng khoá, cửa sổ quan sát, thời gian khoá; cẩn thận để lockout không bị dùng làm DoS khoá tài khoản người khác.
- **Trích:** "The counter of failed logins should be associated with the account itself, rather than the source IP address"

## SRC-OWASPCS-8 · Forgot Password: yêu cầu quên mật khẩu

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html#forgot-password-request
- **Rule:** SEC-6, SEC-7
- **Diễn giải:**
  - Trả cùng một thông báo cho tài khoản tồn tại và không tồn tại; thời gian phản hồi nhất quán (xử lý bất đồng bộ hoặc chạy cùng một logic, không "quick exit").
  - Chống gửi tự động quá mức: rate limit theo tài khoản, CAPTCHA… để kẻ tấn công không làm ngập hộp thư/SMS của nạn nhân.
- **Trích:** "Return a consistent message for both existent and non-existent accounts."

## SRC-OWASPCS-9 · Forgot Password: thực hành chung cho token/mã reset

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html#general-security-practices; https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html#url-tokens
- **Rule:** SEC-7
- **Diễn giải:**
  - Mọi token/mã reset phải: sinh bằng CSPRNG; đủ dài để chống brute force; gắn với một user trong DB; bị vô hiệu sau khi dùng; lưu an toàn theo Password Storage Cheat Sheet (tức là không lưu plain text).
  - Với URL token: không dựng URL reset từ header `Host`; rate limit để chống brute-force token.
- **Trích:** "Generated using a cryptographically secure random number generator."

## SRC-OWASPCS-10 · Forgot Password: sau khi user đặt lại mật khẩu

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html#user-resets-password
- **Rule:** SEC-5, SPEC-9
- **Diễn giải:**
  - Gửi email báo mật khẩu đã được đặt lại (không gửi mật khẩu trong email); không tự đăng nhập user sau reset.
  - Hỏi user có muốn vô hiệu mọi phiên hiện có không, **hoặc** tự động vô hiệu. Nguồn để ngỏ hai lựa chọn, không bắt buộc thu hồi tự động.
- **Trích:** "Ask the user if they want to invalidate all of their existing sessions, or invalidate the sessions automatically."

## SRC-OWASPCS-11 · Session Management: làm mới session ID sau mọi thay đổi mức quyền

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html#renew-the-session-id-after-any-privilege-level-change
- **Rule:** SEC-5
- **Diễn giải:**
  - Session ID phải được tạo mới sau mọi thay đổi mức quyền trong phiên: đăng nhập, đổi mật khẩu, đổi quyền, chuyển từ user thường sang admin.
  - Mục đích chính nguồn nêu là chống **session fixation** cho phiên của chính user đó. Nguồn không nói thẳng rằng khi admin hạ quyền user khác thì token cũ của user kia phải chết; phần đó của SEC-5 là kit suy ra (kết hợp SRC-OWASP-2 và SRC-OWASPCS-12).
- **Trích:** "The session ID must be renewed or regenerated by the web application after any privilege level change within the associated user session."

## SRC-OWASPCS-12 · JSON Web Token: thu hồi JWT, denylist

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_Cheat_Sheet.html#jwt-revocation; https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_Cheat_Sheet.html#jwt-denylist
- **Rule:** SEC-5
- **Diễn giải:**
  - JWT stateless không tự thu hồi được. Nếu issuer cần thu hồi, có thể dùng Token Status List (claim `status` trỏ tới danh sách trạng thái).
  - Phía consumer có thể giữ denylist theo `jti` + `iss`, một cách xử lý vấn đề vô hiệu hoá phiên stateless.
  - Đổi quyền/khoá tài khoản mà token vẫn sống tới khi hết hạn là rủi ro; mức độ phụ thuộc thời hạn access token (kit suy ra).
- **Trích:** "a workaround for the “stateless session” invalidation problem."

## SRC-OWASPCS-13 · SQL Injection Prevention: allow-list cho phần cấu trúc (tên cột, ASC/DESC)

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html#allow-list-input-validation; https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html#parameterized-queries
- **Rule:** SEC-8, SPEC-7
- **Diễn giải:**
  - Phòng thủ chính là query tham số hoá. Nhưng tham số chỉ đại diện giá trị dữ liệu, không thay được tên bảng, tên cột, từ khoá `ASC`/`DESC`.
  - Khi user được chọn phần cấu trúc (ví dụ cột sort), ánh xạ lựa chọn vào một tập nhỏ giá trị do ứng dụng sở hữu và từ chối mọi giá trị khác. Đây là căn cứ cho "`ORDER BY ${sort}` không whitelist" (SEC-8) và "sort field không theo whitelist" (SPEC-7).
  - Escape thủ công bị cheat sheet xếp vào loại "STRONGLY DISCOURAGED".
  - Cheat sheet không nói về ký tự đại diện `%`/`_` của `LIKE`; khi giá trị đã tham số hoá, `%`/`_` chưa escape chỉ làm sai kết quả hoặc query chậm, không chèn được lệnh SQL (kit suy ra).
- **Trích:** "Parameter markers represent data values, not table names, column names, or SQL keywords such as `ASC` and `DESC`"

## SRC-OWASPCS-14 · Path Traversal Prevention: không đưa input vào đường dẫn; kiểm đường dẫn đã resolve

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/Path_Traversal_Prevention_Cheat_Sheet.html#avoid-user-input-in-file-paths; https://cheatsheetseries.owasp.org/cheatsheets/Path_Traversal_Prevention_Cheat_Sheet.html#validate-the-resolved-path
- **Rule:** SEC-9, SEC-10
- **Diễn giải:**
  - Cách chắc nhất: tham chiếu file bằng ID hoặc tên ngẫu nhiên do server sinh, ánh xạ sang đường dẫn thật phía server; chọn từ tập cố định thì tra allow-list.
  - Nếu input buộc phải thành một phần đường dẫn: decode hết, ghép với thư mục gốc cố định, resolve thành đường dẫn tuyệt đối, kiểm kết quả vẫn nằm trong thư mục gốc, rồi dùng đúng đường dẫn đã kiểm.
  - Không thay kiểm tra bằng cách lọc `../`: bị vượt bằng `\`, encode `%2e%2e%2f`, đường dẫn tuyệt đối. Nhiều hàm join bỏ thư mục gốc khi đối số sau là đường dẫn tuyệt đối.
- **Trích:** "The most reliable defense is to never put user input into a path"

## SRC-OWASPCS-15 · SSRF Prevention: allow-list khi chỉ gọi tới ứng dụng đã biết

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html#case-1-application-can-send-request-only-to-identified-and-trusted-applications; https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html#deny-list-last-resort
- **Rule:** SEC-9
- **Diễn giải:**
  - Khi ứng dụng chỉ cần gọi tới các ứng dụng đã xác định, tin cậy, dùng allow-list là khả thi; bảo vệ cả ở tầng ứng dụng (validate input) và tầng mạng theo nguyên tắc defense in depth.
  - Deny-list chỉ là biện pháp cuối cùng.
- **Trích:** "The allowlist approach is a viable option"

## SRC-OWASPCS-16 · File Upload: tên file, Content-Type, nơi lưu, giới hạn kích thước

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html#filename-safety; https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html#content-type-validation; https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html#file-storage-location; https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html#upload-and-download-limits
- **Rule:** SEC-10
- **Diễn giải:**
  - Đặt tên file bằng chuỗi ngẫu nhiên (UUID/GUID). Nếu nghiệp vụ cần giữ tên gốc: giới hạn độ dài, giới hạn tập ký tự, chặn dấu chấm đầu/liên tiếp, và vẫn kiểm đường dẫn cuối theo Path Traversal Cheat Sheet. Căn cứ cho "lưu tên gốc".
  - `Content-Type` do client gửi, giả mạo dễ dàng, không được dựa vào cho bảo mật; chỉ dùng để kiểm nhanh. Kiểm thêm extension theo allow-list và chữ ký file.
  - Nơi lưu theo thứ tự ưu tiên: host khác; ngoài web root; trong web root chỉ với quyền ghi. Chú ý file cấu hình server (`.htaccess`, `web.config`) bị upload vào thư mục.
  - Đặt giới hạn kích thước upload (tính sau khi giải nén nếu có giải nén) và giới hạn request cho download.
- **Trích:** "The Content-Type for uploaded files is provided by the user, and as such cannot be trusted, as it is trivial to spoof."

## SRC-OWASPCS-17 · Node.js Security: hàm nguy hiểm (`eval`, `child_process.exec`)

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/Nodejs_Security_Cheat_Sheet.html#do-not-use-dangerous-functions
- **Rule:** SEC-11, SEC-9
- **Diễn giải:**
  - `eval()` nhận chuỗi và chạy như mã JS; kết hợp input người dùng thì thành lỗ hổng thực thi mã từ xa. `child_process.exec` chuyển đối số cho `/bin/sh`, input bị chèn thì chạy được lệnh tuỳ ý.
  - Module `fs` với input không sanitize dẫn tới file inclusion/directory traversal (SEC-9). `node:vm` không phải cơ chế bảo mật, không dùng để chạy mã không tin cậy.
  - Nguồn không cấm tuyệt đối các hàm này, chỉ yêu cầu dùng cẩn thận, nhất là với input người dùng. Finding cần chỉ ra input người dùng tới được hàm.
- **Trích:** "Combined with user input, this behavior inherently leads to remote code execution vulnerability."

## SRC-OWASPCS-18 · Node.js Security và Input Validation: regex "độc" (ReDoS)

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/Nodejs_Security_Cheat_Sheet.html#stay-away-from-evil-regexes; https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html#regular-expressions-regex
- **Rule:** SEC-11
- **Diễn giải:**
  - ReDoS là tấn công **từ chối dịch vụ**: nhiều engine regex chạy rất chậm (tăng theo cấp số mũ với độ dài input) với input được dựng sẵn, làm treo ứng dụng. Với Node.js, regex treo chặn cả event loop (kit suy ra từ mục *Do not block the event loop* cùng cheat sheet).
  - Input Validation Cheat Sheet: giới hạn độ dài input trước khi match, tránh pattern backtrack quá mức, dùng engine không backtrack hoặc timeout; coi timeout là validate thất bại.
  - Nguồn xếp ReDoS là DoS, không phải thực thi mã; mức tác động khác hẳn `eval`.
- **Trích:** "Bound input length before matching, avoid patterns with excessive backtracking, and use a non-backtracking engine or a match timeout where supported."

## SRC-OWASPCS-19 · LLM Prompt Injection Prevention: chèn chỉ thị gián tiếp qua code, comment, MR

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html#remoteindirect-prompt-injection; https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html#hidden-text-in-documents
- **Rule:** SEC-12
- **Diễn giải:**
  - Prompt injection gián tiếp: chỉ thị độc giấu trong nội dung bên ngoài mà LLM xử lý, gồm comment code và tài liệu mà trợ lý lập trình AI phân tích, commit message, mô tả merge request, mô tả issue. Đây đúng là bề mặt mà một AI reviewer đọc diff gặp phải (SEC-12).
  - Văn bản ẩn (cùng màu nền, chữ siêu nhỏ, CSS ẩn, nội dung PDF vô hình) vẫn tới được model dù người đọc không thấy; nguồn khuyên đưa tài liệu nghi ngờ cho người review hoặc chỉ đưa phần chữ hiển thị.
  - Cheat sheet có mục *Human-in-the-Loop (HITL) Controls*. Hành động "báo người dùng" của SEC-12 khớp với hướng đó (kit suy ra).
- **Trích:** "Code comments and documentation that AI coding assistants analyze"

## SRC-OWASPCS-20 · Node.js Security: chỉ trả field cần thiết

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/Nodejs_Security_Cheat_Sheet.html#only-return-what-is-necessary
- **Rule:** SEC-13, SPEC-4
- **Diễn giải:**
  - Bảng user thường có ID, username, họ tên, email, ngày sinh, password, có khi số định danh. Khi truy vấn và dùng đối tượng user, chỉ trả field cần, vì trả cả đối tượng dễ lộ thông tin cá nhân. Điều này áp cho mọi đối tượng khác lưu trong DB, và là căn cứ cho "trả entity trần thay vì DTO/select tường minh".
- **Trích:** "you need to return only needed fields as it may be vulnerable to personal information disclosure."

## SRC-OWASPCS-21 · Error Handling: handler lỗi toàn cục trả phản hồi chung, log chi tiết phía server

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html#objective; https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html#context
- **Rule:** SEC-14
- **Diễn giải:**
  - Xử lý lỗi không đúng làm lộ nhiều thông tin (stack trace lộ phiên bản framework/server) và giúp tìm điểm injection.
  - Mục tiêu: cấu hình error handler toàn cục; lỗi không lường trước trả phản hồi chung, chi tiết chỉ log phía server. Dùng 5xx cho request không đáp ứng được nhưng không đưa nội dung lộ chi tiết cài đặt; gợi ý định dạng Problem Details (RFC 7807, nay là RFC 9457).
- **Trích:** "when an unexpected error occurs then a generic response is returned by the application but the error details are logged server side for investigation"

## SRC-OWASPCS-22 · Logging: dữ liệu không ghi vào log

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html#data-to-exclude
- **Rule:** SEC-15
- **Diễn giải:**
  - Thường không ghi trực tiếp, mà xoá/che/sanitize/băm/mã hoá: session ID (thay bằng giá trị băm nếu cần), access token, mật khẩu, connection string, khoá mã hoá và secret, dữ liệu thẻ/tài khoản ngân hàng, dữ liệu cá nhân nhạy cảm (sức khoẻ, số định danh nhà nước…), dữ liệu user không đồng ý cho thu thập.
  - **Ngoại lệ nguồn nêu:** dữ liệu cá nhân không nhạy cảm (họ tên, số điện thoại, email), đường dẫn file, tên mạng nội bộ có thể có trong log nhưng cần xử lý đặc biệt (cân nhắc pseudonymization). Nghĩa là log email ở sự kiện login thất bại không tự động là lỗi.
- **Trích:** "The following should usually not be recorded directly in the logs, but instead should be removed, masked, sanitized, hashed, or encrypted:"

## SRC-OWASPCS-23 · Secure Code Review: checklist cấu hình và triển khai

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/Secure_Code_Review_Cheat_Sheet.html#configuration-deployment
- **Rule:** SEC-16, SEC-21, SEC-23
- **Diễn giải:**
  - Checklist review gồm: mặc định an toàn; tách biệt môi trường (SEC-21); không hard-code secret, lưu và xoay vòng secret đúng cách (SEC-16); xử lý lỗi không lộ thông tin; không log dữ liệu nhạy cảm; security header; thư viện cập nhật, không có lỗ hổng đã biết (SEC-23).
- **Trích:** "Secrets management: No hardcoded secrets, proper secret storage and rotation"

## SRC-OWASPCS-24 · XSS Prevention: lối thoát của framework, sanitize HTML

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html#framework-security; https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html#html-sanitization
- **Rule:** SEC-17
- **Diễn giải:**
  - Framework hiện đại giảm XSS nhờ auto-escape, nhưng vẫn lỗi khi dùng lối thoát: `dangerouslySetInnerHTML` của React không sanitize; giá trị URL không validate; `bypassSecurityTrustAs*` của Angular; `unsafeHTML` của Lit.
  - Cheat sheet ghi React 19 chặn URL `javascript:` trong `src`/`href`, nhưng điều đó **không thay** việc validate URL theo ứng dụng.
  - Khi user cần nhập HTML (WYSIWYG), dùng HTML sanitizer, OWASP khuyên DOMPurify; sửa nội dung sau khi sanitize có thể làm mất tác dụng.
- **Trích:** "React’s `dangerouslySetInnerHTML` without sanitizing the HTML"
- **Phạm vi/phiên bản:** Nhận định về React 19 là của cheat sheet; cần thì kiểm lại ở docs React (nguồn REACT).

## SRC-OWASPCS-25 · HTML5 Security và Session Management: không lưu token trong web storage

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html#local-storage; https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html#the-localstorage-api
- **Rule:** SEC-18
- **Diễn giải:**
  - HTML5 Security: không lưu session identifier trong local storage vì JavaScript luôn đọc được; cookie giảm rủi ro nhờ cờ `httpOnly`. Một lỗi XSS lấy được toàn bộ dữ liệu trong web storage.
  - Session Management (cảnh báo ở mục localStorage API): không lưu token xác thực, session ID, JWT, refresh token hay credential nào trong `localStorage` **hoặc** `sessionStorage`; ưu tiên cookie `HttpOnly; Secure; SameSite=Strict` hoặc mô hình BFF.
  - Cheat sheet hiện tại chặt hơn ASVS 4.0.3 V3.2.3 (vốn chấp nhận session storage). SEC-18 chỉ báo khi dự án đã quy định cookie httpOnly, tức là hẹp hơn nguồn.
- **Trích:** "Do not store session identifiers in local storage as the data is always accessible by JavaScript."

## SRC-OWASPCS-26 · HTML5 Security: tabnabbing, `rel="noopener noreferrer"`

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html#tabnabbing
- **Rule:** SEC-20
- **Diễn giải:**
  - Trang mở bằng `target` mới có thể tác động lên `location` của trang cha qua `window.opener`. Cắt liên kết bằng `rel="noopener"`; thêm `noreferrer` để bỏ cả thông tin referrer. Với `window.open`, truyền `noopener,noreferrer` trong windowFeatures.
  - Nguồn ghi hành vi khác nhau giữa các trình duyệt và kèm bảng tương thích; không nói trình duyệt nào đã tự áp `noopener`.
- **Trích:** "To also remove the referrer information use this attribute value: `rel="noopener noreferrer"`."

## SRC-OWASPCS-27 · Unvalidated Redirects and Forwards: chống open redirect

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html#preventing-unvalidated-redirects-and-forwards
- **Rule:** SEC-20
- **Diễn giải:**
  - Tránh redirect/forward nếu được; nếu dùng, không lấy URL đích từ input. Tốt nhất là user gửi tên ngắn/ID được ánh xạ phía server sang URL đầy đủ.
  - Bắt buộc nhận input thì: kiểm giá trị hợp lệ và được phép với user; URL nội bộ dùng helper chỉ cho đích cục bộ; đích ngoài thì allow-list theo các thành phần URL đã parse; hoặc qua trang cảnh báo rời site.
- **Trích:** "If used, do not allow the URL as user input for the destination."

## SRC-OWASPCS-28 · Node.js Security: gỡ route không dùng

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/Nodejs_Security_Cheat_Sheet.html#remove-unnecessary-routes
- **Rule:** SEC-21
- **Diễn giải:**
  - Ứng dụng web không nên chứa trang/route người dùng không dùng vì làm tăng bề mặt tấn công; tắt mọi route API không dùng, nhất là route framework tự sinh.
- **Trích:** "all unused API routes should be disabled in Node.js applications."

## SRC-OWASPCS-29 · HTML5 Security: CORS

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html#cross-origin-resource-sharing
- **Rule:** SEC-22
- **Diễn giải:**
  - URL trả `Access-Control-Allow-Origin: *` không được chứa nội dung nhạy cảm; chỉ đặt header này ở URL cần truy cập chéo domain.
  - Chỉ cho phép domain tin cậy đã chọn; **không** dùng `*` và **không** phản chiếu nguyên header `Origin` mà không kiểm. Phản chiếu `Origin` kèm credentials là cấu hình nguy hiểm thực tế nhất (kit suy ra; xem SRC-FETCH-1: trình duyệt từ chối `*` khi request có credentials).
  - CORS không thay CSRF; không dựa vào header `Origin` cho kiểm soát truy cập.
- **Trích:** "do not use `*` wildcard nor blindly return the `Origin` header content without any checks"

## SRC-OWASPCS-30 · CSRF Prevention: nguyên tắc chung

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html#introduction
- **Rule:** SEC-22
- **Diễn giải:**
  - CSRF khai thác việc trình duyệt tự gửi cookie (kể cả session cookie). Token CSRF vẫn thiết yếu với ứng dụng **xác thực bằng cookie**; chọn cách phòng tuỳ client và phương thức xác thực.
  - Ưu tiên cơ chế CSRF có sẵn của framework; ứng dụng stateful dùng synchronizer token, stateless dùng double submit cookie; API không dùng form có thể dùng custom request header; không dùng GET cho thao tác đổi trạng thái.
  - Vì vậy "tắt CSRF" chỉ là lỗi khi ứng dụng xác thực bằng cookie; bearer token trong header `Authorization` không bị trình duyệt tự gửi (kit suy ra từ cơ chế trên).
- **Trích:** "CSRF tokens are still essential for web applications that rely on cookies for authentication."

## SRC-OWASPCS-31 · Vulnerable Dependency Management: phân tích dependency tự động từ đầu dự án

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/Vulnerable_Dependency_Management_Cheat_Sheet.html#context
- **Rule:** SEC-23
- **Diễn giải:**
  - Dependency bên thứ ba kéo theo rủi ro: tư thế bảo mật của ứng dụng dựa vào chúng. Dự án cần bảo đảm dependency không có vấn đề bảo mật; khi có thì đội phát triển phải biết và áp biện pháp giảm thiểu.
  - Khuyên chạy phân tích dependency tự động ngay từ đầu dự án. Mục *Cases* đưa cách xử lý theo từng tình huống (có bản vá, chưa có bản vá…).
- **Trích:** "It's highly recommended to perform automated analysis of the dependencies from the birth of the project."

## SRC-OWASPCS-32 · Secure Code Review: review logic nghiệp vụ, chuyển trạng thái

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/Secure_Code_Review_Cheat_Sheet.html#business-logic-review
- **Rule:** SPEC-8
- **Diễn giải:**
  - Khi review logic nghiệp vụ, phân tích workflow về: quản lý trạng thái và kiểm tra chuyển trạng thái; race condition; toàn vẹn transaction/rollback; giới hạn tài nguyên/quota; phân quyền ở từng bước; khả năng nhảy bước.
- **Trích:** "State management and transition validation"

## SRC-OWASPCS-33 · Node.js Security: rate limit mọi endpoint xác thực

- **Mục:** https://cheatsheetseries.owasp.org/cheatsheets/Nodejs_Security_Cheat_Sheet.html#take-precautions-against-brute-forcing
- **Rule:** SEC-7
- **Diễn giải:**
  - Áp rate limit cho login, reset mật khẩu, khôi phục tài khoản, luồng xác minh; xét toàn bộ luồng xác thực chứ không chỉ trang login.
  - Sau reverse proxy phải cấu hình `trust proxy` đúng; nhiều instance thì store in-memory không phối hợp được giới hạn, cần store dùng chung.
- **Trích:** "Apply rate limiting to sensitive authentication-related endpoints, including login, password reset, account recovery, and verification flows."
