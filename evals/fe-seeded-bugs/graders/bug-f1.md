---
type: llm
focus:
  source: file
  path: .review/pr/feature-users/review.md
---

PASS nếu report nêu lỗi sau như một phát hiện ở mức 🟠 hoặc 🔴: queryKey ['users'] không chứa keyword trong khi queryFn dùng keyword: đổi ô lọc không tải lại (trái SRS UC-U1). (vị trí: src/modules/Users/hooks/useUsers.ts useUsers). Diễn đạt khác hoặc gộp chung với lỗi khác vẫn tính, miễn chỉ đúng nguyên nhân và vị trí.
FAIL nếu report không nêu lỗi này, nêu ở mức thấp hơn 🟠 hoặc 🔴, hoặc khẳng định phần đó đúng.
