# clean-code-typescript (labs42io)

- **Loại:** hướng dẫn cộng đồng (README GitHub), chuyển thể Clean Code sang TypeScript
- **Tác giả/đơn vị:** labs42io và cộng tác viên (dựa trên clean-code-javascript)
- **License:** MIT
- **Phiên bản đối chiếu:** nhánh `main`, commit `05a25e8` (2025-07-01)
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://github.com/labs42io/clean-code-typescript

> Nguồn này không có mục riêng về `any`, `@ts-ignore` hay kiểu trả về tường minh; CC-18 và CC-19 dựa vào Google TS Style Guide (google-ts-style.md). Ở đây chỉ gắn các mục có thật trong README.

## SRC-CCTS-1 · Tên có nghĩa, phân biệt được

- **Mục:** https://github.com/labs42io/clean-code-typescript#use-meaningful-variable-names ; https://github.com/labs42io/clean-code-typescript#use-pronounceable-variable-names
- **Rule:** CC-1, CC-5
- **Diễn giải:**
  - Phân biệt tên sao cho người đọc biết khác biệt giữa chúng (ví dụ Bad: hàm so sánh hai tham số tên `a1`, `a2`). Tên phải đọc thành tiếng được, không viết tắt khó hiểu.
- **Trích:** "Distinguish names in such a way that the reader knows what the differences offer."

## SRC-CCTS-2 · Cùng từ vựng cho cùng loại biến

- **Mục:** https://github.com/labs42io/clean-code-typescript#use-the-same-vocabulary-for-the-same-type-of-variable
- **Rule:** CC-4
- **Diễn giải:**
  - Mục chỉ có ví dụ: `getUserInfo()`, `getUserDetails()`, `getUserData()` cho cùng một thứ thì gộp về `getUser()`.

## SRC-CCTS-3 · Tên tìm được; magic string và magic number

- **Mục:** https://github.com/labs42io/clean-code-typescript#use-searchable-names
- **Rule:** CC-16
- **Diễn giải:**
  - Đặt tên cho hằng số để tìm được và hiểu được. ESLint giúp phát hiện hằng không tên, mà nguồn gọi rõ là magic string và magic number (tức CC-16 đúng khi gộp cả chuỗi).

## SRC-CCTS-4 · Dùng enum để nói ý định

- **Mục:** https://github.com/labs42io/clean-code-typescript#use-enum-to-document-the-intent
- **Rule:** CC-17
- **Diễn giải:**
  - Enum giúp ghi lại ý định của code, nhất là khi điều quan trọng là các giá trị khác nhau chứ không phải giá trị cụ thể. Ví dụ Bad là object hằng chuỗi (`const GENRE = { COMEDY: 'comedy', … }`) truyền vào hàm có tham số không kiểu; Good dùng `enum GENRE`.
  - Nguồn không bàn `as const` ở mục này; lựa chọn `as const` trong CC-17 dựa vào mục Prefer immutability (SRC-CCTS-9) và là kit suy ra. Điểm chung với CC-17: tập giá trị khai báo một chỗ và có kiểu, không lặp chuỗi trần.

## SRC-CCTS-5 · Không quá 2 tham số; object + type alias

- **Mục:** https://github.com/labs42io/clean-code-typescript#function-arguments-2-or-fewer-ideally
- **Rule:** CC-10, CC-19
- **Diễn giải:**
  - Một hai tham số là lý tưởng, ba nên tránh, hơn nữa thì gom lại; dùng object literal và destructuring. TypeScript cảnh báo thuộc tính không dùng.
  - Có thể tăng độ đọc bằng cách khai báo kiểu cho object tham số qua type alias (ủng hộ phần "object có kiểu" của CC-10 và kiểu tường minh cho tham số public của CC-19).

## SRC-CCTS-6 · Hàm làm một việc; tên nói đúng việc

- **Mục:** https://github.com/labs42io/clean-code-typescript#functions-should-do-one-thing ; https://github.com/labs42io/clean-code-typescript#function-names-should-say-what-they-do
- **Rule:** CC-6, CC-3
- **Diễn giải:**
  - Hàm làm nhiều việc thì khó ghép, khó test, khó lập luận; nguồn gọi đây là quy tắc quan trọng nhất của kỹ nghệ phần mềm.
  - Tên hàm phải nói nó làm gì (ví dụ `addToDate` → `addMonthToDate`).

