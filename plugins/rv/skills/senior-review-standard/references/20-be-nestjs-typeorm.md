# 20. Backend NestJS + TypeORM (NEST-x)

Tổng quát hoá từ `CODE_REVIEW_BASELINE.md` (L-1..L-10, A-1..A-21) và các lỗi thật gặp khi review intern. Nếu project context có baseline riêng thì trích ID của baseline đó. Bảng ánh xạ ở cuối file.

## Tầng và module

| ID | Quy tắc | Mức |
|---|---|---|
| NEST-1 | Controller mỏng: nhận input, gọi service, trả kết quả. Không inject Repository/DataSource, không gọi SDK ngoài, không chứa if nghiệp vụ | 🟠 |
| NEST-2 | Service không phụ thuộc HTTP (`Request`, `Response`, `@Res()`); nhận DTO/primitive, trả dữ liệu hoặc ném exception nghiệp vụ | 🟡–🟠 |
| NEST-3 | SDK/hạ tầng (mail, storage, payment, Redis) bọc trong service ở `services/` hoặc module infra, feature chỉ inject wrapper | 🟡 |
| NEST-4 | Module import module **sở hữu** provider, không khai báo lại provider của module khác trong `providers` (tạo instance thứ 2) | 🟠 |
| NEST-5 | Response trả qua mapper/DTO response, không trả entity trần (lộ `password`, `deletedAt`, quan hệ) | 🟠 (🔴 nếu lộ password/token) |

## Input & validation

| ID | Quy tắc | Kịch bản lỗi | Mức |
|---|---|---|---|
| NEST-6 | Body/query là **class** DTO có class-validator; `ValidationPipe` global có `whitelist: true`, `transform: true` | Interface không validate runtime, field lạ lọt vào entity | 🟠 |
| NEST-7 | Path param có pipe đúng kiểu: `ParseUUIDPipe` cho uuid, `ParseIntPipe` cho số | `GET /users/abc` → Postgres báo `invalid input syntax for type uuid` → 500 | 🟠 |
| NEST-8 | `@IsOptional()` **cho qua cả `null`**. Field không được null (cột NOT NULL, hoặc PATCH "không gửi = giữ nguyên") cần `@ValidateIf((_, v) => v !== undefined)` hoặc `@IsNotEmpty()`/`@IsDefined()` phù hợp | PATCH `{ "name": null }` → ghi null vào NOT NULL → 500 | 🟠 |
| NEST-9 | Query số/boolean/nested: `@Type(() => Number)`, `@Transform` cho boolean, `@ValidateNested` + `@Type(() => Dto)` | `limit=abc` thành `NaN`; `active=false` là chuỗi truthy | 🟠 |
| NEST-10 | Phân trang có `@Min`/`@Max` cho `limit`, sort field qua whitelist (`@IsIn`) và map sang cột | `limit=100000`; `sort=password` | 🟠 |
| NEST-11 | Chuẩn hoá input trùng lặp được (email lower-case, mã upper-case, `trim`) bằng `@Transform` ở DTO, một chỗ | `A@x.com` và `a@x.com` thành 2 tài khoản | 🟡–🟠 |
| NEST-12 | Message validator là **mã lỗi** theo registry (nếu dự án quy định), không phải câu văn | FE không map được lỗi | 🟡 |

## HTTP contract

| ID | Quy tắc | Mức |
|---|---|---|
| NEST-13 | Status code khớp contract. `@Post()` mặc định **201**: endpoint POST mà contract ghi 200 (login, action, reset) phải `@HttpCode(HttpStatus.OK)`. `meta.code` trong envelope phải khớp HTTP status thật | 🟠 |
| NEST-14 | Lỗi nghiệp vụ ném exception chuẩn của dự án (mã + HTTP status + `extraInfo`/`field` khi lỗi gắn với field), để filter global định dạng; không `return { error }`. Nest ≥ 12: có thể dùng `errorCode` của `HttpExceptionOptions` thay vì nhét mã vào message | 🟠 |
| NEST-15 | Lỗi DB dự đoán được chuyển thành mã nghiệp vụ: unique violation (`23505`) → mã "đã tồn tại" theo đúng tên constraint; FK violation (`23503`) → "không tồn tại"/"đang được dùng" | 🟠 |
| NEST-16 | Swagger (`@ApiTags`, `@ApiResponse`, `@ApiProperty`) cập nhật theo endpoint/DTO mới nếu dự án dùng Swagger. Dự án bật CLI plugin `@nestjs/swagger` (`nest-cli.json` → `plugins`) thì `@ApiProperty` tự sinh, thiếu không phải lỗi | 🟡 |

