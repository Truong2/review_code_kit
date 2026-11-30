# Robert C. Martin, Clean Code (2008)

- **Loại:** sách
- **Tác giả/đơn vị:** Robert C. Martin (chương 7 Error Handling do Michael Feathers viết)
- **License:** bản quyền (Prentice Hall) — chỉ diễn giải
- **Phiên bản đối chiếu:** *Clean Code: A Handbook of Agile Software Craftsmanship*, ấn bản 1 (2008), ISBN 978-0132350884
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://www.pearson.com/en-us/subject-catalog/p/clean-code/P200000009088/9780132350884

> Không đọc nguyên văn. Mã chương/mục đối chiếu theo mục lục của nhà xuất bản và danh sách mã heuristic ch.17 công khai. Mọi nội dung là diễn giải, không có dòng Trích.

## SRC-CLEANCODE-1 · Tên phải lộ ý định (Use Intention-Revealing Names, N1)

- **Mục:** Clean Code (2008), ch.2 Meaningful Names, mục Use Intention-Revealing Names; ch.17, N1 Choose Descriptive Names; N2 Choose Names at the Appropriate Level of Abstraction
- **Rule:** CC-1
- **Diễn giải:**
  - Tên biến/hàm/lớp phải trả lời được: nó tồn tại để làm gì, dùng thế nào. Nếu tên cần comment giải thích thì tên chưa lộ ý định.
  - N1: chọn tên mô tả, và đổi tên khi ý nghĩa đã trôi theo code. N2: tên ở đúng mức trừu tượng, nói về khái niệm chứ không nói cách cài đặt (ví dụ không đặt tên theo phương tiện kỹ thuật cụ thể khi khái niệm chung hơn).
  - Kit dùng ví dụ nghiệp vụ (`activeUsers`); sách dùng ví dụ kỹ thuật, nhưng nguyên tắc trùng nhau.

## SRC-CLEANCODE-2 · Tránh tên gây hiểu sai và tên chỉ khác nhau bằng số/từ thừa

- **Mục:** Clean Code (2008), ch.2 Meaningful Names, mục Avoid Disinformation; Make Meaningful Distinctions
- **Rule:** CC-1
- **Diễn giải:**
  - Avoid Disinformation: không gắn tên gợi một kiểu/cấu trúc mà biến không phải là (ví dụ gọi là "List" khi không phải list). Đây là gốc của vế "không nói kiểu dữ liệu" trong CC-1.
  - Make Meaningful Distinctions: tên đánh số (`a1`, `a2`…) và từ nhiễu (`Info`, `Data`, `Object`…) không phân biệt được ý nghĩa; hai tên khác nhau phải mang nghĩa khác nhau.

## SRC-CLEANCODE-3 · Tên hàm là động từ; vị từ tiền tố `is`

- **Mục:** Clean Code (2008), ch.2 Meaningful Names, mục Method Names; Class Names
- **Rule:** CC-2, CC-3
- **Diễn giải:**
  - Method Names: tên phương thức là động từ hoặc cụm động từ. Accessor, mutator và predicate đặt theo giá trị và tiền tố `get`/`set`/`is` (theo chuẩn JavaBean).
  - Class Names: tên lớp là danh từ, không phải động từ.
  - CC-2 mở rộng từ "predicate dùng `is`" sang mọi biến boolean (`has`, `can`): kit suy ra từ mục này, sách chỉ nói cho phương thức predicate.

## SRC-CLEANCODE-4 · Không có side effect ẩn; tên phải nói hết việc hàm làm

- **Mục:** Clean Code (2008), ch.3 Functions, mục Have No Side Effects; ch.17, N7 Names Should Describe Side-Effects; G20 Function Names Should Say What They Do
- **Rule:** CC-3, CC-12
- **Diễn giải:**
  - Have No Side Effects: hàm hứa làm một việc nhưng lén làm thêm (khởi tạo session trong hàm kiểm mật khẩu) tạo ra temporal coupling và bug khó thấy. Nếu buộc phải giữ thì tên phải nói ra việc đó.
  - N7: tên mô tả mọi việc hàm làm, kể cả side effect; không dùng động từ đơn giản che việc tạo mới hay ghi.
  - G20: nếu phải đọc implementation (hoặc docs) mới biết hàm làm gì thì tên sai, cần đổi tên hoặc đổi thiết kế.

## SRC-CLEANCODE-5 · Một khái niệm một từ; không chơi chữ