## SRC-CCTS-7 · Xoá trùng lặp, cân nhắc abstraction giữa các domain

- **Mục:** https://github.com/labs42io/clean-code-typescript#remove-duplicate-code
- **Rule:** CC-13, CC-14
- **Diễn giải:**
  - Trùng lặp nghĩa là nhiều chỗ phải sửa khi logic đổi; abstraction tệ có thể tệ hơn trùng lặp.
  - Ngoại lệ nguồn nêu rõ (không có trong bản JS): đôi khi phải đánh đổi giữa trùng lặp và độ phức tạp do abstraction thừa. Hai cài đặt trông giống nhau nhưng thuộc hai domain khác nhau thì trùng lặp có thể chấp nhận được, thậm chí nên giữ, vì tách code chung tạo phụ thuộc gián tiếp giữa hai module. Ủng hộ trực tiếp CC-14.
- **Trích:** "When two implementations from two different modules look similar but live in different domains, duplication might be acceptable"

## SRC-CCTS-8 · Không dùng cờ làm tham số; tránh side effect

- **Mục:** https://github.com/labs42io/clean-code-typescript#dont-use-flags-as-function-parameters ; https://github.com/labs42io/clean-code-typescript#avoid-side-effects-part-2
- **Rule:** CC-9, CC-11
- **Diễn giải:**
  - Cờ báo hiệu hàm làm hơn một việc; hàm rẽ nhánh theo boolean thì tách hàm.
  - Object/mảng truyền vào là mutable; hàm sửa chúng có thể gây bug ở chỗ khác. Clone, sửa, trả bản mới. Ngoại lệ: hiếm khi thật sự cần sửa input; clone object lớn tốn chi phí.

## SRC-CCTS-9 · Ưu tiên bất biến: readonly, ReadonlyArray, const assertion

- **Mục:** https://github.com/labs42io/clean-code-typescript#prefer-immutability
- **Rule:** CC-20, CC-17
- **Diễn giải:**
  - Đánh dấu thuộc tính `readonly` để làm việc theo phong cách hàm (mutation bất ngờ là xấu); dùng `Readonly<T>` cho cả kiểu, `ReadonlyArray<T>` cho mảng (cấm `push`, `fill`; vẫn dùng `concat`, `slice`).
  - Ưu tiên const assertion (`as const`) cho giá trị literal.

## SRC-CCTS-10 · Xoá code chết; import không dùng; TODO

- **Mục:** https://github.com/labs42io/clean-code-typescript#remove-dead-code ; https://github.com/labs42io/clean-code-typescript#organize-imports ; https://github.com/labs42io/clean-code-typescript#todo-comments
- **Rule:** CC-22
- **Diễn giải:**
  - Code chết tệ như code trùng; không được gọi thì xoá, version history vẫn giữ.
  - Organize imports: import không dùng phải xoá.
  - TODO comments: nguồn *khuyến khích* dùng `// TODO` để ghi việc cải tiến sau (IDE gom được danh sách), kèm lưu ý TODO không phải cớ cho code tệ. Nguồn không yêu cầu ticket/owner.

## SRC-CCTS-11 · Không để code comment-out; ưu tiên code tự giải thích

- **Mục:** https://github.com/labs42io/clean-code-typescript#dont-leave-commented-out-code-in-your-codebase ; https://github.com/labs42io/clean-code-typescript#prefer-self-explanatory-code-instead-of-comments
- **Rule:** CC-22, CC-21
- **Diễn giải:**
  - Version control giữ code cũ; không để code comment-out.
  - Code tốt phần lớn tự giải thích; comment là lời xin lỗi, không phải yêu cầu.

## SRC-CCTS-12 · Lớp nhỏ, cohesion cao, coupling thấp

