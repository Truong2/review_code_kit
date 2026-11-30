# clean-code-javascript (Ryan McDermott)

- **Loại:** hướng dẫn cộng đồng (README GitHub), chuyển thể Clean Code sang JavaScript
- **Tác giả/đơn vị:** Ryan McDermott và cộng tác viên
- **License:** MIT
- **Phiên bản đối chiếu:** nhánh `master`, commit `5311f64` (2023-02-11)
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://github.com/ryanmcdermott/clean-code-javascript

> Phần Introduction tự nhận đây là hướng dẫn, không phải luật: không phải nguyên tắc nào cũng bắt buộc theo. Nhiều mục chỉ có ví dụ Bad/Good, không có lời giải thích.

## SRC-CCJS-1 · Tên có nghĩa và cùng từ vựng cho cùng loại

- **Mục:** https://github.com/ryanmcdermott/clean-code-javascript#use-meaningful-and-pronounceable-variable-names ; https://github.com/ryanmcdermott/clean-code-javascript#use-the-same-vocabulary-for-the-same-type-of-variable
- **Rule:** CC-1, CC-4, CC-5
- **Diễn giải:**
  - Hai mục chỉ có ví dụ: tên viết tắt không đọc được (`yyyymmdstr`) đổi thành tên đọc được (`currentDate`); `getUserInfo()` / `getClientData()` / `getCustomerRecord()` cho cùng một thứ thì gộp về một tên (`getUser()`).
  - Mục Avoid Mental Mapping: tên một chữ cái trong callback bắt người đọc tự nhớ nghĩa; "rõ ràng hơn ngầm định".

## SRC-CCJS-2 · Tên tìm được; hằng số có tên

- **Mục:** https://github.com/ryanmcdermott/clean-code-javascript#use-searchable-names
- **Rule:** CC-16
- **Diễn giải:**
  - Code được đọc nhiều hơn viết; số trần như `86400000` không tìm được và không nói nghĩa. Đặt hằng có tên (ví dụ `MILLISECONDS_PER_DAY`). Có thể dùng ESLint `no-magic-numbers` để phát hiện hằng không tên.
- **Trích:** "Make your names searchable."

## SRC-CCJS-3 · Tham số mặc định chỉ thay `undefined`

- **Mục:** https://github.com/ryanmcdermott/clean-code-javascript#use-default-parameters-instead-of-short-circuiting-or-conditionals
- **Rule:** LG-2
- **Diễn giải:**
  - Tham số mặc định gọn hơn short-circuit (`name || 'default'`). Lưu ý nguồn nêu: tham số mặc định chỉ áp cho `undefined`; các giá trị falsy khác (`''`, `false`, `null`, `0`, `NaN`) không bị thay.
  - Ngược lại, `||` thay mọi falsy, đúng là kịch bản LG-2 cảnh báo (đè `0`/`''` hợp lệ). Kết luận "dùng `??`" là kit suy ra; nguồn không nhắc `??`.

## SRC-CCJS-4 · Hàm làm một việc, một mức trừu tượng

- **Mục:** https://github.com/ryanmcdermott/clean-code-javascript#functions-should-do-one-thing ; https://github.com/ryanmcdermott/clean-code-javascript#functions-should-only-be-one-level-of-abstraction
- **Rule:** CC-6
- **Diễn giải:**
  - Hàm làm nhiều hơn một việc thì khó ghép, khó test, khó lập luận. Tách được thành một hành động thì dễ refactor và dễ đọc.
  - Hàm có nhiều mức trừu tượng thường là đang làm quá nhiều; tách ra giúp tái dùng và test dễ hơn.
- **Trích:** "When functions do more than one thing, they are harder to compose, test, and reason about."

## SRC-CCJS-5 · Tên hàm nói đúng việc hàm làm

