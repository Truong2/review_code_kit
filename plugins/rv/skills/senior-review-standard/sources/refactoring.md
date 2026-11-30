# Martin Fowler, Refactoring (ấn bản 2, 2018)

- **Loại:** sách + catalog trực tuyến
- **Tác giả/đơn vị:** Martin Fowler (ch.3 Bad Smells in Code viết cùng Kent Beck)
- **License:** bản quyền (Addison-Wesley / Martin Fowler) — chỉ diễn giải
- **Phiên bản đối chiếu:** *Refactoring: Improving the Design of Existing Code*, ấn bản 2 (2018), ISBN 978-0134757599; catalog https://refactoring.com/catalog/ (tên refactoring theo ấn bản 2)
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://refactoring.com/catalog/

> Code smell (ch.3) đối chiếu theo đoạn trích chương 3 nhà xuất bản đăng công khai trên InformIT (https://www.informit.com/articles/article.aspx?p=2952392, mỗi smell một trang `&seqNum=n`). Trang catalog chỉ có phác thảo và tên gọi khác (alias); nhóm chương lấy từ tag của catalog (`basic` = ch.6, `encapsulation` = ch.7, `moving-features` = ch.8, `organizing-data` = ch.9, `simplify-conditional-logic` = ch.10, `refactoring-apis` = ch.11). Chỉ diễn giải, không có dòng Trích.

## SRC-REFACTORING-1 · Smell: Mysterious Name

- **Mục:** Refactoring (2018), ch.3 Bad Smells in Code, mục Mysterious Name — https://www.informit.com/articles/article.aspx?p=2952392
- **Rule:** CC-1, CC-3, CC-4
- **Diễn giải:**
  - Code phải rõ ràng, và tên tốt là phần quan trọng nhất của sự rõ ràng. Đổi tên là refactoring thường làm nhất: Change Function Declaration (đổi tên hàm), Rename Variable, Rename Field.
  - Nếu không nghĩ ra tên tốt cho một thứ, thường là dấu hiệu thiết kế có vấn đề sâu hơn.
  - Catalog: Change Function Declaration (alias Rename Function, Rename Method, Change Signature) — https://refactoring.com/catalog/changeFunctionDeclaration.html ; Rename Variable — https://refactoring.com/catalog/renameVariable.html

## SRC-REFACTORING-2 · Smell: Duplicated Code

- **Mục:** Refactoring (2018), ch.3 Bad Smells in Code, mục Duplicated Code — https://www.informit.com/articles/article.aspx?p=2952392&seqNum=2
- **Rule:** CC-13
- **Diễn giải:**
  - Cùng một cấu trúc code ở nhiều chỗ: người đọc phải so từng bản để tìm khác biệt, và mỗi lần sửa phải tìm sửa mọi bản.
  - Cách sửa: Extract Function rồi gọi từ các chỗ; code giống nhưng chưa y hệt thì Slide Statements để gom phần giống lại trước khi tách; trùng ở các lớp con thì Pull Up Method.

## SRC-REFACTORING-3 · Smell: Long Function

- **Mục:** Refactoring (2018), ch.3 Bad Smells in Code, mục Long Function — https://www.informit.com/articles/article.aspx?p=2952392&seqNum=3
- **Rule:** CC-6, CC-7, CC-21
- **Diễn giải:**
  - Chương trình sống lâu và dễ hiểu thường có hàm ngắn. Thước đo không phải số dòng mà là khoảng cách ngữ nghĩa giữa việc code làm (what) và cách nó làm (how).
  - Heuristic: mỗi khi thấy cần comment một khối code, tách khối đó thành hàm đặt tên theo ý định, kể cả khi lời gọi dài hơn code nó thay.
  - Điều kiện lớn: Decompose Conditional. Vòng lặp: tách vòng lặp và thân; khó đặt tên thì có thể vòng lặp đang làm hai việc (Split Loop). `switch` lặp lại: Replace Conditional with Polymorphism.
  - Sách không đưa ngưỡng số dòng; ngưỡng ~40 dòng của CC-7 lấy từ Google TS Style Guide.

## SRC-REFACTORING-4 · Smell: Long Parameter List

- **Mục:** Refactoring (2018), ch.3 Bad Smells in Code, mục Long Parameter List — https://www.informit.com/articles/article.aspx?p=2952392&seqNum=4
- **Rule:** CC-10, CC-9
- **Diễn giải:**
  - Danh sách tham số dài gây khó hiểu. Cách sửa: Replace Parameter with Query (bỏ tham số suy ra được từ tham số khác), Preserve Whole Object (truyền cả cấu trúc thay vì tách từng field), Introduce Parameter Object (gom nhóm tham số luôn đi cùng nhau), Remove Flag Argument (bỏ tham số cờ chọn hành vi), Combine Functions into Class (nhiều hàm cùng nhận một bộ tham số).
  - Lưu ý: Introduce Parameter Object nhắm nhóm tham số *luôn đi cùng nhau* (data clump), không phải gom bừa mọi tham số chỉ để giảm số lượng.

## SRC-REFACTORING-5 · Smell: Mutable Data

- **Mục:** Refactoring (2018), ch.3 Bad Smells in Code, mục Mutable Data — https://www.informit.com/articles/article.aspx?p=2952392&seqNum=6
- **Rule:** CC-11, CC-20, CC-12
- **Diễn giải:**
  - Sửa dữ liệu có thể gây hỏng ở chỗ khác bất ngờ, nhất là khi chỉ xảy ra trong điều kiện hiếm. Không bỏ hẳn được mutation thì giảm rủi ro: Encapsulate Variable (dồn cập nhật qua hàm hẹp), Split Variable, Separate Query from Modifier, Remove Setting Method, Replace Derived Variable with Query, Change Reference to Value (thay cả giá trị thay vì sửa ruột bên trong).
  - Ngoại lệ nguồn nêu: rủi ro tăng theo phạm vi của biến; biến cục bộ đổi trong vài dòng thường không đáng lo. Nên CC-20 không nhắm `let` cục bộ ngắn.

## SRC-REFACTORING-6 · Smell: Divergent Change, Shotgun Surgery, Feature Envy

- **Mục:** Refactoring (2018), ch.3 Bad Smells in Code, mục Divergent Change — https://www.informit.com/articles/article.aspx?p=2952392&seqNum=7 ; Shotgun Surgery; Feature Envy
- **Rule:** CC-25, CC-13
- **Diễn giải:**
  - Divergent Change: một module phải sửa vì nhiều lý do khác nhau (ví dụ đổi DB và đổi nghiệp vụ tài chính cùng chạm một module). Cách sửa: Split Phase (nếu là chuỗi bước), Move Function, Extract Function, Extract Class. Ranh giới ngữ cảnh thường chỉ lộ rõ khi hệ thống lớn dần.
  - Shotgun Surgery (ngược lại): một thay đổi buộc sửa lặt vặt ở nhiều module; dùng Move Function / Move Field để gom về một chỗ.
  - Feature Envy: hàm dùng dữ liệu của module khác nhiều hơn của module mình thì nên chuyển sang đó (Move Function).
  - Áp vào "đặt đúng thư mục/tầng" (CC-25) là kit suy ra.

## SRC-REFACTORING-7 · Smell: Speculative Generality

- **Mục:** Refactoring (2018), ch.3 Bad Smells in Code, mục Speculative Generality — https://www.informit.com/articles/article.aspx?p=2952392&seqNum=15
- **Rule:** CC-14, CC-22
- **Diễn giải:**
  - Thêm hook, trường hợp đặc biệt, tham số cho nhu cầu "có thể sẽ cần" làm code khó hiểu; chỉ giữ khi đang thật sự dùng. Cách sửa: Collapse Hierarchy, Inline Function, Inline Class, Change Function Declaration (bỏ tham số không dùng).
  - Nếu caller duy nhất của hàm/lớp là test, xoá test đó và Remove Dead Code.

## SRC-REFACTORING-8 · Smell: Primitive Obsession

- **Mục:** Refactoring (2018), ch.3 Bad Smells in Code, mục Primitive Obsession — https://www.informit.com/articles/article.aspx?p=2952392&seqNum=11
- **Rule:** CC-16, CC-17
- **Diễn giải:**
  - Dùng số, chuỗi trần cho khái niệm nghiệp vụ (tiền, khoảng, mã trạng thái) thay vì kiểu riêng; biến "stringly typed". Cách sửa: Replace Primitive with Object; nếu primitive là type code điều khiển rẽ nhánh thì Replace Type Code with Subclasses rồi Replace Conditional with Polymorphism.
  - Dùng `enum`/`as const` cho trạng thái (CC-17) là dạng nhẹ của cùng ý: kit suy ra.

## SRC-REFACTORING-9 · Smell: Insider Trading

- **Mục:** Refactoring (2018), ch.3 Bad Smells in Code, mục Insider Trading — https://www.informit.com/articles/article.aspx?p=2952392&seqNum=19
- **Rule:** CC-27
- **Diễn giải:**
  - Module trao đổi dữ liệu và biết về nội bộ của nhau quá nhiều làm tăng coupling. Một phần trao đổi là không tránh được; cần giảm và làm cho minh bạch.
  - Cách sửa: Move Function, Move Field; tách module thứ ba cho mối quan tâm chung; Hide Delegate. Với kế thừa: Replace Subclass/Superclass with Delegate.
  - Quy định cụ thể "chỉ import qua public API của feature" và "không import vòng" là kit suy ra.

## SRC-REFACTORING-10 · Smell: Large Class

- **Mục:** Refactoring (2018), ch.3 Bad Smells in Code, mục Large Class — https://www.informit.com/articles/article.aspx?p=2952392&seqNum=20
- **Rule:** CC-26
- **Diễn giải:**
  - Lớp làm quá nhiều thường lộ ra qua quá nhiều field, kéo theo trùng lặp. Cách sửa: Extract Class gom field liên quan (tiền tố/hậu tố chung là gợi ý), Extract Superclass, Replace Type Code with Subclasses; hoặc đơn giản là bỏ trùng lặp bên trong.
  - Xem client dùng lớp: nếu mỗi nhóm client chỉ dùng một tập con tính năng, tập con đó là ứng viên tách lớp.
  - Sách không đưa ngưỡng số dòng hay số dependency; các ngưỡng của CC-26 là kit tự đặt.

## SRC-REFACTORING-11 · Replace Nested Conditional with Guard Clauses

- **Mục:** https://refactoring.com/catalog/replaceNestedConditionalWithGuardClauses.html — Refactoring (2018), ch.10 Simplifying Conditional Logic
- **Rule:** CC-8
- **Diễn giải:**
  - Khi một nhánh là trường hợp bất thường, kiểm nó và `return` ngay (guard clause) thay vì lồng `if/else`; đường chính nằm ở mức thụt lề thấp, nói rõ "đây là trường hợp hiếm".
  - Fowler cho rằng quy tắc "một điểm ra" không hữu ích; điều quan trọng là sự rõ ràng.
  - Phác thảo trên catalog: chuỗi `if/else` lồng gán `result` được thay bằng các `if (...) return ...;` liên tiếp.

## SRC-REFACTORING-12 · Remove Flag Argument

- **Mục:** https://refactoring.com/catalog/removeFlagArgument.html — Refactoring (2018), ch.11 Refactoring APIs
- **Rule:** CC-9
- **Diễn giải:**
  - Tham số cờ (caller truyền giá trị để chọn nhánh logic) làm API khó hiểu: đọc lời gọi không biết `true` nghĩa là gì. Thay bằng các hàm tường minh cho từng trường hợp (alias: Replace Parameter with Explicit Methods).
  - Ngoại lệ Fowler nêu (bài bliki FlagArgument, 2011, https://martinfowler.com/bliki/FlagArgument.html): khi giá trị đến từ dữ liệu (ví dụ checkbox trên UI) thì truyền thẳng có thể tiện hơn; khi hai nhánh dùng chung nhiều code, giữ một hàm private nhận cờ và cho các hàm public tường minh gọi vào.
  - CC-9 chỉ đưa hai lựa chọn (tách hàm / object option có tên) và không nêu các ngoại lệ trên.

## SRC-REFACTORING-13 · Introduce Parameter Object

- **Mục:** https://refactoring.com/catalog/introduceParameterObject.html — Refactoring (2018), ch.6 A First Set of Refactorings
- **Rule:** CC-10
- **Diễn giải:**
  - Nhóm tham số thường đi cùng nhau (ví dụ `startDate, endDate`) thì gom thành một đối tượng (`aDateRange`). Lợi ích: đặt tên cho khái niệm, giảm số tham số, và tạo chỗ để chuyển hành vi liên quan vào.

## SRC-REFACTORING-14 · Separate Query from Modifier

- **Mục:** https://refactoring.com/catalog/separateQueryFromModifier.html — Refactoring (2018), ch.11 Refactoring APIs
- **Rule:** CC-12, CC-3
- **Diễn giải:**
  - Hàm vừa trả giá trị vừa có side effect quan sát được (phác thảo: tính tổng hoá đơn rồi gửi bill) thì tách thành hàm query không side effect và hàm modifier riêng.
  - Hàm trả giá trị mà không có side effect quan sát được thì gọi bao nhiêu lần, di chuyển đi đâu cũng an toàn.

## SRC-REFACTORING-15 · Replace Magic Literal

- **Mục:** https://refactoring.com/catalog/replaceMagicLiteral.html — nhóm Organizing Data (tag `organizing-data` trên catalog)
- **Rule:** CC-16
- **Diễn giải:**
  - Literal mang ý nghĩa (ví dụ `9.81`) thay bằng hằng số có tên (`STANDARD_GRAVITY`). Alias: Replace Magic Number with Symbolic Constant.

## SRC-REFACTORING-16 · Remove Dead Code

- **Mục:** https://refactoring.com/catalog/removeDeadCode.html — Refactoring (2018), ch.8 Moving Features
- **Rule:** CC-22
- **Diễn giải:**
  - Code không dùng nữa thì xoá, kể cả code bị comment-out; version control giữ lịch sử khi cần lấy lại.

## SRC-REFACTORING-17 · Replace Inline Code with Function Call

- **Mục:** https://refactoring.com/catalog/replaceInlineCodeWithFunctionCall.html — Refactoring (2018), ch.8 Moving Features
- **Rule:** CC-15
- **Diễn giải:**
  - Đoạn code tự viết làm đúng việc mà một hàm sẵn có (trong code base hoặc thư viện) đã làm thì thay bằng lời gọi hàm đó; tên hàm giải thích mục đích và tránh lệch hành vi.
  - Áp vào "danh mục tái dùng" của dự án và mức 🟠 khi bản mới lệch hành vi là kit suy ra.

## SRC-REFACTORING-18 · Extract Function và Split Phase

- **Mục:** https://refactoring.com/catalog/extractFunction.html — Refactoring (2018), ch.6 A First Set of Refactorings; xem thêm https://refactoring.com/catalog/splitPhase.html
- **Rule:** CC-6, CC-7
- **Diễn giải:**
  - Extract Function (alias Extract Method): tách đoạn code thành hàm đặt tên theo mục đích (what), không theo cách làm (how). Ngược lại là Inline Function.
  - Split Phase: code xử lý hai việc nối tiếp (phân tích input rồi tính toán) thì tách thành hai pha với cấu trúc dữ liệu trung gian.

## SRC-REFACTORING-19 · Replace Error Code with Exception

- **Mục:** https://refactoring.com/catalog/replaceErrorCodeWithException.html — nhóm Refactoring APIs (tag `refactoring-apis`, `errors` trên catalog)
- **Rule:** CC-31
- **Diễn giải:**
  - Hàm trả mã lỗi (ví dụ `-23`) thì đổi sang ném exception có kiểu riêng mang mã đó (`new OrderProcessingError(-23)`); exception là cơ chế riêng cho lỗi, không lẫn với giá trị trả về.

## SRC-REFACTORING-20 · Smell: Comments

- **Mục:** Refactoring (2018), ch.3 Bad Smells in Code, mục Comments — https://www.informit.com/articles/article.aspx?p=2952392&seqNum=24
- **Rule:** CC-21
- **Diễn giải:**
  - Comment tự nó không xấu, nhưng thường dùng để che code tệ. Khi thấy cần comment, trước hết refactor để comment thừa: Extract Function cho khối cần giải thích, Change Function Declaration để đổi tên, Introduce Assertion để nói ràng buộc trạng thái.
  - Comment hợp lệ: đánh dấu chỗ chưa chắc chắn, và giải thích *vì sao* làm như vậy. Khớp CC-21.

## SRC-REFACTORING-21 · Xây test: test biên và test tái hiện bug

- **Mục:** Refactoring (2018), ch.4 Building Tests, mục Probing the Boundaries; Modifying the Fixture
- **Rule:** TST-4, TST-7, TST-8
- **Diễn giải:**
  - Probing the Boundaries: ngoài trường hợp bình thường, chủ động test biên (collection rỗng, số 0, số âm, input không hợp lệ) để xem code cư xử thế nào khi bị dùng sai.
  - Modifying the Fixture: không dùng chung fixture có thể bị sửa giữa các test (test sẽ ảnh hưởng nhau); dựng fixture mới cho từng test (`beforeEach`).
  - Sách khuyên: khi nhận báo bug, bắt đầu bằng viết unit test lộ ra bug đó (ủng hộ TST-8).

## SRC-REFACTORING-22 · Hai chiếc mũ: thêm tính năng và refactor là hai việc tách biệt

- **Mục:** Refactoring (2018), ch.2 Principles in Refactoring, mục The Two Hats
- **Rule:** CC-29
- **Diễn giải:**
  - Lúc thêm chức năng thì không sửa cấu trúc code hiện có; lúc refactor thì không thêm chức năng. Người lập trình đổi mũ thường xuyên nhưng biết mình đang đội mũ nào.
  - Yêu cầu tách PR cho thay đổi ngoài phạm vi (CC-29) là kit suy ra; Fowler cũng khuyến khích refactor nhỏ liên tục trong lúc làm tính năng, nên dọn nhỏ vùng đang sửa không phải vi phạm.