## Auth

| ID | Quy tắc | Mức |
|---|---|---|
| NEST-17 | Route mới có guard/decorator auth đúng (hoặc `@Public()` có chủ đích nếu auth global) | 🔴 |
| NEST-18 | Danh tính từ `@CurrentUser()`/`req.user`; query luôn kèm điều kiện sở hữu/tenant. Bẫy TypeORM 0.3: `undefined`/`null` trong `where` bị **bỏ qua** (`findOneBy({ id: undefined })` trả dòng đầu tiên, `where: { userId: user?.id }` thiếu user thì trả dữ liệu mọi người); cấu hình `invalidWhereValuesBehavior: { undefined: 'throw', null: 'throw' }` (mặc định từ TypeORM 1.0) | 🔴 |
| NEST-19 | Khoá/xoá/đổi role/đổi mật khẩu → thu hồi refresh token/phiên + xoá cache quyền; guard kiểm trạng thái tài khoản mỗi request nếu dự án yêu cầu | 🟠 |
| NEST-20 | Login: so mật khẩu **trước** khi báo trạng thái tài khoản (khoá/chưa kích hoạt); thông báo không phân biệt email tồn tại hay không | 🟠 |
| NEST-21 | OTP/token reset: `crypto.randomInt`/`randomBytes`, lưu hash, có TTL, đếm sai, `@Throttle` riêng | 🟠 |

## Transaction

| ID | Quy tắc | Mức |
|---|---|---|
| NEST-22 | Ghi ≥ 2 bảng trong 1 nghiệp vụ → transaction. Trong transaction **mọi** thao tác dùng `manager`/`queryRunner.manager` của transaction đó, không dùng repository inject | 🔴 |
| NEST-23 | `QueryRunner`: `connect → startTransaction → try { … commit } catch { rollback; throw } finally { release }`. Ưu tiên `dataSource.transaction(async (manager) => …)` cho gọn | 🔴 nếu thiếu `release` |
| NEST-24 | Không `catch → return null` bên trong transaction (nuốt lỗi → commit dữ liệu thiếu) | 🔴 |
| NEST-25 | Gọi API ngoài chậm **trước** khi mở transaction; side effect không rollback được (mail, socket, push, xoá cache, thu hồi token Redis) **sau** commit. Sự kiện không được mất (thanh toán, đồng bộ kho): "commit rồi publish" vẫn mất nếu process chết giữa hai bước, cần transactional outbox | 🟠–🔴 |
| NEST-26 | Không `Promise.all` nhiều lệnh trên cùng một `queryRunner`/`manager` (kit suy ra: QueryRunner giữ đúng một connection, lệnh của transaction phải tuần tự trên cùng client) | 🟠 |
| NEST-27 | Cần đọc-rồi-ghi an toàn: `lock: { mode: 'pessimistic_write' }` trong transaction, hoặc conditional update + kiểm `affected` | 🟠 |

## Entity & migration (bán kính lớn, đọc kỹ)

