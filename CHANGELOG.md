# Changelog

## 0.5.0 (2026-11-30)

**Kết nối GitHub/GitLab bằng một lệnh: `/rv:connect`**
- Provider và host lấy từ git remote, không cần cấu hình.
- Đăng nhập tìm theo thứ tự (`scripts/auth.mjs`):
  1. biến môi trường;
  2. token kit đã lưu;
  3. `gh`/`glab`;
  4. **đăng nhập git của người dùng** cho đúng host (Git Credential Manager, Keychain…).
- Nguồn bị 401 thì thử nguồn kế tiếp. Đã clone/push repo qua HTTPS thì thường kết nối được ngay, không phải tạo token hay đặt biến môi trường.
- `connect.mjs status` báo tài khoản, quyền đọc PR/MR, quyền đăng comment (đọc scope qua `/personal_access_tokens/self`, `/oauth/token/info`, header `x-oauth-scopes`).
- Chưa có đăng nhập dùng được: `connect.mjs login`, người dùng tự chạy trong terminal:
  - mở trang tạo token đã điền sẵn tên `rv-review` và quyền (GitLab `api`, GitHub `repo`);
  - nhận token ẩn và kiểm quyền;
  - lưu vào kho credential của git dưới host giả `<host>.rv-review.invalid`, để không làm GCM hỏi chọn tài khoản khi `git pull`.
- `/rv:init`, `/rv:pr`, `/rv:post` dùng chung bước kết nối này thay cho hướng dẫn tạo token và đặt biến môi trường.
- GitLab: token từ đăng nhập git/`glab` gửi `Authorization: Bearer` (chạy cả với OAuth token). PAT trong biến môi trường vẫn gửi `PRIVATE-TOKEN`.

**An toàn**
- Đăng nhập git chỉ được gửi tới đúng host đã lưu nó; `api_url` trỏ host khác thì bỏ qua. `RV_GIT_CREDENTIAL=off` để tắt.
- Gọi `git credential` với `GCM_INTERACTIVE=never`, `GIT_TERMINAL_PROMPT=0`: không bao giờ bật cửa sổ đăng nhập.
- Token chỉ nằm trong bộ nhớ, không in, không ghi file. Hook chặn agent tự chạy `git credential`, `gh auth token`, `glab config get token`, `connect.mjs login/logout`, để nội dung PR không dụ được agent đọc token.

**Cài đặt:** kit cài thẳng từ marketplace GitHub (`/plugin marketplace add Truong2/review_code_kit`), có `--scope project` để cả team được nhắc cài. Template CI mặc định `RV_KIT_REPO` trỏ repo kit.

## 0.4.0 (2026-11-27)

**Gọn trong repo dự án: kit chỉ ghi vào `.review/`**
- Kết quả của một nhánh nằm chung `.review/pr/<branch>/`: `review.md`, `inline-comments.md`, `recheck.md`. Root repo không còn file `review-*.md`. Thư mục `pr/` không commit (thêm vào `.review/.gitignore`).
- Dữ liệu trung gian ở `.review/pr/<branch>/.run/` (`.run-recheck/` cho recheck), xoá và tạo lại mỗi lần chạy, không còn cộng dồn một thư mục mỗi lần push. Report vòng trước được chép vào `.run/previous-review.md` thay cho file `.round<n>.md`.
- `scripts/run-dir.mjs` quyết định mọi đường dẫn output; agent không tự đặt tên file. Bỏ trường `output_dir` của profile.
- `context-sources.json` đổi thành `.review/.fingerprint.json` (tên cũ vẫn đọc được, tự xoá khi `/rv:init` ghi lại). Worktree tạm của base chuyển sang `.review/.base/`.
- `/rv:post`, `/rv:feedback`, `/rv:recheck` không bắt buộc truyền đường dẫn file: mặc định lấy theo nhánh.
- Hook chặt hơn: chỉ cho ghi trong `.review/` (không còn ngoại lệ `review-*.md` ở root).
- Artifact CI lưu `.review/pr/` (GitHub thêm `include-hidden-files`, vì `upload-artifact` v4 bỏ qua thư mục ẩn).

