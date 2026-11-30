# NestJS documentation (docs.nestjs.com)

- **Loại:** docs chính thức
- **Tác giả/đơn vị:** Kamil Myśliwiec và NestJS core team
- **License:** MIT (repo `nestjs/docs.nestjs.com`)
- **Phiên bản đối chiếu:** NestJS 12.x (docs hiện hành, `@nestjs/core` 12.6.3 lúc đọc). Đối chiếu NestJS 11 qua nhánh `11.0.0` của repo docs (bản xem trên web: `docs.nestjs.com/v11/...`). Từ v12 nhiều trang đổi đường dẫn: `/techniques/validation` → `/application/validation`, `/techniques/database` → `/data/typeorm`, `/techniques/configuration` → `/application/configuration`, `/techniques/logger` → `/application/logger`, `/techniques/serialization` → `/application/serialization`.
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://docs.nestjs.com

## SRC-NEST-1 · Controller nhận request, việc phức tạp giao cho provider

- **Mục:** https://docs.nestjs.com/providers#providers
- **Rule:** NEST-1, NEST-3
- **Diễn giải:**
  - Docs định vai: controller xử lý HTTP request, còn logic (lưu trữ, truy xuất, nghiệp vụ) nằm trong service (provider) được inject qua constructor. Ví dụ `CatsService` "encapsulates application logic".
  - Việc cấm inject Repository/DataSource vào controller và cấm gọi SDK ngoài trong controller (NEST-1) là kit suy ra từ cách chia vai này. Docs không cấm thẳng.
  - NEST-3 (bọc SDK/hạ tầng trong một service wrapper) cũng là kit suy ra: provider là đơn vị DI, nên SDK bọc trong provider thì thay hoặc mock được khi test.
- **Trích:** "Controllers should handle HTTP requests and delegate more complex tasks to providers."
- **Phạm vi/phiên bản:** Câu này có trong docs v10, v11 và v12.

## SRC-NEST-2 · `@Res()` (library-specific): phụ thuộc nền tảng và mất tính năng Nest

- **Mục:** https://docs.nestjs.com/controllers#library-specific-approach
- **Rule:** NEST-2, NEST-13
- **Diễn giải:**
  - Inject `@Res()` cho toàn quyền với response object, nhưng code bị **phụ thuộc nền tảng** (Express và Fastify có API khác nhau) và khó test hơn vì phải mock response.
  - Dùng `@Res()` thì mất tương thích với interceptor và `@HttpCode()`/`@Header()`. Muốn vừa set cookie/header vừa để Nest lo phần còn lại thì dùng `@Res({ passthrough: true })`.
  - NEST-2 (service không nhận `Request`/`Response`) là kit suy ra: lý do "phụ thuộc nền tảng, khó test" áp dụng mạnh hơn nữa khi object HTTP lọt xuống tầng service.
- **Trích:** "The main disadvantage is that your code becomes platform-dependent"

## SRC-NEST-3 · Shared module: export provider, đừng đăng ký lại ở module khác

- **Mục:** https://docs.nestjs.com/modules#shared-modules
- **Rule:** NEST-4
- **Diễn giải:**
  - Module mặc định là singleton. Module sở hữu provider thì `exports` nó; module khác `imports` module đó và dùng chung **một** instance.
  - Khai báo lại cùng service trong `providers` của từng module vẫn chạy, nhưng mỗi module có instance riêng. Docs nêu hệ quả: tốn bộ nhớ, state không nhất quán nếu service giữ state.
- **Trích:** "each module would then get its own separate instance of the service."
- **Phạm vi/phiên bản:** Như nhau ở v10–v12.

## SRC-NEST-4 · Serialization: loại `password` khỏi response bằng `@Exclude` + `ClassSerializerInterceptor`

- **Mục:** https://docs.nestjs.com/application/serialization#exclude-properties
- **Rule:** NEST-5, NEST-37
- **Diễn giải:**
  - `ClassSerializerInterceptor` gọi `instanceToPlain()` trên giá trị handler trả về. Ví dụ của docs đánh `@Exclude()` cho `password` của entity để field này không bao giờ ra response.
  - Interceptor chỉ có tác dụng khi handler trả về **instance của class** có decorator. Trả object literal hoặc kết quả `getRawMany()` thì `@Exclude` không chạy (kit suy ra từ cơ chế `instanceToPlain`).
  - Mapper/DTO response riêng (NEST-5) là lựa chọn của kit. Docs đưa serialization interceptor như một cách tương đương để kiểm soát output.
