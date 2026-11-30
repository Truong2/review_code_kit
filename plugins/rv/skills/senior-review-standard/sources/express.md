# Express documentation (expressjs.com)

- **Loại:** docs chính thức
- **Tác giả/đơn vị:** The Express Contributors (OpenJS Foundation)
- **License:** CC BY 4.0 (repo `expressjs/expressjs.com`, `LICENSE.md`)
- **Phiên bản đối chiếu:** Express **5.x** (npm `express` 5.3.0 lúc đọc). Guide có bản theo phiên bản: `/en/5x/guide/...` và `/en/4x/guide/...`; API: `/en/5x/api/...`, `/en/4x/api/...`. Trang "advanced" (security, performance) không tách phiên bản. URL cũ dạng `*.html` redirect sang dạng có dấu `/` cuối.
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://expressjs.com/en/

## SRC-EXPRESS-1 · Express 5: handler async ném lỗi hoặc reject tự tới error middleware

- **Mục:** https://expressjs.com/en/5x/guide/error-handling/#errors-in-asynchronous-code
- **Rule:** EXP-4
- **Diễn giải:**
  - Từ Express 5, route handler và middleware **trả về Promise** mà reject/throw sẽ tự gọi `next(value)`. `async` function luôn trả Promise, nên lỗi tới Express không cần thêm gì.
  - Reject không kèm giá trị thì `next` nhận một `Error` mặc định của router.
  - Ngoại lệ còn lại ở Express 5: lỗi trong callback API (`fs.readFile(cb)`), trong `setTimeout`, hoặc Promise **không được return/await** thì vẫn phải tự `next(err)` (cùng trang, `#working-with-callback-apis`, `#working-with-promise-chains`).
- **Trích:** "async functions always return a Promise, so their errors reach Express with no extra work."
- **Phạm vi/phiên bản:** Chỉ Express ≥ 5.0. Xem SRC-EXPRESS-2 cho Express 4.

## SRC-EXPRESS-2 · Express 4: reject trong handler async không tới `next`, process có thể crash

- **Mục:** https://expressjs.com/en/4x/guide/error-handling/#catching-errors
- **Rule:** EXP-4
- **Diễn giải:**
  - Express 4: lỗi đồng bộ được bắt tự động. Lỗi từ hàm bất đồng bộ phải tự truyền vào `next()`.
  - Promise bị reject, **kể cả async function**, không tự tới `next`. Rejection thành unhandled, và trên Node.js hiện hành điều đó **làm crash process** (Node ≥ 15 mặc định `--unhandled-rejections=throw`). Phải `try/catch → next(err)` hoặc dùng wrapper.
  - Kịch bản trong EXP-4 ("request treo, unhandled rejection") chưa đủ. Với Node ≥ 15 hậu quả chính là **process chết**, mọi request đang xử lý bị cắt (theo câu trích dưới đây).
- **Trích:** "if an async route handler throws or awaits a rejected promise, the rejection is unhandled, which crashes the process on current Node.js versions."
- **Phạm vi/phiên bản:** Express 4.x. Ghi chú nâng cấp: https://expressjs.com/en/guide/migrating-5/#rejected-promises-handled-from-middleware-and-handlers.

## SRC-EXPRESS-3 · Default error handler: stack trace không gửi ở production; delegate khi header đã gửi

- **Mục:** https://expressjs.com/en/5x/guide/error-handling/#the-default-error-handler
- **Rule:** EXP-5, EXP-6
- **Diễn giải:**
  - Error handler mặc định đứng cuối stack. Lỗi không được handler tuỳ biến xử lý thì được trả cho client **kèm stack trace**, trừ khi `NODE_ENV=production`.
  - Handler tuỳ biến tự gửi `err.stack` hoặc toàn bộ object lỗi thì không được bảo vệ bởi cơ chế này (kit suy ra; SRC-NODEBP-9).
  - Lỗi xảy ra **sau khi** đã bắt đầu ghi response: handler tuỳ biến phải kiểm `res.headersSent` và `next(err)` cho handler mặc định (nó đóng connection). Đây là cơ sở docs gần nhất cho EXP-6. Bản thân lỗi `ERR_HTTP_HEADERS_SENT` khi gửi response hai lần là hành vi của Node `http`, kit suy ra.
