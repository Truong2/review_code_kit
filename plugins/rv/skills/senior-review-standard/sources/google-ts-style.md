# Google TypeScript Style Guide

- **Loại:** style guide chính thức của tổ chức
- **Tác giả/đơn vị:** Google
- **License:** CC BY 3.0
- **Phiên bản đối chiếu:** bản trực tuyến tại ngày đọc (trang không đánh số phiên bản)
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://google.github.io/styleguide/tsguide.html

> Anchor lấy từ `id` của tiêu đề trên trang. Guide phân biệt *must* (bắt buộc) với *should/consider* (khuyến nghị); thẻ ghi rõ mức đó.

## SRC-GTS-1 · Độ dài hàm (~40 dòng là tín hiệu)

- **Mục:** https://google.github.io/styleguide/tsguide.html#function-length
- **Rule:** CC-7, CC-6
- **Diễn giải:**
  - Viết hàm và phương thức nhỏ, tập trung. Không có giới hạn cứng; vượt khoảng 40 dòng thì cân nhắc tách nếu không làm hỏng cấu trúc.
  - Dấu hiệu hàm quá phức tạp: lồng nhiều cấp; gồm nhiều khối mỗi khối cần comment giải thích; xử lý các loại exception khác nhau ở nhiều chỗ; không vừa một màn hình.
  - Nguồn nói rõ helper private chỉ dùng một lần không có gì sai. Khớp với cách CC-7 ghi "tín hiệu, không phải luật cứng".
- **Trích:** "if it exceeds about 40 lines, think about whether it can be broken up without harming the structure of the program."

## SRC-GTS-2 · Tên mô tả; không viết tắt mơ hồ (có ngoại lệ phạm vi ngắn)

- **Mục:** https://google.github.io/styleguide/tsguide.html#descriptive-names
- **Rule:** CC-1, CC-5
- **Diễn giải:**
  - Tên phải mô tả và rõ với người đọc mới. Không dùng viết tắt mơ hồ hoặc lạ với người ngoài dự án; không viết tắt bằng cách bỏ chữ cái trong từ.
  - Ngoại lệ (bắt buộc ghi nhận khi review): biến có phạm vi 10 dòng trở xuống, kể cả tham số không thuộc API export, được dùng tên ngắn (một chữ cái).

## SRC-GTS-3 · Không trang trí tên bằng thông tin kiểu; không tiền tố `I`

- **Mục:** https://google.github.io/styleguide/tsguide.html#naming-style
- **Rule:** CC-5
- **Diễn giải:**
  - TypeScript đã có kiểu, nên tên không mang thông tin có trong kiểu. Không dùng gạch dưới đầu/cuối cho thành viên private, không tiền tố `opt_`.
  - Không đánh dấu interface đặc biệt (`IMyInterface`, `MyFooInterface`) trừ khi đó là thông lệ của môi trường. Hậu tố `$` cho Observable do nhóm quyết nhưng phải nhất quán trong dự án.

## SRC-GTS-4 · `any`: nguy hiểm; thay bằng kiểu cụ thể, `unknown`, hoặc tắt lint có giải thích

- **Mục:** https://google.github.io/styleguide/tsguide.html#any-type ; https://google.github.io/styleguide/tsguide.html#using-unknown-over-any ; https://google.github.io/styleguide/tsguide.html#suppressing-any-lint-warnings
- **Rule:** CC-18
- **Diễn giải:**
  - `any` vừa là supertype vừa là subtype của mọi kiểu, cho truy cập mọi thuộc tính, nên che được lỗi nghiêm trọng và làm mất giá trị của kiểu tĩnh. Cân nhắc không dùng.
  - Thay thế: khai báo kiểu cụ thể (interface, type alias); dùng `unknown` rồi thu hẹp kiểu bằng type guard; hoặc tắt cảnh báo lint và ghi lý do.
  - Ngoại lệ nguồn nêu: `any` có thể hợp lệ, ví dụ trong test để dựng mock object, kèm comment tắt lint và lý do. CC-18 chưa ghi ngoại lệ này.
- **Trích:** "any is dangerous - it can mask severe programming errors, and its use undermines the value of having static types"

## SRC-GTS-5 · Cấm `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck`

- **Mục:** https://google.github.io/styleguide/tsguide.html#ts-ignore
- **Rule:** CC-18
- **Diễn giải:**
  - Các chỉ thị này trông như cách "sửa" lỗi compiler nhanh, nhưng lỗi compiler thường do vấn đề lớn hơn nên sửa trực tiếp; sau `@ts-ignore` khó đoán code xung quanh thấy kiểu gì.
  - Ngoại lệ: được dùng `@ts-expect-error` trong unit test (dù thường không nên); tốt hơn là ép kiểu một biểu thức kèm comment giải thích để giới hạn phạm vi tắt lỗi.
- **Trích:** "Do not use @ts-ignore nor the variants @ts-expect-error or @ts-nocheck."

## SRC-GTS-6 · Type assertion và non-null assertion là không an toàn; double assertion qua `unknown`