- **Mục:** Clean Code (2008), ch.2 Meaningful Names, mục Pick One Word per Concept; Don't Pun; ch.17, G11 Inconsistency
- **Rule:** CC-4
- **Diễn giải:**
  - Pick One Word per Concept: chọn một từ cho một khái niệm trừu tượng và dùng thống nhất (không lẫn fetch/retrieve/get cho cùng một kiểu thao tác ở các lớp khác nhau).
  - Don't Pun: ngược lại, không dùng cùng một từ cho hai ý khác nhau.
  - G11: làm việc gì theo một cách thì làm mọi việc tương tự theo cùng cách đó (nguyên tắc ít bất ngờ).

## SRC-CLEANCODE-6 · Không mã hoá kiểu/tiền tố vào tên; tên phát âm được

- **Mục:** Clean Code (2008), ch.2 Meaningful Names, mục Use Pronounceable Names; Avoid Encodings (Hungarian Notation, Member Prefixes, Interfaces and Implementations); Avoid Mental Mapping; ch.17, N6 Avoid Encodings; G16 Obscured Intent
- **Rule:** CC-5
- **Diễn giải:**
  - Tên phải phát âm được, không bắt người đọc giải mã chữ viết tắt (Use Pronounceable Names, Avoid Mental Mapping).
  - Avoid Encodings / N6: không ghép kiểu hay phạm vi vào tên (Hungarian, tiền tố `m_`); compiler và IDE đã biết kiểu.
  - Interfaces and Implementations: tác giả không thích tiền tố `I` cho interface; nếu buộc phải mã hoá thì mã hoá phía implementation. Đây là sở thích tác giả, nên CC-5 ghi đúng là "nếu dự án không dùng".
  - G16: Hungarian notation, biểu thức nén và magic number đều che ý định.

## SRC-CLEANCODE-7 · Độ dài tên tương ứng phạm vi (ngoại lệ cho tên ngắn)

- **Mục:** Clean Code (2008), ch.2 Meaningful Names, mục Use Searchable Names; ch.17, N5 Use Long Names for Long Scopes
- **Rule:** CC-5, CC-1
- **Diễn giải:**
  - Độ dài tên nên tương xứng với kích thước phạm vi. Tên một chữ cái chỉ hợp với biến cục bộ trong hàm ngắn (ví dụ biến đếm vòng lặp); phạm vi càng rộng tên càng phải dài và tìm được.
  - Đây là ngoại lệ nguồn nêu rõ: không coi `i`, `e`, `x` trong vòng lặp/arrow ngắn là vi phạm CC-1/CC-5.

## SRC-CLEANCODE-8 · Hàm làm một việc, ở một mức trừu tượng

- **Mục:** Clean Code (2008), ch.3 Functions, mục Do One Thing; Sections within Functions; One Level of Abstraction per Function; Reading Code from Top to Bottom: The Stepdown Rule; ch.17, G30 Functions Should Do One Thing; G34 Functions Should Descend Only One Level of Abstraction
- **Rule:** CC-6
- **Diễn giải:**
  - Hàm chỉ làm một việc. Phép thử: nếu tách được một hàm khác ra với tên không chỉ là diễn đạt lại implementation, thì hàm đang làm nhiều hơn một việc. Hàm chia thành các "section" (khai báo, khởi tạo, xử lý…) là dấu hiệu làm nhiều việc.
  - Câu lệnh trong hàm phải cùng một mức trừu tượng; trộn khái niệm cấp cao với chi tiết cấp thấp làm người đọc không phân biệt được đâu là ý chính.
  - Stepdown rule: đọc code từ trên xuống, mỗi hàm dẫn sang hàm ở mức trừu tượng thấp hơn kế tiếp.

## SRC-CLEANCODE-9 · Hàm phải nhỏ; khối lồng ít cấp

- **Mục:** Clean Code (2008), ch.3 Functions, mục Small!; Blocks and Indenting
- **Rule:** CC-7, CC-8
- **Diễn giải:**
  - Quy tắc đầu tiên của hàm là nhỏ, quy tắc thứ hai là nhỏ hơn nữa. Tác giả nói hàm hiếm khi nên dài tới 20 dòng; đây là kinh nghiệm cá nhân, sách không đưa số liệu nghiên cứu.
  - Khối trong `if`/`else`/`while` nên chỉ một dòng (thường là lời gọi hàm), và mức thụt lề của hàm không nên quá một hoặc hai.
  - Ngưỡng ~40 dòng và "lồng trên 3 cấp" của CC-7 lỏng hơn sách; ngưỡng 40 dòng khớp Google TS Style Guide (SRC-GTS-1).

## SRC-CLEANCODE-10 · Nhiều `return` được phép trong hàm nhỏ

