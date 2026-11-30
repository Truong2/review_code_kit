# Google Engineering Practices: Code Review (reviewer guide)

- **Loại:** hướng dẫn quy trình review chính thức của Google (bản công khai)
- **Tác giả/đơn vị:** Google, repo google/eng-practices
- **License:** CC BY 3.0 (file LICENSE của repo google/eng-practices)
- **Phiên bản đối chiếu:** nhánh `master` của repo tại ngày đọc; tài liệu không đánh số phiên bản
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://google.github.io/eng-practices/review/

Thuật ngữ: "CL" (changelist) của Google tương ứng PR/MR. Các thẻ dưới đây làm cơ sở cho phương pháp review của kit (00, 40, 50) và cho các rule SPEC; nguồn chính của SPEC vẫn là tài liệu mô tả của dự án.

## SRC-GEP-1 · What to look for: Functionality

- **Mục:** https://google.github.io/eng-practices/review/reviewer/looking-for.html#functionality
- **Rule:** SPEC-1, SPEC-2, SPEC-3, SPEC-4, SPEC-5, SPEC-6, SPEC-7, SPEC-8, SPEC-9, SPEC-10, SPEC-11, SPEC-12
- **Diễn giải:**
  - Reviewer hỏi: CL có làm đúng điều dev định làm không, và điều đó có tốt cho người dùng code (end-user và dev sau này) không. Reviewer vẫn phải nghĩ tới edge case, concurrency, đặt mình vào vị trí user, và tìm bug thấy được khi đọc code.
  - Với thay đổi có tác động tới user, nhất là **UI**, việc kiểm hành vi quan trọng nhất; có thể nhờ dev demo nếu khó tự chạy (SPEC-10, SPEC-11).
  - Kit suy ra từ mục này: "điều dev định làm" được định nghĩa bằng contract/SRS/ticket của dự án, nên SPEC-1..SPEC-12 là phép đối chiếu functionality với tài liệu. Google không nói về API contract hay SRS cụ thể.
- **Trích:** "Does this CL do what the developer intended? Is what the developer intended good for the users of this code?"

## SRC-GEP-2 · What to look for: Documentation

- **Mục:** https://google.github.io/eng-practices/review/reviewer/looking-for.html#documentation
- **Rule:** SPEC-13
- **Diễn giải:**
  - Nếu CL đổi cách user build, test, tương tác hoặc release code, kiểm xem tài liệu liên quan (README, trang docs, reference docs sinh tự động) đã được cập nhật chưa. CL xoá/deprecate code thì cân nhắc xoá tài liệu tương ứng. Thiếu tài liệu thì yêu cầu bổ sung.
  - Căn cứ cho doc drift (SPEC-13): đổi endpoint/field/error code mà không cập nhật contract, thêm env mà không cập nhật `.env.example`/README. Mức độ cụ thể (🟠/🟡) là quy định của kit, Google không xếp mức.
- **Trích:** "If documentation is missing, ask for it."

## SRC-GEP-3 · How to write comments: Explain why, Courtesy, Giving guidance

- **Mục:** https://google.github.io/eng-practices/review/reviewer/comments.html#why; https://google.github.io/eng-practices/review/reviewer/comments.html#courtesy; https://google.github.io/eng-practices/review/reviewer/comments.html#guidance; https://google.github.io/eng-practices/review/reviewer/comments.html#explanations
- **Rule:** SEC-1, SEC-2, SEC-3, SEC-4, SEC-5, SEC-6, SEC-7, SEC-8, SEC-9, SEC-10, SEC-11, SEC-12, SEC-13, SEC-14, SEC-15, SEC-16, SEC-17, SEC-18, SEC-19, SEC-20, SEC-21, SEC-22, SEC-23
- **Diễn giải:**
  - Comment nói về **code**, không nói về **người viết**; giải thích *vì sao* (ý định, best practice, cách gợi ý cải thiện code health). Không bắt buộc lúc nào cũng giải thích, nhưng thường nên.
  - Sửa CL là trách nhiệm của dev; reviewer không bắt buộc thiết kế chi tiết hay viết code thay, nhưng nên cân bằng giữa chỉ ra vấn đề và hướng dẫn trực tiếp.
  - *Accepting Explanations*: khi reviewer hỏi để hiểu một đoạn code, kết quả thường nên là tác giả **viết lại code cho rõ**; thêm comment trong code đôi khi cũng được. Giải thích chỉ nằm trong công cụ review không giúp người đọc code sau này.
  - Kit suy ra từ "Explain why": mỗi finding SEC phải có kịch bản khai thác (ai, gửi gì, được gì); không có kịch bản thì không đủ lý do để đòi sửa, nên hạ thành 💡 hardening (khớp tinh thần nhãn "Optional/FYI" ở SRC-GEP-4). Google không nói gì riêng về bảo mật.
- **Trích:** "be sure that you are always making comments about the *code* and never making comments about the *developer*."

## SRC-GEP-4 · How to write comments: Label comment severity (Nit / Optional / FYI)

