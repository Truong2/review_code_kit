# 21. Backend Node.js / Express / Fastify (EXP-x)

Áp cho backend Node không dùng NestJS. Phần transaction, migration, Redis, log dùng chung tinh thần với `20-be-nestjs-typeorm.md`: đổi decorator Nest sang middleware/plugin tương ứng.

## Cấu trúc

| ID | Quy tắc | Mức |
|---|---|---|
| EXP-1 | Route handler mỏng → service/use-case → repository/data access. Không viết SQL/ORM trong route | 🟠 |
| EXP-2 | Router theo feature; middleware dùng chung (auth, validate, error) đặt một chỗ và tái dùng | 🟡 |
| EXP-3 | Dependency (db, cache, client ngoài) truyền vào/khởi tạo một lần, không `new Client()` trong mỗi request | 🟠 |

## Async và lỗi

| ID | Quy tắc | Kịch bản lỗi | Mức |
|---|---|---|---|
| EXP-4 | Handler async: lỗi phải tới error middleware. Express 4: bọc `asyncHandler` hoặc `try/catch → next(err)`; Express 5/Fastify tự bắt promise reject | Express 4 + `async (req,res)` ném lỗi → request treo, unhandled rejection | 🔴 |
| EXP-5 | Một error middleware cuối chuỗi, chuẩn hoá envelope + mã lỗi; không gửi stack ra client ở production | Lộ stack | 🟠 |
| EXP-6 | Không gửi response 2 lần (`res.json` rồi tiếp tục chạy và `next()`/`res.send`); `return res.json(...)` | `ERR_HTTP_HEADERS_SENT` | 🟠 |
| EXP-7 | Không chặn event loop: `fs.*Sync`, `bcrypt.hashSync`, `crypto.pbkdf2Sync` trong handler | Throughput sụp dưới tải | 🟠 |
| EXP-8 | `process.on('unhandledRejection'/'uncaughtException')` chỉ log + thoát có kiểm soát, không nuốt lỗi để chạy tiếp | | 🟡 |

## Input

| ID | Quy tắc | Mức |
|---|---|---|
| EXP-9 | Validate body/query/params bằng schema (zod/joi/ajv/Fastify schema) trước khi vào service; strip field lạ | 🟠 |
| EXP-10 | `req.query` mọi giá trị là chuỗi hoặc mảng (`?id=1&id=2`): ép kiểu và kiểm kiểu sau khi parse | 🟠 |
| EXP-11 | Giới hạn kích thước body (`express.json({ limit })`), upload (multer limits) | 🟡 |

## Bảo mật

| ID | Quy tắc | Mức |
|---|---|---|
| EXP-12 | `helmet`, CORS đúng origin, rate-limit cho auth; `trust proxy` đặt đúng khi sau proxy (nếu sai thì rate-limit theo IP vô dụng) | 🟠 |
| EXP-13 | Auth middleware gắn ở router cấp cao; route public liệt kê tường minh | 🔴 nếu route lọt |
| EXP-14 | Cookie phiên: `httpOnly`, `secure`, `sameSite` | 🟠 |

## Dữ liệu

| ID | Quy tắc | Mức |
|---|---|---|
| EXP-15 | ORM/driver dùng tham số (`$1`, `?`, tagged template của driver), không nối chuỗi | 🔴 |
| EXP-16 | Transaction với client lấy từ pool: luôn `release()` trong `finally` | 🔴 |
| EXP-17 | Prisma: không trả object có `password` (dùng `select`/`omit`); `$transaction` cho ghi nhiều bảng | 🟠 |
| EXP-18 | Mongoose: `lean()` cho read-only, index cho field lọc, không nhận operator từ input (`{ $gt: '' }` injection) | 🔴 với injection |

## Nguồn và phiên bản

- Express: Error handling — https://expressjs.com/en/guide/error-handling.html
- Express: Security best practices — https://expressjs.com/en/advanced/best-practice-security.html
- Fastify: Validation and Serialization — https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/
- OWASP NoSQL injection (EXP-18) — https://cheatsheetseries.owasp.org/cheatsheets/Injection_Prevention_Cheat_Sheet.html
- **Phiên bản:** EXP-4 chỉ là lỗi với **Express 4**. Express 5 tự chuyển promise bị reject sang error middleware. Kiểm `express` trong `package.json` trước khi báo.