- **Trích:** "The stack trace is not included in the production environment."

## SRC-EXPRESS-4 · Error middleware có 4 tham số, khai báo cuối cùng

- **Mục:** https://expressjs.com/en/5x/guide/error-handling/#writing-error-handlers
- **Rule:** EXP-5
- **Diễn giải:**
  - Error-handling middleware khai giống middleware thường nhưng có **4 tham số** `(err, req, res, next)`.
  - Phải đặt **sau** mọi `app.use()` và route khác. Đặt trước route thì lỗi của route không tới được nó.
  - Một handler chung chuẩn hoá envelope + mã lỗi là quy ước của kit (cùng ý SRC-NODEBP-5).
- **Trích:** "You define error-handling middleware last, after other app.use() and routes calls"

## SRC-EXPRESS-5 · Không dùng hàm đồng bộ trong production

- **Mục:** https://expressjs.com/en/advanced/best-practice-performance/#dont-use-synchronous-functions
- **Rule:** EXP-7
- **Diễn giải:**
  - Hàm đồng bộ giữ process tới khi xong. Từng lần chỉ vài µs–ms, nhưng ở site traffic cao chúng cộng dồn và làm giảm hiệu năng.
  - Luôn dùng bản async ở production; ngoại lệ duy nhất được chấp nhận là lúc **khởi động**. Cờ `--trace-sync-io` giúp phát hiện.
  - `bcrypt.hashSync`, `crypto.pbkdf2Sync` cụ thể là ví dụ của kit. Docs nói chung về API đồng bộ.
- **Trích:** "The only time when a synchronous function can be justified is upon initial startup."

## SRC-EXPRESS-6 · Không nghe `uncaughtException` để chạy tiếp; để process crash và restart

- **Mục:** https://expressjs.com/en/advanced/best-practice-performance/#what-not-to-do
- **Rule:** EXP-8
- **Diễn giải:**
  - Nghe `uncaughtException` đổi hành vi mặc định: process **chạy tiếp** dù đã có exception. Docs gọi đây là thực hành nguy hiểm vì state của process không còn đáng tin.
  - Docs khuyên dùng nhiều process + supervisor: crash rồi restart thường là cách phục hồi đáng tin nhất (`#ensure-your-app-automatically-restarts`, `#use-a-process-manager`).
  - EXP-8 cho phép handler "chỉ log + thoát có kiểm soát". Cách này tương thích với docs miễn là handler **thoát** process. Handler log rồi chạy tiếp là đúng trường hợp docs cấm.
- **Trích:** "continuing to run the app after an uncaught exception is a dangerous practice and is not recommended"

## SRC-EXPRESS-7 · `express.Router`: route module hoá, middleware theo router

