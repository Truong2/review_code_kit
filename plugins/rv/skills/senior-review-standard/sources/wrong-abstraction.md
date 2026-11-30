# Sandi Metz, The Wrong Abstraction (2016)

- **Loại:** bài blog của tác giả
- **Tác giả/đơn vị:** Sandi Metz
- **License:** bản quyền (Sandi Metz) — chỉ diễn giải
- **Phiên bản đối chiếu:** bài đăng 2016-01-20 (đăng lại từ Chainline Newsletter của tác giả)
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction

## SRC-METZ-1 · Trùng lặp rẻ hơn nhiều so với abstraction sai

- **Mục:** https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction
- **Rule:** CC-14
- **Diễn giải:**
  - Luận điểm chính: trùng lặp rẻ hơn nhiều so với abstraction sai; nên chọn trùng lặp thay vì abstraction sai. Đây là hướng dẫn về chi phí tương đối, không phải luật tuyệt đối.
  - Bài không nói "đừng bao giờ gom". Abstraction có thể đúng lúc tạo ra; nó trở thành sai khi yêu cầu mới đến và nó bị kéo giãn để phục vụ.
  - Bài không dùng tiêu chí "lý do thay đổi"; tiêu chí đó trong CC-14 là kit suy ra từ SRP (SRC-CLEANCODE-16).

## SRC-METZ-2 · Abstraction sai hình thành thế nào: thêm tham số và điều kiện

- **Mục:** https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction
- **Rule:** CC-14, CC-9
- **Diễn giải:**
  - Trình tự bài mô tả: lập trình viên A thấy trùng lặp, tách ra một abstraction và thay các chỗ trùng. Thời gian trôi, yêu cầu mới *gần như* khớp abstraction. Lập trình viên B giữ abstraction, thêm tham số và nhánh điều kiện để xử lý trường hợp mới, nên abstraction hành xử khác nhau tuỳ caller. Lặp lại vài lần, code thành khó hiểu.
  - Dấu hiệu nhận ra: abstraction dùng chung nhận tham số/cờ để chọn nhánh cho từng caller. Khớp ví dụ "hàm chung nhận 5 cờ để phục vụ 5 caller" trong CC-14, và liên quan CC-9 (tham số cờ).
  - Cản trở chính là tâm lý sunk cost: code càng tốn công càng khó bỏ.

## SRC-METZ-3 · Cách sửa: inline ngược lại rồi tách lại

- **Mục:** https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction
- **Rule:** CC-14, CC-13
- **Diễn giải:**
  - Khi gặp abstraction sai: inline code của abstraction trở lại từng caller (chấp nhận trùng lặp); ở mỗi caller, dựa vào tham số đang truyền để giữ đúng phần code caller cần; xoá phần thừa. Sau đó mới nhìn lại trùng lặp thật và tách abstraction mới nếu đáng.
  - Bài thừa nhận đôi khi thêm vài điều kiện tạm thời để hiểu chuyện gì đang xảy ra là hợp lý, nhưng bỏ abstraction sai càng sớm càng ít đau.
  - Hệ quả cho review: đề xuất "gom code trùng" (CC-13) chỉ đúng khi phần chung không cần cờ/điều kiện theo từng caller.
