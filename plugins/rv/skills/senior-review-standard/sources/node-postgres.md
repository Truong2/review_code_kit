# node-postgres (`pg`) documentation

- **Loại:** docs chính thức của driver
- **Tác giả/đơn vị:** Brian Carlson và contributors (`brianc/node-postgres`)
- **License:** MIT (repo `brianc/node-postgres`, gồm thư mục docs)
- **Phiên bản đối chiếu:** `pg` 8.x (docs node-postgres.com lúc đọc)
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://node-postgres.com

## SRC-NODEPG-1 · Pool: tạo một lần, vì mỗi connection mới tốn handshake 20–30 ms

- **Mục:** https://node-postgres.com/features/pooling#why
- **Rule:** EXP-3
- **Diễn giải:**
  - Kết nối client mới tới PostgreSQL cần handshake: thương lượng mật khẩu, có thể bật SSL, trao đổi cấu hình. Mất khoảng 20–30 ms. Chịu chi phí này mỗi lần query làm app chậm đáng kể.
  - Pool giữ connection để tái dùng. `new Client()` hoặc `new Pool()` **trong mỗi request** (EXP-3) vừa trả lại chi phí handshake vừa dễ vượt `max_connections` của server (kit suy ra).
- **Trích:** "Connecting a new client to the PostgreSQL server requires a handshake which can take 20-30 milliseconds."

## SRC-NODEPG-2 · `pool.connect()` thì luôn `client.release()`, nếu không pool cạn

- **Mục:** https://node-postgres.com/features/pooling#checkout-use-and-return
- **Rule:** EXP-16, NEST-23
- **Diễn giải:**
  - Đã checkout client thì phải trả về pool dù query thành công hay lỗi. Không release thì client bị rò, cuối cùng pool rỗng và mọi request sau treo.
  - Cách an toàn: `try { … } finally { client.release() }`. Đây đúng là EXP-16. TypeORM `QueryRunner` dùng cùng cơ chế (NEST-23, SRC-TYPEORM-3).
  - `#single-query`: không cần transaction thì dùng `pool.query()`. Docs gọi đây là cách được ưu tiên vì loại bỏ rủi ro rò client.
- **Trích:** "If you don't release the client your application will leak them and eventually your pool will be empty forever"

## SRC-NODEPG-3 · Transaction: mọi câu lệnh trên **cùng một client**; không dùng `pool.query` cho transaction

- **Mục:** https://node-postgres.com/features/transactions
- **Rule:** EXP-16, NEST-26
- **Diễn giải:**
  - node-postgres không có abstraction riêng cho transaction: tự chạy `BEGIN`/`COMMIT`/`ROLLBACK` qua một client.
  - PostgreSQL cô lập transaction theo từng client (connection). `pool.query('BEGIN')` rồi `pool.query(...)` có thể chạy trên **connection khác**, nên không còn là một transaction.
  - Với NEST-26: các lệnh gửi đồng thời trên một client vẫn được xếp hàng chạy tuần tự trên connection đó, nên `Promise.all` không nhanh hơn mà còn làm luồng lỗi/rollback khó kiểm soát. Kit suy ra; docs không nói về `Promise.all`.
- **Trích:** "You must use the same client instance for all statements within a transaction."

## SRC-NODEPG-4 · Query tham số hoá; Postgres không nhận tham số cho identifier

- **Mục:** https://node-postgres.com/features/queries#parameterized-query
- **Rule:** EXP-15, NEST-36
- **Diễn giải:**
  - Không nối tham số vào text query, vì đó là nguồn SQL injection. Truyền query text và mảng giá trị (`$1`, `$2`) riêng, server thay giá trị an toàn.
  - PostgreSQL **không hỗ trợ tham số cho identifier** (tên bảng, cột, schema). Tên cột động (vd. `ORDER BY` lấy từ input) phải qua whitelist, hoặc escape bằng `pg-format`. Đây là cơ sở cho vế "`ORDER BY` qua map whitelist" của NEST-36.
  - `null` và `undefined` truyền làm tham số đều thành `NULL`.
- **Trích:** "PostgreSQL does not support parameters for identifiers."