- **Mục:** https://google.github.io/styleguide/tsguide.html#type-and-non-nullability-assertions ; https://google.github.io/styleguide/tsguide.html#double-assertions
- **Rule:** CC-18, LG-23
- **Diễn giải:**
  - `x as T` và `y!` chỉ làm compiler im lặng, không chèn kiểm tra lúc chạy, nên có thể làm chương trình crash. Không dùng khi không có lý do rõ ràng; tốt nhất viết kiểm tra runtime.
  - Khi chắc assertion an toàn vì tính chất cục bộ của code, thêm comment giải thích; nếu lý do hiển nhiên thì comment có thể bỏ.
  - Double assertion: khi chắc là an toàn, được phép ép kiểu qua `unknown` (dùng `unknown`, không dùng `any` hay `{}` làm kiểu trung gian). Tức `as unknown as X` *có* trường hợp hợp lệ, ngược với cách CC-18 liệt kê nó như cấm tuyệt đối.
  - LG-23: `!` không được dùng để che trường hợp có thể xảy ra; khớp nguồn.

## SRC-GTS-7 · Kiểu trả về: tuỳ tác giả, reviewer có thể yêu cầu

- **Mục:** https://google.github.io/styleguide/tsguide.html#return-types ; https://google.github.io/styleguide/tsguide.html#type-inference
- **Rule:** CC-19
- **Diễn giải:**
  - Ghi kiểu trả về cho hàm/phương thức hay không là do tác giả code. Reviewer có thể yêu cầu ghi để làm rõ kiểu trả về phức tạp. Dự án có thể có quy định riêng luôn ghi kiểu trả về, nhưng đó không phải yêu cầu chung.
  - Lợi ích khi ghi rõ: tài liệu chính xác hơn cho người đọc; lộ lỗi kiểu sớm hơn khi sửa code làm đổi kiểu trả về (đúng lý do CC-19 nêu).
  - Type inference: code được dựa vào suy luận kiểu; bỏ annotation khi kiểu hiển nhiên. Annotation không bị coi là thừa trên symbol export khi cần cho `isolatedDeclarations`. Có cần annotation hay không do reviewer quyết.
  - Hệ quả: CC-19 ("kiểu public khai báo tường minh") là quy định chặt hơn guide; hợp lệ như quy ước dự án, không phải chuẩn chung.

## SRC-GTS-8 · Khai báo kiểu tại chỗ khai báo cho kiểu cấu trúc

- **Mục:** https://google.github.io/styleguide/tsguide.html#use-structural-types
- **Rule:** CC-19
- **Diễn giải:**
  - Khi cài đặt dựa trên kiểu cấu trúc, ghi kiểu tường minh ngay tại khai báo symbol (ví dụ `const foo: Foo = {...}`), để lỗi báo ở chỗ khai báo thay vì ở chỗ gọi hàm, và để kiểm tra chặt hơn khi interface thay đổi trên diện rộng.
  - Dùng interface để định nghĩa kiểu cấu trúc, không dùng class.

## SRC-GTS-9 · Chỉ ném Error; khởi tạo bằng `new`

- **Mục:** https://google.github.io/styleguide/tsguide.html#only-throw-errors ; https://google.github.io/styleguide/tsguide.html#instantiate-errors-using-new
- **Rule:** CC-31
- **Diễn giải:**
  - Chỉ khi giá trị ném ra là `Error` thì mới có stack trace. Không ném primitive (chuỗi, số, `null`, `undefined`) hay object không phải `Error`; áp dụng cả cho `Promise.reject`.
  - Luôn dùng `new Error()` thay vì gọi `Error()`.
- **Trích:** "Do not throw primitives (including strings, numbers, null or undefined) or objects that are not instances of Error"

## SRC-GTS-10 · Catch rỗng phải có comment giải thích

- **Mục:** https://google.github.io/styleguide/tsguide.html#empty-catch-blocks
- **Rule:** CC-30
- **Diễn giải:**
  - Hiếm khi đúng nếu không làm gì với exception đã bắt. Khi thật sự hợp lý không làm gì trong `catch`, phải có comment giải thích lý do.
  - Đây là ngoại lệ nguồn nêu cho CC-30: `catch {}` có comment lý do hợp lệ (ví dụ lỗi được chấp nhận và đã cân nhắc) thì không phải "nuốt lỗi".
- **Trích:** "It is very rarely correct to do nothing in response to a caught exception."

## SRC-GTS-11 · Bắt và ném lại; giữ try gọn

- **Mục:** https://google.github.io/styleguide/tsguide.html#catching-and-rethrowing ; https://google.github.io/styleguide/tsguide.html#keep-try-blocks-focused
- **Rule:** CC-32
- **Diễn giải:**
  - Khi bắt lỗi, giả định mọi lỗi ném ra là `Error`; không phòng thủ thừa với kiểu không phải `Error` trừ khi API được biết chắc ném như vậy (kèm comment). Lý do: tránh lập trình phòng thủ thừa, lặp boilerplate vô ích.
  - Giữ khối `try` gọn: chuyển dòng không ném lỗi ra ngoài để người đọc biết phương thức nào ném. Ngoại lệ: được nới `try` bao cả vòng lặp vì lý do hiệu năng.
  - Phần "không bọc try/catch ở mọi hàm chỉ để log rồi ném lại" là kit suy ra từ tinh thần chống boilerplate phòng thủ; guide không nói thẳng.