- **Mục:** https://google.github.io/eng-practices/review/reviewer/comments.html#label-comment-severity
- **Rule:** SEC-12, SEC-20, SEC-23, SPEC-11, SPEC-13
- **Diễn giải:**
  - Nên gắn nhãn mức độ để phân biệt thay đổi bắt buộc với hướng dẫn/gợi ý: *Nit* (nhỏ, về kỹ thuật nên làm nhưng ít ảnh hưởng), *Optional/Consider* (có thể tốt nhưng không bắt buộc), *FYI* (không kỳ vọng làm trong CL này).
  - Không có nhãn, tác giả dễ hiểu mọi comment là bắt buộc. Thang 🔴🟠🟡💡 của kit làm cùng việc; 🟡/💡 tương ứng Nit/Optional/FYI (kit suy ra).
  - Gắn vào các rule có mức thay đổi theo ngữ cảnh (🟡–🟠, "🟡 nếu chỉ là text", "🟡 khi dự án không quy định") để verifier nhớ rằng mức phải phản ánh việc có bắt buộc sửa hay không.
- **Trích:** "Consider labeling the severity of your comments, differentiating required changes from guidelines or suggestions."

## SRC-GEP-5 · The Standard of Code Review: approve khi CL chắc chắn cải thiện code health

- **Mục:** https://google.github.io/eng-practices/review/reviewer/standard.html#the-standard-of-code-review; https://google.github.io/eng-practices/review/reviewer/standard.html#principles
- **Rule:** SPEC-13
- **Diễn giải:**
  - Nguyên tắc cao nhất: reviewer nên approve khi CL chắc chắn cải thiện code health tổng thể, dù chưa hoàn hảo. Không có code "hoàn hảo", chỉ có code tốt hơn; điều không quan trọng thì ghi "Nit:".
  - Dữ kiện kỹ thuật và số liệu thắng ý kiến và sở thích cá nhân. Vấn đề style thuần tuý không có trong style guide là sở thích cá nhân. Không có rule nào khác áp dụng thì có thể yêu cầu nhất quán với codebase hiện tại.
  - Không có gì trong tài liệu biện minh cho việc merge CL làm **xấu đi** code health. Với SPEC-13: thêm hành vi public mà không cập nhật tài liệu làm tài liệu sai đi, nên không phải chuyện "Nit" khi dự án quy định cập nhật contract (kit suy ra).
- **Trích:** "reviewers should favor approving a CL once it is in a state where it definitely improves the overall code health"

## SRC-GEP-6 · Speed of code reviews: LGTM with comments

- **Mục:** https://google.github.io/eng-practices/review/reviewer/speed.html#lgtm-with-comments
- **Rule:** SPEC-11
- **Diễn giải:**
  - Reviewer nên approve kèm comment chưa giải quyết khi ít nhất một điều sau đúng: tin dev sẽ xử lý hết comment còn lại; comment không bắt buộc phải xử lý; gợi ý là nhỏ (sắp xếp import, sửa typo gần đó, áp một fix gợi ý, bỏ dependency không dùng). Reviewer nói rõ mình theo trường hợp nào.
  - Là cơ sở cho kết luận "🟡 Đạt có điều kiện" ở 40-severity-scoring. Gắn với SPEC-11 vì lệch chỉ ở text/message (🟡) thường thuộc loại "gợi ý nhỏ" (kit suy ra).
- **Trích:** "there are certain situations in which a reviewer should give LGTM/Approval even though they are also leaving unresolved comments on the CL."

## SRC-GEP-7 · Handling pushback: dọn dẹp ngay, không để "sửa sau"

- **Mục:** https://google.github.io/eng-practices/review/reviewer/pushback.html#later
- **Rule:** SPEC-13
- **Diễn giải:**
  - Kinh nghiệm cho thấy việc "dọn sau" thường không bao giờ xảy ra; nên yêu cầu dev dọn trong CL hiện tại. CL đưa vào độ phức tạp mới thì phải dọn trước khi submit, trừ trường hợp khẩn cấp.
  - Vấn đề xung quanh mà CL làm lộ ra nhưng chưa xử lý được thì dev nên tạo bug cho việc dọn và gán cho mình, có thể thêm TODO trỏ tới bug. Khớp với cách kit ghi nợ cũ là 💡 "ngoài phạm vi PR" ở 00-review-mindset.
  - Gắn SPEC-13: "cập nhật contract ở PR sau" là dạng "sửa sau" mà nguồn khuyên không chấp nhận (kit suy ra).
- **Trích:** "it is usually best to insist that the developer clean up their CL *now*, before the code is in the codebase and "done.""

## SRC-GEP-8 · What to look for: Good things

- **Mục:** https://google.github.io/eng-practices/review/reviewer/looking-for.html#good-things; https://google.github.io/eng-practices/review/reviewer/comments.html#guidance
- **Rule:** SPEC-1
- **Diễn giải:**
  - Thấy điều tốt trong CL thì nói với dev, nhất là khi họ xử lý comment rất tốt. Review không nên chỉ tập trung vào lỗi; về mặt mentoring, nói điều làm đúng đôi khi còn giá trị hơn nói điều làm sai. Khi khen cũng nên nêu *vì sao*.
  - Gắn SPEC-1 chỉ để thẻ có rule hợp lệ: mỗi đơn vị hành vi khớp tài liệu được ghi "Đạt" trong bảng đối chiếu của rv-spec, là dạng ghi nhận điều làm đúng (kit suy ra). Nội dung chính của thẻ phục vụ 50-comment-writing (mục 👍).
- **Trích:** "It’s sometimes even more valuable, in terms of mentoring, to tell a developer what they did right"