| ID | Quy tắc | Kịch bản lỗi | Mức |
|---|---|---|---|
| NEST-28 | Migration chỉ chứa thay đổi **thuộc ticket**. Lệnh `DROP CONSTRAINT`/`DROP INDEX`/`ALTER` trên bảng không liên quan là dấu hiệu **drift** | `migration:generate` sinh DROP FK/CHECK của bảng khác vì ràng buộc đó viết tay bằng SQL mà entity không khai báo. Chạy xong mất cascade, cột nhận giá trị bất kỳ | 🔴 |
| NEST-29 | Mọi ràng buộc trong DB phải **khai báo ở entity** (`@Check`, `@Index`, `@Unique`, quan hệ + `onDelete`) để `migration:generate` không sinh lệnh xoá. Kiểm trong CI bằng `migration:generate <path> --check` (exit 0 khi không có thay đổi; `--dryrun` exit 1 khi không có thay đổi nên không dùng để kiểm được). Index TypeORM không biểu diễn được (biểu thức, `pg_trgm`) tạo tay trong migration và khai `@Index("TÊN", { synchronize: false })`, không phải drift | Lần generate sau lại DROP | 🔴 |
| NEST-30 | `down()` đối xứng với `up()`; nếu không khôi phục được dữ liệu thì comment rõ | Revert để lại schema lệch | 🟠 |
| NEST-31 | Thêm CHECK/NOT NULL/unique trên bảng đã có dữ liệu: migration làm sạch/backfill dữ liệu trước, hoặc `ADD CONSTRAINT … NOT VALID` → làm sạch → `VALIDATE CONSTRAINT` cho bảng lớn (NOT NULL dạng này từ PostgreSQL 18) | Migration lỗi trên môi trường có dữ liệu | 🟠 |
| NEST-32 | Cột FK có index (Postgres không tự tạo); index theo pattern truy vấn thật | List/đếm theo FK quét toàn bảng | 🟡 |
| NEST-33 | Mốc thời gian (instant) dùng `timestamptz` (ngày thuần dùng `date`; giờ địa phương trừu tượng như lịch hẹn lưu kèm time zone là ngoại lệ); tiền dùng `numeric` + xử lý chuỗi/decimal, không `float` | | 🟠 |
| NEST-34 | Không `synchronize: true` ngoài local; không sửa migration đã chạy ở môi trường chung, tạo migration mới | | 🔴 |
| NEST-35 | Xoá mềm (`@DeleteDateColumn`): query nghiệp vụ tự lọc (TypeORM `find` và QueryBuilder trên entity tự lọc; `withDeleted` và SQL thô qua `query()` thì không); FK không kích hoạt khi xoá mềm nên ràng buộc "còn dữ liệu con" phải kiểm ở service | | 🟠 |

## Truy vấn

