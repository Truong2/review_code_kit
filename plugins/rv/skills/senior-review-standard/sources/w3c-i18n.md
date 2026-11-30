# W3C Internationalization: "Localization vs. Internationalization"

- **Loại:** bài hướng dẫn W3C (Internationalization Activity)
- **Tác giả/đơn vị:** W3C Internationalization (i18n) Activity
- **License:** W3C Document License
- **Phiên bản đối chiếu:** bài hiện hành trên w3.org/International
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://www.w3.org/International/questions/qa-i18n

## SRC-W3CI18N-1 · Internationalization: tách chuỗi bản địa hoá khỏi code

- **Mục:** https://www.w3.org/International/questions/qa-i18n#i18n
- **Rule:** RE-34, NX-15
- **Diễn giải:**
  - Internationalization gồm: tránh phụ thuộc code vào chuỗi giao diện, cẩn thận khi nối chuỗi, hỗ trợ định dạng ngày/giờ/số theo vùng, và tách phần cần bản địa hoá khỏi source để nạp bản dịch theo ưu tiên của người dùng.
  - Đây là thực hành thiết kế, áp kể cả khi chưa dịch sang ngôn ngữ khác.
  - Quy ước đặt key và "đủ mọi ngôn ngữ đang hỗ trợ" là quy ước dự án (**kit suy ra**).
- **Trích:** "Separating localizable elements from source code or content, such that localized alternatives can be loaded or selected"
