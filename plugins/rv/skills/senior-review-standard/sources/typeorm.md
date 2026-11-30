# TypeORM documentation

- **Loại:** docs chính thức (kèm vài chỗ đọc mã nguồn CLI của repo chính thức khi docs không ghi)
- **Tác giả/đơn vị:** TypeORM contributors
- **License:** MIT (repo `typeorm/typeorm`)
- **Phiên bản đối chiếu:** TypeORM **0.3.x** (docs lưu ở https://v0.typeorm.io, đúng bản kit nhắm tới). Bản hiện hành là **1.x** (npm `typeorm` 1.1.3, docs ở https://typeorm.io); khác biệt 1.0 ghi ở từng thẻ và ở SRC-TYPEORM-20. TypeORM 0.2 (`getRepository()`, `Connection`, `getConnection()`) đã bỏ từ 0.3; gặp code 0.2 thì đối chiếu lại cú pháp.
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://v0.typeorm.io

## SRC-TYPEORM-1 · Trong transaction luôn dùng entity manager được cấp

- **Mục:** https://v0.typeorm.io/docs/advanced-topics/transactions/#creating-and-using-transactions
- **Rule:** NEST-22
- **Diễn giải:**
  - Transaction tạo bằng `dataSource.transaction(cb)` hoặc `manager.transaction(cb)`. Mọi thứ cần chạy trong transaction phải chạy trong callback.
  - Ràng buộc quan trọng nhất theo docs: **mọi** thao tác dùng `transactionalEntityManager` được truyền vào, **không** dùng entity manager global. Repository inject sẵn (`@InjectRepository`) gắn với manager global nên chạy ngoài transaction (kit suy ra trong bối cảnh Nest).
  - Lấy repository trong transaction thì dùng `manager.getRepository(Entity)` của chính manager đó.
- **Trích:** "The most important restriction when working in a transaction is to ALWAYS use the provided instance of entity manager"
- **Phạm vi/phiên bản:** Như nhau ở 1.x (https://typeorm.io/docs/transactions/#creating-and-using-transactions).

## SRC-TYPEORM-2 · `QueryRunner`: start, commit, rollback trong catch, release trong finally

- **Mục:** https://v0.typeorm.io/docs/advanced-topics/transactions/#using-queryrunner-to-create-and-control-state-of-single-database-connection
- **Rule:** NEST-23, NEST-24
- **Diễn giải:**
  - Mẫu chuẩn: `createQueryRunner()` → `connect()` → `startTransaction()` → `try { …; commitTransaction() } catch { rollbackTransaction() } finally { release() }`.
  - Một transaction chỉ sống trên một query runner. `queryRunner.manager` là manager gắn với connection đó.
  - Rollback **chỉ xảy ra khi có lỗi ném ra**. Với `dataSource.transaction(cb)`, callback ném lỗi thì rollback, callback trả về bình thường thì commit. `catch` bên trong rồi `return null` (NEST-24) làm transaction commit phần đã ghi. Đây là kit suy ra từ cơ chế.
  - Mẫu docs không ném lại lỗi sau rollback. Kit (NEST-23) yêu cầu `throw` để caller biết.
- **Trích:** "Single transactions can only be established on a single query runner."
- **Phạm vi/phiên bản:** 1.x giữ API này và thêm explicit resource management: `await using queryRunner = …` tự release (https://typeorm.io/docs/query-runner/#explicit-resource-management).

## SRC-TYPEORM-3 · `QueryRunner` giữ một connection của pool; phải `release()`

- **Mục:** https://v0.typeorm.io/docs/query-runner/
- **Rule:** NEST-23, NEST-26
- **Diễn giải:**
  - Mỗi `QueryRunner` lấy **một** connection từ pool. Phải `release()` khi xong để trả connection. Quên release thì rò connection; pool cạn thì mọi request treo (kit suy ra, cùng cơ chế SRC-NODEPG-2).
  - Sau `release()` không dùng được query runner nữa.
  - NEST-26 (không `Promise.all` nhiều lệnh trên cùng `queryRunner`/`manager`) là kit suy ra. Các lệnh vẫn đi tuần tự trên một connection nên không nhanh hơn. Lệnh đầu lỗi thì `Promise.all` reject ngay trong khi lệnh khác còn chạy, nên `rollback`/`release` có thể chạy chồng lên lệnh đang dở. Docs không nói thẳng; Prisma 8 docs nêu cùng nguyên tắc cho `tx` (SRC-PRISMA-4).
- **Trích:** "Each new QueryRunner instance takes a single connection from the connection pool"
- **Phạm vi/phiên bản:** Trang 1.x: https://typeorm.io/docs/query-runner/#what-is-a-queryrunner.

## SRC-TYPEORM-4 · Subscriber có hook `afterTransactionCommit`

- **Mục:** https://v0.typeorm.io/docs/advanced-topics/listeners-and-subscribers/#what-is-a-subscriber
- **Rule:** NEST-25
- **Diễn giải:**
  - `EntitySubscriberInterface` có `beforeTransactionStart`, `afterTransactionStart`, `beforeTransactionCommit`, `afterTransactionCommit`, `beforeTransactionRollback`, `afterTransactionRollback`.
  - Đây là chỗ TypeORM cho phép chạy việc **sau khi commit**. Cách thường gặp hơn là gọi side effect sau khi `await dataSource.transaction(...)` trả về.
  - Bản thân quy tắc "side effect không rollback được để sau commit" là kit suy ra (cùng ý với SRC-PRISMA-3 và SRC-NEST-27).

## SRC-TYPEORM-5 · `synchronize` không an toàn ở production; dùng migration

- **Mục:** https://v0.typeorm.io/docs/data-source/data-source-options/#common-data-source-options
- **Rule:** NEST-34
- **Diễn giải:**
  - `synchronize` tự tạo/sửa schema mỗi lần khởi động. Docs: cẩn thận, không dùng ở production vì có thể mất dữ liệu; chỉ hữu ích khi debug và phát triển.
  - Trang `https://v0.typeorm.io/docs/migrations/why/`: khi đã có dữ liệu ở production thì dùng `synchronize: true` thường không an toàn, migration là chỗ đưa thay đổi model vào DB.
- **Trích:** "Be careful with this option and don't use this in production - otherwise you can lose production data."

## SRC-TYPEORM-6 · `migration:generate` so entity với schema DB thật

- **Mục:** https://v0.typeorm.io/docs/migrations/generating/
- **Rule:** NEST-28, NEST-29
- **Diễn giải:**
  - Lệnh generate so **entity hiện tại** với **schema đang có trên server**, rồi ghi mọi câu SQL cần để DB khớp entity. Không có thay đổi thì thoát với code 1.
  - Hệ quả (kit suy ra, là cơ chế của drift ở NEST-28): ràng buộc tồn tại trong DB mà entity không khai báo (CHECK, FK, index viết tay bằng SQL) bị coi là "thừa", và migration sinh ra sẽ `DROP` nó. Migration generate từ DB local lệch (chưa chạy migration của người khác) còn kéo theo thay đổi của bảng không liên quan.
  - Vì vậy migration generate phải được **đọc lại** và cắt phần không thuộc ticket. Docs không nói thẳng việc review; đây là kinh nghiệm của kit.
- **Trích:** "TypeORM is able to automatically generate migration files based on the changes you made to the entities, comparing them with existing database schema"
- **Phạm vi/phiên bản:** 0.3 và 1.x giống nhau (https://typeorm.io/docs/migrations/generating/). Cú pháp 0.3: `typeorm migration:generate -d <datasource> <path/name>`. 0.2 dùng `-n <name>` và `ormconfig`.

## SRC-TYPEORM-7 · Cờ `--check` và `--dryrun` của `migration:generate` (mã nguồn CLI)

- **Mục:** https://github.com/typeorm/typeorm/blob/0.3.28/src/commands/MigrationGenerateCommand.ts#L52-L65
- **Rule:** NEST-29
- **Diễn giải:**
  - Docs không liệt kê hai cờ này; thẻ dựa trên mã nguồn CLI. Có từ 0.2.45, có trong 0.3.0, 0.3.28 và 1.x (`packages/typeorm/src/commands/MigrationGenerateCommand.ts`).
  - `--check` (`-ch`): kiểm DB hiện tại đã khớp entity chưa. Không có thay đổi: in "No changes in database schema were found", **exit 0**. Có thay đổi: in nội dung migration dự kiến, **exit 1**. Đây là cờ đúng cho CI và cho bước "kiểm ra No changes" của NEST-29.
  - `--dryrun` (`-dr`): in nội dung migration thay vì ghi file. Khi **không** có thay đổi, nó vẫn rơi vào nhánh thường: in "No changes … cannot generate a migration" và **exit 1**. Dùng `--dryrun` trong script CI để kiểm "No changes" sẽ báo fail sai (kit suy ra từ mã nguồn).
  - `--check` mà có thay đổi nhưng thiếu đối số path thì thoát sớm với "Please specify a migration path" (exit 1). Vẫn nên truyền path.
- **Trích:** "Verifies that the current database is up to date and that no migrations are needed. Otherwise exits with code 1."

## SRC-TYPEORM-8 · Index TypeORM không biểu diễn được: tạo tay + `synchronize: false` để khỏi bị xoá

- **Mục:** https://v0.typeorm.io/docs/advanced-topics/indices/#disabling-synchronization
- **Rule:** NEST-28, NEST-29
- **Diễn giải:**
  - Một số định nghĩa index (vd. `lower(...)`, `pg_trgm`) TypeORM không hỗ trợ. Khi đó tạo index bằng tay (trong migration) và khai báo `@Index("TÊN", { synchronize: false })` trên entity.
  - Docs nói rõ mục đích: tránh index bị **xoá ở lần sync schema sau**. Đây là cơ sở docs của drift NEST-28. Cùng cơ chế diff dùng cho `migration:generate`; việc áp sang generate là kit suy ra.
  - Ngoại lệ cho NEST-29: không phải ràng buộc nào cũng "khai báo ở entity" đầy đủ được. Với index đặc thù, khai báo `synchronize: false` là cách đúng.
- **Trích:** "you should disable synchronization for this index to avoid deletion on next schema sync"
- **Phạm vi/phiên bản:** 1.x: https://typeorm.io/docs/indexes/.

## SRC-TYPEORM-9 · Khai báo ràng buộc ở entity: `@Check`, `@Unique`, `@Index`

- **Mục:** https://v0.typeorm.io/docs/help/decorator-reference/#check
- **Rule:** NEST-29, NEST-32
- **Diễn giải:**
  - `@Check(expr)`: tạo CHECK constraint, chỉ đặt ở cấp entity.
  - `@Unique([...])` (`#unique`): unique constraint, chỉ đặt ở cấp entity. Truyền **tên field của entity**, không phải tên cột DB.
  - `@Index` (`#index`): index cho một hoặc nhiều cột, có thể `unique`. Đặt trên cột (index đơn) hoặc trên entity (index nhiều cột).
  - Đặt tên constraint/index tường minh giúp NEST-15 map lỗi `23505` theo tên constraint (kit suy ra; PG trả tên constraint trong trường riêng, SRC-PG-7).
  - Index cho cột FK (NEST-32) khai bằng `@Index()` trên cột quan hệ/`@JoinColumn`; TypeORM không tự thêm cho Postgres (SRC-PG-1).
  - Tạo index trên bảng lớn: `@Index({ concurrent: true })` + `migrationsTransactionMode: 'none'` để tránh khoá ACCESS EXCLUSIVE (https://v0.typeorm.io/docs/advanced-topics/indices/#concurrent-creation).

## SRC-TYPEORM-10 · Tuỳ chọn quan hệ: `onDelete` (mặc định RESTRICT), `eager`, `cascade`

- **Mục:** https://v0.typeorm.io/docs/relations/relations/#relation-options
- **Rule:** NEST-29, NEST-38
- **Diễn giải:**
  - `onDelete: "RESTRICT" | "CASCADE" | "SET NULL"`, mặc định `RESTRICT`. Khai đúng `onDelete` ở entity thì FK do generate tạo ra khớp DB. FK có `ON DELETE CASCADE` viết tay bằng SQL mà entity để mặc định sẽ bị generate sửa lại (kit suy ra, cùng cơ chế SRC-TYPEORM-6).
  - `eager: true`: quan hệ **luôn** được load cùng entity chính khi dùng `find*`, kể cả khi không cần, nên dễ load thừa. Lazy relation xem SRC-TYPEORM-15.
- **Trích:** "specifies how foreign key should behave when referenced object is deleted"

## SRC-TYPEORM-11 · `down()` phải hoàn tác những gì `up()` đã làm

- **Mục:** https://v0.typeorm.io/docs/migrations/creating/
- **Rule:** NEST-30
- **Diễn giải:**
  - Migration có hai method bắt buộc: `up` chứa thay đổi, `down` hoàn tác **mọi thứ** `up` đã đổi. `down` dùng khi revert migration gần nhất.
  - `https://v0.typeorm.io/docs/migrations/reverting/`: `migration:revert` chạy `down` của migration mới nhất; revert nhiều bước thì gọi nhiều lần.
  - Thao tác mất dữ liệu (drop cột) không khôi phục được dữ liệu: docs không nói, NEST-30 yêu cầu comment rõ (kit).
- **Trích:** "down has to revert whatever up changed."

## SRC-TYPEORM-12 · Xoá mềm: `@DeleteDateColumn`, `find` và QueryBuilder tự lọc, `withDeleted` để lấy cả bản đã xoá

- **Mục:** https://v0.typeorm.io/docs/query-builder/select-query-builder/#querying-deleted-rows
- **Rule:** NEST-35, LG-25
- **Diễn giải:**
  - `@DeleteDateColumn` (https://v0.typeorm.io/docs/help/decorator-reference/#deletedatecolumn) được set tự động khi gọi `softDelete`/`softRemove`. Scope mặc định là "non-deleted".
  - Query **chuẩn** (`find*` và cả `createQueryBuilder` trên entity) **không trả** bản ghi đã xoá mềm. Chỉ khi gọi `.withDeleted()` (QueryBuilder) hoặc `withDeleted: true` (find options, https://v0.typeorm.io/docs/working-with-entity-manager/find-options/#basic-options) mới lấy cả bản đã xoá.
  - Không được lọc: SQL thô qua `query()`/`queryRunner.query()`, view, và bảng không có `@DeleteDateColumn`. Kit suy ra vì đó không đi qua metadata entity.
  - Xoá mềm là `UPDATE … SET deletedAt`, không phải `DELETE`, nên FK `ON DELETE`/`RESTRICT` **không kích hoạt**. Kiểm "còn dữ liệu con" phải làm ở service (kit suy ra; xem SRC-PG-2).
- **Trích:** "Using a standard find or query, you will not receive the rows which have a value in that column."
- **Phạm vi/phiên bản:** 1.x: `softRemove` không đụng hàng junction của many-to-many; `save()` với mảng quan hệ đặt tường minh giờ tính cả entity đã xoá mềm (https://typeorm.io/docs/releases/1.0/upgrading-from-0.3/#many-to-many-junction-rows-and-soft-deleted-entities).

## SRC-TYPEORM-13 · QueryBuilder: tham số `:name` chống SQL injection

- **Mục:** https://v0.typeorm.io/docs/query-builder/select-query-builder/#using-parameters-to-escape-data
- **Rule:** NEST-36
- **Diễn giải:**
  - `where("user.name = :name", { name })` là cách an toàn. Nối chuỗi `"… '" + name + "'"` mở đường cho SQL injection.
  - Không dùng cùng tên tham số cho hai giá trị khác nhau trong một query builder: giá trị sau đè giá trị trước.
  - Tham số chỉ thay được **giá trị**, không thay được tên cột/hướng sort trong `orderBy()`. Vì vậy `ORDER BY` lấy từ input phải qua map whitelist (kit suy ra; Postgres không hỗ trợ tham số cho identifier, SRC-NODEPG-4).
  - Escape `% _ \` trong `LIKE` là việc riêng: tham số hoá không xử lý ký tự đại diện (SRC-PG-8).
- **Trích:** "It's a parameter we used to prevent SQL injection."

## SRC-TYPEORM-14 · Cột `select: false` và `addSelect`; chỉ chọn field cần

- **Mục:** https://v0.typeorm.io/docs/query-builder/select-query-builder/#hidden-columns
- **Rule:** NEST-37, NEST-5
- **Diễn giải:**
  - Column option `select: false` (decorator reference `#column`) ẩn cột khỏi query chuẩn. Muốn lấy (vd. `password` lúc login) phải `addSelect("user.password")` tường minh.
  - `#partial-selection` và find option `select` (https://v0.typeorm.io/docs/working-with-entity-manager/find-options/#basic-options) cho phép chỉ lấy cột cần.
  - Trang hiệu năng: chọn đúng field cần bằng `select` để giảm bộ nhớ (https://v0.typeorm.io/docs/advanced-topics/performance-optimizing/#23-limit-fields-using-select).
- **Trích:** "you must use the addSelect function in order to retrieve the information from the column."
- **Phạm vi/phiên bản:** 1.x bỏ cú pháp mảng chuỗi `select: ["id","name"]`, chỉ còn object `select: { id: true }` (https://typeorm.io/docs/releases/1.0/upgrading-from-0.3/#string-based-select-removed).

## SRC-TYPEORM-15 · N+1: dùng join trong một query; lazy relation load khi truy cập

- **Mục:** https://v0.typeorm.io/docs/advanced-topics/performance-optimizing/#21-avoiding-the-n1-query-problem
- **Rule:** NEST-38, LG-26
- **Diễn giải:**
  - N+1 là khi hệ thống chạy thêm một query con cho **mỗi** dòng đã lấy. Docs khuyên `leftJoinAndSelect`/`innerJoinAndSelect` để gộp thành một query. Find option `relations` là shorthand của `leftJoinAndSelect` (find-options `#basic-options`).
  - Lazy relation (`https://v0.typeorm.io/docs/relations/eager-and-lazy-relations/#lazy-relations`) có kiểu `Promise` và **chỉ load khi truy cập**. `await user.posts` trong `map`/vòng lặp nghĩa là mỗi phần tử một query, tức N+1 (kit suy ra từ cơ chế).
  - Cách thay `IN (:...ids)` (NEST-38) là kỹ thuật chung; cú pháp mở rộng mảng `:...ids` có ở trang select-query-builder (`#adding-where-expression`).
- **Trích:** "The N+1 Query Problem occurs when the system executes too many sub-queries for each row of data retrieved."
- **Phạm vi/phiên bản:** 1.x tách thành trang riêng: https://typeorm.io/docs/performance-optimization/efficient-use-of-query-builder/. 1.x còn đổi `relations` với quan hệ `nullable: false` sang INNER JOIN (`upgrading-from-0.3/#nullable-false-now-uses-inner-join`).

## SRC-TYPEORM-16 · Đếm ở DB: `getCount`, `findAndCount`; `loadRelationCountAndMap` bị bỏ ở 1.0

- **Mục:** https://v0.typeorm.io/docs/query-builder/select-query-builder/#getting-a-count
- **Rule:** NEST-39
- **Diễn giải:**
  - `getCount()` trả số dòng query sẽ trả, dạng number, không load entity.
  - `findAndCount` (https://v0.typeorm.io/docs/working-with-entity-manager/repository-api/) trả `[entities, count]`; count **bỏ qua** `skip`/`take`, nên dùng cho phân trang. Bản QueryBuilder là `getManyAndCount()`.
  - Đếm quan hệ: 0.3 có `loadRelationCountAndMap()`/`@RelationCount`.
- **Trích:** "This will return the count as a number rather than an Entity result."
- **Phạm vi/phiên bản:** **TypeORM 1.0 xoá `@RelationCount` và `loadRelationCountAndMap()`**. Thay bằng `@VirtualColumn` với sub-query hoặc sub-query trong query builder (https://typeorm.io/docs/releases/1.0/upgrading-from-0.3/#relationcount-decorator-and-loadrelationcountandmap-removed). Gợi ý `loadRelationCountAndMap` trong NEST-39 chỉ đúng cho 0.3.

## SRC-TYPEORM-17 · `save` so với `update`: `save` ghi cả entity, `update` set đúng field truyền vào

- **Mục:** https://v0.typeorm.io/docs/working-with-entity-manager/repository-api/#repository-api
- **Rule:** NEST-40
- **Diễn giải:**
  - `save`: entity đã tồn tại thì update, chưa có thì insert. Property `undefined` bị bỏ qua (partial update).
  - `update(criteria, partial)`: chạy thẳng `UPDATE … SET <field truyền vào> WHERE …`, không load entity trước.
  - NEST-40 là kit suy ra. `save(entityĐọcTừTrước)` mang **giá trị cũ của mọi cột đã load**. Nếu người khác vừa đổi một cột, `save` thấy khác và ghi đè lại bằng giá trị cũ (lost update; cơ chế khoá xem PGTX). `update(id, { field })` chỉ đụng cột cần đổi.
  - Ngoại lệ: cần cascade quan hệ hoặc entity listener thì dùng `save` có chủ đích. `@BeforeUpdate`/`@AfterUpdate` chỉ chạy khi update qua `save` của repository/manager, không chạy với `update()` (https://v0.typeorm.io/docs/advanced-topics/listeners-and-subscribers/#beforeupdate).
- **Trích:** "update - Updates entities by entity id, ids or given conditions. Sets fields from supplied partial entity."

## SRC-TYPEORM-18 · Khoá bi quan (`pessimistic_write`) cần transaction; update có điều kiện đọc `affected`

- **Mục:** https://v0.typeorm.io/docs/query-builder/select-query-builder/#set-locking
- **Rule:** NEST-27
- **Diễn giải:**
  - QueryBuilder hỗ trợ optimistic và pessimistic lock: `.setLock("pessimistic_write")` (SELECT … FOR UPDATE). Find options có `lock: { mode: "pessimistic_write" }`, chỉ dùng được với `findOne`/`findOneBy` (https://v0.typeorm.io/docs/working-with-entity-manager/find-options/#basic-options).
  - Docs không ghi, nhưng mã nguồn ném `PessimisticLockTransactionRequiredError` ("An open transaction is required for pessimistic lock.") khi không có transaction (https://github.com/typeorm/typeorm/blob/0.3.28/src/error/PessimisticLockTransactionRequiredError.ts). Vì vậy lock phải chạy trong `manager` của transaction (NEST-22).
  - Conditional update: `UpdateResult.affected` là số dòng bị ảnh hưởng, nhưng **không phải driver nào cũng hỗ trợ** (https://github.com/typeorm/typeorm/blob/0.3.28/src/query-builder/result/UpdateResult.ts). Postgres có hỗ trợ.
  - Ngữ nghĩa khoá ở Postgres (FOR UPDATE, isolation) thuộc `postgresql-transactions.md` (PGTX).
- **Trích:** "QueryBuilder supports both optimistic and pessimistic locking."
- **Phạm vi/phiên bản:** 0.3 đã deprecate `pessimistic_partial_write` và `pessimistic_write_or_fail` để chuyển sang `onLocked`. 1.0 xoá hẳn: dùng `pessimistic_write` + `setOnLocked("skip_locked" | "nowait")` (`upgrading-from-0.3/#deprecated-lock-modes-removed`).

## SRC-TYPEORM-19 · `undefined`/`null` trong `where` của `find*` bị bỏ qua: query trả mọi dòng (0.3)

- **Mục:** https://v0.typeorm.io/docs/data-source/null-and-undefined-handling/#default-behavior
- **Rule:** NEST-18, NEST-8
- **Diễn giải:**
  - Ở 0.3, mặc định giá trị `null` và `undefined` trong `where` của API cấp cao bị **bỏ qua**. `findOneBy({ id: undefined })` trả dòng đầu tiên của bảng; `findBy({ userId: null })` trả **mọi dòng**.
  - Phạm vi: các thao tác find, method của repository, và method `update`/`delete`/`softDelete`/`restore` của EntityManager. QueryBuilder (`.where()`) không bị ảnh hưởng.
  - Hệ quả cho NEST-18 (kit suy ra): điều kiện sở hữu `where: { userId: user?.id }` mà `user` thiếu thì thành query không lọc, lộ dữ liệu người khác. Hệ quả cho NEST-8: `null` lọt validation vào `where`/`update` cũng bị bỏ qua âm thầm.
  - Cấu hình được bằng `invalidWhereValuesBehavior` (`'ignore'` mặc định, `'sql-null'`, `'throw'`).
- **Trích:** "calling Repository.findOneBy({ id: undefined }) returns the first row from the table"
- **Phạm vi/phiên bản:** **1.0 đổi mặc định thành `throw`** cho cả `null` và `undefined` (https://typeorm.io/docs/releases/1.0/upgrading-from-0.3/#invalidwherevaluesbehavior-default-changed-to-throw). Trên 0.3, rủi ro trên vẫn còn trừ khi dự án tự cấu hình.

## SRC-TYPEORM-20 · Nâng cấp 0.3 → 1.0: thay đổi ảnh hưởng tới rule

- **Mục:** https://typeorm.io/docs/releases/1.0/upgrading-from-0.3/#nestjs
- **Rule:** NEST-39, NEST-27, NEST-37, NEST-22
- **Diễn giải:**
  - `@nestjs/typeorm` v10 và v11.0.0 vẫn đăng ký class `Connection` đã bị xoá nên crash lúc khởi động với TypeORM 1.x. Cần `@nestjs/typeorm` ≥ 11.0.1.
  - Bỏ `loadRelationCountAndMap`/`@RelationCount` (SRC-TYPEORM-16); bỏ lock mode deprecated (SRC-TYPEORM-18); bỏ `select` dạng mảng chuỗi (SRC-TYPEORM-14); `invalidWhereValuesBehavior` mặc định `throw` (SRC-TYPEORM-19).
  - Khi review, đọc version `typeorm` trong `package.json` trước khi gợi ý API (kit).
- **Trích:** "@nestjs/typeorm v10 and v11.0.0 attempt to register the removed Connection class and will crash at startup."

## SRC-TYPEORM-21 · Kiểu cột: `decimal`/`numeric` có `precision`/`scale`; `bigint` map sang string

- **Mục:** https://v0.typeorm.io/docs/entity/entities/#column-options
- **Rule:** NEST-33
- **Diễn giải:**
  - Cột `decimal` (exact numeric) khai `precision` (tổng số chữ số) và `scale` (số chữ số sau dấu phẩy).
  - Mục column types (`#column-types`): `bigint` không vừa kiểu `number` nên được map sang **string**.
  - node-postgres đổi sang string mọi kiểu DB không có type parser đăng ký (https://node-postgres.com/features/types#strings-by-default). Trong thực tế `numeric` về app dạng string. Code cộng trừ tiền phải xử lý chuỗi/decimal, không ép `Number` (kit suy ra).
  - Postgres hỗ trợ `timestamptz` (https://typeorm.io/docs/drivers/postgres/#column-types-for-postgres).
- **Trích:** "bigint column type, used in SQL databases, doesn't fit into the regular number type and maps property to a string instead."
- **Phạm vi/phiên bản:** Driver postgres 1.x có option `parseInt8` để parse `int8` thành number; docs cảnh báo mất chính xác khi vượt 2^53.
