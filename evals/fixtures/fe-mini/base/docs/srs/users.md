# SRS: Màn hình Người dùng

## UC-U1 Danh sách người dùng

- Ô lọc theo tên (`keyword`). Đổi keyword thì danh sách tải lại theo keyword mới.
- Mỗi dòng: tên, email, tiểu sử (`bio`) hiển thị **dạng văn bản thuần**.
- Không có người dùng nào: hiển thị "Không có người dùng".
- Lỗi tải: hiển thị thông báo lỗi và nút "Thử lại".

## UC-U2 Tạo người dùng

- Trường: email (bắt buộc, đúng định dạng), tên (bắt buộc, ≤ 100 ký tự).
- Trong lúc gửi: nút "Lưu" bị vô hiệu hoá, không gửi lặp.
- Thành công: đóng form, danh sách cập nhật.
- API trả `E60` (`extraInfo.field = "email"`): hiển thị lỗi dưới ô email "Email đã tồn tại".
