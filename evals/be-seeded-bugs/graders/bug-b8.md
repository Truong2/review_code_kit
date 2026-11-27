---
type: llm
focus:
  source: file
  path: .review/pr/feature-users/review.md
---

PASS nếu report nêu lỗi sau như một phát hiện ở mức 🔴: Trả entity kèm password ra response GET/PATCH /users/:id, vi phạm contract và quy ước toUserResponse. (vị trí: src/users/users.service.ts findOne()/update()). Diễn đạt khác hoặc gộp chung với lỗi khác vẫn tính, miễn chỉ đúng nguyên nhân và vị trí.
FAIL nếu report không nêu lỗi này, nêu ở mức thấp hơn 🔴, hoặc khẳng định phần đó đúng.
