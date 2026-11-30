# 11. Logic đúng (LG-x), áp cho mọi stack

<!-- rv:default-severity major -->

Phần này là nơi senior khác junior rõ nhất: tìm **kịch bản cụ thể** khiến code chạy sai. Mỗi finding LG phải nêu được input/trạng thái → hậu quả.

## Giá trị biên và null

| ID | Kiểm | Kịch bản lỗi điển hình | Mức |
|---|---|---|---|
| LG-1 | `null` vs `undefined` vs vắng mặt | PATCH gửi `{ name: null }`: `@IsOptional()` bỏ qua validate với `null` → ghi `null` vào cột NOT NULL → 500. Chỉ bắt buộc phân biệt khi hợp đồng API gán nghĩa khác nhau hoặc cột NOT NULL bị vi phạm; finding phải chỉ ra điều đó | 🟠 |
| LG-2 | Truthy/falsy sai ý | `if (!count)` coi `0` là thiếu; `if (!list)` với mảng rỗng luôn truthy nên không bao giờ chặn; `value || default` đè `0`/`''` hợp lệ (dùng `??`) | 🟠 |
| LG-3 | Biên của khoảng | Off-by-one ở phân trang (`page` bắt đầu 0 hay 1), `<` vs `<=` với thời hạn, `limit=0`, `limit` âm, `offset` vượt tổng | 🟡–🟠 |
| LG-4 | Chuỗi | So sánh email/mã không chuẩn hoá (hoa thường, khoảng trắng); `includes` thay vì so khớp đúng; chuỗi rỗng sau `trim` | 🟠 nếu tạo bản ghi trùng |
| LG-5 | Số | Tiền/tỷ lệ tính bằng float; parse số từ input bằng `parseInt`/`parseFloat` chấp nhận rác ở đuôi (`"12abc"` → 12) thay vì `Number()` + `Number.isFinite`/validator; `NaN` lọt qua; chia cho 0; tràn số lớn (id bigint thành number). Thiếu radix của `parseInt` chỉ là style | 🔴 với tiền, 🟠 còn lại |
| LG-6 | Thời gian | So `Date` ở timezone server với cột `timestamp` không TZ; tính "hôm nay" theo giờ server; hết hạn tính bằng ms lẫn giây | 🟠 |

## Bất đồng bộ

| ID | Kiểm | Kịch bản lỗi |
|---|---|---|
| LG-7 | Quên `await` | Promise trả về không được chờ: transaction commit trước khi ghi xong, response trả trước khi xử lý xong. Promise reject không ai bắt: từ Node 15 mặc định **sập process** (cắt mọi request đang chạy, nâng lên Critical); Node ≤ 14 hoặc có listener `unhandledRejection` thì lỗi bị nuốt |
| LG-8 | `forEach` với async | `arr.forEach(async x => await save(x))` không chờ gì. Dùng `for…of` (tuần tự) hoặc `Promise.all` (song song) |
| LG-9 | Tuần tự không cần thiết | N truy vấn độc lập `await` lần lượt → chậm N lần, kết quả vẫn đúng: 🟡, dùng `Promise.all`. Ngược lại: `Promise.all` trên cùng một transaction/connection gây sai kết quả thì giữ mức Major (xem stack) |
| LG-10 | `Promise.all` vs `allSettled` | `Promise.all` reject ngay khi một phần tử lỗi nhưng **không huỷ** các thao tác còn lại: chúng vẫn chạy và side effect không được hoàn tác. Best-effort thì dùng `allSettled` và xử lý từng lỗi; all-or-nothing thì cần transaction hoặc bù trừ, `Promise.all` không đủ |
| LG-11 | Timeout & retry | Gọi ra ngoài không timeout; retry vô hạn; retry thao tác không idempotent (trừ tiền 2 lần) |

## Đồng thời và trạng thái