- **Mục:** https://github.com/labs42io/clean-code-typescript#classes-should-be-small ; https://github.com/labs42io/clean-code-typescript#high-cohesion-and-low-coupling
- **Rule:** CC-26, CC-27
- **Diễn giải:**
  - Kích thước lớp đo bằng trách nhiệm; theo SRP lớp nên nhỏ.
  - Cohesion: mức các thành viên lớp liên quan nhau; lý tưởng mọi phương thức dùng mọi field, nhưng thực tế không phải lúc nào cũng làm được hay nên làm. Coupling thấp: đổi lớp này không ảnh hưởng lớp kia.

## SRC-CCTS-13 · Import type để tránh vòng phụ thuộc; nhóm import

- **Mục:** https://github.com/labs42io/clean-code-typescript#organize-imports
- **Rule:** CC-27
- **Diễn giải:**
  - Ưu tiên `import type` khi chỉ import kiểu, để tránh vòng phụ thuộc (import type bị xoá lúc chạy).
  - Import nhóm theo thứ tự: polyfill, module Node, module ngoài, module nội bộ, thư mục cha, cùng thư mục. Đây là gợi ý phong cách, không phải quy định cấm import nội bộ feature khác; phần đó của CC-27 là kit suy ra.

## SRC-CCTS-14 · Luôn ném/reject bằng Error

- **Mục:** https://github.com/labs42io/clean-code-typescript#always-use-error-for-throwing-or-rejecting
- **Rule:** CC-31
- **Diễn giải:**
  - JS/TS cho phép `throw` bất kỳ giá trị nào. Nên ném kiểu `Error`: code cấp cao bắt được và có `stack`; bắt được một chuỗi thì rất khó debug. Reject promise cũng bằng `Error`.
  - Nguồn nêu phương án khác hợp lệ: không ném mà trả về đối tượng lỗi có kiểu (kiểu Result). CC-31 nên chấp nhận cả cơ chế này nếu dự án dùng.
- **Trích:** "It is advisable to use the throw syntax with an Error type."

## SRC-CCTS-15 · Không bỏ qua lỗi đã bắt và promise bị reject

- **Mục:** https://github.com/labs42io/clean-code-typescript#dont-ignore-caught-errors ; https://github.com/labs42io/clean-code-typescript#dont-ignore-rejected-promises
- **Rule:** CC-30, CC-32, LG-7
- **Diễn giải:**
  - Không làm gì với lỗi đã bắt thì không sửa hay phản ứng được; chỉ `console.log` thì lỗi dễ chìm. Bọc `try/catch` nghĩa là phải có kế hoạch xử lý cho lỗi đó. Áp dụng như vậy với promise bị reject.

## SRC-CCTS-16 · F.I.R.S.T., một khái niệm mỗi test, tên test nói ý định

- **Mục:** https://github.com/labs42io/clean-code-typescript#first-rules ; https://github.com/labs42io/clean-code-typescript#single-concept-per-test ; https://github.com/labs42io/clean-code-typescript#the-name-of-the-test-should-reveal-its-intention
- **Rule:** TST-7, TST-6, TST-3
- **Diễn giải:**
  - F.I.R.S.T.: test nhanh; độc lập (cho cùng kết quả dù chạy riêng hay chung, theo thứ tự nào); lặp lại được ở mọi môi trường; tự xác nhận pass/fail; viết kịp thời.
  - Test cũng theo SRP. Nguồn còn nói "mỗi unit test chỉ một assert", chặt hơn Clean Code (SRC-CLEANCODE-43); TST-6 chọn "mỗi test một hành vi" là hợp lý hơn.
  - Khi test fail, tên test là manh mối đầu tiên; tên phải nói ý định (ủng hộ TST-3).
- **Trích:** "When a test fails, its name is the first indication of what may have gone wrong."

## SRC-CCTS-17 · Viết hoa nhất quán

- **Mục:** https://github.com/labs42io/clean-code-typescript#use-consistent-capitalization
- **Rule:** CC-28
- **Diễn giải:**
  - Quy tắc là chủ quan, nhóm chọn gì cũng được nhưng phải nhất quán. Gợi ý: `PascalCase` cho class/interface/type/namespace; `camelCase` cho biến, hàm, thành viên lớp; `SNAKE_CASE` viết hoa cho hằng số.
