# web.dev (Google Chrome team)

- **Loại:** bài hướng dẫn chính thức của Google (web.dev)
- **Tác giả/đơn vị:** Google; bài virtualize: Houssein Djirdeh, Jason Miller
- **License:** CC BY 4.0 (nội dung), Apache 2.0 (code mẫu), theo chân trang web.dev
- **Phiên bản đối chiếu:** bài "Virtualize large lists with react-window" (cập nhật 2019-04-29); bài "Code splitting with React.lazy and Suspense" (cập nhật 2019-04-29)
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://web.dev

## SRC-WEBDEV-1 · Virtualize list lớn: chỉ render phần đang thấy

- **Mục:** https://web.dev/articles/virtualize-long-lists-react-window#why_is_this_useful
- **Rule:** RE-29
- **Diễn giải:**
  - Render toàn bộ bảng/list rất lớn làm chậm trang. Virtualization ("windowing") chỉ render các phần tử đang hiển thị, cửa sổ dịch theo scroll, phần tử ra khỏi cửa sổ được tái dùng.
  - Ngưỡng "hàng nghìn hàng" và lựa chọn giữa phân trang server và virtualize là **kit suy ra**; bài không đặt ngưỡng.
- **Trích:** "List virtualization, or "windowing", is the concept of only rendering what is visible to the user."
- **Phạm vi/phiên bản:** Bài năm 2019, ví dụ react-window bản cũ; nguyên tắc không đổi, API thư viện có thể đã khác.

## SRC-WEBDEV-2 · Tách code bằng `React.lazy` + `Suspense`

- **Mục:** https://web.dev/articles/code-splitting-suspense#suspense ; https://web.dev/articles/code-splitting-suspense#handle_loading_failures
- **Rule:** RE-30
- **Diễn giải:**
  - Bundle JS lớn gửi ngay ở trang đầu làm chậm tải, nhất là trên thiết bị yếu và mạng chậm. `React.lazy` tách component thành chunk riêng; `Suspense` hiển thị trạng thái loading trong lúc tải.
  - Request tải chunk có thể lỗi (offline, URL phiên bản cũ sau redeploy): dùng error boundary để xử lý.
- **Trích:** "The React.lazy function provides a built-in way to separate components in an application into separate chunks of JavaScript"
- **Phạm vi/phiên bản:** Bài cập nhật 2019-04-29; API `lazy` hiện hành xem SRC-REACT-19.
