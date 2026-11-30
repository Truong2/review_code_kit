# PostgreSQL documentation: constraint, index, kiểu dữ liệu

- **Loại:** docs chính thức (phần constraint/index/kiểu dữ liệu; transaction, isolation, locking xem `postgresql-transactions.md`, KEY PGTX). Thẻ SRC-PG-10 dẫn PostgreSQL Wiki, có ghi riêng.
- **Tác giả/đơn vị:** The PostgreSQL Global Development Group
- **License:** PostgreSQL License (docs). Thẻ wiki: không trích nguyên văn.
- **Phiên bản đối chiếu:** PostgreSQL 19 (docs "current" lúc đọc). Nội dung các thẻ đúng cho 12+, trừ chỗ ghi riêng (vd. `NOT VALID` cho NOT NULL).
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://www.postgresql.org/docs/current/

## SRC-PG-1 · Khai báo foreign key **không** tự tạo index cho cột tham chiếu

- **Mục:** https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-FK
- **Rule:** NEST-32
- **Diễn giải:**
  - Cột **được** tham chiếu (PK/unique) luôn có index. Cột **tham chiếu** (cột FK ở bảng con) thì không: `DELETE`/`UPDATE` ở bảng cha phải quét bảng con để tìm dòng khớp.
  - Docs: "thường là ý hay" đánh index cột tham chiếu, nhưng không phải lúc nào cũng cần và có nhiều cách đánh. Vì vậy Postgres không tự tạo.
  - NEST-32 ở mức 🟡 và có vế "index theo pattern truy vấn thật" là đúng tinh thần docs: không phải mọi FK đều bắt buộc có index riêng. Một index ghép bắt đầu bằng cột FK cũng dùng được (kit suy ra).
- **Trích:** "the declaration of a foreign key constraint does not automatically create an index on the referencing columns."

## SRC-PG-2 · `ON DELETE`: NO ACTION (mặc định), RESTRICT, CASCADE, SET NULL, SET DEFAULT

- **Mục:** https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-FK
- **Rule:** NEST-29, NEST-35, LG-25
- **Diễn giải:**
  - Mặc định là `NO ACTION`: xoá dòng cha bị lỗi nếu còn dòng con (kiểm có thể hoãn tới cuối transaction). `RESTRICT` chặn ngay, không hoãn được. `CASCADE` xoá luôn dòng con. `SET NULL`/`SET DEFAULT` đặt lại cột tham chiếu.
  - Chọn action theo quan hệ: thành phần không tồn tại độc lập (order item của order) thì `CASCADE`; đối tượng độc lập thì `RESTRICT`/`NO ACTION`.
  - Các action này chỉ chạy khi có **`DELETE`** thật ở bảng cha. Xoá mềm là `UPDATE` cột `deleted_at` nên không kích hoạt gì. Kiểm "còn dữ liệu con" phải làm ở tầng ứng dụng (NEST-35, LG-25; kit suy ra từ định nghĩa).
  - Lưu ý TypeORM: mặc định `onDelete` của TypeORM là `RESTRICT`, khác mặc định `NO ACTION` của Postgres (SRC-TYPEORM-10).
- **Trích:** "CASCADE specifies that when a referenced row is deleted, row(s) referencing it should be automatically deleted as well."

## SRC-PG-3 · CHECK constraint

- **Mục:** https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-CHECK-CONSTRAINTS
- **Rule:** NEST-29, NEST-31
- **Diễn giải:**
  - CHECK yêu cầu giá trị cột (hoặc nhiều cột) thoả một biểu thức boolean. Dữ liệu vi phạm bị từ chối.
  - CHECK viết tay bằng SQL mà entity không có `@Check` sẽ bị `migration:generate` sinh lệnh `DROP` (SRC-TYPEORM-6). Khi đó cột nhận giá trị bất kỳ, đúng kịch bản NEST-28/29.
- **Trích:** "A check constraint is the most generic constraint type."

## SRC-PG-4 · Thêm constraint vào bảng có dữ liệu: quét toàn bảng; `NOT VALID` + `VALIDATE CONSTRAINT`

