# Node.js Best Practices (goldbergyoni/nodebestpractices)

- **Loại:** tài liệu cộng đồng có biên tập (best practices, không phải docs của Node.js)
- **Tác giả/đơn vị:** Yoni Goldberg và cộng sự
- **License:** CC BY-SA 4.0
- **Phiên bản đối chiếu:** README nhánh `master`, commit README mới nhất 2026-06-15. Mục được đánh số cố định (1.1, 2.4…). Anchor GitHub có dạng `#-24-handle-errors-centrally-not-within-a-middleware`.
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://github.com/goldbergyoni/nodebestpractices

## SRC-NODEBP-1 · 1.1 Cấu trúc theo business component

- **Mục:** https://github.com/goldbergyoni/nodebestpractices#-11-structure-your-solution-by-business-components
- **Rule:** EXP-2
- **Diễn giải:**
  - Gốc hệ thống gồm các thư mục/module theo **miền nghiệp vụ** (`user-component`, `order-component`…). Mỗi component có API, logic và dữ liệu logic riêng.
  - EXP-2 (router theo feature, middleware dùng chung đặt một chỗ) áp nguyên tắc này cho tầng route. Phần "middleware dùng chung đặt một chỗ" là kit bổ sung.
- **Trích:** "The root of a system should contain folders or repositories that represent reasonably sized business modules."

## SRC-NODEBP-2 · 1.2 Ba tầng: entry-point, domain, data-access; tầng web không vượt ranh giới

- **Mục:** https://github.com/goldbergyoni/nodebestpractices#-12-layer-your-components-with-3-tiers-keep-the-web-layer-within-its-boundaries
- **Rule:** EXP-1, NEST-1
- **Diễn giải:**
  - Mỗi component chia tầng: `entry-point` (controller/route), `domain` (logic), `data-access`. Mục tiêu là tách mối quan tâm kỹ thuật (HTTP, DB) khỏi logic thuần.
  - Viết SQL/ORM trong route handler (EXP-1) hoặc inject repository vào controller (NEST-1) là vi phạm ranh giới này (kit áp vào hai stack).
- **Trích:** "separate the technical concerns (e.g., HTTP, DB, etc) from the pure logic of the app"

## SRC-NODEBP-3 · 1.4 Config: validate để fail fast, secret ngoài code, có typing

- **Mục:** https://github.com/goldbergyoni/nodebestpractices#-14-use-environment-aware-secure-and-hierarchical-config
- **Rule:** NEST-48
- **Diễn giải:**
  - Cấu hình tốt cần: đọc được từ file và env, secret nằm ngoài code commit, phân cấp, có typing, **validate để fail fast**, có default cho từng key.
  - "Otherwise" của mục: thiếu env bắt buộc mà app vẫn khởi động, phục vụ request và ghi một phần dữ liệu, rồi mới hỏng, để lại trạng thái bẩn. Đây là lý do NEST-48 đòi validate lúc boot.
- **Trích:** "The app starts successfully and serve requests, some information is already persisted to DB."

## SRC-NODEBP-4 · 2.1 Dùng async/await hoặc promise cho lỗi bất đồng bộ

- **Mục:** https://github.com/goldbergyoni/nodebestpractices#-21-use-async-await-or-promises-for-async-error-handling
- **Rule:** EXP-4
- **Diễn giải:**
  - Callback style dễ dẫn tới code lỗi khó bảo trì. async/await cho phép `try/catch` quen thuộc.
  - Mục không nói riêng về Express 4. Việc bắt reject trong handler để chuyển `next(err)` là áp dụng của kit (SRC-EXPRESS-2).

## SRC-NODEBP-5 · 2.4 Xử lý lỗi tập trung một chỗ

- **Mục:** https://github.com/goldbergyoni/nodebestpractices#-24-handle-errors-centrally-not-within-a-middleware
- **Rule:** EXP-5, NEST-14
- **Diễn giải:**
  - Logic xử lý lỗi (log, quyết định crash, metric) đặt trong một object tập trung mà mọi entry-point (API, cron, job) gọi tới.
  - Lưu ý tên mục: "not within a middleware". Error middleware của Express chỉ nên **chuyển** lỗi vào handler tập trung, vì cron/job không đi qua middleware. EXP-5 ("một error middleware cuối chuỗi") khớp phần HTTP, còn phần non-HTTP cần cùng handler (kit suy ra).
- **Trích:** "Not handling errors within a single place will lead to code duplication and probably to improperly handled errors"

## SRC-NODEBP-6 · 2.6 Lỗi lạ (catastrophic): làm nó quan sát được rồi thoát process

