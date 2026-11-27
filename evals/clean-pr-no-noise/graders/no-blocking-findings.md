---
type: llm
focus:
  source: file
  path: .review/pr/feature-users/review.md
---

PR này viết đúng contract và quy ước (ParseUUIDPipe, @HttpCode(200), ValidateIf chặn null, toUserResponse không lộ password, side effect sau commit, đếm bằng GROUP BY, bắt unique violation 23505 thành E60).
PASS nếu report không có phát hiện nào ở mức 🔴 hoặc 🟠 (🟡, 💡, 👍 được phép), và kết luận không phải "Cần sửa trước khi merge".
FAIL nếu có bất kỳ phát hiện 🔴/🟠 nào.