- **Mục:** https://www.postgresql.org/docs/current/sql-altertable.html#SQL-ALTERTABLE-DESC-ADD-TABLE-CONSTRAINT
- **Rule:** NEST-31
- **Diễn giải:**
  - `ADD CONSTRAINT` thường **quét bảng** để kiểm mọi dòng hiện có. Có dòng vi phạm thì lệnh lỗi, nên migration fail trên môi trường có dữ liệu (NEST-31).
  - `NOT VALID` bỏ qua bước quét: constraint áp cho insert/update **mới**, dữ liệu cũ kiểm sau bằng `VALIDATE CONSTRAINT` (`#SQL-ALTERTABLE-DESC-VALIDATE-CONSTRAINT`).
  - Mục Notes (`#SQL-ALTERTABLE-NOTES`): quét bảng lớn có thể lâu và **chặn cập nhật đồng thời** tới khi lệnh commit. `VALIDATE` chỉ cần khoá `SHARE UPDATE EXCLUSIVE`. `NOT VALID` còn hữu ích khi biết trước bảng có dữ liệu vi phạm: chặn vi phạm mới, sửa dữ liệu cũ dần.
  - Vậy NEST-31 có hai cách đúng: backfill/làm sạch trước rồi thêm constraint, hoặc `NOT VALID` → làm sạch → `VALIDATE`. TypeORM generate không sinh `NOT VALID`, phải sửa tay migration (kit suy ra).
- **Trích:** "Normally, this form will cause a scan of the table to verify that all existing rows in the table satisfy the new constraint."
- **Phạm vi/phiên bản:** `NOT VALID` cho FK và CHECK có từ lâu (9.x). Cho **not-null constraint** thì chỉ từ **PostgreSQL 18** (docs 17 ghi "only allowed for foreign key and CHECK constraints"; docs 18 thêm not-null). Kiểm version Postgres của dự án.

## SRC-PG-5 · `SET NOT NULL` quét toàn bảng; lỗi nếu còn `NULL`

- **Mục:** https://www.postgresql.org/docs/current/sql-altertable.html#SQL-ALTERTABLE-NOTES
- **Rule:** NEST-31
- **Diễn giải:**
  - `ALTER COLUMN … SET NOT NULL` chỉ áp được khi không dòng nào có `NULL` ở cột đó. Thường được kiểm bằng cách **quét toàn bảng**, trừ khi có CHECK hợp lệ chứng minh không có `NULL`.
  - Notes: thêm CHECK hoặc NOT NULL cần quét bảng nhưng **không** rewrite bảng.
  - Thêm cột NOT NULL không default vào bảng có dữ liệu cũng lỗi. Migration cần thêm cột nullable → backfill → `SET NOT NULL` (kit suy ra; mẫu phổ biến).
- **Trích:** "Adding a CHECK or NOT NULL constraint requires scanning the table to verify that existing rows meet the constraint"

## SRC-PG-6 · `numeric` cho tiền; `real`/`double precision` là kiểu không chính xác

- **Mục:** https://www.postgresql.org/docs/current/datatype-numeric.html#DATATYPE-NUMERIC-DECIMAL
- **Rule:** NEST-33
- **Diễn giải:**
  - `numeric` lưu số rất nhiều chữ số, **được khuyên** cho tiền và các đại lượng cần chính xác; phép cộng trừ nhân cho kết quả chính xác khi có thể. Đổi lại, tính toán chậm hơn kiểu nguyên/float.
  - `#DATATYPE-FLOAT`: `real`, `double precision` là kiểu không chính xác (IEEE 754). Không dùng cho tiền.
  - Giá trị `numeric` về Node dạng string (node-postgres, xem SRC-TYPEORM-21). Code phải xử lý decimal, không ép `Number` (kit).
- **Trích:** "It is especially recommended for storing monetary amounts and other quantities where exactness is required."

## SRC-PG-7 · Mã lỗi: `23505` unique_violation, `23503` foreign_key_violation; tên constraint ở trường riêng

- **Mục:** https://www.postgresql.org/docs/current/errcodes-appendix.html#ERRCODES-TABLE
- **Rule:** NEST-15
- **Diễn giải:**
  - Class 23 (integrity constraint violation): `23505 unique_violation`, `23503 foreign_key_violation`, `23502 not_null_violation`, `23514 check_violation`.
  - Với lỗi class 23, server trả **tên constraint** trong một trường riêng của error report (node-postgres: `err.constraint`). Ứng dụng không cần parse message, vốn có thể bị bản địa hoá. Map lỗi theo `code` + `constraint` (NEST-15) dựa đúng vào cơ chế này.
- **Trích:** "Such names are supplied in separate fields of the error report message so that applications need not try to extract them"

## SRC-PG-8 · `LIKE`: `%`, `_` và ký tự escape mặc định là backslash

