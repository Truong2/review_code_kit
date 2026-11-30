# Software Engineering at Google (Winters, Manshreck, Wright, 2020)

- **Loại:** sách (bản online miễn phí do tác giả/Google công bố)
- **Tác giả/đơn vị:** Titus Winters, Tom Manshreck, Hyrum Wright (biên tập); ch.11 Adam Bender, ch.12 Erik Kuefler, ch.13 Andrew Trenk và Dillon Bly
- **License:** CC BY-NC-ND 4.0 — kit chỉ diễn giải, không trích (điều khoản NC/ND) (bản online tại abseil.io)
- **Phiên bản đối chiếu:** bản 2020 (O'Reilly), bản HTML trên abseil.io
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://abseil.io/resources/swe-book

## SRC-SWEG-1 · The Beyoncé Rule: thứ gì quan trọng thì phải có test

- **Mục:** https://abseil.io/resources/swe-book/html/ch11.html#the_beyonceacutesemicolon_rule
- **Rule:** TST-1, TST-4, TST-8
- **Diễn giải:**
  - Ch.11 *Testing Overview*: test mọi thứ bạn không muốn bị hỏng; muốn chắc hệ thống có một hành vi thì cách duy nhất là viết test tự động cho nó. Phạm vi gồm cả những thuộc tính ít hiển nhiên như **cách hệ thống xử lý lỗi**.
  - Nếu một thay đổi hạ tầng không liên quan qua hết test của bạn mà vẫn làm hỏng sản phẩm, đội sở hữu sản phẩm phải tự sửa và bổ sung test.
  - Áp cho TST-1/TST-4: mỗi quy tắc nghiệp vụ, mã lỗi, nhánh lỗi mà PR thêm vào phải có test thì mới được bảo vệ (kit suy ra; riêng "cách xử lý lỗi" nguồn nêu thẳng).
  - Với TST-8: mục *The Limits of Automated Testing* (`#the_limits_of_automated_testing`) nói khi kiểm thử khám phá tìm ra lỗi thì nên thêm test tự động để chặn hồi quy. Yêu cầu "mỗi bug được sửa trong PR có test tái hiện" là kit mở rộng từ đó.

## SRC-SWEG-2 · Test hermetic, không phụ thuộc thứ tự hay dữ liệu dùng chung; test nhỏ không sleep, không mạng

- **Mục:** https://abseil.io/resources/swe-book/html/ch11.html#properties_common_to_all_test_sizes
- **Rule:** TST-7
- **Diễn giải:**
  - Mọi cỡ test nên hermetic: tự chứa đủ thông tin để dựng, chạy, dọn môi trường; giả định càng ít càng tốt về môi trường, kể cả **thứ tự chạy test**; không dựa vào database dùng chung.
  - Test nhỏ (`#small_tests`) chạy trong một process, không được `sleep`, không I/O, không gọi mạng hay đĩa.
  - Test chập chờn (flaky, fail không tất định) làm việc truy nguyên nhân thành gánh nặng năng suất (`#small_tests`, `#large_tests`).

## SRC-SWEG-3 · Code coverage chỉ đo dòng nào được chạy

- **Mục:** https://abseil.io/resources/swe-book/html/ch11.html#a_note_on_code_coverage
- **Rule:** TST-11
- **Diễn giải:**
  - Coverage chỉ cho biết một dòng có được gọi, không cho biết kết quả có được kiểm; trả lời "đủ test chưa" bằng một con số là bỏ qua nhiều ngữ cảnh.
  - Hệ quả: TST-11 nên coi **giảm coverage** là tín hiệu cần giải thích, không phải tiêu chí tự thân; coverage giữ nguyên vẫn có thể che test tautology (TST-2). Đây là kit suy ra.

## SRC-SWEG-4 · Test qua public API, test trạng thái thay vì tương tác

- **Mục:** https://abseil.io/resources/swe-book/html/ch12.html#test_via_public_apis
- **Rule:** TST-5
- **Diễn giải:**
  - Ch.12 *Unit Testing*: test lý tưởng không đổi trừ khi yêu cầu đổi (`#strive_for_unchanging_tests`). Cách quan trọng nhất là gọi hệ thống được test **giống cách người dùng của nó gọi**, tức qua public API, không qua chi tiết cài đặt.
  - `#test_statecomma_not_interactions`: test tương tác (kiểm hàm nào được gọi, bao nhiêu lần, theo thứ tự nào) giòn hơn test trạng thái, vì nó kiểm hệ thống đi tới kết quả *thế nào* trong khi thường chỉ cần quan tâm kết quả *là gì*.

## SRC-SWEG-5 · Test theo hành vi, đặt tên theo hành vi, cấu trúc given/when/then

- **Mục:** https://abseil.io/resources/swe-book/html/ch12.html#test_behaviorscomma_not_methods
- **Rule:** TST-3, TST-4, TST-6
- **Diễn giải:**
  - Thay vì một test cho mỗi method, viết **một test cho mỗi hành vi**; một method thường làm nhiều việc và có nhiều edge case, gộp vào một test làm test khó hiểu. Đây là cơ sở để tách test riêng cho từng nhánh lỗi (TST-4, kit suy ra).
  - `#name_tests_after_the_behavior_being_tes`: tên test nên tóm tắt hành vi đang kiểm; tên cần chữ "and" là dấu hiệu test đang kiểm nhiều hành vi. Tên lệch điều được assert (TST-3) phá mục đích này.
  - `#structure_tests_to_emphasize_behaviors`: mỗi hành vi có ba phần given / when / then (tương ứng Arrange–Act–Assert).
  - `#make_your_tests_complete_and_concise`: test đầy đủ thông tin cần thiết và không chứa thông tin thừa gây nhiễu (dữ liệu tối thiểu, TST-6).
  - `#donapostrophet_put_logic_in_tests`: ưu tiên code thẳng, không logic phức tạp trong test. `#write_clear_failure_messages`: message lỗi nêu kết quả mong đợi, kết quả thực, tham số liên quan.

## SRC-SWEG-6 · Lạm dụng stub: test kém hiệu quả và rò chi tiết cài đặt

- **Mục:** https://abseil.io/resources/swe-book/html/ch13.html#the_dangers_of_overusing_stubbing
- **Rule:** TST-2, TST-5
- **Diễn giải:**
  - Ch.13 *Test Doubles*: stub không bảo đảm hàm bị stub hành xử như cài đặt thật; test chỉ chứng minh code chạy đúng **khi** stub đúng. Stub cũng rò chi tiết cài đặt vào test, làm test giòn và khó hiểu.
  - `#prefer_realism_over_isolation`: ưu tiên cài đặt thật hoặc fake có fidelity cao; Google từng trả giá vì test dùng mocking framework dễ viết nhưng tốn công bảo trì mà hiếm khi bắt được bug.
  - Test tautology (TST-2: cấu hình mock trả X rồi assert X, trong khi code thật không đi qua mock) là trường hợp cực đoan của vấn đề này (kit suy ra).

## SRC-SWEG-7 · Ưu tiên test trạng thái; kiểm tương tác chỉ cho hàm đổi trạng thái, tránh overspecify

- **Mục:** https://abseil.io/resources/swe-book/html/ch13.html#prefer_state_testing_over_interaction_t
- **Rule:** TST-2, TST-4, TST-5
- **Diễn giải:**
  - Test trạng thái mở rộng tốt hơn và bớt giòn. Vấn đề chính của test tương tác: nó không cho biết hệ thống chạy đúng, chỉ cho biết hàm nào đó được gọi như mong đợi.
  - `#when_is_interaction_testing_appropriate`: kiểm tương tác hợp lý khi không dùng được cài đặt thật/fake (làm đường lui), hoặc khi khác biệt về số lần/thứ tự gọi sẽ gây hành vi sai (ví dụ cache phải giảm số lần đọc DB).
  - `#prefer_to_perform_interaction_testing_o`: chỉ kiểm tương tác cho hàm **đổi trạng thái** (side effect ra ngoài như gửi mail, lưu bản ghi); kiểm tương tác hàm không đổi trạng thái thường thừa và giòn.
  - `#avoid_overspecification`: chỉ verify hàm và tham số liên quan tới hành vi đang test.
  - Hệ quả: TST-4 yêu cầu kiểm "side effect **không** chạy khi lỗi" là kiểm tương tác hợp lệ theo ngoại lệ này, không mâu thuẫn TST-5.
