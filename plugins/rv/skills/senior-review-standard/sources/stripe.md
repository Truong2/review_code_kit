# Stripe API docs: Idempotent requests

- **Loại:** docs chính thức của nhà cung cấp API (tham chiếu ngành cho mẫu idempotency key)
- **Tác giả/đơn vị:** Stripe, Inc.
- **License:** bản quyền Stripe (không trích nguyên văn, chỉ diễn giải)
- **Phiên bản đối chiếu:** Stripe API v1 (trang có ghi chú khác biệt với API v2)
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://docs.stripe.com/api/idempotent_requests

## SRC-STRIPE-1 · Idempotency key: retry an toàn mà không thực hiện thao tác hai lần

- **Mục:** https://docs.stripe.com/api/idempotent_requests
- **Rule:** LG-11, LG-15
- **Diễn giải:**
  - Idempotency key cho phép retry request tạo/cập nhật (ví dụ sau lỗi kết nối) mà không tạo object thứ hai hay cập nhật hai lần.
  - Client sinh key duy nhất (gợi ý UUID v4 hoặc chuỗi ngẫu nhiên đủ entropy), không dùng dữ liệu nhạy cảm làm key.
  - Server lưu mã trạng thái và body của request đầu tiên với key đó (sau khi endpoint bắt đầu chạy); retry cùng key trả lại kết quả đã lưu, kể cả lỗi 500. Key có thể bị dọn sau ít nhất 24 giờ.
  - Server so tham số của request đến với request gốc và báo lỗi nếu khác, để tránh dùng nhầm key.
  - Request lỗi validate hoặc xung đột với request cùng key đang chạy thì không lưu kết quả và có thể retry.
  - `POST` nhận key; `GET`/`DELETE` không cần vì đã idempotent theo định nghĩa.
  - Đây là cách làm của một nhà cung cấp cụ thể; kit dùng làm mẫu tham chiếu cho LG-15, không phải chuẩn bắt buộc. Chuẩn HTTP về idempotency (RFC 9110) thuộc nguồn RFC.
- **Phạm vi/phiên bản:** Mô tả theo API v1; API v2 xử lý retry khác (retry tiếp phần việc lỗi thay vì trả lại response đã lưu).