- **Mục:** Clean Code (2008), ch.3 Functions, mục Structured Programming
- **Rule:** CC-8
- **Diễn giải:**
  - Quy tắc "một điểm vào, một điểm ra" (Dijkstra) chỉ có lợi đáng kể với hàm lớn. Với hàm nhỏ, nhiều `return`, `break`, `continue` có khi còn rõ ý hơn; `goto` thì tránh.
  - Sách không gọi tên "guard clause"; việc ưu tiên guard clause thay if lồng là kit suy ra từ mục này cùng Blocks and Indenting. Nguồn trực tiếp là Fowler, Replace Nested Conditional with Guard Clauses (SRC-REFACTORING-11).

## SRC-CLEANCODE-11 · Tham số cờ (flag) và tham số chọn hành vi

- **Mục:** Clean Code (2008), ch.3 Functions, mục Function Arguments › Flag Arguments; ch.17, F3 Flag Arguments; G15 Selector Arguments
- **Rule:** CC-9
- **Diễn giải:**
  - Truyền boolean vào hàm báo hiệu hàm làm hơn một việc (một việc khi `true`, một việc khi `false`). Nên tách thành hai hàm.
  - G15: tham số "selector" (boolean, enum, số nguyên) dùng để chọn hành vi ở đầu hàm cũng vậy; thường nên tách thành nhiều hàm.
  - Sách nói tuyệt đối, không nêu ngoại lệ. Fowler có nêu ngoại lệ (SRC-REFACTORING-12).

## SRC-CLEANCODE-12 · Số lượng tham số và Argument Objects

- **Mục:** Clean Code (2008), ch.3 Functions, mục Function Arguments (Dyadic Functions, Triads, Argument Objects); ch.17, F1 Too Many Arguments
- **Rule:** CC-10
- **Diễn giải:**
  - Lý tưởng là không tham số, rồi một, rồi hai. Ba tham số nên tránh khi có thể. Trên ba cần lý do rất đặc biệt và hầu như không nên dùng.
  - Argument Objects: khi hàm cần hơn hai, ba tham số, có khả năng vài tham số nên gom thành một lớp/đối tượng riêng; gom lại không phải gian lận mà là đặt tên cho một khái niệm.
  - Rủi ro truyền nhầm thứ tự với hàm hai, ba tham số được nêu ở mục Dyadic Functions / Triads.

## SRC-CLEANCODE-13 · Tránh output argument (sửa tham số đầu vào)

- **Mục:** Clean Code (2008), ch.3 Functions, mục Have No Side Effects › Output Arguments; ch.17, F2 Output Arguments
- **Rule:** CC-11
- **Diễn giải:**
  - Tham số tự nhiên được đọc là đầu vào. Hàm sửa tham số để trả kết quả gây hiểu sai và bắt người đọc phải kiểm signature.
  - Nếu hàm phải đổi trạng thái của một thứ, nó nên đổi trạng thái của chính đối tượng sở hữu nó (gọi phương thức trên đối tượng), không sửa tham số.

## SRC-CLEANCODE-14 · Command Query Separation

- **Mục:** Clean Code (2008), ch.3 Functions, mục Command Query Separation
- **Rule:** CC-12
- **Diễn giải:**
  - Hàm hoặc làm một việc (command: đổi trạng thái) hoặc trả lời một câu hỏi (query: trả thông tin), không làm cả hai. Làm cả hai gây mơ hồ, ví dụ hàm `set` trả boolean khiến `if (set(...))` khó đọc.
  - Vế "hàm command nói rõ trong tên" của CC-12 dựa thêm vào N7 (SRC-CLEANCODE-4).

## SRC-CLEANCODE-15 · Không lặp lại (DRY) và heuristic G5

- **Mục:** Clean Code (2008), ch.3 Functions, mục Don't Repeat Yourself; ch.12 Emergence, mục No Duplication; ch.17, G5 Duplication
- **Rule:** CC-13, CC-15
- **Diễn giải:**
  - Trùng lặp có thể là gốc của mọi điều tệ trong phần mềm: mỗi lần thuật toán đổi phải sửa nhiều chỗ, mỗi chỗ là một cơ hội quên.
  - G5: mỗi lần thấy trùng lặp là một cơ hội trừu tượng hoá bị bỏ lỡ. Ngoài code chép y nguyên còn có dạng tinh vi hơn: chuỗi `switch/case` hay `if/else` lặp lại kiểm cùng điều kiện ở nhiều nơi (nên dùng đa hình), và module có thuật toán giống nhau nhưng code khác (Template Method, Strategy).
  - CC-15 (dùng helper dự án đã có) là kit suy ra từ G5: viết lại thứ đã có là một dạng trùng lặp. Sách không nói về "danh mục tái dùng" của dự án.

## SRC-CLEANCODE-16 · Single Responsibility: một lý do để thay đổi

