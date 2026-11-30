# MDN Web Docs (JavaScript reference & guide)

- **Loại:** docs chính thức (tài liệu tham chiếu ngôn ngữ JavaScript và Web API)
- **Tác giả/đơn vị:** Mozilla và cộng đồng đóng góp MDN
- **License:** CC BY-SA 2.5 (phần nội dung văn bản)
- **Phiên bản đối chiếu:** bản sống (living docs) tại thời điểm đọc; hành vi theo ECMAScript hiện hành
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://developer.mozilla.org/en-US/docs/Web/JavaScript

## SRC-MDN-1 · `null` và `undefined`: hai giá trị "rỗng" khác nhau

- **Mục:** https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/null#description
- **Rule:** LG-1
- **Diễn giải:**
  - JavaScript có hai giá trị nullish là `null` và `undefined`; `undefined` là "không có giá trị", `null` là "không có object". `null === undefined` là `false`, nhưng `null == undefined` là `true`.
  - Mục *Difference between null and undefined* nhắc phải để ý `==` (có ép kiểu) và `===` khi kiểm hai giá trị này.
  - MDN khuyên API **nên coi `null` và `undefined` là input tương đương** vì mỗi codebase có quy ước khác nhau. Vì vậy, phân biệt `null` (xoá giá trị) với vắng mặt (giữ nguyên) trong PATCH là **quy ước hợp đồng API do kit suy ra**, không phải điều MDN quy định. Finding LG-1 phải chỉ ra được hợp đồng nào bị vi phạm (ví dụ cột NOT NULL nhận `null`).
- **Trích:** "If you are designing an API, you should likely accept null and undefined as equivalent inputs"

## SRC-MDN-2 · `??` chỉ thay khi `null`/`undefined`; `||` thay mọi giá trị falsy

- **Mục:** https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing#description
- **Rule:** LG-2
- **Diễn giải:**
  - `||` trả vế phải khi vế trái là **bất kỳ** giá trị falsy nào, nên `0`, `''`, `NaN` hợp lệ bị đè bằng giá trị mặc định.
  - `??` chỉ trả vế phải khi vế trái là `null` hoặc `undefined`. Mục *Assigning a default value to a variable* minh hoạ đúng lỗi này.
  - Nếu nghiệp vụ thật sự muốn coi `0`/`''` là "thiếu" thì `||` là đúng ý; finding phải nêu giá trị falsy hợp lệ nào bị đè.
- **Trích:** "you may encounter unexpected behaviors if you consider some falsy values as usable (e.g., '' or 0)."

## SRC-MDN-3 · Danh sách giá trị falsy

- **Mục:** https://developer.mozilla.org/en-US/docs/Glossary/Falsy
- **Rule:** LG-2
- **Diễn giải:**
  - Falsy gồm: `null`, `undefined`, `false`, `NaN`, `0`, `-0`, `0n`, chuỗi rỗng, và `document.all`. `document.all` là object falsy duy nhất.
  - Hệ quả (kit suy ra từ danh sách): mảng rỗng `[]` và object rỗng `{}` là truthy, nên `if (!list)` không chặn được mảng rỗng; phải kiểm `list.length === 0`.
  - `if (!count)` coi `0` là thiếu vì `0` là falsy.

## SRC-MDN-4 · `Array.prototype.slice`: biên đầu/cuối và chỉ số âm

- **Mục:** https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/slice#parameters
- **Rule:** LG-3
- **Diễn giải:**
  - `end` là biên **không bao gồm**: lấy tới trước `end`. Chỉ số âm đếm từ cuối mảng.
  - `start >= length` trả mảng rỗng; `end >= length` bị kẹp về `length`; `end` ở trước hoặc bằng `start` trả mảng rỗng.
  - Áp vào phân trang (kit suy ra): `offset = (page - 1) * limit` hay `page * limit` phụ thuộc trang bắt đầu từ 0 hay 1; `limit` âm sẽ bị hiểu là "đếm từ cuối" chứ không báo lỗi; offset vượt tổng trả rỗng một cách im lặng. MDN chỉ mô tả ngữ nghĩa `slice`, không nói về API phân trang.
- **Trích:** "slice() extracts up to but not including end."

## SRC-MDN-5 · So sánh chuỗi: `includes` phân biệt hoa thường, cần chuẩn hoá Unicode

