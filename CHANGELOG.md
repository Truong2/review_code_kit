# Changelog

## 0.2.0 (2026-11-27)

**Đúng**
- Context sinh từ **nhánh base** (worktree tạm), không từ working tree. Fingerprint băm qua `git show <base>:<path>`, ghi `base_ref`/`base_sha`, báo `contextIncludesHead` khi context chứa chính code của PR. Sửa lỗi thật: bản 0.1.0 ghi bug migration của PR thành "nợ cũ".
- Giao thức reviewer: mục nợ cũ trong context không miễn trừ dòng nằm trong diff.

**An toàn**
- Hook `PreToolUse` (`hooks/rv-hook.mjs`): trong lúc `/rv:*` hoặc agent `rv-*` chạy, chỉ cho ghi `.review/**`, `review-*.md`; chặn git đổi nhánh/lịch sử, `--fix`/`--write`, migration/DB, `rm -r`, cài package, thao tác đổi trạng thái PR. Mức `RV_HOOKS=off|warn|enforce`.
- Agent dùng allowlist `tools:` (quyền tối thiểu).
- Không chạy build/test của PR từ fork hoặc tác giả ngoài `trusted_authors` khi chưa được đồng ý.

**Ổn định**
- `validate-output.mjs`: schema finding, rule_id có thật, đủ mục report, không còn placeholder, inline đúng mẫu và nằm trong hunk, mã 🔴/🟠 khớp giữa final-findings, report và inline. Verifier và `/rv:pr` bắt buộc qua validator.
- `rules-index.json` sinh từ references (231 rule), CI kiểm không lệch.

**Chi phí**
- `--depth quick|standard|deep` tự chọn theo cỡ diff. `quick` dùng một agent `rv-reviewer` gộp 4 góc nhìn, có cơ chế `escalate`.

**Đo được và học**
- Unit test `node --test "tests/*.test.mjs"` (52 test); eval `evals/` (fixture tự tạo BE/FE) và golden riêng qua `RV_GOLDEN_REPO`.
- `/rv:feedback` + `feedback.jsonl`, `/rv:retro` + agent `rv-retro-analyst` (đề xuất ở trạng thái Proposed).
- Mọi file references có mục Nguồn và ghi chú phiên bản (Express 4/5, Next 14/15, TanStack Query v4/v5, React Compiler).

**Lỗi tìm ra nhờ kiểm chứng thật (đã sửa trước khi phát hành)**
- Hook cho ghi mọi file dưới thư mục tạm của OS, nên repo nằm trong `%TEMP%` (workspace eval, CI) bị sửa source mà không bị chặn. Giờ file trong repo chỉ được ghi `.review/**` và `review-*.md`.
- Hook không chặn `gh pr review <số> --approve`.
- Frontmatter `prompt.md` của case eval sai YAML khi mô tả có dấu `:`.
- `evals/run.mjs` tính điểm cho lượt chạy bị lỗi (điểm ảo 0.67). Giờ lượt lỗi tính là FAIL.
- `claude plugin eval` không cấp Bash trên Windows (không có sandbox): eval hành vi chạy trên Linux/macOS hoặc workflow `evals.yml`; golden chạy được trên Windows.

**Kết nối GitHub / GitLab**
- `scripts/pr-source.mjs`: review thẳng bằng link PR GitHub, link MR GitLab (kể cả tự host, group lồng nhau), `!iid`, `#số`. Gọi REST API bằng token (`GITLAB_TOKEN`, `GITHUB_TOKEN`/`GH_TOKEN`), không cần gh/glab. Code lấy qua git remote vào `refs/rv/pr-<n>` / `refs/rv/mr-<iid>`. Chưa có token vẫn review được.
- `post-review.mjs` đăng được lên cả hai: GitHub một review COMMENT; GitLab discussion theo dòng (`old_line` cho dòng context, suggestion `:-n+0`) + note tổng; diff lấy từ git local thay vì `gh pr diff`.
- Hook chặn agent con tự đăng review hoặc gọi API ghi bằng curl.
- Template GitLab CI (`templates/gitlab-ci/`), `--yes-ci` nhận cả `GITLAB_CI`.

**Tích hợp**
- `/rv:init --ci` cài `.github/workflows/rv-review.yml`; `/rv:pr --post --yes-ci` chạy không hỏi trong GitHub Actions (vẫn chỉ COMMENT).

## 0.1.0 (2026-11-27)

- Bản đầu: `/rv:init`, `/rv:pr`, `/rv:recheck`, `/rv:post`; 7 agent; skill `senior-review-standard` với references, templates, scripts.