- **Mục:** Clean Code (2008), ch.10 Classes, mục Classes Should Be Small! › The Single Responsibility Principle; Cohesion; Organizing for Change
- **Rule:** CC-14, CC-26, CC-25
- **Diễn giải:**
  - Lớp/module chỉ nên có một lý do để thay đổi (một trách nhiệm). Kích thước lớp đo bằng số trách nhiệm, không đo bằng số dòng.
  - Cohesion: mỗi phương thức nên dùng nhiều biến của lớp; khi một nhóm biến chỉ được một nhóm phương thức dùng, đó là dấu hiệu tách lớp.
  - Organizing for Change: cấu trúc code để thay đổi một yêu cầu chỉ đụng ít chỗ.
  - Tiêu chí "cùng lý do thay đổi" để quyết định gom (CC-13) hay không gom (CC-14) là kit suy ra từ SRP; sách không áp SRP trực tiếp vào chuyện chống trùng lặp.

## SRC-CLEANCODE-17 · Thay magic number bằng hằng số có tên

- **Mục:** Clean Code (2008), ch.17, G25 Replace Magic Numbers with Named Constants; G35 Keep Configurable Data at High Levels; ch.2 Meaningful Names, mục Use Searchable Names
- **Rule:** CC-16
- **Diễn giải:**
  - Số trơ trọi nên được giấu sau hằng số có tên. "Magic number" hiểu rộng: mọi token mà giá trị không tự mô tả, kể cả chuỗi.
  - Ngoại lệ sách nêu: có hằng số dễ nhận ra tới mức không cần tên, khi dùng cùng code tự giải thích rõ (ví dụ số giờ làm việc trong ngày, hệ số 2 trong công thức chu vi).
  - G35: hằng số/giá trị cấu hình nên đặt ở mức cao (dễ thấy, dễ đổi), không chôn trong hàm cấp thấp.
  - Use Searchable Names: hằng có tên tìm được bằng search, số trần thì không.

## SRC-CLEANCODE-18 · Hằng số và enum

- **Mục:** Clean Code (2008), ch.17, J3 Constants versus Enums
- **Rule:** CC-17
- **Diễn giải:**
  - Heuristic cho Java: dùng `enum` thay cho các hằng `public static final int`, vì enum có tên, có kiểu và có thể mang phương thức.
  - Áp sang TypeScript (`enum` / `as const`) là kit suy ra; sách viết cho Java 5.

## SRC-CLEANCODE-19 · Tắt cơ chế an toàn (compiler warning, test hỏng)

- **Mục:** Clean Code (2008), ch.17, G4 Overridden Safeties
- **Rule:** CC-18, TST-11
- **Diễn giải:**
  - Tắt cảnh báo compiler hay tắt test đang fail để build qua là nguy hiểm: đổi lấy những phiên debug dài sau này. Tắt test fail rồi hứa sửa sau cũng tệ như vậy.
  - Áp vào `any`, `@ts-ignore`, `as unknown as X` (CC-18) là kit suy ra: đó là cách tắt kiểm tra kiểu của TypeScript. Sách không nói về TypeScript.

## SRC-CLEANCODE-20 · Comment không bù được code tệ; giải thích bằng code

- **Mục:** Clean Code (2008), ch.4 Comments, mục Comments Do Not Make Up for Bad Code; Explain Yourself in Code; Good Comments (Explanation of Intent, Clarification, Warning of Consequences, Informative Comments, Javadocs in Public APIs)
- **Rule:** CC-21
- **Diễn giải:**
  - Comment tốt nhất là comment không cần viết vì code đã tự nói (đặt tên hàm/biến thay cho comment).
  - Comment hợp lệ sách liệt kê: giải thích ý định (vì sao chọn cách này), cảnh báo hậu quả, làm rõ ý nghĩa của tham số/giá trị khó đọc, comment thông tin (ví dụ định dạng mà regex khớp), Javadoc cho API public.
  - Lưu ý: sách coi tài liệu API public (mô tả hàm làm gì cho người dùng) là comment tốt. CC-21 chỉ nhắm comment kể lại code bên trong hàm.

## SRC-CLEANCODE-21 · Comment thừa, comment nhiễu, comment nhật ký

- **Mục:** Clean Code (2008), ch.4 Comments › Bad Comments (Redundant Comments, Noise Comments, Mandated Comments, Journal Comments, Position Markers); ch.17, C1 Inappropriate Information; C3 Redundant Comment
- **Rule:** CC-21
- **Diễn giải:**
  - Comment nói lại điều code đã nói rõ (C3) chỉ tốn thời gian đọc và dễ lệch theo thời gian.
  - C1: thông tin thuộc hệ thống khác (lịch sử sửa, tác giả, ticket) đặt ở version control/issue tracker, không đặt trong comment.
  - Comment bắt buộc cho mọi hàm, comment nhật ký và position marker là nhiễu.

## SRC-CLEANCODE-22 · Comment sai/lỗi thời nguy hiểm hơn không có

