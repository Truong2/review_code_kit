---
description: Đăng file inline-comments.md lên PR GitHub (một review COMMENT) hoặc MR GitLab (discussion theo dòng + note tổng), có dry-run và xác nhận trước khi đăng.
argument-hint: "[inline-comments.md] <link PR/MR | !iid | #số> [--remote <tên>] [--yes-ci]"
---

Đăng review: $ARGUMENTS

Thiếu file: dùng `.review/pr/<branch-slug>/inline-comments.md` của nhánh head của PR/MR (`head_branch` từ `pr-source.mjs resolve`; slug là tên nhánh với `/` đổi thành `-`).

Script: `${CLAUDE_PLUGIN_ROOT}/skills/senior-review-standard/scripts/post-review.mjs` (không cần `gh`/`glab`, gọi thẳng REST API).

`CI` = true chỉ khi biến môi trường `GITHUB_ACTIONS` hoặc `GITLAB_CI` là `true` **và** có cờ `--yes-ci`.

1. **Kết nối:** ngoài CI, chạy `connect.mjs status --repo "<REPO_ROOT>"` (như `/rv:connect`).
   - `can_post` là `false`, hoặc chưa kết nối: dừng, đưa lệnh trong `next` để người dùng tự chạy trong terminal.
   - Trong CI: token lấy từ biến của pipeline (`GITHUB_TOKEN`, `RV_GITLAB_TOKEN`).
   - Script không bao giờ in token. **Không** hỏi người dùng dán token vào chat, không ghi token vào file nào.
2. Dry-run:

```bash
node "${CLAUDE_PLUGIN_ROOT}/skills/senior-review-standard/scripts/post-review.mjs" "<file>" --target "<PR/MR>" [--remote <tên>]
```

3. Báo:
   - provider, link PR/MR, HEAD;
   - số comment inline;
   - số comment chuyển vào thân review (ngoài diff hoặc tiêu đề lệch mẫu);
   - mọi `warnings`.

   Có cảnh báo **sha lệch HEAD**: khuyên chạy `/rv:recheck` trước. Trong CI thì dừng, không post.
4. Ngoài CI: hỏi xác nhận bằng AskUserQuestion *"Đăng <n> comment inline + phần tổng lên <link PR/MR>?"*, lựa chọn *Đăng* / *Không đăng*. Nói rõ:
   - comment hiển thị dưới tài khoản sở hữu token, mọi người trong repo thấy được;
   - GitLab tạo mỗi comment một thread.

   Trong CI: bỏ qua bước hỏi.
5. Chỉ khi được xác nhận (hoặc CI): chạy lại lệnh ở bước 2 kèm `--post`. Báo link và kết quả.
   - GitLab: `discussionsPosted`, và `discussionsFailed` nếu GitLab từ chối dòng nào. Những comment đó đã được dồn vào note tổng.

Không bao giờ approve/request changes/merge. Không sửa hay xoá comment đã có trên PR/MR.