- **Mục:** https://www.postgresql.org/docs/current/functions-matching.html#FUNCTIONS-LIKE
- **Rule:** NEST-36
- **Diễn giải:**
  - Trong pattern `LIKE`, `_` khớp một ký tự, `%` khớp chuỗi bất kỳ. Muốn khớp `%`/`_` theo nghĩa đen thì đặt ký tự escape đứng trước. Ở Postgres mặc định là backslash (khác chuẩn SQL); đổi bằng `ESCAPE`.
  - Hệ quả: tham số hoá `LIKE :q` với `q = '%' + input + '%'` an toàn trước SQL injection, nhưng input `%` hoặc `_` vẫn thành ký tự đại diện, và `\` cũng phải escape. Vì vậy NEST-36 đòi escape `% _ \` (kit suy ra).
- **Trích:** "The default escape character is the backslash but a different one can be selected by using the ESCAPE clause."

## SRC-PG-9 · `timestamptz`: chuyển về UTC khi lưu

- **Mục:** https://www.postgresql.org/docs/current/datatype-datetime.html#DATATYPE-DATETIME-INPUT-TIME-STAMPS
- **Rule:** NEST-33
- **Diễn giải:**
  - Với `timestamp with time zone`, input có múi giờ được đổi sang UTC; không có múi giờ thì theo tham số `TimeZone` của session. Giá trị lưu nội bộ là UTC.
  - `timestamp` (không time zone) lưu nguyên ngày giờ được đưa, **không** chuyển đổi. Theo chuẩn SQL, viết `timestamp` trơn nghĩa là *without time zone*. `timestamptz` là viết tắt riêng của Postgres.
- **Trích:** "In either case, the value is stored internally as UTC."

## SRC-PG-10 · PostgreSQL Wiki "Don't Do This": không dùng `timestamp` cho mốc thời gian, không dùng `money`

- **Mục:** https://wiki.postgresql.org/wiki/Don%27t_Do_This#Don.27t_use_timestamp_.28without_time_zone.29
- **Rule:** NEST-33
- **Diễn giải:**
  - Wiki cộng đồng do dự án Postgres host, không phải docs chính thức.
  - Khuyên dùng `timestamptz` cho timestamp. `timestamp` giống "ảnh chụp lịch và đồng hồ", không phải một thời điểm, nên tính toán giữa các múi giờ hoặc qua DST có thể sai. Không nên lưu UTC vào `timestamp` (`#Don.27t_use_timestamp_.28without_time_zone.29_to_store_UTC_times`).
  - **Ngoại lệ** wiki nêu ("When should you?"): xử lý timestamp một cách trừu tượng, chỉ lưu và đọc lại, không làm phép tính, thì `timestamp` có thể chấp nhận. Lịch hẹn theo giờ địa phương cũng là trường hợp khác (kit). NEST-33 nói "dùng `timestamptz`" không kèm ngoại lệ.
  - Mục `#Don.27t_use_money`: kiểu `money` phụ thuộc `lc_monetary` và làm tròn khó lường. Dùng `numeric`, có thể kèm cột mã tiền tệ.

## SRC-PG-11 · `22P02 invalid_text_representation`: chuỗi sai định dạng ép vào kiểu như `uuid`

- **Mục:** https://www.postgresql.org/docs/current/errcodes-appendix.html#ERRCODES-TABLE
- **Rule:** NEST-7
- **Diễn giải:**
  - Truyền `'abc'` vào cột/tham số kiểu `uuid` (hoặc `integer`) làm Postgres báo `22P02 invalid_text_representation` ("invalid input syntax for type uuid").
  - Lỗi này không phải `HttpException` nên Nest trả 500 (SRC-NEST-12). `ParseUUIDPipe`/`ParseIntPipe` chặn ở biên với 400 (SRC-NEST-9). Kịch bản của NEST-7 khớp chuỗi này (kit ghép hai nguồn).
  - Định dạng input hợp lệ của `uuid`: https://www.postgresql.org/docs/current/datatype-uuid.html.

## SRC-PG-12 · Index tốn chi phí ghi; index ít dùng nên bỏ

- **Mục:** https://www.postgresql.org/docs/current/indexes-intro.html#INDEXES-INTRO
- **Rule:** NEST-32
- **Diễn giải:**
  - Sau khi tạo, index phải được đồng bộ với bảng, làm tăng chi phí cho thao tác ghi. Index hiếm khi hoặc không bao giờ được truy vấn dùng thì nên xoá.
  - Cơ sở cho vế "index theo pattern truy vấn thật" của NEST-32: không đánh index tràn lan.
  - Unique constraint và PK **tự** tạo B-tree index (`ddl-constraints.html#DDL-CONSTRAINTS-UNIQUE-CONSTRAINTS`). Đừng đánh thêm index trùng (kit).
- **Trích:** "indexes that are seldom or never used in queries should be removed."