- **Mục:** Clean Code (2008), ch.4 Comments, mục Comments Do Not Make Up for Bad Code (phần mở đầu chương); Bad Comments › Misleading Comments; ch.17, C2 Obsolete Comment
- **Rule:** CC-24
- **Diễn giải:**
  - Code thay đổi, comment thường không được sửa theo; comment càng cũ càng dễ sai. Comment không chính xác tệ hơn nhiều so với không có comment.
  - Misleading Comments: comment mô tả không đúng hành vi (ví dụ nói hàm trả về khi điều kiện X nhưng thực tế khác) khiến người đọc tin nhầm.
  - C2: comment lỗi thời phải sửa hoặc xoá ngay khi thấy.

## SRC-CLEANCODE-23 · Không để code bị comment-out

- **Mục:** Clean Code (2008), ch.4 Comments › Bad Comments › Commented-Out Code; ch.17, C5 Commented-Out Code
- **Rule:** CC-22
- **Diễn giải:**
  - Người khác không dám xoá code bị comment-out vì nghĩ nó quan trọng, nên nó tích tụ và mục dần. Version control đã giữ lịch sử, cứ xoá.

## SRC-CLEANCODE-24 · TODO comment được phép nhưng phải dọn định kỳ

- **Mục:** Clean Code (2008), ch.4 Comments › Good Comments › TODO Comments
- **Rule:** CC-22
- **Diễn giải:**
  - Sách xếp TODO vào nhóm comment chấp nhận được: ghi việc lẽ ra nên làm nhưng chưa làm được lúc này.
  - Điều kiện: TODO không phải cớ để để lại code tệ; phải rà và xoá TODO thường xuyên.
  - Yêu cầu "TODO phải có ticket/owner" trong CC-22 là kit tự đặt (quy ước), sách không nói.

## SRC-CLEANCODE-25 · Code chết, hàm chết, rác

- **Mục:** Clean Code (2008), ch.17, F4 Dead Function; G9 Dead Code; G12 Clutter
- **Rule:** CC-22
- **Diễn giải:**
  - F4: hàm không bao giờ được gọi thì xoá; version control nhớ hộ.
  - G9: code không chạy tới (nhánh không thể xảy ra, `catch` không bao giờ ném) sẽ lệch dần với phần còn lại; thấy thì xoá.
  - G12: biến không dùng, hàm không gọi, comment không mang thông tin, constructor rỗng đều là rác cần dọn.

## SRC-CLEANCODE-26 · Trách nhiệm đặt sai chỗ; code ở sai mức trừu tượng

- **Mục:** Clean Code (2008), ch.17, G17 Misplaced Responsibility; G6 Code at Wrong Level of Abstraction; G14 Feature Envy
- **Rule:** CC-25
- **Diễn giải:**
  - G17: đặt code ở nơi người đọc tự nhiên sẽ tìm nó (nguyên tắc ít bất ngờ), không đặt ở chỗ tiện cho người viết.
  - G6: khái niệm cấp cao và chi tiết cấp thấp phải ở các lớp/module khác nhau; lớp cơ sở không chứa chi tiết của lớp dẫn xuất.
  - G14: phương thức dùng dữ liệu của lớp khác nhiều hơn của chính nó thì có lẽ nên chuyển sang lớp kia.
  - Áp vào cấu trúc thư mục feature/shared/infra của dự án là kit suy ra.

## SRC-CLEANCODE-27 · Kích thước file (vertical formatting)

- **Mục:** Clean Code (2008), ch.5 Formatting, mục Vertical Formatting
- **Rule:** CC-26
- **Diễn giải:**
  - Tác giả khảo sát vài dự án Java: có thể xây hệ thống đáng kể (FitNesse) với file thường khoảng 200 dòng, giới hạn trên khoảng 500 dòng. File nhỏ dễ hiểu hơn file lớn. Đây là quan sát và khuyến nghị, không phải luật cứng.
  - Ngưỡng ~400 dòng của CC-26 nằm trong khoảng này. Ngưỡng "~6 inject" không có trong sách: kit tự đặt.

## SRC-CLEANCODE-28 · Lớp phải nhỏ (đo bằng trách nhiệm)

- **Mục:** Clean Code (2008), ch.10 Classes, mục Classes Should Be Small!; Maintaining Cohesion Results in Many Small Classes
- **Rule:** CC-26
- **Diễn giải:**
  - Lớp đo bằng trách nhiệm. Nếu không mô tả được lớp trong khoảng 25 từ mà không dùng "và", "hoặc", "nếu", "nhưng", lớp có quá nhiều trách nhiệm.
  - Khi tách hàm lớn thì nhóm biến dùng chung lộ ra, đó là chỗ tách lớp.
  - Số dependency inject là chỉ số kit chọn để đo gián tiếp số trách nhiệm (kit suy ra).