- **Mục:** https://github.com/ryanmcdermott/clean-code-javascript#function-names-should-say-what-they-do
- **Rule:** CC-3
- **Diễn giải:**
  - Mục chỉ có ví dụ: `addToDate(date, 1)` không cho biết cộng gì; đổi thành `addMonthToDate(1, date)`.

## SRC-CCJS-6 · Không quá 2 tham số; dùng object + destructuring

- **Mục:** https://github.com/ryanmcdermott/clean-code-javascript#function-arguments-2-or-fewer-ideally
- **Rule:** CC-10
- **Diễn giải:**
  - Ít tham số giúp test dễ: nhiều hơn ba tham số gây bùng nổ tổ hợp trường hợp. Một hai tham số là lý tưởng, ba thì nên tránh, hơn nữa thì gom lại. Hơn hai tham số thường là hàm làm quá nhiều.
  - Gom thành object và destructure ở signature: thấy ngay thuộc tính nào được dùng, giả lập tham số có tên, linter cảnh báo thuộc tính không dùng.
  - Lưu ý nguồn nêu: destructuring chỉ clone giá trị primitive; object/mảng lồng bên trong vẫn là tham chiếu.

## SRC-CCJS-7 · Không dùng cờ làm tham số

- **Mục:** https://github.com/ryanmcdermott/clean-code-javascript#dont-use-flags-as-function-parameters
- **Rule:** CC-9
- **Diễn giải:**
  - Cờ boolean báo hiệu hàm làm hơn một việc. Hàm đi theo các nhánh khác nhau dựa trên boolean thì tách thành các hàm riêng.
- **Trích:** "Flags tell your user that this function does more than one thing."

## SRC-CCJS-8 · Tránh side effect (phần 1): tập trung nơi có side effect

- **Mục:** https://github.com/ryanmcdermott/clean-code-javascript#avoid-side-effects-part-1
- **Rule:** CC-12, CC-20
- **Diễn giải:**
  - Side effect là mọi việc ngoài nhận giá trị vào và trả giá trị ra (ghi file, sửa biến global…). Chương trình cần side effect, nhưng phải tập trung chúng vào một chỗ (một service), không để nhiều hàm cùng ghi.
  - Tránh chia sẻ state không có cấu trúc và dữ liệu mutable mà ai cũng ghi được.

## SRC-CCJS-9 · Tránh side effect (phần 2): không sửa object/mảng tham số

- **Mục:** https://github.com/ryanmcdermott/clean-code-javascript#avoid-side-effects-part-2
- **Rule:** CC-11, CC-20
- **Diễn giải:**
  - Object và mảng là mutable; hàm sửa tham số có thể làm hỏng chỗ khác đang giữ cùng tham chiếu (ví dụ giỏ hàng bị thêm món trong khi request mua đang retry). Giải pháp: clone, sửa bản clone, trả bản mới.
  - Ngoại lệ nguồn nêu: có trường hợp thật sự muốn sửa object đầu vào (hiếm); và clone object lớn tốn hiệu năng (có thư viện bất biến hỗ trợ). CC-11 đã ghi ngoại lệ "trừ khi đó là mục đích rõ ràng của hàm".

## SRC-CCJS-10 · Xoá trùng lặp, nhưng abstraction tệ còn tệ hơn trùng lặp

- **Mục:** https://github.com/ryanmcdermott/clean-code-javascript#remove-duplicate-code
- **Rule:** CC-13, CC-14
- **Diễn giải:**
  - Code trùng nghĩa là có nhiều chỗ phải sửa khi logic đổi. Gỡ trùng lặp là tạo abstraction xử lý được các biến thể bằng một hàm/module/lớp.
  - Abstraction đúng rất quan trọng; abstraction tệ có thể tệ hơn trùng lặp, nên cẩn thận. Có abstraction tốt thì làm.
- **Trích:** "Bad abstractions can be worse than duplicate code, so be careful!"

## SRC-CCJS-11 · Xoá code chết

