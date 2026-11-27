---
description: Tổng hợp .review/feedback.jsonl (một hoặc nhiều repo) thành đề xuất chỉnh rule/prompt của kit ở trạng thái Proposed; không tự áp dụng.
argument-hint: "[đường dẫn feedback.jsonl ...] [--min <số lần tối thiểu mỗi rule>]"
---

Retro review: $ARGUMENTS

1. Nguồn: các file `feedback.jsonl` trong argument; không có thì dùng `REPO_ROOT/.review/feedback.jsonl`. Không có dữ liệu thì báo và dừng.
2. Tính số liệu bằng script (không tự đếm tay):

```bash
node "${CLAUDE_PLUGIN_ROOT}/skills/senior-review-standard/scripts/feedback.mjs" stats <files...> --min <n, mặc định 3>
```

3. Delegate `rv-retro-analyst` (foreground) với:
   - kết quả stats (dán nguyên JSON);
   - đường dẫn các file feedback;
   - `RV_SKILL_DIR` = `${CLAUDE_PLUGIN_ROOT}/skills/senior-review-standard`;
   - `OUT` = `REPO_ROOT/.review/retro-<yyyy-mm-dd>.md`.
4. Trả lời:
   - 3 đề xuất có tác động lớn nhất;
   - đường dẫn file retro;
   - nhắc rằng đề xuất ở trạng thái *Proposed*: người dùng duyệt rồi mới sửa kit, và khi sửa phải theo `RULES-POLICY.md` (không đổi số ID, bump version, chạy lại eval).
