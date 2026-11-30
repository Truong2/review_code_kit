# React Hook Form docs + @hookform/resolvers

- **Loại:** docs chính thức
- **Tác giả/đơn vị:** Beier (Bill) Luo và cộng sự (react-hook-form/documentation, react-hook-form/resolvers)
- **License:** MIT (LICENSE của react-hook-form/documentation và react-hook-form/resolvers)
- **Phiên bản đối chiếu:** react-hook-form v7 (docs hiện hành ghi tính năng tới v7.4x), @hookform/resolvers README nhánh master (hỗ trợ `zod` và `zod/v4`)
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://react-hook-form.com/docs

## SRC-RHF-1 · `resolver`: validate bằng schema (Zod, Yup…) qua @hookform/resolvers

- **Mục:** https://react-hook-form.com/docs/useform#resolver ; https://github.com/react-hook-form/resolvers#zod
- **Rule:** RE-23
- **Diễn giải:**
  - `resolver` cho phép dùng thư viện validate ngoài (Yup, Zod, Joi, Vest, Ajv…) qua gói `@hookform/resolvers`, ví dụ `resolver: zodResolver(schema)`.
  - Resolver suy được kiểu output từ schema; khi schema có transform thì khai `useForm<z.input<…>, any, z.output<…>>`.
  - Ràng buộc schema phải khớp BE/SRS là **kit suy ra**; docs không nói về đồng bộ với backend.
- **Trích:** "This function allows you to use any external validation library such as Yup, Zod, Joi, Vest, Ajv and many others."
- **Phạm vi/phiên bản:** README resolvers ghi import `zod` hoặc `zod/v4`: kiểm phiên bản zod và resolvers khớp nhau.

## SRC-RHF-2 · Chống double submit bằng `formState.isSubmitting`

- **Mục:** https://react-hook-form.com/docs/useform/formstate#Return ; https://react-hook-form.com/docs/useform/formstate#Tips
- **Rule:** RE-24
- **Diễn giải:**
  - `isSubmitting` đúng trong lúc Promise mà `onSubmit` trả về còn pending. Không `await`/`return` request thì `isSubmitting` về `false` ngay, nút không bị khoá.
  - Mẫu docs gợi ý: `disabled={!isDirty || isSubmitting}` để chặn submit rỗng và submit hai lần.
- **Trích:** "It prevents an empty submission and a double submission."

## SRC-RHF-3 · Reset sau submit thành công, không reset trong `onSubmit`

- **Mục:** https://react-hook-form.com/docs/useform/reset#Props ; https://react-hook-form.com/docs/useform/reset#resetclearstheforminsteadofgoingbacktotheloadeddata
- **Rule:** RE-24, RE-26
- **Diễn giải:**
  - Tránh gọi `reset` trong `onSubmit`: `handleSubmit` cập nhật `isSubmitted`, `isSubmitSuccessful`, `submitCount` sau khi handler xong, nên reset ở đó xoá giá trị nhưng không xoá trạng thái submit. Reset trong `useEffect` khi `isSubmitSuccessful` thành `true`.
  - Nên luôn truyền đủ `defaultValues` khi reset.
  - Submit lỗi thì không reset, form giữ dữ liệu người dùng đã nhập (kit suy ra cho phần "giữ dữ liệu khi lỗi").
- **Trích:** "Avoid calling reset inside onSubmit."

## SRC-RHF-4 · Lỗi server: `setError`, lỗi chung dùng key `root`

- **Mục:** https://react-hook-form.com/docs/useform/seterror#Props ; https://react-hook-form.com/docs/useform/handlesubmit#AnerrorthrowninonSubmitisnotshowntotheuser
- **Rule:** RE-22, NX-12
- **Diễn giải:**
  - `setError(name, { type, message })` gắn lỗi vào field; gọi một lần cho mỗi field, thường lặp qua response lỗi của server.
  - Từ v7.43.0: lỗi server/toàn form đặt vào `root.<tên>` (ví dụ `root.serverError`).
  - `onSubmit` ném lỗi thì `handleSubmit` ném lại và không thêm gì vào `formState.errors`: phải `catch` rồi `setError` để người dùng thấy.
  - Lỗi đặt bằng `setError` cho field có rule `register` sẽ không giữ lại nếu field qua validate.
- **Trích:** "setError sets exactly one error per call. To set errors on multiple fields, call it once per field"

## SRC-RHF-5 · Dữ liệu async: `defaultValues` chỉ đọc một lần; dùng `values` hoặc `reset`

- **Mục:** https://react-hook-form.com/docs/useform#FieldsstayemptyafterdataloadsfromanAPI ; https://react-hook-form.com/docs/useform#values ; https://react-hook-form.com/docs/useform#defaultValues
- **Rule:** RE-26
- **Diễn giải:**
  - `defaultValues` được đọc ở render đầu rồi cache; dữ liệu về sau thì object mới bị bỏ qua, form vẫn trống.
  - Cách sửa docs nêu: truyền dữ liệu vào prop `values` (form cập nhật khi `values` đổi, so sánh sâu) hoặc gọi `reset(data)` khi dữ liệu về.
  - `defaultValues` cũng nhận hàm async (chạy một lần khi mount).
  - Tránh `undefined` làm default value.
- **Trích:** "defaultValues is read once, on the first render, and then cached."
- **Phạm vi/phiên bản:** `values` có từ v7.41.0. Với `values`, việc gọi `useForm` khi dữ liệu chưa tải xong là hợp lệ; RE-26 chỉ đúng khi dùng `defaultValues` tĩnh.

## SRC-RHF-6 · Input DOM luôn là chuỗi: `valueAsNumber`, `setValueAs`

- **Mục:** https://react-hook-form.com/docs/useform/register#Anumberinputissubmittedasastring ; https://react-hook-form.com/docs/useform/register#options
- **Rule:** RE-25
- **Diễn giải:**
  - Giá trị input trong DOM luôn là string; `<input type="number">` cho `"5"`. Dùng `valueAsNumber`, `valueAsDate`, hoặc `setValueAs` để chuyển đổi.
  - Chuyển đổi chạy trước validate; `setValueAs` bị bỏ qua nếu bật `valueAsNumber`/`valueAsDate`.
  - Trim, chuỗi rỗng → `undefined`/`null`, timezone theo contract là **kit suy ra**; có thể làm bằng `setValueAs` hoặc transform của schema (SRC-ZOD-2).
- **Trích:** "Input values in the DOM are always strings"