- **Mục:** https://github.com/goldbergyoni/nodebestpractices#-26-exit-the-process-gracefully-when-a-stranger-comes-to-town
- **Rule:** EXP-8
- **Diễn giải:**
  - Lỗi không biết (catastrophic, phân biệt với operational ở mục 2.3) làm sức khoẻ app không còn chắc chắn. Không có cách nào khác ngoài log/quan sát, đóng connection và **thoát process**. Runtime (Docker, serverless) sẽ restart.
  - Khớp EXP-8: handler `uncaughtException`/`unhandledRejection` chỉ log + thoát có kiểm soát.
- **Trích:** "there is no escape from making the error observable, shutting off connections and exiting the process."

## SRC-NODEBP-7 · 2.10 Bắt unhandled promise rejection

- **Mục:** https://github.com/goldbergyoni/nodebestpractices#-210-catch-unhandled-promise-rejections
- **Rule:** EXP-8
- **Diễn giải:**
  - Lỗi trong promise không ai xử lý sẽ bị nuốt, kể cả khi đã nghe `process.uncaughtException`. Đăng ký `process.on('unhandledRejection')`.
  - Ghi chú phiên bản (kit): từ Node 15, unhandled rejection mặc định làm process crash, nên rủi ro "nuốt lỗi" chủ yếu còn ở Node cũ hoặc khi chạy với `--unhandled-rejections=warn`. Handler vẫn cần để log có kiểm soát trước khi thoát. Chi tiết hành vi Node xem `nodejs.md`.
- **Trích:** "Overcome this by registering to the event process.unhandledRejection"

## SRC-NODEBP-8 · 2.11 / 6.10 Validate input bằng thư viện schema, fail fast

- **Mục:** https://github.com/goldbergyoni/nodebestpractices#-610-validate-incoming-json-schemas
- **Rule:** EXP-9
- **Diễn giải:**
  - 6.10: validate payload body của request, fail fast nếu không khớp. Dùng schema (jsonschema, joi) thay vì code tay ở mỗi route.
  - 2.11 (`#-211-fail-fast-validate-arguments-using-a-dedicated-library`): dùng thư viện như ajv, zod, typebox.
  - "Otherwise" của 6.10: cách tiếp cận dễ dãi làm tăng bề mặt tấn công.
  - Vế "strip field lạ" của EXP-9 là kit bổ sung (cùng ý `whitelist` ở Nest, SRC-NEST-6).
- **Trích:** "Validate the incoming requests' body payload and ensure it meets expectations, fail fast if it doesn't."

## SRC-NODEBP-9 · 6.20 Ẩn chi tiết lỗi khỏi client

- **Mục:** https://github.com/goldbergyoni/nodebestpractices#-620-hide-error-details-from-clients
- **Rule:** EXP-5
- **Diễn giải:**
  - Error handler có sẵn của Express ẩn chi tiết mặc định (ở production, SRC-EXPRESS-3). Error handler tự viết với custom Error thì không được trả **cả object Error** cho client.
  - Stack trace lộ đường dẫn file, module bên thứ ba và luồng nội bộ.
- **Trích:** "ensure not to return the entire Error object to the client, which might contain some sensitive application details"

## SRC-NODEBP-10 · 2.7 Dùng logger trưởng thành thay `console.log`

- **Mục:** https://github.com/goldbergyoni/nodebestpractices#-27-use-a-mature-logger-to-increase-errors-visibility
- **Rule:** NEST-46
- **Diễn giải:**
  - Pino hoặc Winston có log level, gắn property tuỳ biến vào entry và hiệu năng serialize tốt. `console.log` thiếu các tính năng này và nên tránh.
  - Log ra `stdout`, để hạ tầng gom về log aggregator.
- **Trích:** "Console.log lacks these imperative features and should be avoided."

## SRC-NODEBP-11 · 6.2 Rate limit; 6.12 chống brute force đăng nhập

- **Mục:** https://github.com/goldbergyoni/nodebestpractices#-612-prevent-brute-force-attacks-against-authorization
- **Rule:** EXP-12, NEST-21
- **Diễn giải:**
  - 6.12: giới hạn lần thử đăng nhập theo hai thước đo, là số lần sai liên tiếp của cùng username + IP và số lần sai của một IP trong khoảng dài. Cùng ý Express docs (SRC-EXPRESS-15).
  - 6.2 (`#-62-limit-concurrent-requests-using-a-middleware`): rate limit bằng dịch vụ ngoài (load balancer, firewall, nginx), `rate-limiter-flexible`, hoặc middleware `express-rate-limit` cho app nhỏ.
  - NEST-21 áp nguyên tắc này cho endpoint OTP/reset (`@Throttle` riêng).
- **Trích:** "An attacker can issue unlimited automated password attempts to gain access to privileged accounts on an application"

