# Google Testing Blog: Testing on the Toilet

- **Loại:** blog kỹ thuật chính thức của Google (loạt bài Testing on the Toilet)
- **Tác giả/đơn vị:** Google; tác giả từng bài ghi trong thẻ
- **License:** bản quyền Google (không trích nguyên văn, chỉ diễn giải)
- **Phiên bản đối chiếu:** các bài 2013–2015, nội dung không đổi
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://testing.googleblog.com/

## SRC-GTB-1 · Test Behavior, Not Implementation (Andrew Trenk, 2013)

- **Mục:** https://testing.googleblog.com/2013/08/testing-on-toilet-test-behavior-not.html
- **Rule:** TST-5
- **Diễn giải:**
  - Ví dụ: lớp `Calculator` đổi cài đặt `add` sang dùng thư viện mới qua factory; hành vi người dùng thấy không đổi nên **không test nào phải sửa**.
  - Trong đa số trường hợp, test nên tập trung vào public API; chi tiết cài đặt không cần lộ ra test. Test độc lập với cài đặt dễ bảo trì và đọc như tài liệu hướng dẫn dùng lớp.
  - **Ngoại lệ bài nêu rõ:** có những trường hợp thật sự muốn test chi tiết cài đặt, ví dụ bảo đảm đọc từ cache thay vì datastore; nhưng nên ít gặp.
  - Phần setup test (ví dụ truyền dependency mới vào constructor) có thể phải đổi theo cài đặt; bản thân phần kiểm thì không.

## SRC-GTB-2 · Don't Overuse Mocks (Andrew Trenk, 2013)

- **Mục:** https://testing.googleblog.com/2013/05/testing-on-toilet-dont-overuse-mocks.html
- **Rule:** TST-2, TST-5
- **Diễn giải:**
  - Lạm dụng mock gây ba vấn đề: test khó hiểu (thêm code dạy mock cách hành xử), khó bảo trì (rò chi tiết cài đặt vào test), và **kém bảo đảm**: test chỉ chứng minh code chạy nếu mock hành xử y hệt cài đặt thật, điều khó giữ khi code thay đổi.
  - Dấu hiệu lạm dụng: mock nhiều hơn một hai lớp, hoặc một mock cấu hình hành vi cho nhiều hơn một hai method; phải lần theo code thật mới hiểu được test.
  - Khi không dùng được dependency thật (chậm, gọi mạng), cân nhắc server hermetic chạy cục bộ hoặc fake in-memory trước khi dùng mock.

## SRC-GTB-3 · Change-Detector Tests Considered Harmful (Alex Eagle, 2015)

- **Mục:** https://testing.googleblog.com/2015/01/testing-on-toilet-change-detector-tests.html
- **Rule:** TST-2, TST-5
- **Diễn giải:**
  - "Change-detector test" là test chép lại thông tin của code được test (ví dụ verify theo thứ tự rằng `part1.process` rồi `part2.process` được gọi): vỡ với **mọi** thay đổi production code mà không kiểm hành vi đúng của bản cũ lẫn bản mới.
  - Test như vậy có giá trị âm: không bắt lỗi, lại tăng chi phí bảo trì; nên viết lại hoặc xoá.
  - Dấu hiệu nhận ra: refactor không đổi hành vi mà hàng loạt test vỡ, phải sửa test một cách máy móc. Khớp đúng "dấu hiệu vi phạm" của TST-5.