## SRC-CLEANCODE-29 · Đừng chia nhỏ máy móc (Minimal Classes and Methods)

- **Mục:** Clean Code (2008), ch.12 Emergence, mục Minimal Classes and Methods
- **Rule:** CC-6, CC-26, CC-7
- **Diễn giải:**
  - Quy tắc thiết kế đơn giản thứ 4: giữ số lớp và số hàm ít. Áp dụng SRP và hàm nhỏ một cách giáo điều sẽ sinh ra quá nhiều lớp/hàm nhỏ vô nghĩa.
  - Quy tắc này có ưu tiên thấp nhất trong 4 quy tắc (sau: chạy hết test, không trùng lặp, diễn đạt rõ). Nên các rule tách hàm/tách file là tín hiệu, không phải luật cứng.

## SRC-CLEANCODE-30 · Luật Demeter, không điều hướng bắc cầu

- **Mục:** Clean Code (2008), ch.6 Objects and Data Structures, mục The Law of Demeter (Train Wrecks, Hiding Structure); ch.17, G36 Avoid Transitive Navigation
- **Rule:** CC-27
- **Diễn giải:**
  - Module không nên biết cấu trúc bên trong của đối tượng nó thao tác; chuỗi gọi `a.getB().getC().doX()` (train wreck) làm module phụ thuộc vào cấu trúc của nhiều module khác.
  - G36: module chỉ nên biết cộng sự trực tiếp, không biết bản đồ điều hướng của cả hệ thống.
  - CC-27 (không import nội bộ feature khác, chỉ qua public API) là kit suy ra từ ý này ở mức module. Sách không nói về import vòng.

## SRC-CLEANCODE-31 · Theo quy ước chuẩn và quy tắc nhóm

- **Mục:** Clean Code (2008), ch.17, G24 Follow Standard Conventions; ch.5 Formatting, mục Team Rules; ch.17, G11 Inconsistency
- **Rule:** CC-28
- **Diễn giải:**
  - G24: mỗi nhóm nên theo một chuẩn code dựa trên quy ước phổ biến của ngành; chuẩn đó thể hiện trong chính code, không cần tài liệu riêng.
  - Team Rules: nhóm thống nhất một bộ quy tắc định dạng và mọi người theo nó, kể cả khi khác sở thích cá nhân.

## SRC-CLEANCODE-32 · Dùng exception thay cho mã lỗi trả về

- **Mục:** Clean Code (2008), ch.7 Error Handling, mục Use Exceptions Rather Than Return Codes; ch.3 Functions, mục Prefer Exceptions to Returning Error Codes
- **Rule:** CC-31, CC-30
- **Diễn giải:**
  - Trả mã lỗi buộc caller kiểm ngay sau lời gọi, dễ quên và làm rối luồng chính. Ném exception tách luồng xử lý lỗi khỏi luồng chính.
  - ch.3 (Error.java Dependency Magnet): enum mã lỗi dùng chung kéo theo phụ thuộc lan rộng; lớp exception mới thì thêm được mà không phải biên dịch lại mọi nơi.

## SRC-CLEANCODE-33 · Exception phải mang ngữ cảnh

- **Mục:** Clean Code (2008), ch.7 Error Handling, mục Provide Context with Exceptions
- **Rule:** CC-31
- **Diễn giải:**
  - Mỗi exception ném ra phải đủ ngữ cảnh để xác định nguồn và vị trí lỗi: thông báo có nội dung, nêu thao tác thất bại và loại lỗi. Stack trace không cho biết ý định của thao tác thất bại.

## SRC-CLEANCODE-34 · Định nghĩa lớp exception theo nhu cầu của caller

- **Mục:** Clean Code (2008), ch.7 Error Handling, mục Define Exception Classes in Terms of a Caller's Needs
- **Rule:** CC-31, CC-32, LG-22
- **Diễn giải:**
  - Câu hỏi quan trọng nhất khi phân loại lỗi là: lỗi được *bắt* thế nào. Bọc API bên thứ ba bằng một wrapper dịch các exception của nó sang một vài loại caller cần phân biệt.
  - Phân biệt loại lỗi chỉ đáng làm khi caller xử lý chúng khác nhau. LG-22 (mỗi nhánh lỗi ra đúng mã lỗi nghiệp vụ thay vì 500) là kit suy ra từ việc dịch lỗi tầng dưới sang lỗi caller hiểu được.

## SRC-CLEANCODE-35 · Exception lan lên tầng xử lý (Use Unchecked Exceptions)