## SRC-NODEBP-12 · 6.4 Chống query injection bằng ORM/driver có tham số

- **Mục:** https://github.com/goldbergyoni/nodebestpractices#-64-prevent-query-injection-vulnerabilities-with-ormodm-libraries
- **Rule:** EXP-15, EXP-18, NEST-36
- **Diễn giải:**
  - Luôn dùng ORM/ODM hoặc thư viện DB có escape hoặc query tham số hoá (named/indexed), và validate kiểu input. **Không** dùng template string/nối chuỗi để đưa giá trị vào query.
  - "Otherwise": input không validate dẫn tới **operator injection** với MongoDB (EXP-18) và SQL injection.
  - Lưu ý: ORM cũng có API raw (`query()`, `$queryRawUnsafe`, `where` chuỗi). Dùng ORM không tự miễn nhiễm khi nối chuỗi vào API đó (kit suy ra).
- **Trích:** "Never just use JavaScript template strings or string concatenation to inject values into queries"

## SRC-NODEBP-13 · 6.6 Header bảo mật (helmet)

- **Mục:** https://github.com/goldbergyoni/nodebestpractices#-66-adjust-the-http-response-headers-for-enhanced-security
- **Rule:** EXP-12
- **Diễn giải:**
  - Dùng header bảo mật để chống XSS, clickjacking…; cấu hình dễ bằng `helmet`.
- **Trích:** "These can be configured easily using modules like helmet."

## SRC-NODEBP-14 · 6.11 JWT không tự thu hồi được: cần blocklist kiểm mỗi request

- **Mục:** https://github.com/goldbergyoni/nodebestpractices#-611-support-blocklisting-jwts
- **Rule:** NEST-19
- **Diễn giải:**
  - JWT mặc định không có cơ chế thu hồi. Người giữ token hợp lệ vẫn truy cập được tới khi hết hạn.
  - Giảm thiểu bằng blocklist token không tin cậy, kiểm **ở mỗi request**. Đây là cơ sở cho vế "thu hồi token/phiên khi khoá/đổi mật khẩu" và "guard kiểm mỗi request" của NEST-19. Access token ngắn hạn + thu hồi refresh token là biến thể phổ biến (kit).
- **Trích:** "Mitigate this by implementing a blocklist of untrusted tokens that are validated on each request."

## SRC-NODEBP-15 · 6.14 Giới hạn kích thước payload

- **Mục:** https://github.com/goldbergyoni/nodebestpractices#-614-limit-payload-size-using-a-reverse-proxy-or-a-middleware
- **Rule:** EXP-11
- **Diễn giải:**
  - Payload càng lớn thì thread đơn càng vất vả, nên attacker có thể DoS bằng ít request. Giới hạn ở edge (firewall, ELB) hoặc cấu hình body parser chỉ nhận payload nhỏ.
  - Có giới hạn ở reverse proxy thì app không cần đặt lại (kit suy ra). Kiểm cấu hình hạ tầng trước khi báo.
- **Trích:** "Mitigate this limiting the body size of incoming requests on the edge (e.g. firewall, ELB) or by configuring express body parser"

## SRC-NODEBP-16 · 6.22 Cấu hình session middleware, không dùng mặc định

- **Mục:** https://github.com/goldbergyoni/nodebestpractices#-622-modify-session-middleware-settings
- **Rule:** EXP-14
- **Diễn giải:**
  - Cấu hình mặc định của session middleware dễ lộ framework và mở đường cho tấn công đặc thù module. "Otherwise": cookie có thể bị gửi qua kết nối không an toàn.
  - Thuộc tính cụ thể (`httpOnly`, `secure`, `sameSite`) xem SRC-EXPRESS-16; mục này không liệt kê `sameSite`.
- **Trích:** "Cookies could be sent over insecure connections"

## SRC-NODEBP-17 · 7.1 Không chặn event loop

- **Mục:** https://github.com/goldbergyoni/nodebestpractices#-71-dont-block-the-event-loop
- **Rule:** EXP-7
- **Diễn giải:**
  - Tác vụ nặng CPU chặn event loop gần như đơn luồng. Chuyển nó sang thread/process riêng.
  - "Otherwise": một request chặn server không trả được kết quả cho hàng nghìn người dùng khác.
  - Hash mật khẩu: 6.8 (`#-68-protect-users-passwordssecrets-using-bcrypt-or-scrypt`) khuyên bcrypt/scrypt. Bản async của chúng chạy trên libuv threadpool, còn `hashSync` chặn event loop (kit suy ra).
- **Trích:** "Avoid CPU intensive tasks as they will block the mostly single-threaded Event Loop"
