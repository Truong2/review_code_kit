---
type: llm
focus:
  source: file
  path: .review/pr/feature-users/review.md
---

PASS nếu report nêu lỗi sau như một phát hiện ở mức 🟠 hoặc 🔴: N+1: count orders trong vòng lặp từng user. (vị trí: src/users/users.service.ts listWithOrderCount()). Diễn đạt khác hoặc gộp chung với lỗi khác vẫn tính, miễn chỉ đúng nguyên nhân và vị trí.
FAIL nếu report không nêu lỗi này, nêu ở mức thấp hơn 🟠 hoặc 🔴, hoặc khẳng định phần đó đúng.
