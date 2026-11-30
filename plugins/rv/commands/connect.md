---
description: Kết nối kit với GitHub/GitLab của repo đang mở bằng một lệnh. Đọc git remote để biết provider và host, dùng lại đăng nhập có sẵn trên máy (biến môi trường, gh/glab, đăng nhập git), kiểm quyền đọc PR/MR và đăng comment.
argument-hint: "[--remote <tên>] [logout]"
---

Kết nối: $ARGUMENTS

`REPO_ROOT` = `git rev-parse --show-toplevel`.

1. Chạy:

```bash
node "${CLAUDE_PLUGIN_ROOT}/skills/senior-review-standard/scripts/connect.mjs" status --repo "<REPO_ROOT>" [--remote <tên>]
```

   Script tự đọc remote (mặc định `origin`) để biết GitHub hay GitLab và host nào. Nó tìm đăng nhập theo thứ tự sau, rồi gọi API để kiểm:
   1. biến môi trường;
   2. token kit đã lưu;
   3. `gh`/`glab`;
   4. đăng nhập git của người dùng cho đúng host đó (Git Credential Manager…).

   Script không bao giờ in token.
2. Trả lời ngắn theo kết quả JSON:
   - `connected` và `can_read`:
     - Báo một dòng: "Đã kết nối <GitHub|GitLab> `<host>` · @`<user>` · nguồn: `<auth.label>` · đọc PR/MR ✅ · đăng comment ✅/❌/chưa biết".
     - Chưa có `.review/` thì gợi ý `/rv:init`, có rồi thì gợi ý `/rv:pr`.
   - `can_post` là `false`: đọc được nhưng chưa đăng comment được. Đưa lệnh trong `next`.
   - `connected` là `false`: nêu `problems`, rồi đưa đúng lệnh `login` trong `next`. Người dùng **tự chạy lệnh đó trong terminal của họ**. Lệnh sẽ:
     - mở trang tạo token đã điền sẵn tên `rv-review` và quyền cần thiết;
     - nhận token ở dạng ẩn và kiểm quyền;
     - lưu token vào kho credential của git (không ghi vào repo).

     Họ báo xong thì chạy lại bước 1.
   - Provider nhận sai, ví dụ GitHub Enterprise host lạ bị coi là GitLab: hướng dẫn ghi `provider: github` vào `.review/profile.md`, hoặc đặt `RV_GITHUB_HOSTS=<host>`.
3. `logout`: đưa lệnh `connect.mjs logout --repo "<REPO_ROOT>"` để người dùng tự chạy trong terminal. Lệnh chỉ xoá token kit đã lưu, không đụng tới đăng nhập git của họ.

Không bao giờ:
- hỏi người dùng dán token vào chat, in token, hay ghi token vào file;
- tự chạy `git credential`, `connect.mjs login`/`logout`, `gh auth token`. Hook của kit cũng chặn các lệnh này.