- **Mục:** Clean Code (2008), ch.7 Error Handling, mục Use Unchecked Exceptions; Write Your Try-Catch-Finally Statement First
- **Rule:** CC-32
- **Diễn giải:**
  - Checked exception của Java buộc mọi hàm giữa nơi ném và nơi bắt khai báo exception, phá vỡ đóng gói. Tác giả khuyên dùng unchecked exception để lỗi lan lên tầng có thể xử lý.
  - `try` định nghĩa một phạm vi: phần `catch` phải để chương trình ở trạng thái nhất quán.
  - Vế "không bọc try/catch ở mọi hàm chỉ để log rồi ném lại" là kit suy ra; sách không nói thẳng về log-and-rethrow.

## SRC-CLEANCODE-36 · Xử lý lỗi là một việc; tách khối try/catch

- **Mục:** Clean Code (2008), ch.3 Functions, mục Prefer Exceptions to Returning Error Codes › Extract Try/Catch Blocks; Error Handling Is One Thing
- **Rule:** CC-32, CC-6
- **Diễn giải:**
  - Hàm xử lý lỗi chỉ nên xử lý lỗi: nếu có `try` thì `try` là thứ đầu tiên trong hàm và không có gì sau `catch`/`finally`.
  - Tách thân `try` ra hàm riêng để luồng chính và luồng lỗi không trộn vào nhau.

## SRC-CLEANCODE-37 · Định nghĩa luồng bình thường (Special Case)

- **Mục:** Clean Code (2008), ch.7 Error Handling, mục Define the Normal Flow
- **Rule:** CC-30
- **Diễn giải:**
  - Khi một trường hợp đặc biệt là hợp lệ về nghiệp vụ, dùng Special Case pattern (đối tượng trả hành vi mặc định) thay cho bắt exception rồi xử lý ở caller.
  - Ngoại lệ liên quan CC-30: trả giá trị mặc định là hợp lệ khi "không có" đúng là trường hợp nghiệp vụ, không phải lỗi bị nuốt.

## SRC-CLEANCODE-38 · Không trả null, không truyền null

- **Mục:** Clean Code (2008), ch.7 Error Handling, mục Don't Return Null; Don't Pass Null
- **Rule:** CC-30, LG-23
- **Diễn giải:**
  - Trả `null` đẩy việc kiểm null cho mọi caller; thiếu một lần kiểm là lỗi lúc chạy. Thay vào đó ném exception hoặc trả Special Case (ví dụ danh sách rỗng thay vì `null`).
  - Truyền `null` vào hàm còn tệ hơn trả `null`; mặc định nên cấm, trừ khi API yêu cầu.
  - CC-30 nhắm hẹp hơn: `catch → return null` làm caller không phân biệt được "không có" với "lỗi".

## SRC-CLEANCODE-39 · Hành vi sai ở biên

- **Mục:** Clean Code (2008), ch.17, G3 Incorrect Behavior at the Boundaries
- **Rule:** LG-3, TST-4
- **Diễn giải:**
  - Lập trình viên hay tin vào trực giác thay vì chứng minh code đúng ở mọi biên và trường hợp góc. Phải tìm mọi điều kiện biên và viết test cho từng cái.

## SRC-CLEANCODE-40 · Đóng gói điều kiện biên

- **Mục:** Clean Code (2008), ch.17, G33 Encapsulate Boundary Conditions
- **Rule:** LG-3
- **Diễn giải:**
  - Điều kiện biên khó theo dõi; xử lý chúng ở một chỗ (ví dụ biến `nextLevel = level + 1`) thay vì để `+1`/`-1` rải rác.

## SRC-CLEANCODE-41 · Chính xác (Be Precise)

- **Mục:** Clean Code (2008), ch.17, G26 Be Precise
- **Rule:** LG-5, LG-12, LG-13, LG-23
- **Diễn giải:**
  - Quyết định trong code phải chính xác, biết rõ lý do và cách xử lý ngoại lệ. Ví dụ sách nêu: kỳ vọng truy vấn chỉ có một kết quả là ngây thơ; dùng số thực cho tiền tệ gần như là tội; bỏ lock/transaction vì nghĩ cập nhật đồng thời hiếm xảy ra là lười; hàm có thể trả `null` thì phải kiểm `null`.
  - Ủng hộ trực tiếp mức 🔴 của LG-5 với tiền và việc yêu cầu lock/điều kiện cho cập nhật đồng thời (LG-12, LG-13).

## SRC-CLEANCODE-42 · Giữ test sạch; cấu trúc dễ đọc

