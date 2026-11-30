# class-validator và class-transformer (README chính thức)

- **Loại:** docs chính thức (README của repo)
- **Tác giả/đơn vị:** TypeStack (`typestack/class-validator`, `typestack/class-transformer`)
- **License:** MIT (cả hai repo)
- **Phiên bản đối chiếu:** class-validator 0.15.x (npm 0.15.1 lúc đọc, README nhánh `develop`); class-transformer 0.5.x (README nhánh `develop`). Hành vi `@IsOptional` với `null` không đổi qua các bản 0.1x.
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://github.com/typestack/class-validator

## SRC-CV-1 · `@IsOptional()` bỏ qua mọi validator khi giá trị là `null` **hoặc** `undefined`

- **Mục:** https://github.com/typestack/class-validator#validation-decorators
- **Rule:** NEST-8
- **Diễn giải:**
  - Bảng "Common validation decorators": `@IsOptional()` coi `=== null` và `=== undefined` là "rỗng", và khi rỗng thì **bỏ qua tất cả** validator khác trên property.
  - Hệ quả: `{ "name": null }` qua được `@IsOptional() @IsString()` và giá trị `null` đi tiếp xuống service. Cột NOT NULL thì DB báo lỗi (500). PATCH "không gửi = giữ nguyên" thì `null` ghi đè dữ liệu (kit suy ra).
- **Trích:** "Checks if given value is empty (=== null, === undefined) and if so, ignores all the validators on the property."

## SRC-CV-2 · `@IsDefined()` và `@IsNotEmpty()`: chặn `null`/`undefined`

- **Mục:** https://github.com/typestack/class-validator#validation-decorators
- **Rule:** NEST-8
- **Diễn giải:**
  - `@IsDefined()`: giá trị phải `!== undefined` và `!== null`. Đây là decorator duy nhất không bị `skipMissingProperties` bỏ qua (`#skipping-missing-properties`).
  - `@IsNotEmpty()`: phải `!== ''`, `!== null`, `!== undefined`.
  - Hai decorator này dùng cho field **bắt buộc**. Field **được bỏ trống nhưng không được null** thì dùng `@ValidateIf` (SRC-CV-3), vì `@IsDefined` sẽ bắt buộc gửi field.
- **Trích:** "Checks if value is defined (!== undefined, !== null). This is the only decorator that ignores skipMissingProperties option."

## SRC-CV-3 · `@ValidateIf`: điều kiện sai thì bỏ qua mọi validator, kể cả `isDefined`

- **Mục:** https://github.com/typestack/class-validator#conditional-validation
- **Rule:** NEST-8
- **Diễn giải:**
  - `@ValidateIf(cond)` chỉ chạy các validator của property khi `cond(object, value)` trả `true`.
  - `@ValidateIf((_, v) => v !== undefined)`: không gửi field thì bỏ qua; gửi `null` thì validator khác (vd. `@IsString()`) chạy và báo lỗi. Đây là cách NEST-8 dùng, Nest docs v12 cũng khuyên (SRC-NEST-10).
- **Trích:** "Note that when the condition is false all validation decorators are ignored, including isDefined."

## SRC-CV-4 · Validate object lồng: `@ValidateNested()` cần instance của class

- **Mục:** https://github.com/typestack/class-validator#validating-nested-objects
- **Rule:** NEST-9
- **Diễn giải:**
  - Muốn validate object con thì phải đánh `@ValidateNested()`. Không có thì validator của class con không chạy.
  - Object con **phải là instance của class**, nếu không `@ValidateNested` không biết class đích. Body JSON là plain object nên cần `@Type(() => ChildDto)` của class-transformer để `ValidationPipe` (`transform`) dựng instance (SRC-CV-8).
- **Trích:** "Please note that nested object must be an instance of a class, otherwise @ValidateNested won't know what class is target of validation."

## SRC-CV-5 · Whitelisting: lọc property không có decorator

- **Mục:** https://github.com/typestack/class-validator#whitelisting
- **Rule:** NEST-6
- **Diễn giải:**
  - `validate(obj, { whitelist: true })` gỡ mọi property không có decorator nào. Property không cần quy tắc nào thì đánh `@Allow()` để giữ lại.
  - `forbidNonWhitelisted: true` (cùng mục) báo lỗi thay vì lọc. `ValidationPipe` của Nest chuyển hai option này xuống class-validator (SRC-NEST-6).
- **Trích:** "This will strip all properties that don't have any decorators."

## SRC-CV-6 · Message của validator: đặt qua option `message`

