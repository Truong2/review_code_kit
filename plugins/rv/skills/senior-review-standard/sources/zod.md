# Zod docs (zod.dev)

- **Loại:** docs chính thức
- **Tác giả/đơn vị:** Colin McDonnell và cộng sự, repo colinhacks/zod
- **License:** MIT (LICENSE của colinhacks/zod)
- **Phiên bản đối chiếu:** Zod 4 (zod.dev hiện hành)
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://zod.dev

## SRC-ZOD-1 · `parse`/`safeParse`: validate dữ liệu không tin cậy ở runtime

- **Mục:** https://zod.dev/basics#parsing-data ; https://zod.dev/basics#handling-errors
- **Rule:** RE-23, NX-10, NX-11
- **Diễn giải:**
  - `.parse()` ném `ZodError` khi dữ liệu không hợp lệ; `.safeParse()` trả object `{ success, data | error }` để xử lý không cần `try/catch`.
  - Schema có refinement/transform async thì dùng `.safeParseAsync()`.
  - Dùng zod trong Server Action/Route Handler là cách docs Next gợi ý (SRC-NEXT-18), không bắt buộc.
- **Trích:** "To avoid a try/catch block, you can use the .safeParse() method"

## SRC-ZOD-2 · Chuẩn hoá giá trị: `.trim()`, `z.coerce`, transform

- **Mục:** https://zod.dev/api#strings ; https://zod.dev/api#coercion ; https://zod.dev/api#transforms
- **Rule:** RE-25
- **Diễn giải:**
  - `z.string().trim()` cắt khoảng trắng; `.toLowerCase()` v.v. là transform tích hợp.
  - `z.coerce.number()` gọi `Number(input)`; `z.coerce.boolean()` gọi `Boolean(input)` nên chuỗi `"false"` thành `true`; dùng `z.stringbool()` cho chuỗi kiểu "true"/"false".
  - Chuỗi rỗng → `undefined`/`null` theo contract là **kit suy ra**; làm bằng transform/preprocess.
- **Trích:** "The coerced variant of these schemas attempts to convert the input value to the appropriate type."
- **Phạm vi/phiên bản:** Zod 4: input type của schema coerce là `unknown`. `z.stringbool()` có trong docs Zod 4; chưa kiểm Zod 3.
