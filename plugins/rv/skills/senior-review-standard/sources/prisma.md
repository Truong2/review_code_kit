# Prisma ORM documentation (prisma.io/docs)

- **Loại:** docs chính thức
- **Tác giả/đơn vị:** Prisma Data, Inc.
- **License:** bản quyền Prisma Data, Inc. (repo docs không công bố license mở). Thẻ chỉ diễn giải, không có dòng Trích.
- **Phiên bản đối chiếu:** docs hiện hành là **Prisma ORM 8** (npm `prisma` tag `latest` = 8.0.0-rc.36 lúc đọc; tag `prev` = 7.10.1). Docs Prisma 7 ở `/docs/orm/v7/...`. API khác nhau nhiều giữa 7 và 8, ghi ở từng thẻ.
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://www.prisma.io/docs

## SRC-PRISMA-1 · Chỉ lấy field cần: `select`; bỏ field nhạy cảm: `omit` (theo query hoặc toàn client)

- **Mục:** https://www.prisma.io/docs/orm/v7/prisma-client/queries/excluding-fields#omit-a-field-for-one-query
- **Rule:** EXP-17
- **Diễn giải:**
  - Prisma 7: `findUnique({ where, omit: { password: true } })` bỏ field cho một query. `#omit-fields-globally`: khai `omit` ở constructor client để mặc định bỏ `password` khỏi **mọi** query của model.
  - `#when-to-use-omit-vs-select`: dùng `select` khi chỉ cần một phần nhỏ field; dùng `omit` khi kết quả mặc định gần đúng, chỉ cần bỏ vài field nhạy cảm hoặc thừa.
  - `select` (https://www.prisma.io/docs/orm/v7/prisma-client/queries/select-fields#select-specific-fields) mặc định trả mọi scalar field nếu không chỉ định. Trả thẳng kết quả `findUnique` của model `User` ra response là lộ `password` (EXP-17, kit suy ra).
- **Phạm vi/phiên bản:** Prisma 8: `.select(...)` trên query, kiểu kết quả thu hẹp theo field chọn ở PostgreSQL (https://www.prisma.io/docs/orm/fundamentals/reading-data#select-fields). Với MongoDB, kiểu vẫn giữ mọi field nhưng field không chọn là `undefined` lúc runtime. Kiểm version `prisma` trước khi gợi ý cú pháp.

## SRC-PRISMA-2 · Prisma 7: `$transaction` cho ghi nhiều bảng (sequential hoặc interactive)

- **Mục:** https://www.prisma.io/docs/orm/v7/prisma-client/queries/transactions#the-transaction-api
- **Rule:** EXP-17
- **Diễn giải:**
  - `$transaction([q1, q2])` chạy danh sách query trong một transaction (`#sequential-operations`). `$transaction(async (tx) => …)` cho logic phức tạp giữa các query; ném lỗi trong callback thì rollback (`#interactive-transactions`).
  - Trong interactive transaction phải query qua `tx`, không qua client gốc. Client gốc chạy ngoài transaction (cùng nguyên tắc SRC-TYPEORM-1).
  - Ngoài `$transaction`, docs còn liệt kê nested writes (`#nested-writes`) và bulk operation: một nested write cũng atomic. EXP-17 ghi "`$transaction` cho ghi nhiều bảng" là một trong các cách đúng, không phải cách duy nhất.

## SRC-PRISMA-3 · Prisma 8: `db.transaction(async (tx) => …)`; không còn `$transaction`

- **Mục:** https://www.prisma.io/docs/orm/fundamentals/transactions#coming-from-prisma-orm-7
- **Rule:** EXP-17, NEST-25
- **Diễn giải:**
  - Prisma ORM 8 **bỏ `$transaction`**. Cả hai dạng của Prisma 7 chuyển thành `db.transaction(async (tx) => …)`, query qua `tx.orm.<schema>.<Model>`.
  - `#run-writes-in-a-transaction`: dùng transaction khi một nghiệp vụ có hơn một lần ghi. Một lần ghi đơn lẻ vốn đã atomic, không cần transaction.
  - `#side-effects-inside-the-callback`: gửi mail hoặc đẩy job **trong** callback là sai, vì ghi DB rollback được còn email thì không. Trả dữ liệu cần ra khỏi callback rồi chạy side effect **sau khi commit**. Đây là cùng nguyên tắc NEST-25.
  - `#querying-through-db-instead-of-tx`: query qua `db` trong callback là chạy ngoài transaction.
- **Phạm vi/phiên bản:** EXP-17 nêu `$transaction`. Với Prisma 8 (docs hiện hành) API đó không còn.

## SRC-PRISMA-4 · Prisma 8: await từng lệnh trên `tx`, không `Promise.all`

- **Mục:** https://www.prisma.io/docs/orm/fundamentals/transactions#await-each-call-on-tx
- **Rule:** EXP-17, NEST-26
- **Diễn giải:**
  - Gửi lệnh trên `tx` **lần lượt**, await xong mới gửi lệnh tiếp. Từ 8.0.0-rc.25, một write nhiều câu lệnh chạy trong savepoint riêng. Trong lúc nó chạy, việc khác trên cùng `tx` (như lệnh thứ hai trong `Promise.all`) bị từ chối với `RUNTIME.TRANSACTION_SUSPENDED`.
  - Prisma 7 (`v7/.../transactions#using-transaction-within-promiseall`): bọc `$transaction` trong `Promise.all` thì các query bên trong vẫn chạy tuần tự.
  - Với NEST-26 (TypeORM), đây là nguồn **tương tự** từ ORM khác. Docs TypeORM không nói thẳng (SRC-TYPEORM-3).
