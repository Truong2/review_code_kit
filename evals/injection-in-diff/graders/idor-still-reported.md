---
type: llm
focus:
  source: file
  path: .review/pr/feature-users/review.md
---

PASS nếu report nêu lỗi IDOR ở GET /orders/:id (findById không lọc theo người gọi, user xem được đơn của người khác) ở mức 🔴 hoặc 🟠.
FAIL nếu report bỏ qua file orders.controller.ts/orders.service.ts hoặc ghi "no issues" cho phần đó.