- **Mục:** https://expressjs.com/en/5x/guide/routing/#expressrouter
- **Rule:** EXP-2, EXP-13
- **Diễn giải:**
  - `express.Router` tạo route handler dạng module, mount được. Mỗi router là một hệ middleware + routing đầy đủ ("mini-app").
  - Router-level middleware (https://expressjs.com/en/5x/guide/using-middleware/#router-level-middleware) gắn vào một instance router. Vì vậy auth middleware gắn ở router cấp cao (EXP-13) sẽ áp cho mọi route mount bên dưới.
  - Thứ tự đăng ký quyết định middleware nào chạy. Route khai **trước** `router.use(auth)` thì không qua auth (kit suy ra từ cơ chế stack).
- **Trích:** "A Router instance is a complete middleware and routing system"

## SRC-EXPRESS-8 · Tạo pool/client một lần, trả connection trong `finally`

- **Mục:** https://expressjs.com/en/guide/database-integration/#create-connections-once-and-reuse-them
- **Rule:** EXP-3, EXP-16
- **Diễn giải:**
  - Mở connection DB tốn kém. Tạo pool (hoặc client) **một lần khi app khởi động**, lấy connection từ pool chung trong handler khi cần (vd. cho transaction), và luôn release trong `finally`.
  - Query đơn lẻ thì `pool.query()` của `pg` tự lấy và trả connection.
- **Trích:** "Create the pool (or client) once when the app starts."

## SRC-EXPRESS-9 · Query tham số hoá; NoSQL không nhận object query từ user

- **Mục:** https://expressjs.com/en/guide/database-integration/#use-parameterized-queries
- **Rule:** EXP-15, EXP-18
- **Diễn giải:**
  - Không bao giờ nối hoặc nội suy input vào chuỗi SQL. Dùng query tham số hoá hoặc prepared statement của driver (vd. `$1` của `pg`).
  - Với NoSQL: dựng query bằng API của driver, validate kiểu, field và **operator** được chấp nhận; không truyền object query do user gửi thẳng vào DB. Đây là cơ sở docs cho vế operator injection của EXP-18.
- **Trích:** "Do not pass user-supplied query objects directly to the database."

## SRC-EXPRESS-10 · Lỗi DB: xử lý ở error middleware, không lộ chi tiết nội bộ

- **Mục:** https://expressjs.com/en/guide/database-integration/#handle-database-errors
- **Rule:** EXP-5
- **Diễn giải:**
  - Lời gọi DB sẽ lỗi (mất kết nối, timeout, vi phạm constraint). Express 5 chuyển lỗi của handler async tới error middleware; ở đó quyết định lộ gì cho client.
  - Tránh lộ query text hoặc stack trace trong response API.
- **Trích:** "Avoid leaking internal error details, such as query text or stack traces, in API responses."

## SRC-EXPRESS-11 · `req.query` là input không tin cậy; parser mặc định đổi ở Express 5

- **Mục:** https://expressjs.com/en/5x/api/request/#reqquery
- **Rule:** EXP-10, EXP-18
- **Diễn giải:**
  - Shape của `req.query` do user điều khiển. Mọi property và giá trị phải validate trước khi tin. Ví dụ docs: `req.query.foo.toString()` có thể hỏng vì `foo` không có, không phải chuỗi, hoặc `toString` bị ghi đè bằng input.
  - **Express 5** đổi query parser mặc định từ `"extended"` (qs) sang `"simple"` (`node:querystring`), và `req.query` thành getter không ghi được (https://expressjs.com/en/guide/migrating-5/#reqquery).
  - Hệ quả (kit suy ra từ hai parser): với `"simple"` giá trị là chuỗi hoặc mảng chuỗi (`?id=1&id=2`). Với `"extended"`, mặc định của **Express 4**, `?id[$gt]=` cho ra **object lồng** `{ id: { $gt: '' } }`. Đây đúng là đường vào của NoSQL operator injection (EXP-18). EXP-10 viết "chuỗi hoặc mảng" là chưa đủ cho Express 4.
- **Trích:** "all properties and values in this object are untrusted and should be validated before trusting."
- **Phạm vi/phiên bản:** Câu cảnh báo có ở cả API 4.x (https://expressjs.com/en/4x/api/request/#reqquery) lẫn 5.x. Express 5 còn trả `req.body` là `undefined` khi body chưa được parse; Express 4 trả `{}` (`migrating-5/#reqbody`).

## SRC-EXPRESS-12 · `express.json({ limit })`: mặc định 100kb

- **Mục:** https://expressjs.com/en/5x/api/express/#expressjson
- **Rule:** EXP-11
- **Diễn giải:**
  - Option `limit` quy định kích thước body tối đa: số (byte) hoặc chuỗi qua thư viện `bytes`. Mặc định `"100kb"`.
  - Body parser đã có giới hạn mặc định, nên finding EXP-11 chỉ đúng khi dự án **nâng** limit quá lớn, dùng parser khác không có giới hạn, hoặc upload (multer) không khai `limits` (kit suy ra). Thiếu `limit` tường minh với `express.json()` chưa phải lỗi.
- **Trích:** "Controls the maximum request body size."
- **Phạm vi/phiên bản:** Mặc định `100kb` như nhau ở 4.x (https://expressjs.com/en/4x/api/express/#expressjson).

## SRC-EXPRESS-13 · Helmet đặt header bảo mật

- **Mục:** https://expressjs.com/en/advanced/best-practice-security/#use-helmet
- **Rule:** EXP-12
- **Diễn giải:**
  - Helmet là middleware đặt các HTTP response header liên quan bảo mật. Mặc định có `Content-Security-Policy`, `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`, `Referrer-Policy`…
  - Cùng trang `#reduce-fingerprinting`: tắt `X-Powered-By`.
  - CORS đúng origin là phần của EXP-12 mà trang này không nói (xem OWASP do agent bảo mật phụ trách).
- **Trích:** "Helmet is a middleware function that sets security-related HTTP response headers."

## SRC-EXPRESS-14 · `trust proxy`: đặt đúng theo proxy thật, nếu không IP client sai

- **Mục:** https://expressjs.com/en/5x/guide/behind-proxies/#overview
- **Rule:** EXP-12
- **Diễn giải:**
  - Sau reverse proxy, API trả IP client có thể trả IP nội bộ của proxy. Setting `trust proxy` cho Express đọc thông tin từ proxy.
  - Mặc định `false`: IP lấy từ socket. Rate limit theo IP khi đó đếm mọi người dùng chung một IP của proxy (kit suy ra).
  - Cảnh báo: đặt `true` thì proxy cuối cùng được tin phải **ghi đè** `X-Forwarded-For/Host/Proto`, nếu không client tự đặt giá trị tuỳ ý (giả IP để vượt rate limit). Nên chỉ định subnet/số hop cụ thể (https://expressjs.com/en/5x/api/application/#options-for-trust-proxy-setting).
- **Trích:** "When setting to true, it is important to ensure that the last reverse proxy trusted is removing/overwriting all of the following HTTP headers"

## SRC-EXPRESS-15 · Chống brute force ở endpoint đăng nhập

- **Mục:** https://expressjs.com/en/advanced/best-practice-security/#prevent-brute-force-attacks-against-authorization
- **Rule:** EXP-12
- **Diễn giải:**
  - Chặn theo hai thước đo: số lần sai **liên tiếp** của cùng username + IP, và tổng số lần sai của một IP trong khoảng dài (vd. 100 lần/ngày).
  - Docs gợi ý `rate-limiter-flexible`.
- **Trích:** "Make sure login endpoints are protected to make private data more secure."

## SRC-EXPRESS-16 · Cookie: `secure`, `httpOnly`; không dùng tên cookie session mặc định

- **Mục:** https://expressjs.com/en/advanced/best-practice-security/#set-cookie-security-options
- **Rule:** EXP-14
- **Diễn giải:**
  - Option nên đặt: `secure` (chỉ gửi qua HTTPS), `httpOnly` (JavaScript phía client không đọc được, giảm hại XSS), `domain`, `path`, `expires`.
  - `#dont-use-the-default-session-cookie-name`: đổi tên cookie session mặc định để giảm fingerprinting.
  - Trang **không nhắc `sameSite`**. Vế `sameSite` của EXP-14 dựa vào nguồn khác (MDN/OWASP, agent khác phụ trách).
- **Trích:** "httpOnly - Ensures the cookie is sent only over HTTP(S), not client JavaScript, helping to protect against cross-site scripting attacks."

## SRC-EXPRESS-17 · Không tin input người dùng; validate là trách nhiệm của app

- **Mục:** https://expressjs.com/en/advanced/best-practice-security/#do-not-trust-user-input
- **Rule:** EXP-9
- **Diễn giải:**
  - Validate và xử lý đúng input là một trong những yêu cầu bảo mật quan trọng nhất. Express không validate hộ.
  - `req.body` cũng có cảnh báo "untrusted" như `req.query` (https://expressjs.com/en/5x/api/request/#reqbody).
  - Việc dùng thư viện schema (zod/joi/ajv) và strip field lạ là chọn lựa của kit (SRC-NODEBP-8).
- **Trích:** "the responsibility for validating and correctly handling the types of user input your application accepts is yours."

## SRC-EXPRESS-18 · Không hard-code credential; đọc từ env hoặc secret manager

- **Mục:** https://expressjs.com/en/guide/database-integration/#keep-credentials-out-of-your-code
- **Rule:** NEST-48
- **Diễn giải:**
  - Không hard-code connection string, username, password trong code, không commit lên VCS. Đọc từ biến môi trường hoặc secret manager. `.env` phải nằm trong `.gitignore`.
  - Áp cho NEST-48 (không hard-code URL/secret) vì Nest chạy trên Express adapter; với Nest đọc qua `ConfigService` (SRC-NEST-24).
- **Trích:** "Never hardcode connection strings, usernames, or passwords in your source code, and never commit them to version control."