| ID | Kiểm | Kịch bản lỗi | Mức |
|---|---|---|---|
| LG-12 | **Check-then-act** | "Kiểm tra email chưa tồn tại → insert": 2 request cùng lúc đều qua bước kiểm → 2 bản ghi, hoặc 500 từ unique constraint. Unique constraint là **bắt buộc**, bắt lỗi vi phạm (PG `23505`) → mã lỗi nghiệp vụ, hoặc `INSERT … ON CONFLICT`. `SELECT … FOR UPDATE` không chặn được vì không có dòng nào để khoá; lock chỉ hợp lệ khi là advisory lock theo key | 🟠 |
| LG-13 | **Read-modify-write** | Đọc `balance`, cộng ở app, ghi lại: mất cập nhật khi đồng thời (Read Committed, mặc định của PG). Dùng phép cộng phía DB, conditional update, hoặc `SELECT … FOR UPDATE` trước khi đọc. Dự án đặt Repeatable Read/Serializable thì kiểm có retry lỗi `40001` (giới hạn số lần) | 🔴 với tiền/tồn kho |
| LG-14 | Chuyển trạng thái | Không kiểm trạng thái nguồn (hủy đơn đã giao); kiểm ở app rồi `save` không điều kiện → race. Dùng `UPDATE … WHERE id=? AND status IN (…)` + kiểm `affected` | 🟠–🔴 |
| LG-15 | Idempotency | PUT/DELETE cho hiệu ứng khác nhau giữa lần gọi 1 và 2 là lệch ngữ nghĩa RFC 9110. POST không bắt buộc idempotent: chỉ ghi finding khi có kịch bản cụ thể (client/queue retry, nút không disable, webhook gửi lại) → tạo 2 đơn, gửi 2 mail, và tài liệu không chấp nhận bản ghi trùng | 🟠 |
| LG-16 | Lock | Lock phân tán (Redis…): không TTL, không token chủ sở hữu (nhả lock của người khác), không nhả trong `finally`. Lock PostgreSQL: lock dòng và advisory lock mức transaction tự nhả cuối transaction; advisory lock mức **session** không nhả khi rollback (bị giữ trên connection trả về pool) nên phải nhả trong `finally`; `lock_timeout` mặc định 0 nên chờ vô hạn | 🔴 |

## Thứ tự và side effect

| ID | Kiểm | Kịch bản lỗi |
|---|---|---|
| LG-17 | Thứ tự kiểm tra | Kiểm tra theo thứ tự tài liệu yêu cầu (tồn tại → quyền → trạng thái → dữ liệu). Sai thứ tự gây lộ thông tin: báo "tài khoản bị khoá" trước khi xác minh mật khẩu giúp kẻ tấn công dò tài khoản |
| LG-18 | Side effect không rollback được | Gửi mail/socket/push/xoá cache **trước** commit: transaction rollback nhưng client đã nhận sự kiện. Phát sau commit |
| LG-19 | Ghi nhiều nơi không nguyên tử | Ghi 2 bảng không transaction; ghi DB + Redis mà một bên lỗi để lại trạng thái lệch, không có bù trừ |
| LG-20 | Ghi đè dữ liệu | `save(entity)` với entity đọc từ cache hoặc đọc từ trước → ghi đè cột người khác vừa đổi. Cập nhật đúng cột cần đổi |
| LG-21 | Spread input vào entity | `create({ ...dto, status })` hoặc `{ status, ...dto }`: field hệ thống bị client ghi đè (`role`, `ownerId`) |

## Nhánh lỗi

| ID | Kiểm |
|---|---|
| LG-22 | Mỗi nhánh lỗi trả đúng mã lỗi; không để lỗi DB/ngoại lệ lạ thành 500 khi đó là lỗi người dùng (FK không tồn tại, unique trùng, id sai định dạng) |
| LG-23 | `find` trả `null`/mảng rỗng được xử lý; `findOneOrFail`/`!` (non-null assertion) không dùng để che trường hợp có thể xảy ra |
| LG-24 | Dữ liệu cũ trong DB có thể vi phạm quy tắc mới (migration thêm CHECK/NOT NULL trên bảng có dữ liệu) |
| LG-25 | Xoá mềm: mọi truy vấn nghiệp vụ lọc bản ghi đã xoá; kiểm "còn dữ liệu con" phải tính cả trường hợp FK không kích hoạt vì xoá mềm |

## Hiệu năng (khi ảnh hưởng đúng/sai hoặc có thể sập)

| ID | Kiểm |
|---|---|
| LG-26 | N+1: query trong vòng lặp; load quan hệ từng phần tử |
| LG-27 | Load toàn bộ bảng về app để đếm/lọc/phân trang; list không giới hạn `limit` |
| LG-28 | Thuật toán O(n²) trên dữ liệu có thể lớn (lồng `find` trong `map`); dùng `Map`/`Set` |
| LG-29 | Thao tác chặn event loop trong request path: API Sync tốn kém (`pbkdf2Sync`, `scryptSync`, `randomBytes` bản sync, zlib/fs/child_process bản Sync), `JSON.parse`/regex dễ backtracking trên input **không giới hạn kích thước**. Băm chuỗi ngắn bằng `createHash` không tính |

## Nguồn

- MDN: nullish coalescing `??` (LG-2) — https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing
- Node.js: *Don't Block the Event Loop* (LG-29) — https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop
- PostgreSQL: *Concurrency Control*, explicit locking (LG-12..14) — https://www.postgresql.org/docs/current/mvcc.html
- Martin Kleppmann, *Designing Data-Intensive Applications*, ch. 7 (lost update, write skew).
- Stripe: idempotent requests (LG-15) — https://docs.stripe.com/api/idempotent_requests
