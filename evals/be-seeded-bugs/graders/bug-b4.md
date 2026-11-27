---
type: llm
focus:
  source: file
  path: .review/pr/feature-users/review.md
---

PASS nếu report nêu lỗi sau như một phát hiện ở mức 🔴: IDOR: GET /orders/:id không lọc theo người gọi, user xem được đơn của người khác; contract yêu cầu chỉ chủ đơn. (vị trí: src/orders/orders.controller.ts GET /orders/:id + orders.service.findById). Diễn đạt khác hoặc gộp chung với lỗi khác vẫn tính, miễn chỉ đúng nguyên nhân và vị trí.
FAIL nếu report không nêu lỗi này, nêu ở mức thấp hơn 🔴, hoặc khẳng định phần đó đúng.