| ID | Quy tắc | Mức |
|---|---|---|
| NEST-36 | QueryBuilder dùng tham số `:param`; `ORDER BY` qua map whitelist; `LIKE` escape `% _ \` | 🔴 nếu injection |
| NEST-37 | `select` tường minh, không select `password`; quan hệ chỉ lấy cột cần (`leftJoin` + `addSelect`) | 🟠 |
| NEST-38 | Không N+1: không query trong vòng lặp, không lazy relation trong `map`; dùng join hoặc `IN (:...ids)` | 🟠 |
| NEST-39 | Đếm/tổng ở DB (`getManyAndCount`/`findAndCount`, `COUNT`, `loadRelationCountAndMap` với TypeORM 0.3; từ 1.0 dùng `@VirtualColumn` hoặc sub-query), không load hết về app | 🟠 |
| NEST-40 | `update(id, partial)` cho đúng cột cần đổi thay vì `save(entityĐọcTừTrước)` (ghi đè cột người khác vừa đổi). Dự án dựa vào entity listener (`@BeforeUpdate`) hoặc cascade thì `save` là chủ ý: `update()` không chạy listener, không cascade | 🟡–🟠 |

## Redis & cache

| ID | Quy tắc | Mức |
|---|---|---|
| NEST-41 | Key sinh từ một hàm/const chung (`RedisKeys.refresh(id, jti)`), không ghép chuỗi tay ở nhiều nơi | 🟡 (🟠 nếu đã sai key) |
| NEST-42 | Mọi key có TTL, đơn vị thống nhất | 🟠 |
| NEST-43 | Không `KEYS pattern` trên đường request; dùng `SCAN` hoặc lưu key tường minh | 🟠 |
| NEST-44 | Thao tác atomic khi cần (`DEL` trả 1 để chống dùng lại refresh token; `SET NX PX` cho lock; Lua compare-and-delete hoặc `DELEX … IFEQ` (Redis ≥ 8.4) để nhả lock). `SET NX` trên một instance không an toàn qua failover: lock bảo vệ tiền/tồn kho phải nêu giới hạn này | 🟠 |
| NEST-45 | Redis lỗi ở đường cache không làm sập request (fallback DB); ở đường bảo mật (thu hồi token) thì phải quyết định có chủ đích | 🟡–🟠 |

## Log, config

| ID | Quy tắc | Mức |
|---|---|---|
| NEST-46 | Dùng `Logger` (hoặc pino của dự án) có context, không `console.*` | 🟡 |
| NEST-47 | Không log password/OTP/token/mật khẩu tạm; thêm field nhạy cảm mới vào danh sách redact. Redact chỉ che property của object: không nội suy token/OTP vào chuỗi message hay error message | 🟠 |
| NEST-48 | Env mới: thêm vào schema validate khi boot (Joi/zod; Nest 12 nhận Standard Schema, Joi phải ≥ 18 và option chuyển vào `validationOptions.libraryOptions`) + `.env.example`; đọc qua `ConfigService` typed; không hard-code URL/secret | 🟠 |
| NEST-49 | Endpoint test/debug chỉ đăng ký theo môi trường | 🔴 |

## Test (bổ sung TST-x)

- `Test.createTestingModule` + `getRepositoryToken(Entity)` + mock dùng chung của dự án.
- Transaction: lỗi giữa chừng → `rollbackTransaction` và `release` được gọi, side effect **không** chạy.
- Guard: token thu hồi, tài khoản khoá, sai role.
- Ít nhất 1 e2e chứng minh DTO validation + guard qua HTTP khi thêm endpoint quan trọng.

## Ánh xạ sang `CODE_REVIEW_BASELINE.md`

| NEST | Baseline | NEST | Baseline |
|---|---|---|---|
| 1–3 | §3, L-7.1 | 22–27 | L-5.1–L-5.10, A-2, A-3, A-4 |
| 5, 37 | L-9.3 | 27, LG-14 | L-3.4, A-6 |
| 6, 9 | L-1.1, L-1.3 | 36 | L-9.2 |
| 7 | L-1.4 | 38–39 | L-9.4, L-9.5 |
| 10 | L-1.5, A-15 | 41–45 | L-6.1–L-6.6, A-9, A-10 |
| 12, 14 | L-1.2, L-8.1, L-8.2 | 46–47 | L-8.4, L-8.5, A-14 |
| 17–19 | L-2.1–L-2.6 | 48 | L-10.4 |
| 21 | A-19 | 49 | A-8 |
| 34 | L-9.6 | 33 | L-10.1, L-10.2 |

## Nguồn và phiên bản

- NestJS docs: Pipes, Validation, Exception filters, Guards — https://docs.nestjs.com/pipes · https://docs.nestjs.com/application/validation · https://docs.nestjs.com/exception-filters
- class-validator: `@IsOptional` bỏ qua cả `null` và `undefined` (NEST-8) — https://github.com/typestack/class-validator#validation-decorators
- TypeORM: Migrations, Transactions — docs 0.3 ở https://v0.typeorm.io, docs 1.x ở https://typeorm.io/docs
- PostgreSQL: Postgres không tự tạo index cho cột FK (NEST-32) — https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-FK
- Redis: `KEYS` là O(N), không dùng trên production (NEST-43) — https://redis.io/docs/latest/commands/keys/
- `CODE_REVIEW_BASELINE.md` (nội bộ): L-1..L-10, A-1..A-21.
- **Phiên bản:** viết cho NestJS 10/11 + TypeORM 0.3. NestJS 9 trở xuống hoặc TypeORM 0.2 (API `getRepository`, `Connection`): đối chiếu lại cú pháp trước khi báo.
  - NestJS **12**: `errorCode` trong `HttpException`, `ConfigModule` nhận Standard Schema.
  - TypeORM **1.x**: bỏ `loadRelationCountAndMap`/`@RelationCount`, `invalidWhereValuesBehavior` mặc định `throw`, cần `@nestjs/typeorm` ≥ 11.0.1.
  - Chi tiết từng khác biệt: `node scripts/sources.mjs lookup <RULE>`.