**Nguồn gốc cho từng rule (`sources/`)**
- Kho thẻ nguồn `SRC-…`: 43 nguồn, 491 thẻ, phủ 231/231 rule, đọc trực tiếp từ nguồn gốc ngày 2026-11-27:
  - sách clean code: *Clean Code*, *Refactoring*, chỉ mã mục + diễn giải;
  - bản mở: clean-code-javascript, clean-code-typescript, Google TS Style Guide, *Software Engineering at Google*;
  - MDN, Node.js, PostgreSQL;
  - docs React/Next.js/TanStack/RHF/WAI-ARIA/Zustand/Zod/Vite;
  - docs NestJS/TypeORM/class-validator/Express/Node best practices/Redis/node-postgres/Prisma/Mongoose;
  - OWASP Top 10/API Top 10/ASVS/Cheat Sheets, CWE, RFC 9110, OpenAPI, Google eng-practices.
- Bản quyền: sách và nguồn có license NC/ND chỉ diễn giải, không trích; `check` chặn tự động. Không dùng bản PDF lậu.
- `scripts/sources.mjs` (`lookup`, `search`, `get`, `check --strict`). CI bắt buộc mọi rule có nguồn.
- `rv-verifier` đối chiếu nguồn của rule trước khi chốt từng finding, ghi `source_refs` (không hiện trong report/comment). Validator kiểm thẻ có thật và cảnh báo khi rule có nguồn mà finding không ghi.
- Rule sửa theo nguồn (giữ nguyên ID):
  - CC-5, 9, 16, 18, 19, 21, 22, 23, 26, 29, 30: thêm ngoại lệ nguồn nêu, bỏ yêu cầu không có cơ sở (TODO phải có ticket, cấm `console.log` nói chung, ngưỡng 6 inject là heuristic);
  - LG-1, 5, 7, 9, 10, 12, 13, 16, 29: `Promise.all` không huỷ thao tác còn lại; Node ≥ 15 sập process khi unhandled rejection; `parseInt` thiếu radix chỉ là style; `FOR UPDATE` không chặn check-then-act; lock PostgreSQL khác lock phân tán; LG-9 hạ còn 🟡 khi chỉ chậm;
  - TST-5, 7, 9, 11: ngoại lệ kiểm tương tác, `getByTestId`, `.only`, `--passWithNoTests`;
  - SEC-5, 6, 7, 8, 11, 15, 22, SPEC-2, LG-15:
    - CORS `*` kèm credentials bị trình duyệt tự chặn; nguy hiểm thật là phản chiếu `Origin`;
    - ReDoS là DoS (Major), không ngang `eval`;
    - `LIKE` không escape với tham số đã bind không phải SQLi;
    - thu hồi phiên không cần khi token ngắn hạn hoặc quyền đọc lại mỗi request;
    - POST không bắt buộc idempotent theo RFC 9110;
  - RE-4, 6, 16, 24, 26, 32, 33 và NX-3, 5, 7, 8, 14, 18, 19 (kèm ghi chú phiên bản RE-18..22, RE-28, NX-6):
    - Next 16: `proxy.ts`, Cache Components/`'use cache'`, `revalidateTag(tag, profile)`/`updateTag`;
    - `Date` và Server Function serialize được qua RSC; layout và page render song song;
    - `use` không phải Hook;
    - Zustand v5 selector thiếu `useShallow` có thể lặp vô hạn (🟠);
    - RHF `values`; WCAG 3.3.4 chấp nhận undo;
    - phần tử không dùng được bằng bàn phím là 🟠;
    - React Compiler: không đòi xoá memo có sẵn;
  - NEST-14, 16, 18, 25, 26, 29, 31, 33, 35, 39, 40, 44, 47, 48 và EXP-4, 10, 11, 17, 18:
    - kiểm drift bằng `migration:generate --check`, **không** `--dryrun` (exit 1 khi không có thay đổi);
    - TypeORM 0.3 bỏ qua `undefined`/`null` trong `where` (lộ dữ liệu khi thiếu user);
    - QueryBuilder trên entity cũng lọc xoá mềm;
    - outbox cho sự kiện không được mất;
    - Express 4 parser `extended` cho object lồng, `express.json` mặc định 100kb;
    - ghi chú NestJS 12, TypeORM 1.x, Prisma 8;
  - `40-severity-scoring`: lỗi lặp lại ghi nhãn, không tự nâng mức;
  - `50-comment-writing`: khen ngắn khi thấy điều tốt; phải hỏi mới hiểu thì đề nghị làm code tự rõ (theo Google eng-practices).

**Sửa lỗi:** `validate-output.mjs` tìm sai repo root với bố cục `.review/pr/<branch>/.run`: đi lên 3 cấp chỉ tới `.review/`, nên không đọc được `PRJ-x` và profile.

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
