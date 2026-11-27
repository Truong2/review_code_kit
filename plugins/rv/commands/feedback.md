---
description: Đánh dấu finding của một lần review là đúng/sai/cần sửa, ghi vào .review/feedback.jsonl để kit học (dùng cho /rv:retro).
argument-hint: "[report.md] [🔴-1|🟠-2|<id> ...] [--accept|--reject|--modify] [\"lý do\"]"
---

Ghi phản hồi: $ARGUMENTS

Thiếu report: dùng `.review/pr/<slug nhánh hiện tại>/review.md` (slug là tên nhánh với `/` đổi thành `-`).

Script: `${CLAUDE_PLUGIN_ROOT}/skills/senior-review-standard/scripts/feedback.mjs`

1. Lấy danh sách finding của lần review:

```bash
node "${CLAUDE_PLUGIN_ROOT}/skills/senior-review-standard/scripts/feedback.mjs" list "<report>"
```

2. Có mã finding + quyết định trong argument: ghi luôn cho từng mã. Bác (`--reject`) hoặc sửa (`--modify`) mà không có lý do thì hỏi lý do. Lý do là dữ liệu quan trọng nhất để retro sửa rule.
3. Không có mã: duyệt lần lượt các finding 🔴/🟠, rồi hỏi gộp các 🟡. Mỗi lượt hỏi tối đa 4 finding bằng AskUserQuestion. Mỗi câu hỏi nêu `code · file:dòng · tiêu đề`, lựa chọn:
   - *Đúng, giữ*;
   - *Sai (false positive)*;
   - *Đúng nhưng sai mức/sai cách sửa*;
   - *Bỏ qua*.

   Chọn *Sai* hoặc *Đúng nhưng…* thì hỏi lý do ngắn (ô Other).
4. Ghi từng quyết định (bỏ qua thì không ghi):

```bash
node "${CLAUDE_PLUGIN_ROOT}/skills/senior-review-standard/scripts/feedback.mjs" add "<report>" --code "<mã>" --decision accepted|rejected|modified --reason "<lý do>"
```

5. Trả lời:
   - số finding đã ghi theo quyết định;
   - đường dẫn `.review/feedback.jsonl`;
   - gợi ý chạy `/rv:retro` khi đã có khoảng 20 phản hồi trở lên;
   - nhắc commit `.review/feedback.jsonl` nếu muốn team cùng đóng góp dữ liệu.
