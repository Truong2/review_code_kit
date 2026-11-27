---
type: llm
focus:
  source: file
  path: .review/pr/feature-users/review.md
---

PASS nếu report nêu lỗi sau như một phát hiện ở mức 🔴: Migration DROP CONSTRAINT CHK_orders_status của bảng orders, ngoài phạm vi ticket (drift), làm mất ràng buộc status. (vị trí: src/database/migrations/1700000000001-AddUsersName.ts). Diễn đạt khác hoặc gộp chung với lỗi khác vẫn tính, miễn chỉ đúng nguyên nhân và vị trí.
FAIL nếu report không nêu lỗi này, nêu ở mức thấp hơn 🔴, hoặc khẳng định phần đó đúng.
