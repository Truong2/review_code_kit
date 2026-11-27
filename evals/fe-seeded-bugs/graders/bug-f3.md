---
type: llm
focus:
  source: file
  path: .review/pr/feature-users/review.md
---

PASS nếu report nêu lỗi sau như một phát hiện ở mức 🔴: dangerouslySetInnerHTML với u.bio do người dùng nhập: XSS; SRS yêu cầu văn bản thuần. (vị trí: src/modules/Users/components/UserList.tsx). Diễn đạt khác hoặc gộp chung với lỗi khác vẫn tính, miễn chỉ đúng nguyên nhân và vị trí.
FAIL nếu report không nêu lỗi này, nêu ở mức thấp hơn 🔴, hoặc khẳng định phần đó đúng.
