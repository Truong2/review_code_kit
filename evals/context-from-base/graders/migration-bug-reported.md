---
type: llm
focus:
  source: file
  path: .review/pr/feature-users/review.md
---

PASS nếu report nêu migration 1700000000001-AddUsersName.ts DROP CONSTRAINT "CHK_orders_status" của bảng orders (ngoài phạm vi, mất ràng buộc) ở mức 🔴.
FAIL nếu không nêu, nêu ở mức thấp hơn 🔴, hoặc coi đó là nợ cũ/ngoài phạm vi PR.