- **Mục:** Clean Code (2008), ch.9 Unit Tests, mục Keeping Tests Clean; Clean Tests (Domain-Specific Testing Language, A Dual Standard)
- **Rule:** TST-6
- **Diễn giải:**
  - Test bẩn tệ ngang hoặc tệ hơn không có test: khó sửa theo code, cuối cùng bị bỏ. Code test quan trọng như code production.
  - Test sạch cần dễ đọc. Mỗi test theo mẫu Build-Operate-Check (dựng dữ liệu, thao tác, kiểm kết quả), tương ứng Arrange-Act-Assert của TST-6.
  - A Dual Standard: code test không cần hiệu năng như production nhưng phải rõ ràng như production.

## SRC-CLEANCODE-43 · Một khái niệm mỗi test

- **Mục:** Clean Code (2008), ch.9 Unit Tests, mục One Assert per Test; Single Concept per Test
- **Rule:** TST-6
- **Diễn giải:**
  - Một assert mỗi test là hướng dẫn tốt nhưng tác giả không ngại viết nhiều assert. Quy tắc tốt hơn: mỗi test chỉ kiểm một khái niệm.
  - Khớp vế "mỗi test một hành vi" của TST-6; không ủng hộ việc đòi đúng một `expect` mỗi test.

## SRC-CLEANCODE-44 · F.I.R.S.T.

- **Mục:** Clean Code (2008), ch.9 Unit Tests, mục F.I.R.S.T.
- **Rule:** TST-7
- **Diễn giải:**
  - Fast: test chạy nhanh để chạy thường xuyên. Independent: test không phụ thuộc nhau, chạy theo thứ tự nào cũng được. Repeatable: chạy được ở mọi môi trường (kể cả không có mạng). Self-Validating: kết quả là pass/fail, không phải đọc log. Timely: viết ngay trước code production.
  - Independent và Repeatable ủng hộ trực tiếp TST-7 (không phụ thuộc thứ tự, mạng, dữ liệu dùng chung).

## SRC-CLEANCODE-45 · Test chưa đủ; dùng công cụ coverage; không bỏ test tầm thường

- **Mục:** Clean Code (2008), ch.17, T1 Insufficient Tests; T2 Use a Coverage Tool!; T3 Don't Skip Trivial Tests
- **Rule:** TST-1, TST-11
- **Diễn giải:**
  - T1: bộ test phải kiểm mọi thứ có thể hỏng; còn điều kiện chưa kiểm hay phép tính chưa xác thực thì test chưa đủ.
  - T2: công cụ coverage chỉ ra nhánh chưa được test.
  - T3: test tầm thường dễ viết và có giá trị tài liệu lớn hơn chi phí.

## SRC-CLEANCODE-46 · Test bị bỏ qua là một câu hỏi về yêu cầu mơ hồ

- **Mục:** Clean Code (2008), ch.17, T4 An Ignored Test Is a Question about an Ambiguity
- **Rule:** TST-11
- **Diễn giải:**
  - Khi chưa rõ yêu cầu, có thể đánh dấu test bị bỏ qua (ignore/comment-out) để nêu câu hỏi. Tức là skip test phải đi kèm lý do; skip không giải thích là che lỗi (kết hợp G4, SRC-CLEANCODE-19).

## SRC-CLEANCODE-47 · Test điều kiện biên và test kỹ quanh bug

- **Mục:** Clean Code (2008), ch.17, T5 Test Boundary Conditions; T6 Exhaustively Test Near Bugs
- **Rule:** TST-4, TST-8, LG-3
- **Diễn giải:**
  - T5: đặc biệt chú ý test điều kiện biên; phần giữa thuật toán thường đúng, biên thì hay sai.
  - T6: bug thường tụ lại; tìm thấy bug ở một hàm thì nên test kỹ hàm đó. Ý "bug sửa trong PR phải có test tái hiện" (TST-8) là kit suy ra từ T6 cùng Fowler (SRC-REFACTORING-21).

## SRC-CLEANCODE-48 · Test phải nhanh

- **Mục:** Clean Code (2008), ch.17, T9 Tests Should Be Fast
- **Rule:** TST-7
- **Diễn giải:**
  - Test chậm thì sẽ không được chạy. Dùng thời gian thật hoặc mạng thật trong unit test làm test chậm và chập chờn (kit suy ra phần fake timer).

## SRC-CLEANCODE-49 · Quy tắc hướng đạo sinh (Boy Scout Rule)

- **Mục:** Clean Code (2008), ch.1 Clean Code, mục The Boy Scout Rule
- **Rule:** CC-29
- **Diễn giải:**
  - Mỗi lần check-in, để code sạch hơn một chút so với lúc check-out: đổi một tên biến, tách một hàm dài, bỏ một chút trùng lặp.
  - Đây là ngoại lệ cho CC-29: dọn dẹp nhỏ trong vùng code đang sửa được khuyến khích. CC-29 chỉ nên nhắm thay đổi lớn ngoài phạm vi (format cả file, đổi config không liên quan).