- **Mục:** https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/includes#case-sensitivity
- **Rule:** LG-4
- **Diễn giải:**
  - `String.prototype.includes` tìm **chuỗi con** và phân biệt hoa thường. Dùng `includes` để so khớp mã/email là kiểm "chứa", không phải "bằng".
  - `String.prototype.normalize()` (https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/normalize#description): hai chuỗi trông giống nhau có thể khác dãy code point nên `===` trả `false`; chuẩn hoá cùng dạng (NFC/NFD) rồi mới so.
  - `localeCompare` với `{ sensitivity: "base" }` so không phân biệt hoa thường/dấu (https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/localeCompare#using_options); kết quả phụ thuộc locale.
  - Việc chuẩn hoá email/mã trước khi lưu để tránh bản ghi trùng là kit suy ra; MDN không nói về email.
- **Trích:** "performs a case-sensitive search to determine whether a given string may be found within this string"

## SRC-MDN-6 · Number là IEEE 754 double: sai số thập phân và giới hạn số nguyên an toàn

- **Mục:** https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number#number_encoding
- **Rule:** LG-5
- **Diễn giải:**
  - `Number` là số thực 64-bit IEEE 754, độ chính xác khoảng 15–17 chữ số thập phân; phép tính vượt mức đó bị làm tròn.
  - Số nguyên chỉ chính xác trong khoảng ±(2^53 − 1) (`Number.MAX_SAFE_INTEGER`). Ngoài khoảng này, hai số nguyên khác nhau có thể bằng nhau (https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/MAX_SAFE_INTEGER). MDN gợi ý dùng `BigInt` cho số lớn hơn; ví dụ `#integer_range_for_number` cảnh báo JSON parser làm hỏng số nguyên ngoài khoảng an toàn và gợi ý dùng `String`/`BigInt`.
  - `Number.EPSILON` (https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/EPSILON#testing_equality): hệ nhị phân không biểu diễn đúng `0.1`, nên `0.1 + 0.2 !== 0.3`; không so số thực bằng `===`.
  - Việc "tiền phải tính bằng số nguyên đơn vị nhỏ nhất hoặc decimal" là kit suy ra từ các mục trên; MDN không nói về tiền.
- **Trích:** "Integers can only be represented without loss of precision in the range -2^53 + 1 to 2^53 - 1, inclusive"

## SRC-MDN-7 · `parseInt`: radix mặc định và dừng ở ký tự không hợp lệ

- **Mục:** https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/parseInt#description
- **Rule:** LG-5
- **Diễn giải:**
  - Không truyền radix: chuỗi bắt đầu bằng `0x`/`0X` được hiểu là hệ 16, còn lại là hệ 10. Chuỗi bắt đầu bằng `0` **không** bị hiểu là hệ 8 (hành vi hiện hành). MDN cảnh báo radix "không phải lúc nào cũng mặc định 10".
  - `parseInt` bỏ qua ký tự không hợp lệ và mọi ký tự sau đó: `parseInt("1e3", 10)` là `1`, `"12abc"` thành `12`. Ký tự đầu không đổi được thì trả `NaN`.
  - Rủi ro thực tế lớn hơn việc thiếu radix là **parse một phần** input bẩn mà không báo lỗi (kit suy ra).
- **Trích:** "Be careful — this does not always default to 10!"

## SRC-MDN-8 · `NaN` và chia cho 0

- **Mục:** https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isNaN#difference_between_number.isnan_and_global_isnan
- **Rule:** LG-5
- **Diễn giải:**
  - `NaN` không bằng chính nó: `==`/`===` với `NaN` luôn `false`, nên `if (x === NaN)` không bao giờ đúng. Dùng `Number.isNaN`.
  - Global `isNaN()` ép kiểu trước (`isNaN("abc")` là `true`); `Number.isNaN()` không ép kiểu.
  - Toán tử chia (https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Division#description): chia số cho `±0` ra `±Infinity`, `0/0` ra `NaN`, không ném lỗi. Chỉ `BigInt` chia `0n` mới ném `RangeError`. Vì vậy chia cho 0 lọt qua im lặng và lan ra kết quả.
- **Trích:** "you cannot test for equality with NaN using either the == or === operators"

## SRC-MDN-9 · `Date`: timestamp UTC, thành phần ngày theo timezone máy chạy

- **Mục:** https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date#date_components_and_time_zones
- **Rule:** LG-6
- **Diễn giải:**
  - `Date` lưu số **mili giây** kể từ epoch (1970-01-01 UTC); timestamp không phụ thuộc timezone (`#the_epoch_timestamps_and_invalid_date`).
  - Các getter như `getDate()`, `getHours()` đọc theo timezone **của môi trường chạy** (máy chủ), không lưu trong object; offset còn đổi theo DST. Tính "hôm nay" bằng getter local trên server là theo giờ server.
  - Mục `#date_time_string_format`: chuỗi chỉ có ngày (`"2011-10-10"`) được hiểu là UTC, còn chuỗi ngày-giờ không offset (`"2011-10-10T14:48:00"`) được hiểu là giờ local.
  - Lẫn ms với giây: kit suy ra từ việc `Date` dùng ms trong khi nhiều hệ (JWT `exp`, Unix time) dùng giây.
- **Trích:** "date-only forms are interpreted as a UTC time and date-time forms are interpreted as a local time."

## SRC-MDN-10 · Promise "trôi nổi" và lỗi bị mất khi không `await`/`return`

- **Mục:** https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises#chaining
- **Rule:** LG-7
- **Diễn giải:**
  - Handler khởi tạo promise mà không `return` thì không còn cách theo dõi kết quả; MDN gọi là promise "floating". Bước tiếp theo chạy sớm và có thể đọc dữ liệu chưa xong.
  - Rejection không có handler sẽ nổi lên cho host xử lý (`#promise_rejection_events`); trong Node đó là sự kiện `unhandledRejection` (xem SRC-NODE-1).
  - Trang `await` (https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/await#handling_rejected_promises): `await` một promise bị reject sẽ ném lý do reject, nên `try/catch` bắt được; thiếu `await` thì `try/catch` bao quanh không bắt được.
- **Trích:** "If the previous handler started a promise but did not return it, there's no way to track its settlement anymore"

## SRC-MDN-11 · `forEach` không chờ promise

- **Mục:** https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/forEach#description
- **Rule:** LG-8
- **Diễn giải:**
  - `forEach` gọi callback đồng bộ và bỏ qua giá trị trả về, nên callback `async` không được chờ; code sau `forEach` chạy trước khi các promise xong. Ví dụ trên trang cho tổng `0` thay vì `14`.
  - MDN chỉ sang mục *Composition* của guide Using promises để chạy tuần tự hoặc song song (SRC-MDN-12).
- **Trích:** "forEach() expects a synchronous function — it does not wait for promises."

## SRC-MDN-12 · Ghép promise: tuần tự hay song song, `Promise.all` fail-fast

- **Mục:** https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises#composition
- **Rule:** LG-8, LG-9, LG-10
- **Diễn giải:**
  - `Promise.all` (và các hàm cùng nhóm) chạy các promise **đồng thời**. Chạy tuần tự dùng `for…of` + `await`.
  - Trước khi chạy tuần tự, xét xem có thật cần không: nên chạy đồng thời trừ khi bước sau phụ thuộc kết quả bước trước.
  - `Promise.all` reject **ngay** khi một promise reject, nhưng các thao tác khác **vẫn tiếp tục chạy**; chỉ là kết quả của chúng không còn lấy được. MDN cảnh báo điều này có thể gây trạng thái không mong muốn. `Promise.allSettled` chờ mọi thao tác xong.
  - Giới hạn "không `Promise.all` trên cùng một transaction/connection" không nằm trong MDN; đó là ràng buộc của driver/ORM (xem nguồn stack).
- **Trích:** "it's always better to run promises concurrently … unless one promise's execution depends on another's result."

## SRC-MDN-13 · `Promise.allSettled` cho tác vụ độc lập, `Promise.all` cho tác vụ phụ thuộc

- **Mục:** https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/allSettled#description
- **Rule:** LG-10
- **Diễn giải:**
  - `allSettled` dùng khi các tác vụ không phụ thuộc nhau, hoặc khi luôn muốn biết kết quả từng promise (best-effort).
  - `all` hợp hơn khi các tác vụ phụ thuộc nhau hoặc muốn reject ngay khi có một lỗi.
  - Chọn sai là lỗi khi ý nghiệp vụ (best-effort hay all-or-nothing) ngược với hàm được dùng. Lưu ý: cả hai đều **không** huỷ hay hoàn tác các thao tác đã chạy (SRC-MDN-12).
- **Trích:** "typically used when you have multiple asynchronous tasks that are not dependent on one another to complete successfully"

## SRC-MDN-14 · `AbortSignal.timeout()`: đặt timeout cho thao tác async

- **Mục:** https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static#description
- **Rule:** LG-11
- **Diễn giải:**
  - `AbortSignal.timeout(ms)` trả về signal tự abort sau thời gian chỉ định, lý do là `DOMException` tên `TimeoutError`. Ví dụ trên trang truyền signal vào `fetch` để giới hạn thời gian request.
  - MDN không nói `fetch` có hay không có timeout mặc định; việc "gọi ra ngoài phải có timeout" là kit suy ra. Node có `AbortSignal.timeout` toàn cục cho `fetch` tích hợp.
- **Trích:** "returns an AbortSignal that will automatically abort after a specified time."

## SRC-MDN-15 · Idempotent: POST/PATCH không đảm bảo idempotent

- **Mục:** https://developer.mozilla.org/en-US/docs/Glossary/Idempotent
- **Rule:** LG-11, LG-15
- **Diễn giải:**
  - Một method HTTP là idempotent nếu gọi một lần hay nhiều lần giống hệt nhau đều cho cùng tác động **dự định** lên server. Method an toàn, `PUT` và `DELETE` là idempotent; `POST`, `PATCH` thì không đảm bảo.
  - Idempotency là trách nhiệm của server: spec không ép buộc, route nào cũng có thể vi phạm.
  - Hệ quả (kit suy ra): retry tự động một `POST` tạo đơn/trừ tiền có thể tạo tác động hai lần; cần idempotency key (xem SRC-STRIPE-1) hoặc ràng buộc unique.
- **Trích:** "The POST and PATCH methods are not guaranteed to be idempotent."

## SRC-MDN-16 · Khối `finally` luôn chạy: chỗ nhả tài nguyên

- **Mục:** https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/try...catch#the_finally_block
- **Rule:** LG-16
- **Diễn giải:**
  - `finally` luôn chạy trước khi thoát khỏi `try…catch…finally`, kể cả khi có ngoại lệ không bị bắt. Ví dụ `#resource_cleanup_using_finally` dùng nó để luôn đóng file.
  - MDN khuyên không đặt `return`/`throw`/`break` trong `finally` vì đè luồng điều khiển trước đó.
  - Nhả lock trong `finally` là áp dụng trực tiếp của mục này (kit suy ra); TTL, chủ sở hữu lock, vòng chờ là chuyện của cơ chế lock (xem SRC-PGTX-5 và nguồn Redis).
- **Trích:** "It always executes, regardless of whether an exception was thrown or caught."

## SRC-MDN-17 · Spread object: thuộc tính sau đè thuộc tính trước

- **Mục:** https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Spread_syntax#spread_in_object_literals
- **Rule:** LG-21
- **Diễn giải:**
  - Khi spread nhiều object vào một object, thuộc tính trùng tên lấy **giá trị gán sau cùng**. Ví dụ trên trang: `{ x: 41, ...obj1, ...obj2, y: 9 }`.
  - Hệ quả (kit suy ra): `{ status, ...dto }` để `dto.status` của client đè field hệ thống; `{ ...dto, status }` giữ `status` nhưng mọi field hệ thống khác có trong `dto` (`role`, `ownerId`) vẫn lọt vào. MDN không bàn về mass assignment; phần bảo mật thuộc nguồn OWASP.
- **Trích:** "the property takes the last value assigned while remaining in the position it was originally set."

## SRC-MDN-18 · `Array.prototype.find` trả `undefined` khi không thấy

- **Mục:** https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/find#return_value
- **Rule:** LG-23
- **Diễn giải:**
  - `find` trả phần tử đầu tiên thoả điều kiện, **không có thì trả `undefined`**. Code dùng kết quả mà không kiểm sẽ ném `TypeError` khi truy cập thuộc tính.
  - Tương tự cho truy vấn DB trả `null`/mảng rỗng là kit suy ra; hành vi cụ thể của `findOne`/`findOneOrFail` xem nguồn ORM.
- **Trích:** "The first element in the array that satisfies the provided testing function. Otherwise, undefined is returned."

## SRC-MDN-19 · `Set`/`Map`: tra cứu dưới tuyến tính so với quét mảng

- **Mục:** https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set#performance
- **Rule:** LG-28
- **Diễn giải:**
  - Spec yêu cầu `Set` có thời gian truy cập trung bình **dưới tuyến tính** theo số phần tử (`#description`); `has()` trung bình nhanh hơn `Array.prototype.includes` trên mảng cùng kích thước.
  - Hệ quả (kit suy ra): `a.map(x => b.find(...))` là O(n·m); dựng `Map`/`Set` từ `b` trước rồi tra cứu thì gần O(n + m). MDN không nói ngưỡng dữ liệu nào là "lớn".
- **Trích:** "it is, on average, faster than the Array.prototype.includes method when an array has a length equal to a set's size."