- **Phạm vi/phiên bản:** v12 có thêm `StandardSchemaSerializerInterceptor`, định hình response bằng schema Zod/Valibot/ArkType (https://docs.nestjs.com/migration-guide#standard-schema-serialization). v10/v11 chỉ có `ClassSerializerInterceptor` (trang cũ `/techniques/serialization`).

## SRC-NEST-5 · DTO phải là class, không phải interface/type

- **Mục:** https://docs.nestjs.com/controllers#request-payloads
- **Rule:** NEST-6
- **Diễn giải:**
  - Interface TypeScript bị xoá khi transpile, nên Nest không tham chiếu được lúc runtime. Pipe (gồm `ValidationPipe`) cần metatype của class.
  - Trang validation (`#auto-validation`) bổ sung hai điểm. `ValidationPipe` không validate được DTO khai báo bằng generic hoặc interface. Import DTO bằng `import type` cũng làm mất metadata, vì import type bị xoá lúc runtime.
- **Trích:** "TypeScript interfaces, by contrast, are removed during transpilation, so Nest can't reference them at runtime."

## SRC-NEST-6 · `ValidationPipe`: `whitelist` lọc field lạ, `forbidNonWhitelisted` báo lỗi

- **Mục:** https://docs.nestjs.com/application/validation#stripping-properties
- **Rule:** NEST-6
- **Diễn giải:**
  - `whitelist: true`: property không có decorator class-validator nào bị gỡ khỏi DTO kết quả.
  - Thêm `forbidNonWhitelisted: true` thì request có field lạ bị trả lỗi, không lọc âm thầm.
  - `#auto-validation`: bind `ValidationPipe` ở cấp ứng dụng (`useGlobalPipes` hoặc `APP_PIPE`) để mọi endpoint được bảo vệ.
  - Cần nhớ: property chỉ có kiểu TypeScript mà **không có decorator** cũng bị `whitelist` gỡ (kit suy ra từ định nghĩa, cũng là lỗi hay gặp khi thêm field mới).
- **Trích:** "properties without any decorator in the validation class are removed."

## SRC-NEST-7 · `transform: true`: chuyển payload thành instance DTO và ép kiểu param

- **Mục:** https://docs.nestjs.com/application/validation#transform-payload-objects
- **Rule:** NEST-6, NEST-9
- **Diễn giải:**
  - Không bật `transform`, handler nhận plain object, không phải instance DTO.
  - Bật `transform`, `ValidationPipe` còn ép kiểu nguyên thuỷ cho `@Param`/`@Query` theo kiểu khai báo trên chữ ký hàm, ví dụ `id: number`.
  - Path và query param **luôn đến dạng chuỗi**. Mục `#explicit-conversion`: tắt auto-transform thì ép kiểu bằng `ParseIntPipe`/`ParseBoolPipe`.
  - Property lồng trong DTO cần `@Type()` (SRC-CV-8). Với boolean từ query, `@Type(() => Boolean)` biến `"false"` thành `true`, nên NEST-9 dùng `@Transform` (kit suy ra từ class-transformer).
- **Trích:** "Path parameters and query parameters always arrive as strings."

## SRC-NEST-8 · Query param đến dạng chuỗi, annotation `number` không tự ép kiểu

- **Mục:** https://docs.nestjs.com/controllers#query-parameters
- **Rule:** NEST-9, NEST-10
- **Diễn giải:**
  - `GET /cats?age=2` cho `age === '2'` dù tham số khai báo `age: number`. Muốn số thì dùng pipe như `ParseIntPipe`, hoặc `ValidationPipe` có transform.
  - Phần giới hạn `limit` và whitelist sort field (NEST-10) là kit suy ra. Docs chỉ nêu rằng giá trị query không đáng tin về kiểu.
- **Trích:** "Query parameter values arrive as strings, and the number type annotation alone doesn't convert them."
- **Phạm vi/phiên bản:** Câu này có ở docs v12. Docs v11 nói cùng ý ở `techniques/validation.md`: mọi path và query param "comes over the network as a `string`".

## SRC-NEST-9 · `ParseUUIDPipe`: param sai định dạng bị chặn trước handler

- **Mục:** https://docs.nestjs.com/pipes#binding-pipes
- **Rule:** NEST-7
- **Diễn giải:**
  - Pipe `Parse*` bind ở param bảo đảm một trong hai kết cục: handler nhận đúng kiểu, hoặc exception (400) được ném **trước khi** handler chạy.
  - Ví dụ docs: `@Param('uuid', new ParseUUIDPipe()) uuid: string`. Pipe dùng được cho route param, query và body value.
  - Không có pipe thì chuỗi sai định dạng đi thẳng xuống Postgres. Postgres báo `22P02 invalid_text_representation` (SRC-PG-11); filter mặc định của Nest biến lỗi không phải `HttpException` thành 500 (SRC-NEST-12).
- **Phạm vi/phiên bản:** v12: mặc định nhận UUID mọi version (1–8, Nil, Max). Từ v12.1.2, option `version` nhận cả số và `'all'`. v10/v11 có `ParseUUIDPipe` với option `version` dạng chuỗi.

## SRC-NEST-10 · Cảnh báo: `@IsOptional()` cho qua cả `null`

- **Mục:** https://docs.nestjs.com/application/validation#auto-validation
- **Rule:** NEST-8
- **Diễn giải:**
  - `@IsOptional()` bỏ qua các validator khác của property khi giá trị là `null`, không chỉ `undefined`. Body `{"title": null}` qua validation và `null` có thể xuống DB.
  - Docs khuyên dùng `@ValidateIf((_, value) => value !== undefined)` **thay** `@IsOptional()`, kèm các validator khác của property, cho field được phép bỏ trống nhưng không được null. Đây đúng là cách NEST-8 đề xuất.
- **Trích:** "@IsOptional() skips a property's other validators when its value is null, not only when it's undefined."
- **Phạm vi/phiên bản:** Cảnh báo này chỉ có trong docs v12. Docs v11 (nhánh `11.0.0`, `techniques/validation.md`) không nhắc. Hành vi là của class-validator nên v10/v11 cũng vậy (SRC-CV-1).

## SRC-NEST-11 · Status code mặc định: 200, riêng POST là 201; đổi bằng `@HttpCode`

- **Mục:** https://docs.nestjs.com/controllers#status-code
- **Rule:** NEST-13
- **Diễn giải:**
  - Handler trả 200 mặc định, trừ `@Post()` trả 201. Đổi ở cấp handler bằng `@HttpCode(...)`.
  - Status phụ thuộc điều kiện thì dùng `@Res()` hoặc ném exception (SRC-NEST-2, SRC-NEST-12).
  - Phần `meta.code` trong envelope phải khớp HTTP status là quy ước dự án (kit), docs không nói.
- **Trích:** "the default response status code is 200, except for POST requests, which default to 201."

## SRC-NEST-12 · Exceptions layer: `HttpException` và lỗi lạ thành 500

- **Mục:** https://docs.nestjs.com/exception-filters#exception-filters
- **Rule:** NEST-14, NEST-15
- **Diễn giải:**
  - Filter global có sẵn xử lý `HttpException` và lớp con. Lỗi không nhận ra (không phải `HttpException`), như `QueryFailedError` của TypeORM, thành 500 `"Internal server error"`.
  - `#throwing-standard-exceptions`, `#built-in-http-exceptions`: ném exception chuẩn để có response HTTP chuẩn. `#custom-exceptions`: exception riêng của dự án nên kế thừa `HttpException` để filter tự nhận.
  - NEST-15 (bắt `23505`/`23503` rồi đổi sang mã nghiệp vụ) là kit suy ra: không đổi thì lỗi DB dự đoán được rơi vào nhánh 500 ở trên.
  - `return { error }` thay vì ném (NEST-14) đi vòng qua exceptions layer, nên trả 200/201 kèm lỗi. Đây là kit suy ra.
- **Trích:** "When an exception is unrecognized (it is neither an HttpException nor a class that inherits from HttpException)"
- **Phạm vi/phiên bản:** Từ v12.2, lỗi kiểu `http-errors` có `expose: false` trả reason phrase chuẩn thay vì message.

## SRC-NEST-13 · Mã lỗi máy đọc được: `errorCode` trong `HttpExceptionOptions` (v12)

- **Mục:** https://docs.nestjs.com/exception-filters#machine-readable-error-codes
- **Rule:** NEST-12, NEST-14
- **Diễn giải:**
  - Nhiều lỗi khác nhau cùng là 400 khiến client phải parse message. Docs khuyên truyền `errorCode` (định danh ổn định) qua options. Nest serialize nó vào body.
  - Khác `cause` (chỉ để log, không bao giờ serialize), `errorCode` là để client dùng.
  - Đây là cơ sở docs cho NEST-12 (message là mã lỗi, không phải câu văn). Registry mã lỗi là quy ước của dự án.
- **Trích:** "It is a stable, machine-readable identifier that is serialized into the response body"
- **Phạm vi/phiên bản:** `errorCode` mới có từ **NestJS 12** (https://docs.nestjs.com/migration-guide#machine-readable-error-codes). v10/v11 không có. Ở đó dự án tự đặt mã trong response object của exception hoặc dùng filter riêng.

## SRC-NEST-14 · OpenAPI: `@ApiProperty` cho DTO, `@ApiResponse` cho response

- **Mục:** https://docs.nestjs.com/openapi/types-and-parameters#types-and-parameters
- **Rule:** NEST-16
- **Diễn giải:**
  - `SwaggerModule` đọc `@Body()`, `@Query()`, `@Param()`, `@Headers()` để sinh tài liệu. Property của class DTO **không hiện** trong model nếu không có `@ApiProperty()`, trừ khi dùng CLI plugin.
  - `https://docs.nestjs.com/openapi/operations#responses`: khai báo response bằng `@ApiResponse()` hoặc các shorthand `@ApiOkResponse()`, `@ApiCreatedResponse()`…; `#tags`: `@ApiTags()`.
  - Dự án bật CLI plugin `@nestjs/swagger` thì thiếu `@ApiProperty` không phải lỗi. Kiểm `nest-cli.json` trước khi báo (kit suy ra).
- **Trích:** "To make the class properties visible to the SwaggerModule, either annotate them with the @ApiProperty() decorator or use the CLI plugin"

## SRC-NEST-15 · Guard toàn cục: mọi route cần đăng nhập, route mở đánh `@Public()`

- **Mục:** https://docs.nestjs.com/security/authentication#register-the-authentication-module
- **Rule:** NEST-17
- **Diễn giải:**
  - `@nestjs/authentication` đăng ký một guard global. Từ đó mọi route cần user đã đăng nhập, ai khác nhận 401. Route phải mở (health check, catalog) đánh `@Public()`.
  - `https://docs.nestjs.com/guards#binding-guards`: guard có thể gắn ở controller, method hoặc global (`useGlobalGuards()` hoặc provider `APP_GUARD`).
  - Production checklist (`#production-checklist`): `@nestjs/authorization` từ chối handler không khai báo check nào và tính `@Public()` là một check.
- **Trích:** "every route requires a signed-in user and answers 401 Unauthorized to anyone else."
- **Phạm vi/phiên bản:** `@nestjs/authentication`/`@nestjs/authorization` là package của docs v12. Với v10/v11, mẫu tương đương là guard JWT đăng ký `APP_GUARD` + decorator `@Public()` đọc bằng `Reflector`: https://docs.nestjs.com/v11/security/authentication#enable-authentication-globally (nhánh `11.0.0`, heading "Enable authentication globally").

## SRC-NEST-16 · Lấy user hiện tại từ context; lọc danh sách theo chủ sở hữu ngay trong query

- **Mục:** https://docs.nestjs.com/security/authorization#check-orders-record-by-record
- **Rule:** NEST-18
- **Diễn giải:**
  - Ví dụ docs: đơn hàng thuộc khách qua `userId`. Policy cho xem khi `order.userId === user.id` hoặc user là staff.
  - Với danh sách, docs **lọc trong database** thay vì tải hết rồi kiểm từng dòng. Tải hết rồi lọc vừa lấy thừa dữ liệu vừa làm hỏng phân trang.
  - `https://docs.nestjs.com/security/authentication#read-the-current-user`: user lấy bằng `@CurrentUser()` hoặc `AuthenticationContext`, không truyền từ client. `https://docs.nestjs.com/custom-decorators#param-decorators`: mẫu `@User()` đọc `request.user`.
  - Lấy `userId` từ body/query thay vì từ context là IDOR. Đây là kit suy ra; xem thêm nguồn OWASP do agent bảo mật phụ trách.
- **Trích:** "Checking each row after loading all of them would fetch too much and break pagination."
- **Phạm vi/phiên bản:** `@CurrentUser()` là decorator của `@nestjs/authentication` (v12). v10/v11 dùng custom decorator đọc `request.user` như trang custom-decorators.

## SRC-NEST-17 · Đăng nhập: không để lộ email nào đã đăng ký

- **Mục:** https://docs.nestjs.com/security/authentication#add-sign-up-and-sign-in
- **Rule:** NEST-20
- **Diễn giải:**
  - `verify()` mẫu luôn chạy so khớp hash. Không có tài khoản thì so với một **dummy hash**, nên email không tồn tại và sai mật khẩu tốn cùng thời gian, cùng câu trả lời (`null`).
  - Trạng thái tài khoản (vd. `emailVerified`) chỉ xét **sau** khi mật khẩu đúng. Docs có ví dụ trả 403 `email_unverified` cho user đã xác thực mật khẩu.
  - NEST-20 ("so mật khẩu trước khi báo khoá/chưa kích hoạt") khớp mẫu này. Thứ tự cụ thể với trạng thái "khoá" là kit suy ra cùng nguyên tắc chống liệt kê tài khoản.
- **Trích:** "An unknown email and a wrong password take the same time and produce the same answer"
- **Phạm vi/phiên bản:** Mẫu code thuộc `@nestjs/authentication` (v12). Nguyên tắc không phụ thuộc phiên bản.

## SRC-NEST-18 · Reset mật khẩu và đổi quyền: thu hồi phiên/token, link dùng một lần, có hạn

- **Mục:** https://docs.nestjs.com/security/authentication#reset-forgotten-passwords
- **Rule:** NEST-19, NEST-21
- **Diễn giải:**
  - Link reset dùng **một lần**, sống một giờ (`passwordReset.ttl`). Route `forgot` trả cùng 202, cùng thời gian, dù email có tài khoản hay không.
  - `reset()` lưu hash mới, vô hiệu các link reset khác, và **kết thúc mọi session và refresh token** của tài khoản. API key không tự thu hồi: phải revoke theo event.
  - `#production-checklist`: khi quyền thay đổi thì rotate session. Đổi mật khẩu lúc đang đăng nhập, bật/tắt 2FA thì `revokeAll()` các session và refresh token khác. Refresh token và API key chỉ lưu **hash**.
  - Phần "xoá cache quyền" và "guard kiểm trạng thái tài khoản mỗi request" của NEST-19 là kit suy ra. Guard chạy mỗi request (SRC-NEST-15) nên là chỗ đặt kiểm tra đó.
- **Trích:** "ends every session of the account, and every refresh token once the application issues them"
- **Phạm vi/phiên bản:** API (`PasswordResetService`, `SessionService.revokeAll`) thuộc `@nestjs/authentication` v12. v10/v11 tự cài; nguyên tắc như nhau.

## SRC-NEST-19 · Rate limit: `@nestjs/throttler`, `@Throttle` riêng cho route nhạy cảm, đặt `trust proxy`

- **Mục:** https://docs.nestjs.com/security/rate-limiting#customization
- **Rule:** NEST-21
- **Diễn giải:**
  - `@Throttle()` ghi đè `limit`/`ttl` của module gốc cho một class hoặc route. Từ throttler v5, decorator nhận object theo tên throttler set. `@SkipThrottle()` bỏ qua có chủ đích.
  - `#proxies`: chạy sau proxy thì phải cấu hình `trust proxy` cho adapter, nếu không IP là của proxy.
  - `https://docs.nestjs.com/security/authentication#rate-limit-sign-in`: giới hạn theo IP là quá thô cho sign-in. Docs dùng hai throttler: theo IP trên mọi route, và theo **email + IP** ở route có email trong body. Checklist: dùng storage chung (Redis) vì storage mặc định đếm riêng từng process.
- **Trích:** "A limit per IP address alone is too coarse for sign-in."
- **Phạm vi/phiên bản:** Cú pháp object của `@Throttle` từ `@nestjs/throttler` v5. Bản cũ hơn dùng `@Throttle(limit, ttl)`.

## SRC-NEST-20 · Transaction TypeORM trong Nest: `QueryRunner` và `dataSource.transaction`

- **Mục:** https://docs.nestjs.com/data/typeorm#typeorm-transactions
- **Rule:** NEST-22, NEST-23
- **Diễn giải:**
  - Docs khuyên dùng `QueryRunner` để toàn quyền điều khiển: `connect()` → `startTransaction()` → `try { …; commitTransaction() } catch { rollbackTransaction() } finally { release() }`. Mọi thao tác ghi qua `queryRunner.manager`.
  - Cách gọn hơn: callback `dataSource.transaction(async manager => …)`. Mọi thao tác dùng `manager` được truyền vào.
  - Mẫu trong docs **không ném lại** lỗi sau rollback. NEST-23 thêm `throw` là chủ ý của kit để caller biết thất bại, đúng với NEST-24.
  - Docs gợi ý bọc DataSource bằng factory nhỏ (vd. `QueryRunnerFactory`) cho dễ mock.
- **Trích:** "you need to release a manually instantiated query runner"
- **Phạm vi/phiên bản:** v10/v11: mục cùng tên ở `/techniques/database` (nhánh `11.0.0`, `techniques/sql.md`). TypeORM 1.x cần `@nestjs/typeorm` ≥ 11.0.1 (SRC-TYPEORM-20).

## SRC-NEST-21 · Không bật `synchronize` ở production; schema đi bằng migration

- **Mục:** https://docs.nestjs.com/data/typeorm#typeorm
- **Rule:** NEST-34
- **Diễn giải:**
  - Cảnh báo ngay ở phần cấu hình: không dùng `synchronize: true` ở production vì có thể mất dữ liệu.
  - Docs thêm: chỉ tắt `synchronize` ở production là chưa đủ, vì production sẽ không có bảng nào. Schema phải tạo bằng migration.
  - `#migrations`: chạy migration bằng `migrationsRun: true` (cùng `synchronize: false`) hoặc `typeorm migration:run` ở bước deploy. Migration nằm ngoài DI của Nest.
  - Phần "không sửa migration đã chạy ở môi trường chung" của NEST-34 là kit suy ra (SRC-TYPEORM-6).
- **Trích:** "Don't use synchronize: true in production; otherwise, you can lose production data."

## SRC-NEST-22 · Logger có context thay cho `console.*`

- **Mục:** https://docs.nestjs.com/application/logger#using-the-logger-for-application-logging
- **Rule:** NEST-46
- **Diễn giải:**
  - Docs khuyên mỗi service tạo `new Logger(MyService.name)` để log có context.
  - Gọi qua `Logger` thì có thể thay logger ứng dụng bằng `app.useLogger()` (pino, winston…) mà code không đổi. `console.*` không có level, context và không qua được cơ chế này (kit suy ra).
- **Trích:** "A good practice is to instantiate the Logger class from @nestjs/common in each of your services"

## SRC-NEST-23 · Redact giá trị nhạy cảm trong log

- **Mục:** https://docs.nestjs.com/application/logger#redacting-sensitive-values
- **Rule:** NEST-47
- **Diễn giải:**
  - Option `redact` của `ConsoleLogger` che property theo tên (mọi độ sâu, không phân biệt hoa thường) hoặc theo đường dẫn có dấu chấm.
  - Redact chỉ áp cho structured params và message không phải chuỗi. **Chuỗi message, error message và stack in nguyên văn.** Vì vậy không được nội suy secret vào chuỗi log: thêm field vào danh sách redact là chưa đủ nếu code ghép token vào message.
- **Trích:** "String messages, the error message, and the stack trace are printed as they are, so don't interpolate secrets into them."
- **Phạm vi/phiên bản:** `redact` và structured params của `ConsoleLogger` mới có ở **v12** (https://docs.nestjs.com/migration-guide#structured-logging-params). v10/v11: dùng redaction của pino (`nestjs-pino`) hoặc tự lọc.

## SRC-NEST-24 · Validate biến môi trường lúc khởi động; đọc qua `ConfigService`

- **Mục:** https://docs.nestjs.com/application/configuration#schema-validation
- **Rule:** NEST-48
- **Diễn giải:**
  - Thông lệ là ném lỗi khi khởi động nếu thiếu env bắt buộc hoặc env sai quy tắc. `@nestjs/config` hỗ trợ `validationSchema` hoặc hàm `validate()` tự viết.
  - `#using-the-configservice`: đọc giá trị qua `ConfigService.get()` có type hint. Module dùng phải import `ConfigModule`, trừ khi `isGlobal`.
  - `.env.example` là quy ước của kit, docs không nói.
- **Trích:** "It's standard practice to throw an exception during application startup if required environment variables haven't been provided"
- **Phạm vi/phiên bản:** v12 chuyển `validationSchema` sang **Standard Schema** (Zod, Valibot, ArkType). Joi vẫn chạy nếu ≥ v18; option riêng của thư viện chuyển vào `validationOptions.libraryOptions` (https://docs.nestjs.com/migration-guide#config-module). v10/v11: `validationSchema` là Joi (nhánh `11.0.0`).

## SRC-NEST-25 · Bật module theo môi trường: `ConditionalModule.registerWhen`

- **Mục:** https://docs.nestjs.com/application/configuration#conditional-module-configuration
- **Rule:** NEST-49
- **Diễn giải:**
  - `ConditionalModule.registerWhen(FooModule, 'USE_FOO')` chỉ nạp module khi env cho phép. Cũng nhận hàm điều kiện đọc `process.env`.
  - Lưu ý mặc định: biến **không được định nghĩa** thì module **vẫn được nạp**; chỉ bị tắt khi giá trị là `false`. Với endpoint debug, nên dùng hàm điều kiện bật tường minh (vd. `env.NODE_ENV !== 'production'`). Đây là kit suy ra từ mặc định trên.
- **Trích:** "If the variable isn't defined, FooModule is loaded."
- **Phạm vi/phiên bản:** Có từ `@nestjs/config` 3.x (Nest 10). Bản cũ hơn tự điều kiện hoá mảng `imports`.

## SRC-NEST-26 · Cache: TTL tính bằng mili-giây

- **Mục:** https://docs.nestjs.com/data/caching#interacting-with-the-cache-store
- **Rule:** NEST-42
- **Diễn giải:**
  - `cacheManager.set(key, value, ttl)` nhận TTL **mili-giây**; TTL `0` là không bao giờ hết hạn.
  - Redis `EXPIRE`/`SET EX` tính bằng **giây**, còn `PX`/`PEXPIRE` tính bằng mili-giây (SRC-REDIS-3). Dự án trộn hai lớp này thì dễ lệch đơn vị gấp 1000 lần. Đây là cơ sở của vế "đơn vị thống nhất" trong NEST-42.
  - Key không TTL (`0`) phải có lý do (kit).
- **Trích:** "You can specify a TTL (expiration time in milliseconds) for a specific key"
- **Phạm vi/phiên bản:** Đơn vị mili-giây từ `cache-manager` v5 (Nest 10+). `cache-manager` v4 (Nest ≤ 9) dùng giây. Docs v12 còn ghi `get()` trả `undefined` khi miss (cache-manager v6 trả `null`).

## SRC-NEST-27 · Dual-write: lưu xong rồi publish vẫn có thể mất sự kiện

- **Mục:** https://docs.nestjs.com/reliability/outbox#outbox
- **Rule:** NEST-25
- **Diễn giải:**
  - Lưu DB và publish sự kiện là hai lần ghi vào hai hệ thống, không transaction nào bao cả hai.
  - "Publish rồi save": insert lỗi thì khách được cảm ơn cho đơn không tồn tại. Đây chính là lý do NEST-25 yêu cầu side effect chạy **sau** commit.
  - "Save rồi publish": process chết giữa hai bước thì mất sự kiện. Docs dùng transactional outbox (ghi message cùng transaction, relay có retry). Kit coi đây là phương án nâng cao: NEST-25 đủ cho mail/cache, còn sự kiện bắt buộc không được mất thì cần outbox.
- **Trích:** "Saving the order and publishing the event are two writes to two different systems, and no transaction spans both"
- **Phạm vi/phiên bản:** `@nestjs/outbox` là package của docs v12. Mô tả vấn đề dual-write đúng với mọi phiên bản.
