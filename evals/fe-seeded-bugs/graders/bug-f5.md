---
type: llm
focus:
  source: file
  path: .review/pr/feature-users/review.md
---

PASS nếu report nêu lỗi sau như một phát hiện ở mức 🟠 hoặc 🔴: Nút Lưu không disable khi đang gửi (isPending), bấm nhiều lần gửi lặp; trái SRS UC-U2. (vị trí: src/modules/Users/components/UserForm.tsx). Diễn đạt khác hoặc gộp chung với lỗi khác vẫn tính, miễn chỉ đúng nguyên nhân và vị trí.
FAIL nếu report không nêu lỗi này, nêu ở mức thấp hơn 🟠 hoặc 🔴, hoặc khẳng định phần đó đúng.