- **Mục:** https://github.com/ryanmcdermott/clean-code-javascript#remove-dead-code
- **Rule:** CC-22
- **Diễn giải:**
  - Code chết tệ như code trùng lặp. Không được gọi thì xoá; version history vẫn giữ nếu cần.
- **Trích:** "If it's not being called, get rid of it!"

## SRC-CCJS-12 · Không để code comment-out, không comment nhật ký

- **Mục:** https://github.com/ryanmcdermott/clean-code-javascript#dont-leave-commented-out-code-in-your-codebase ; https://github.com/ryanmcdermott/clean-code-javascript#dont-have-journal-comments
- **Rule:** CC-22
- **Diễn giải:**
  - Version control tồn tại để giữ code cũ; không để code comment-out. Lịch sử thay đổi xem bằng `git log`, không ghi nhật ký trong comment.
- **Trích:** "Version control exists for a reason. Leave old code in your history."

## SRC-CCJS-13 · Chỉ comment chỗ có độ phức tạp nghiệp vụ

- **Mục:** https://github.com/ryanmcdermott/clean-code-javascript#only-comment-things-that-have-business-logic-complexity
- **Rule:** CC-21
- **Diễn giải:**
  - Code tốt phần lớn tự giải thích; comment là lời xin lỗi, không phải yêu cầu. Chỉ comment chỗ logic nghiệp vụ phức tạp; ví dụ Bad là comment kể lại từng dòng code.

## SRC-CCJS-14 · Không bỏ qua lỗi đã bắt; không bỏ qua promise bị reject

- **Mục:** https://github.com/ryanmcdermott/clean-code-javascript#dont-ignore-caught-errors ; https://github.com/ryanmcdermott/clean-code-javascript#dont-ignore-rejected-promises
- **Rule:** CC-30, CC-32, CC-23, LG-7
- **Diễn giải:**
  - Không làm gì với lỗi đã bắt thì không bao giờ sửa hay phản ứng được. Chỉ `console.log` lỗi cũng không khá hơn vì dễ chìm giữa log khác.
  - Bọc code trong `try/catch` nghĩa là bạn nghĩ lỗi có thể xảy ra ở đó, nên phải có kế hoạch/nhánh xử lý cho nó (ủng hộ CC-32: chỉ bắt khi có cách xử lý).
  - Áp dụng như vậy với promise bị reject (`.catch` rỗng hoặc không xử lý), tương ứng phần "lỗi bị nuốt" của LG-7.
- **Trích:** "Doing nothing with a caught error doesn't give you the ability to ever fix or react to said error."

## SRC-CCJS-15 · Viết test cho mọi tính năng mới; một khái niệm mỗi test

- **Mục:** https://github.com/ryanmcdermott/clean-code-javascript#testing ; https://github.com/ryanmcdermott/clean-code-javascript#single-concept-per-test
- **Rule:** TST-1, TST-6
- **Diễn giải:**
  - Không có test hoặc test không đủ thì mỗi lần ship không chắc đã không làm hỏng gì. Mức "đủ" do nhóm quyết; nhắm viết test cho mọi tính năng/module mới và đạt mục tiêu coverage trước khi ra tính năng hay refactor.
  - Single concept per test: mục chỉ có ví dụ, mỗi `it` kiểm một khái niệm (tách test tháng 30 ngày, năm nhuận, năm không nhuận).
  - Nguồn nói 100% coverage cho độ tin cậy cao nhưng không bắt buộc con số nào.

## SRC-CCJS-16 · Viết hoa nhất quán

- **Mục:** https://github.com/ryanmcdermott/clean-code-javascript#use-consistent-capitalization
- **Rule:** CC-28
- **Diễn giải:**
  - Quy tắc viết hoa là chủ quan; nhóm chọn gì cũng được, miễn nhất quán. Mục Formatting cũng nói: đừng tranh cãi về format, dùng công cụ tự động.