- **Mục:** https://github.com/typestack/class-validator#validation-messages
- **Rule:** NEST-12
- **Diễn giải:**
  - Mọi decorator nhận `{ message }`, dạng chuỗi (có token `$value`, `$property`, `$constraint1`…) hoặc hàm. Message đó nằm trong `ValidationError.constraints`.
  - Đặt message là **mã lỗi** theo registry (NEST-12) là quy ước dự án. README chỉ cung cấp cơ chế. `exceptionFactory` của `ValidationPipe` là chỗ map sang envelope (SRC-NEST-12).

## SRC-CV-7 · `@Min`/`@Max`/`@IsInt`/`@IsIn`: chặn biên phân trang và whitelist sort

- **Mục:** https://github.com/typestack/class-validator#validation-decorators
- **Rule:** NEST-10
- **Diễn giải:**
  - `@Min(n)`/`@Max(n)`: số `>=`/`<=` ngưỡng. `@IsInt()`: số nguyên. `@IsIn(values)`: giá trị thuộc danh sách cho phép.
  - Các decorator số kiểm trên **number**. Query đến dạng chuỗi nên phải ép kiểu trước (`@Type(() => Number)` hoặc `transform`), nếu không `@Min` báo lỗi sai hoặc bị vượt qua (kit suy ra; SRC-NEST-8).
  - `@IsIn` chặn giá trị sort lạ. Map sang tên cột vẫn cần làm ở service vì tham số không thay được identifier (SRC-TYPEORM-13).
- **Trích:** "Checks if value is in an array of allowed values."

## SRC-CV-8 · class-transformer: `@Type(() => Class)` cho object/mảng lồng

- **Mục:** https://github.com/typestack/class-transformer#working-with-nested-objects
- **Rule:** NEST-9
- **Diễn giải:**
  - TypeScript không đủ reflection để biết kiểu phần tử của property lồng. Phải khai `@Type(() => Photo)` để `plainToInstance` dựng instance đúng class.
  - Kết hợp với SRC-CV-4: `@ValidateNested()` + `@Type(() => Dto)` là cặp bắt buộc cho body lồng.
  - `@Type(() => Number)` là cách ép query `limit=abc` thành `NaN`, sau đó `@IsInt` báo lỗi (kit suy ra).
- **Trích:** "This is done using @Type decorator."

## SRC-CV-9 · class-transformer: `@Transform` cho chuẩn hoá và boolean

- **Mục:** https://github.com/typestack/class-transformer#basic-usage
- **Rule:** NEST-9, NEST-11
- **Diễn giải:**
  - `@Transform(({ value }) => …)` biến đổi giá trị thêm, có thể giới hạn chiều (`toClassOnly`).
  - NEST-11: chuẩn hoá email lower-case/`trim` bằng `@Transform` ở DTO là cách dùng của kit. README không nói về email.
  - NEST-9: boolean từ query. `@Type(() => Boolean)` gọi `Boolean("false")`, ra `true`. Muốn đúng phải `@Transform(({ value }) => value === 'true' || value === true)` hoặc tương đương. Đây là kit suy ra từ ngữ nghĩa JavaScript, README không có ví dụ boolean.
- **Trích:** "You can perform additional data transformation using @Transform decorator."

## SRC-CV-10 · `enableImplicitConversion`: README cảnh báo khi dùng chung với class-validator

- **Mục:** https://github.com/typestack/class-transformer#implicit-type-conversion
- **Rule:** NEST-9
- **Diễn giải:**
  - `enableImplicitConversion` tự ép kiểu theo type TypeScript; mặc định tắt. Ví dụ README: số `1234` thành chuỗi `"1234"` để qua `@IsString()`.
  - README khuyên dùng class-validator thì **thường không nên** bật, vì ép kiểu ngầm làm validator thấy giá trị đã bị đổi. Trong Nest, `ValidationPipe({ transformOptions: { enableImplicitConversion: true } })` có rủi ro này. Dự án bật option này thì kiểm kỹ boolean/number trong query (kit suy ra).
- **Trích:** "If you use class-validator together with class-transformer you propably DON'T want to enable this function."

## SRC-CV-11 · class-transformer: `@Exclude()` để bỏ property khỏi output

- **Mục:** https://github.com/typestack/class-transformer#skipping-specific-properties
- **Rule:** NEST-5
- **Diễn giải:**
  - `@Exclude()` trên property (vd. `password`) khiến `instanceToPlain` bỏ property đó. `@Exclude({ toPlainOnly: true })` chỉ bỏ khi xuất ra (`#skipping-depend-of-operation`).
  - Chỉ có tác dụng với **instance của class**. Object literal hoặc kết quả raw không mang metadata nên vẫn lộ (kit suy ra; SRC-NEST-4).
