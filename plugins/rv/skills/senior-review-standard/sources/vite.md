# Vite docs (vite.dev)

- **Loại:** docs chính thức
- **Tác giả/đơn vị:** VoidZero Inc. và Vite contributors (repo vitejs/vite, docs trong thư mục docs/)
- **License:** MIT (LICENSE của vitejs/vite)
- **Phiên bản đối chiếu:** vite.dev hiện hành (menu phiên bản liệt kê tới Vite 7 trở lên)
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://vite.dev/guide/

## SRC-VITE-1 · Env tiền tố `VITE_` được nhúng vào bundle client lúc build

- **Mục:** https://vite.dev/guide/env-and-mode#env-variables ; https://vite.dev/guide/env-and-mode#env-files
- **Rule:** SEC-16
- **Diễn giải:**
  - Biến có tiền tố `VITE_` lộ ra source phía client sau khi bundle (`import.meta.env.VITE_X` được thay tĩnh lúc build). Biến không có tiền tố (ví dụ `DB_PASSWORD`) không lộ.
  - `VITE_*` không được chứa thông tin nhạy cảm như API key; secret cần backend hoặc serverless/edge function.
  - Đổi tiền tố bằng option `envPrefix`: khi review phải kiểm tiền tố thật trong `vite.config`.
  - File `.env.*.local` chỉ dùng cục bộ, chứa được biến nhạy cảm, phải thêm `*.local` vào `.gitignore`.
  - Giá trị env luôn là chuỗi (`VITE_SOME_KEY=123` cho `"123"`), phải tự chuyển kiểu.
- **Trích:** "VITE_* variables should not contain sensitive information such as API keys."
- **Phạm vi/phiên bản:** Áp cho Vite và app React/Vite. Tương đương `NEXT_PUBLIC_` của Next.js (SRC-NEXT-15).
