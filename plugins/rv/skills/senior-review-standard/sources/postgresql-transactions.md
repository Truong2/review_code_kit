# PostgreSQL documentation: transaction, isolation, locking

- **Loại:** docs chính thức (chỉ phần transaction/concurrency; constraint và index xem `postgresql.md`)
- **Tác giả/đơn vị:** The PostgreSQL Global Development Group
- **License:** PostgreSQL License
- **Phiên bản đối chiếu:** PostgreSQL 19 (docs "current" lúc đọc). Hành vi isolation/locking được mô tả giống nhau ở các bản 12+ trừ chỗ ghi riêng.
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://www.postgresql.org/docs/current/mvcc.html

## SRC-PGTX-1 · Kiểm tra toàn vẹn ở tầng ứng dụng rất khó dưới Read Committed

- **Mục:** https://www.postgresql.org/docs/current/applevel-consistency.html#APPLEVEL-CONSISTENCY
- **Rule:** LG-12, LG-13
- **Diễn giải:**
  - Dưới Read Committed (mặc định), mỗi câu lệnh thấy một snapshot khác nhau, nên quy tắc nghiệp vụ kiểm bằng `SELECT` rồi mới ghi có thể sai khi có transaction khác xen vào. Đây chính là mẫu check-then-act / read-modify-write.
  - Mục 13.4.1 (`#SERIALIZABLE-CONSISTENCY`): nếu mọi thao tác ghi và đọc cần nhất quán đều chạy ở Serializable thì không cần thêm gì; ngược lại phải xử lý lỗi serialization (SRC-PGTX-4).
  - Mục 13.4.2 (`#NON-SERIALIZABLE-CONSISTENCY`): khi có ghi không-serializable, để bảo đảm một dòng còn hợp lệ và chống cập nhật đồng thời phải dùng `SELECT FOR UPDATE`, `SELECT FOR SHARE` hoặc `LOCK TABLE` phù hợp.
  - Lock dòng chỉ bảo vệ dòng **đã tồn tại**. Với "kiểm chưa tồn tại rồi insert" (LG-12), kit suy ra rằng chỗ dựa đúng là unique constraint (bắt lỗi `23505`, SRC-PGTX-7) hoặc `INSERT … ON CONFLICT` (SRC-PGTX-6), không phải `SELECT FOR UPDATE`.
- **Trích:** "It is very difficult to enforce business rules regarding data integrity using Read Committed transactions"

## SRC-PGTX-2 · Read Committed: UPDATE chờ dòng bị khoá rồi đánh giá lại WHERE

