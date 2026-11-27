# Changelog

## 0.4.0 (2026-11-27)

**Gọn trong repo dự án: kit chỉ ghi vào `.review/`**
- Kết quả của một nhánh nằm chung `.review/pr/<branch>/`: `review.md`, `inline-comments.md`, `recheck.md`. Root repo không còn file `review-*.md`. Thư mục `pr/` không commit (thêm vào `.review/.gitignore`).
- Dữ liệu trung gian ở `.review/pr/<branch>/.run/` (`.run-recheck/` cho recheck), xoá và tạo lại mỗi lần chạy, không còn cộng dồn một thư mục mỗi lần push. Report vòng trước được chép vào `.run/previous-review.md` thay cho file `.round<n>.md`.
- `scripts/run-dir.mjs` quyết định mọi đường dẫn output; agent không tự đặt tên file. Bỏ trường `output_dir` của profile.
- `context-sources.json` đổi thành `.review/.fingerprint.json` (tên cũ vẫn đọc được, tự xoá khi `/rv:init` ghi lại). Worktree tạm của base chuyển sang `.review/.base/`.
- `/rv:post`, `/rv:feedback`, `/rv:recheck` không bắt buộc truyền đường dẫn file: mặc định lấy theo nhánh.
- Hook chặt hơn: chỉ cho ghi trong `.review/` (không còn ngoại lệ `review-*.md` ở root).
- Artifact CI lưu `.review/pr/` (GitHub thêm `include-hidden-files`, vì `upload-artifact` v4 bỏ qua thư mục ẩn).

**Nâng cấp từ 0.3.0:** xoá tay các file `review-*.md` ở root và thư mục `.review/runs/` nếu còn; thêm `pr/` và `.base/` vào `.review/.gitignore` (lần chạy đầu tiên tự thêm).

## 0.3.0 (2026-11-27)

**Công tắc review trên từng PR/MR**
- GitLab CI: job `rv-review` ở stage `.post`. Mặc định là nút ▶ manual trên pipeline MR; label `rv-auto-review` cho review tự động mỗi lần push; label `rv-intern` đổi mode. Không chạy MR từ fork; draft không tự chạy.
- GitHub Actions: comment `/rv review [intern]` (Owner/Member/Collaborator, bot thả 👀), label `rv-auto-review`, hoặc *Run workflow* với số PR. Job `gate` quyết định chạy, job `review` checkout `refs/pull/<n>/head`.
- `scripts/ci-setup.mjs labels`: tạo label công tắc idempotent (GitLab 409 / GitHub 422 coi như đã có); `/rv:init --ci` hỏi trước khi tạo.

**Không spam khi chạy lại**
- Comment theo dòng mang vân tay `<!-- rv:fp=… -->` (file + rule + nội dung dòng code); lần sau bỏ comment đã có.
- Comment tổng `<!-- rv:summary -->` cập nhật tại chỗ (GitLab `PUT notes`, GitHub `PATCH` issue comment), ghi head sha, thời gian, số comment mới/đã có.
- **Thay đổi hành vi GitHub:** phần tổng chuyển từ thân review sang một issue comment; review chỉ chứa comment theo dòng mới (không tạo review rỗng).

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

**Kết nối GitHub / GitLab**
- `scripts/pr-source.mjs`: review thẳng bằng link PR GitHub, link MR GitLab (kể cả tự host, group lồng nhau), `!iid`, `#số`. Gọi REST API bằng token (`GITLAB_TOKEN`, `GITHUB_TOKEN`/`GH_TOKEN`), không cần gh/glab. Code lấy qua git remote vào `refs/rv/pr-<n>` / `refs/rv/mr-<iid>`. Chưa có token vẫn review được.
- `post-review.mjs` đăng được lên cả hai: GitHub một review COMMENT; GitLab discussion theo dòng (`old_line` cho dòng context, suggestion `:-n+0`) + note tổng; diff lấy từ git local thay vì `gh pr diff`.
- Hook chặn agent con tự đăng review hoặc gọi API ghi bằng curl.
- Template GitLab CI (`templates/gitlab-ci/`), `--yes-ci` nhận cả `GITLAB_CI`.

**Tích hợp**
- `/rv:init --ci` cài `.github/workflows/rv-review.yml`; `/rv:pr --post --yes-ci` chạy không hỏi trong GitHub Actions (vẫn chỉ COMMENT).

## 0.1.0 (2026-11-27)

- Bản đầu: `/rv:init`, `/rv:pr`, `/rv:recheck`, `/rv:post`; 7 agent; skill `senior-review-standard` với references, templates, scripts.
