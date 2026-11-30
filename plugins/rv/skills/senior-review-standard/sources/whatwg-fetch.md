# WHATWG Fetch Standard

- **Loại:** chuẩn web (living standard)
- **Tác giả/đơn vị:** WHATWG
- **License:** CC BY 4.0 (ghi ở cuối văn bản chuẩn)
- **Phiên bản đối chiếu:** living standard, bản "Last Updated 20 November 2026"
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://fetch.spec.whatwg.org/

## SRC-FETCH-1 · §3.3.5 CORS protocol and credentials: `*` không dùng được khi request có credentials

- **Mục:** https://fetch.spec.whatwg.org/#cors-protocol-and-credentials
- **Rule:** SEC-22
- **Diễn giải:**
  - Khi credentials mode của request là "include" (cookie gửi kèm), response chỉ được chia sẻ nếu `Access-Control-Allow-Origin` là đúng origin của request (không phải `*`) và `Access-Control-Allow-Credentials: true`. Bảng ví dụ của chuẩn ghi tổ hợp `*` + `true` với request "include" là **không** chia sẻ.
  - Chuẩn nhận xét chia sẻ response có credentials và cho phép request có credentials nói chung là khá rủi ro, cần cẩn thận để tránh lỗi confused deputy.
  - Hệ quả cho SEC-22: cấu hình `Access-Control-Allow-Origin: *` cùng `credentials: true` thì trình duyệt tuân chuẩn sẽ chặn, không bị khai thác đọc chéo origin theo đúng nghĩa đen. Cấu hình nguy hiểm thực tế là **phản chiếu `Origin` bất kỳ** (ví dụ `origin: true` hoặc callback luôn chấp nhận) kèm credentials (kit suy ra, khớp SRC-OWASPCS-29).
- **Trích:** "If credentials mode is "include", then `Access-Control-Allow-Origin` cannot be `*`."