## SRC-GTS-12 · Không để `debugger` trong code production

- **Mục:** https://google.github.io/styleguide/tsguide.html#debugger-statements
- **Rule:** CC-23
- **Diễn giải:**
  - Câu lệnh `debugger` không được có trong code production (mức bắt buộc).
  - Guide không nói về `console.log`; phần đó của CC-23 dựa vào nguồn khác (quy ước dùng logger của dự án).
- **Trích:** "Debugger statements must not be included in production code."

## SRC-GTS-13 · `const` mặc định, `readonly`, không export mutable

- **Mục:** https://google.github.io/styleguide/tsguide.html#use-const-and-let ; https://google.github.io/styleguide/tsguide.html#use-readonly ; https://google.github.io/styleguide/tsguide.html#mutable-exports
- **Rule:** CC-20
- **Diễn giải:**
  - Dùng `const` mặc định, `let` chỉ khi cần gán lại; không bao giờ dùng `var`.
  - Đánh dấu `readonly` cho thuộc tính không bao giờ gán lại ngoài constructor (không cần bất biến sâu).
  - Không `export let`: export mutable khó hiểu và khó debug; cần binding thay đổi được thì dùng getter.

## SRC-GTS-14 · Comment phải thêm thông tin; JSDoc cho người dùng code

- **Mục:** https://google.github.io/styleguide/tsguide.html#make-comments-that-actually-add-information ; https://google.github.io/styleguide/tsguide.html#jsdoc-versus-comments ; https://google.github.io/styleguide/tsguide.html#document-all-top-level-exports-of-modules
- **Rule:** CC-21, CC-24
- **Diễn giải:**
  - Tránh comment chỉ lặp lại tên và kiểu của tham số; `@param`/`@return` chỉ bắt buộc khi thêm thông tin.
  - Dùng JSDoc `/** */` cho tài liệu người dùng code cần đọc; dùng `//` cho comment về implementation.
  - Nên dùng JSDoc cho mọi export cấp cao nhất, và cho thuộc tính/phương thức có mục đích không hiển nhiên từ tên. Tức là JSDoc mô tả *hàm làm gì* cho người gọi là hợp lệ; CC-21 ("không kể lại code làm gì") chỉ nên áp cho comment implementation.

## SRC-GTS-15 · Không để thay đổi style ngoài lề làm loãng CL

- **Mục:** https://google.github.io/styleguide/tsguide.html#reformatting-existing-code
- **Rule:** CC-29
- **Diễn giải:**
  - Không bắt buộc sửa toàn bộ code cũ theo style mới (đánh đổi giữa churn và nhất quán). Nhưng nếu sửa đáng kể một file thì file đó nên theo style chuẩn.
  - Cẩn thận để các sửa style tiện tay không làm loãng trọng tâm của CL; nếu nhiều sửa style không cốt lõi thì tách sang CL riêng.
- **Trích:** "Be careful not to allow opportunistic style fixes to muddle the focus of a CL."

## SRC-GTS-16 · Nhất quán với code xung quanh

- **Mục:** https://google.github.io/styleguide/tsguide.html#consistency
- **Rule:** CC-28, CC-4
- **Diễn giải:**
  - Câu hỏi style mà guide không quy định dứt khoát: làm theo những gì code cùng file đang làm; chưa đủ thì theo các file cùng thư mục. File mới phải theo guide bất kể file xung quanh.

## SRC-GTS-17 · Thu nhỏ API export của module

- **Mục:** https://google.github.io/styleguide/tsguide.html#export-visibility ; https://google.github.io/styleguide/tsguide.html#import-paths
- **Rule:** CC-27, CC-22
- **Diễn giải:**
  - TypeScript không giới hạn được phạm vi nhìn thấy của symbol export, nên chỉ export những gì được dùng ngoài module và giữ bề mặt API export nhỏ.
  - Import paths: trong cùng dự án logic dùng import tương đối; cân nhắc hạn chế số bước `../../..` vì làm cấu trúc module khó hiểu.
  - Quy định "feature không import nội bộ feature khác" là kit suy ra từ việc giữ API export nhỏ; guide không nói về feature module.

## SRC-GTS-18 · Hằng số `CONSTANT_CASE`

- **Mục:** https://google.github.io/styleguide/tsguide.html#constants
- **Rule:** CC-16, CC-28
- **Diễn giải:**
  - `CONSTANT_CASE` báo hiệu giá trị không được thay đổi. Chỉ symbol cấp module, field static của class cấp module và giá trị enum cấp module được dùng `CONST_CASE`; giá trị có thể khởi tạo nhiều lần (biến cục bộ trong hàm) dùng `lowerCamelCase`.
  - Phù hợp ví dụ đặt tên hằng nghiệp vụ của CC-16 (`MAX_OTP_RETRY`) và vị trí "để ở chỗ chung" (cấp module).