- **Mục:** https://www.postgresql.org/docs/current/transaction-iso.html#XACT-READ-COMMITTED
- **Rule:** LG-13, LG-14, LG-20
- **Diễn giải:**
  - Khi `UPDATE`/`DELETE`/`SELECT FOR UPDATE` gặp dòng đang bị transaction khác sửa, nó chờ transaction đó commit/rollback; sau đó **đánh giá lại `WHERE`** trên phiên bản mới của dòng và áp thao tác lên phiên bản mới.
  - Hệ quả: `UPDATE accounts SET balance = balance + 100 WHERE …` (ví dụ trên trang) cộng dồn đúng khi đồng thời, còn đọc `balance` lên app, cộng, rồi ghi giá trị tuyệt đối thì mất cập nhật (LG-13, kit suy ra từ cơ chế).
  - Chuyển trạng thái có điều kiện `UPDATE … WHERE id = ? AND status IN (…)` (LG-14): transaction đến sau sẽ thấy `status` đã đổi khi đánh giá lại và không cập nhật dòng nào. Số dòng bị ảnh hưởng đọc từ command tag `UPDATE count` (https://www.postgresql.org/docs/current/sql-update.html, mục Outputs): count 0 "không bị coi là lỗi", nên app phải tự kiểm.
  - Trang cảnh báo Read Committed không phù hợp cho lệnh có điều kiện tìm kiếm phức tạp, chỉ đúng cho trường hợp đơn giản. Một lệnh cập nhật có thể thấy snapshot không nhất quán.
  - LG-20 (`save(entity)` ghi đè mọi cột từ bản đọc cũ) là kit suy ra: câu `UPDATE` ghi giá trị tuyệt đối của mọi cột sẽ đè thay đổi người khác vừa commit.
- **Trích:** "The search condition of the command (the WHERE clause) is re-evaluated to see if the updated version of the row still matches the search condition."

## SRC-PGTX-3 · Repeatable Read / Serializable: lỗi serialization và unique violation dù đã kiểm trước

- **Mục:** https://www.postgresql.org/docs/current/transaction-iso.html#XACT-SERIALIZABLE
- **Rule:** LG-12, LG-13, LG-20
- **Diễn giải:**
  - Repeatable Read (`#XACT-REPEATABLE-READ`): transaction không được sửa/khoá dòng mà transaction khác đã đổi sau khi nó bắt đầu; gặp trường hợp đó sẽ lỗi "could not serialize access due to concurrent update" và **phải retry cả transaction**. Đây là cách PostgreSQL chặn mất cập nhật ở mức này (trang không dùng chữ "lost update").
  - Serializable: có thể lỗi serialization (SQLSTATE `40001`); môi trường dùng mức này cần cơ chế xử lý lỗi đó chung.
  - Ngay ở Serializable vẫn có thể gặp **vi phạm unique constraint** do transaction chồng lấn, kể cả khi đã `SELECT` kiểm key chưa tồn tại trước khi insert. Nghĩa là check-then-act (LG-12) vẫn phải bắt lỗi unique.
- **Trích:** "it is possible to see unique constraint violations … even after explicitly checking that the key isn't present before attempting to insert it."
- **Phạm vi/phiên bản:** Chỉ áp khi app chạy transaction ở Repeatable Read/Serializable; mặc định là Read Committed (SRC-PGTX-2).

## SRC-PGTX-4 · Xử lý lỗi serialization: retry toàn bộ transaction, cẩn trọng với mã lỗi khác

- **Mục:** https://www.postgresql.org/docs/current/mvcc-serialization-failure-handling.html#MVCC-SERIALIZATION-FAILURE-HANDLING
- **Rule:** LG-11, LG-13, LG-22
- **Diễn giải:**
  - Lỗi serialization luôn có SQLSTATE `40001`; nên retry. Deadlock `40P01` cũng có thể nên retry. Unique `23505` và exclusion `23P01` chỉ retry **trong một số trường hợp**, vì có thể là lỗi bền vững chứ không phải tạm thời.
  - Phải retry **toàn bộ** transaction, kể cả logic quyết định câu SQL và giá trị nào; vì vậy PostgreSQL không tự retry.
  - Retry không bảo đảm thành công; tranh chấp cao có thể cần nhiều lần. Kit suy ra: retry phải có giới hạn số lần (LG-11), và không nên retry mù mọi lỗi.
- **Trích:** "It is important to retry the complete transaction, including all logic that decides which SQL to issue and/or which values to use."

## SRC-PGTX-5 · Lock tường minh: `FOR UPDATE`, deadlock, advisory lock

- **Mục:** https://www.postgresql.org/docs/current/explicit-locking.html#LOCKING-ROWS
- **Rule:** LG-13, LG-14, LG-16
- **Diễn giải:**
  - `FOR UPDATE` khoá các dòng được `SELECT` như sắp cập nhật; transaction khác không khoá, sửa, xoá được chúng tới khi transaction hiện tại kết thúc. Lock dòng tự nhả ở cuối transaction.
  - Deadlock (`#LOCKING-DEADLOCKS`): PostgreSQL tự phát hiện và huỷ một transaction. Cách phòng tốt nhất là mọi ứng dụng lấy lock trên nhiều đối tượng **theo cùng một thứ tự**.
  - Advisory lock (`#ADVISORY-LOCKS`): lock mức **session** được giữ tới khi nhả tường minh hoặc session kết thúc, và **không theo ngữ nghĩa transaction**: rollback không nhả lock. Lock mức transaction tự nhả cuối transaction, không có lệnh unlock. Trang cảnh báo dùng hàm advisory lock cùng `LIMIT` có thể khoá nhiều hơn dự kiến.
  - Với LG-16: session-level advisory lock trên connection pool mà không nhả trong `finally` sẽ bị giữ trên connection được trả về pool (kit suy ra). Lock dòng/transaction không cần TTL vì tự nhả cuối transaction; "TTL" là khái niệm của lock phân tán (Redis), xem nguồn Redis.
- **Trích:** "Once acquired at session level, an advisory lock is held until explicitly released or the session ends."

## SRC-PGTX-6 · `INSERT … ON CONFLICT`: insert-hoặc-update nguyên tử dưới đồng thời

- **Mục:** https://www.postgresql.org/docs/current/sql-insert.html#SQL-ON-CONFLICT
- **Rule:** LG-12, LG-15
- **Diễn giải:**
  - `ON CONFLICT DO UPDATE` bảo đảm kết quả là `INSERT` hoặc `UPDATE` một cách nguyên tử, kể cả khi đồng thời cao (upsert). `ON CONFLICT DO NOTHING` bỏ qua dòng xung đột.
  - Cần một unique index/constraint làm "arbiter" cho xung đột (chi tiết constraint xem `postgresql.md`).
  - Dùng làm thay thế cho check-then-insert (LG-12) và làm nền cho bảng idempotency key (LG-15) là kit suy ra.
- **Trích:** "ON CONFLICT DO UPDATE guarantees an atomic INSERT or UPDATE outcome; provided there is no independent error"

## SRC-PGTX-7 · Mã lỗi SQLSTATE: nhận diện lỗi bằng mã, không bằng message

- **Mục:** https://www.postgresql.org/docs/current/errcodes-appendix.html#ERRCODES-TABLE
- **Rule:** LG-12, LG-22
- **Diễn giải:**
  - Ứng dụng cần biết lỗi gì thì nên kiểm **mã lỗi** SQLSTATE, không dò nội dung message.
  - Các mã liên quan: `23505 unique_violation`, `23503 foreign_key_violation`, `23502 not_null_violation`, `23514 check_violation`, `22P02 invalid_text_representation` (ví dụ id sai định dạng), `40001 serialization_failure`, `40P01 deadlock_detected`, `55P03 lock_not_available`.
  - Ánh xạ các mã lớp 23/22 thành lỗi nghiệp vụ 4xx thay vì 500 (LG-22) là kit suy ra; PostgreSQL chỉ định nghĩa mã.
- **Trích:** "Applications that need to know which error condition has occurred should usually test the error code, rather than looking at the textual error message."

## SRC-PGTX-8 · Transaction là thao tác all-or-nothing

- **Mục:** https://www.postgresql.org/docs/current/tutorial-transactions.html#TUTORIAL-TRANSACTIONS
- **Rule:** LG-19
- **Diễn giải:**
  - Transaction gộp nhiều bước thành một thao tác all-or-nothing: hỏng giữa chừng thì không bước nào có hiệu lực. Ví dụ trên trang: chuyển tiền giữa hai tài khoản gồm nhiều `UPDATE` bọc trong `BEGIN … COMMIT`.
  - Thay đổi của transaction đang mở vô hình với transaction khác cho tới khi hoàn tất.
  - Bảo đảm này chỉ phủ các thao tác **trong cùng database và cùng transaction**. Ghi DB + Redis/hệ ngoài không được bảo đảm nguyên tử, cần cơ chế bù trừ (kit suy ra).
- **Trích:** "The essential point of a transaction is that it bundles multiple steps into a single, all-or-nothing operation."

## SRC-PGTX-9 · `NOTIFY` chỉ phát khi transaction commit

- **Mục:** https://www.postgresql.org/docs/current/sql-notify.html
- **Rule:** LG-18
- **Diễn giải:**
  - Trong mục Description: `NOTIFY` chạy trong transaction thì sự kiện chỉ được giao **nếu và khi** transaction commit; transaction bị huỷ thì mọi lệnh trong đó, kể cả `NOTIFY`, đều không có hiệu lực.
  - Đây là ví dụ chính thức về nguyên tắc "phát side effect sau commit". Áp nguyên tắc này cho mail/socket/push/xoá cache phát từ code ứng dụng là kit suy ra: các side effect đó nằm ngoài transaction nên không tự hoãn như `NOTIFY`.
- **Trích:** "the notify events are not delivered until and unless the transaction is committed."

## SRC-PGTX-10 · Thêm constraint trên bảng có dữ liệu: quét bảng, lock và `NOT VALID`

- **Mục:** https://www.postgresql.org/docs/current/sql-altertable.html#SQL-ALTERTABLE-DESC-ADD-TABLE-CONSTRAINT
- **Rule:** LG-24
- **Diễn giải:**
  - `ADD CONSTRAINT` thường quét toàn bảng để xác minh **mọi dòng hiện có** thoả constraint mới; dữ liệu cũ vi phạm làm migration thất bại.
  - `NOT VALID` bỏ qua bước quét dòng cũ, nhưng vẫn áp constraint cho insert/update sau đó; DB không coi constraint đúng với mọi dòng tới khi `VALIDATE CONSTRAINT`. Bước validate chỉ lấy lock `SHARE UPDATE EXCLUSIVE`, không chặn cập nhật đồng thời (`#SQL-ALTERTABLE-NOTES`).
  - `SET NOT NULL` (`#SQL-ALTERTABLE-DESC-SET-DROP-NOT-NULL`) chỉ thành công khi không dòng nào `NULL`, thường phải quét toàn bảng. `ALTER TABLE` mặc định lấy lock `ACCESS EXCLUSIVE` nếu không ghi chú khác.
  - Phần lock/khoá bảng thuộc phạm vi file này; ngữ nghĩa của từng loại constraint xem `postgresql.md`.
- **Trích:** "Normally, this form will cause a scan of the table to verify that all existing rows in the table satisfy the new constraint."
- **Phạm vi/phiên bản:** Docs PG 19 cho phép `NOT VALID` với `SET NOT NULL`; bản cũ hơn có thể không hỗ trợ, phải đối chiếu docs đúng phiên bản dự án.

## SRC-PGTX-11 · `lock_timeout` / `statement_timeout`: mặc định 0 là chờ vô hạn

- **Mục:** https://www.postgresql.org/docs/current/runtime-config-client.html#GUC-LOCK-TIMEOUT
- **Rule:** LG-11, LG-16
- **Diễn giải:**
  - `lock_timeout` huỷ câu lệnh chờ lock lâu hơn ngưỡng; `statement_timeout` (`#GUC-STATEMENT-TIMEOUT`) huỷ câu lệnh chạy quá lâu; `idle_in_transaction_session_timeout` kết thúc session ngồi không trong transaction mở.
  - Cả ba mặc định `0`, tức **tắt**: lệnh có thể chờ lock không giới hạn. Trang khuyên không đặt `statement_timeout`/`lock_timeout` trong `postgresql.conf` vì ảnh hưởng mọi session.
  - Áp cho "vòng chờ không giới hạn" (LG-16) và "gọi ra ngoài không timeout" (LG-11) khi phía bị gọi là DB là kit suy ra.
- **Trích:** "Abort any statement that waits longer than the specified amount of time while attempting to acquire a lock"
