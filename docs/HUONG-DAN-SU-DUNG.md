# Hướng dẫn sử dụng pr-review-kit (plugin `rv`): từ cài đặt đến review hằng ngày

Tài liệu này đi theo đúng thứ tự bạn sẽ làm: cài kit, kết nối GitHub/GitLab, khởi tạo cho repo dự án, review PR/MR, đăng comment, review lại sau khi sửa, cho kit học, rồi chạy tự động trên CI. Kiến trúc bên trong xem [README.md](../README.md).

Mục lục:

0. [Chuẩn bị](#0-chuẩn-bị)
1. [Cài kit vào Claude Code](#1-cài-kit-vào-claude-code)
2. [Kết nối GitHub / GitLab](#2-kết-nối-github--gitlab)
3. [Khởi tạo kit cho một repo dự án](#3-khởi-tạo-kit-cho-một-repo-dự-án)
4. [Review một PR / MR](#4-review-một-pr--mr)
5. [Đọc kết quả](#5-đọc-kết-quả)
6. [Đăng review lên GitLab / GitHub](#6-đăng-review-lên-gitlab--github)
7. [Review lại sau khi dev sửa](#7-review-lại-sau-khi-dev-sửa)
8. [Cho kit học: feedback và retro](#8-cho-kit-học-feedback-và-retro)
9. [Review tự động trên CI](#9-review-tự-động-trên-ci)
10. [Xử lý sự cố](#10-xử-lý-sự-cố)
11. [Cập nhật và gỡ kit](#11-cập-nhật-và-gỡ-kit)

---

## 0. Chuẩn bị

| Cần có | Kiểm bằng | Ghi chú |
|---|---|---|
| Claude Code (CLI, VS Code extension hoặc desktop) | `claude --version` | Đã đăng nhập |
| Git | `git --version` | Có quyền clone/fetch repo dự án |
| Node.js ≥ 20 | `node --version` | Các script của kit chạy bằng Node, không cần cài thêm package |
| Bản clone của repo dự án | `git remote -v` | Kit chạy **trong thư mục repo**, không review được repo chưa clone |
| Kết nối GitHub/GitLab | `/rv:connect` (mục 2) | Thường tự dùng lại đăng nhập git; chỉ cần để đọc tiêu đề/mô tả/base của MR và đăng comment |

Không cần cài `gh` hay `glab`.

---

## 1. Cài kit vào Claude Code

Kit là một plugin marketplace trên GitHub: Claude Code tự tải về và cập nhật, **không cần clone**.

### 1.1. Cài cho riêng bạn (mọi repo trên máy)

Trong Claude Code gõ:

```text
/plugin marketplace add Truong2/review_code_kit
/plugin install rv@pr-review-kit
```

Hoặc chạy trong terminal:

```bash
claude plugin marketplace add Truong2/review_code_kit
claude plugin install rv@pr-review-kit
```

Kit nằm ở GitLab hay git server khác thì thay `Truong2/review_code_kit` bằng URL git đầy đủ (vd. `https://gitlab.example.com/nhom/pr-review-kit.git`). Repo private thì máy phải có sẵn quyền `git clone` repo đó.

### 1.2. Cài cho cả team của một dự án (khuyên dùng)

Trong thư mục repo dự án:

```bash
claude plugin marketplace add Truong2/review_code_kit --scope project
claude plugin install rv@pr-review-kit --scope project
```

Hai lệnh ghi khai báo marketplace và plugin vào `.claude/settings.json` của dự án. Commit file này. Thành viên khác clone dự án, mở Claude Code và tin cậy thư mục thì được nhắc cài kit tự động, không ai phải gõ lệnh cài.

### 1.3. Kiểm tra

```bash
claude plugin list            # phải thấy rv@pr-review-kit kèm version
claude plugin details rv@pr-review-kit
```

Mở một phiên Claude Code mới và gõ `/rv:`: phải hiện `rv:connect`, `rv:init`, `rv:pr`, `rv:recheck`, `rv:post`, `rv:feedback`, `rv:retro`.

> **Người bảo trì kit** muốn thử bản đang sửa thì dùng đường dẫn thư mục thay cho tên repo: `claude plugin marketplace add "D:/path/to/pr-review-kit"`. Claude Code đọc thẳng thư mục đó; sửa xong, mở phiên mới là có hiệu lực.

---

## 2. Kết nối GitHub / GitLab

Kết nối cho phép kit đọc tiêu đề, mô tả, nhánh đích của PR/MR và đăng comment. **Chưa kết nối vẫn review được**: code lấy qua git, nhưng phải khai nhánh base trong profile, và chưa đăng comment được.

### 2.1. Một lệnh

Mở Claude Code trong thư mục repo dự án và gõ:

```text
/rv:connect
```

Kit tự làm các việc sau, bạn không cần cấu hình gì:
1. Đọc git remote (`origin`) để biết repo nằm trên GitHub hay GitLab, kể cả GitLab tự host, và host nào.
2. Tìm đăng nhập có sẵn trên máy, theo thứ tự:
   1. biến môi trường (`GITHUB_TOKEN`, `GITLAB_TOKEN`);
   2. token đã lưu ở mục 2.2;
   3. `gh`/`glab` nếu có cài;
   4. **đăng nhập git của bạn** cho đúng host đó: Git Credential Manager trên Windows, Keychain trên macOS…
3. Gọi API để kiểm và báo kết quả, ví dụ: "Đã kết nối GitLab · @ban · nguồn: đăng nhập git · đọc PR/MR ✅ · đăng comment ✅".

Đã từng clone hoặc push repo qua **HTTPS** thì thường bước 4 đã đủ, không phải làm gì thêm. `/rv:init` và `/rv:pr` cũng tự kiểm kết nối này.

### 2.2. Khi chưa có đăng nhập dùng được

Trường hợp này xảy ra khi bạn clone bằng SSH, khi đăng nhập git là mật khẩu thay vì token, hoặc khi token thiếu quyền đăng comment. `/rv:connect` sẽ đưa một lệnh để bạn **tự chạy trong terminal** (PowerShell, Terminal), không chạy trong khung chat:

```bash
node "<thư mục kit>/plugins/rv/skills/senior-review-standard/scripts/connect.mjs" login --repo "<repo dự án>"
```

Lệnh này:
1. mở trang tạo token trên GitLab/GitHub, đã điền sẵn tên `rv-review` và quyền cần thiết (GitLab `api`, GitHub `repo`); bạn chọn ngày hết hạn rồi bấm tạo;
2. cho dán token vào terminal ở dạng ẩn, kiểm token đọc được repo;
3. lưu token vào kho credential của git (mục `rv-review`, tách khỏi đăng nhập git thật của bạn), không ghi vào repo hay file nào.

Lệnh đầy đủ (đúng đường dẫn trên máy bạn) do `/rv:connect` in ra. Gỡ token đã lưu: cùng lệnh với `logout` thay cho `login`.

> **Không dán token vào chat với Claude.** Kit không bao giờ hỏi token trong chat. Trong lúc review, kit cũng chặn agent tự đọc credential.

### 2.3. Tuỳ chọn: biến môi trường

Biến môi trường được ưu tiên trước mọi nguồn khác. Dùng khi muốn chỉ định token khác, hoặc máy không có credential helper của git.

```powershell
# Windows (lưu lâu dài cho user), xong đóng hẳn và mở lại VS Code/terminal
[Environment]::SetEnvironmentVariable("GITLAB_TOKEN", "<token>", "User")
[Environment]::SetEnvironmentVariable("GITHUB_TOKEN", "<token>", "User")
```

```bash
# macOS / Linux: thêm vào ~/.zshrc hoặc ~/.bashrc
export GITLAB_TOKEN="<token>"
export GITHUB_TOKEN="<token>"
```

Muốn kit **không** dùng đăng nhập git của bạn thì đặt `RV_GIT_CREDENTIAL=off`.

---

## 3. Khởi tạo kit cho một repo dự án

Làm **một lần cho mỗi repo**, rồi làm lại khi kiến trúc thay đổi lớn.

**Bước 1.** Mở Claude Code tại thư mục repo dự án, ví dụ `D:\projects\backend`.

**Bước 2.** Chọn **nhánh chuẩn** (base). Đó là nhánh chứa code **đã được duyệt** mà PR sẽ merge vào. Kit đọc kiến trúc từ nhánh này, **không** đọc từ nhánh đang checkout. Ví dụ: `main`, `develop`, hoặc nhánh đã duyệt của intern khi review bài theo tuần.

**Bước 3.** Chạy:

```text
/rv:init --base main
```

Có tài liệu review riêng nằm ngoài repo (ví dụ baseline) thì thêm đường dẫn vào cuối lệnh:

```text
/rv:init --base main D:\docs\CODE_REVIEW_BASELINE.md
```

Lệnh chạy vài phút. Agent `rv-architect` tạo worktree tạm của nhánh base, đọc tài liệu kiến trúc, contract, SRS rồi scan code, và sinh ra:

```text
.review/profile.md            cấu hình review của repo
.review/project-context.md    "chuẩn" kiến trúc + quy ước PRJ-x của dự án
.review/.fingerprint.json     dấu vân tay để biết khi nào context cũ (chỉ máy đọc)
.review/.gitignore            bỏ qua .review/pr/ (kết quả review) và .review/.base/
```

**Bước 4. Đọc và sửa `.review/profile.md`.** Đây là bước quan trọng nhất:

| Trường | Nên đặt | Ví dụ |
|---|---|---|
| `base_branch` | Nhánh PR thường merge vào. Kit dùng khi chưa kết nối | `main`, `develop` |
| `provider` | Để `auto`; chỉ đặt khi host GitHub Enterprise bị nhận nhầm | `auto` |
| `mode_default` | `team` cho dự án thật, `intern` cho bài thực tập | `intern` |
| `scoring` | `baseline` nếu có rubric riêng, ngược lại `default` | `baseline` |
| `baseline_doc` | Đường dẫn tài liệu baseline | `D:/docs/CODE_REVIEW_BASELINE.md` |
| `spec_sources` | Contract, SRS mà PR phải khớp | `docs/api-contract.md`, `docs/srs` |
| `ticket_source` | (mode intern) danh sách ticket/giáo trình | `docs/tickets.md` |
| `trusted_authors` | Login được phép chạy build/test khi PR từ fork | `[]` |
| `commands` | Lệnh **không sửa file** (không `--fix`/`--write`) | `lint: pnpm exec eslint "src/**/*.ts"` |
| `exclude_paths` | File không review | `pnpm-lock.yaml`, `dist/**` |

**Bước 5. Đọc `.review/project-context.md`.** Kiểm xem kit hiểu đúng kiến trúc chưa:
- envelope response, mã lỗi, auth, module mẫu;
- danh sách quy ước `PRJ-x` có đúng với team không;
- mục *Tài liệu lệch code* có điểm nào cần sửa tài liệu không.

Muốn thêm quy ước riêng thì ghi vào mục **10. Ghi chú tay** (giữ nguyên khi refresh).

**Bước 6. Commit** `.review/profile.md`, `.review/project-context.md`, `.review/.fingerprint.json`, `.review/.gitignore` để cả team dùng chung một chuẩn.

---

## 4. Review một PR / MR

### 4.1. Chạy lệnh

Đứng trong thư mục repo dự án (nhánh nào cũng được, kit không đổi nhánh của bạn):

```text
/rv:pr https://gitlab.example.com/nhom/du-an/-/merge_requests/3
/rv:pr !3                         # MR !3 của origin (GitLab)
/rv:pr #42                        # PR/MR số 42 của origin
/rv:pr https://github.com/acme/api/pull/42
/rv:pr feature/login              # nhánh local, so với base_branch trong profile
/rv:pr develop..feature/login
```

### 4.2. Tuỳ chọn

| Tuỳ chọn | Ý nghĩa | Mặc định |
|---|---|---|
| `--mode team` | Ngắn gọn, không chấm điểm | theo `mode_default` |
| `--mode intern` | Giải thích vì sao, luôn có 👍, chấm điểm, đối chiếu ticket, câu hỏi cho buổi review | |
| `--score` | Chấm điểm cả ở mode team | tắt |
| `--depth quick` | Một agent review (PR nhỏ, rẻ) | tự chọn |
| `--depth standard` | 4 agent song song: tài liệu, logic, bảo mật, kiến trúc | tự chọn |
| `--depth deep` | Như standard, chia diff lớn theo nhóm file | tự chọn |
| `--post` | Review xong thì đăng lên PR/MR (có hỏi xác nhận) | tắt |

Depth tự chọn theo cỡ diff:
- dưới 300 dòng → `quick`;
- 300–1500 dòng → `standard`;
- trên 1500 dòng → `deep`.

Diff chạm migration hoặc auth luôn ở mức ≥ `standard`.

### 4.3. Trong lúc chạy

1. Lấy PR/MR: metadata qua API, code qua git vào ref `refs/rv/mr-<iid>` hoặc `refs/rv/pr-<n>`.
2. Kiểm context. Nếu cũ (kiến trúc trên base đã đổi) thì tự làm mới trước.
3. Gom dữ liệu: diff, chạy build/lint/test, trích đúng đoạn contract/SRS liên quan.
   - Lệnh kiểm tra chỉ chạy khi nhánh của PR **đang được checkout** và sạch.
   - PR từ fork: kit hỏi trước khi chạy, vì build/test là chạy code của người khác trên máy bạn.
4. Các agent review theo depth.
5. Verifier đọc lại code tại từng vị trí, loại phát hiện sai, chốt mức độ, ghi file. Validator kiểm định dạng.

**Thời gian và chi phí tham khảo:** một PR NestJS 43 file ở depth `standard`, mode `intern` mất khoảng **40 phút** và khoảng **$16** API (đo bằng golden, kit 0.2.0). PR nhỏ ở depth `quick` ít hơn nhiều.

> **Trong lúc `/rv:*` chạy, kit chỉ cho ghi file review.** Kit không sửa code, không commit, không đổi nhánh, không cài package. Muốn sửa code theo review thì gửi **một tin nhắn riêng** sau khi lệnh xong.

---

## 5. Đọc kết quả

Mọi kết quả của một nhánh nằm chung một chỗ, `.review/pr/<branch>/` (`/` trong tên nhánh đổi thành `-`, ví dụ `feature/login` → `.review/pr/feature-login/`). Thư mục này không commit; root repo không có file nào của kit.

| File | Nội dung |
|---|---|
| `review.md` | **Report: mở file này để đọc** |
| `inline-comments.md` | Comment theo file/dòng, có khối `suggestion`. Đây là thứ được đăng lên PR/MR |
| `recheck.md` | Kết quả review lại (mục 7) |
| `.run/` | Dữ liệu trung gian của lần chạy gần nhất, chỉ cần khi debug (ví dụ `verifier-log.md`: phát hiện bị loại và lý do). Mỗi lần chạy xoá và tạo lại |

Chạy lại `/rv:pr` cho cùng nhánh thì `review.md` được ghi đè; kit vẫn nhớ vòng trước để ghi trạng thái các lỗi cũ.

**Đọc report theo thứ tự:**

1. **Kết luận**: ✅ Đạt / 🟡 Đạt có điều kiện / ❌ Cần sửa trước khi merge, kèm kết quả lệnh build/lint/test.
2. **Khớp tài liệu mô tả**: từng endpoint/màn hình ✅ đạt, ⚠️ lệch, hay ➖ không có tài liệu.
3. **Phát hiện chi tiết**: 🔴 chặn merge, 🟠 sửa trong PR, 🟡 sửa sau, 💡 gợi ý. Mỗi phát hiện có vị trí, căn cứ (rule hoặc dòng tài liệu), kịch bản lỗi, cách sửa.
4. **Câu hỏi / tài liệu lệch**: chỗ tài liệu tự mâu thuẫn, cần người quyết. **Không** tính là lỗi của PR.
5. **Bảng điểm và câu hỏi cho buổi review** (mode intern).
6. **Việc phải làm trước khi merge.**

Mã rule như `NEST-7`, `SPEC-2`, `PRJ-4` tra trong `references/` của kit hoặc trong `.review/project-context.md`.

---

## 6. Đăng review lên GitLab / GitHub

Cần kết nối có quyền đăng comment (`/rv:connect` báo "đăng comment ✅"). Có hai cách:

```text
/rv:pr !3 --post                                             # review xong đăng luôn
/rv:post !3                                                  # đăng kết quả đã có của nhánh MR !3
```

Quy trình đăng:
1. **Chạy thử:** in số comment gắn được vào dòng, số comment phải chuyển vào phần tổng (dòng nằm ngoài diff), và cảnh báo nếu MR có commit mới sau lần review.
2. **Hỏi xác nhận.** Comment sẽ hiện dưới tài khoản đang kết nối.
3. **Đăng:**
   - **GitLab:** mỗi comment là một thread gắn đúng dòng; khối suggestion bấm *Apply suggestion* được; cộng một note tổng có kết luận.
   - **GitHub:** một review dạng *Comment* chứa comment theo dòng, cộng một comment tổng có kết luận.
   - Đăng lại lần nữa: comment đã có thì bỏ qua, comment tổng được cập nhật tại chỗ.

Kit **không bao giờ** approve, request changes hay merge.

Có cảnh báo "sha lệch HEAD" nghĩa là dev đã push thêm sau lần review, số dòng có thể lệch. Chạy `/rv:recheck` trước rồi mới đăng.

---

## 7. Review lại sau khi dev sửa

```text
/rv:recheck !3                    # report vòng trước lấy từ .review/pr/<nhánh của MR>/review.md
```

Kit lấy sha đã review trong report cũ rồi review phần thay đổi từ đó tới bản mới nhất:
- ghi trạng thái **từng** lỗi cũ: ✅ đã sửa đúng, ⚠️ sửa chưa đủ, ❌ chưa sửa, kèm bằng chứng sha và `file:dòng`;
- tìm **lỗi mới** sinh ra khi sửa;
- xuất `.review/pr/<branch>/recheck.md`.

Lỗi cũ đã sửa đúng được tự ghi vào dữ liệu feedback (mục 8).

---

## 8. Cho kit học: feedback và retro

Sau mỗi lần review, dành 2 phút đánh dấu phát hiện nào đúng, sai, hay sai mức:

```text
/rv:feedback                                            # report của nhánh hiện tại, duyệt lần lượt từng phát hiện
/rv:feedback .review/pr/feature-login/review.md 🟠-3 --reject "Đã có constraint ở DB chặn"
/rv:feedback .review/pr/feature-login/review.md 🟡-2 --modify "Phải là 🟠 vì gây 500"
```

Dữ liệu ghi vào `.review/feedback.jsonl`. Nên commit file này để cả team cùng đóng góp.

Khi đã có khoảng 20 phản hồi trở lên:

```text
/rv:retro
```

Kit tính tỉ lệ phát hiện bị bác theo từng rule/agent và viết đề xuất chỉnh vào `.review/retro-<ngày>.md`. Đề xuất ở trạng thái *Proposed*, **kit không tự sửa rule**. Người duyệt quyết định:
- sửa kit theo [RULES-POLICY.md](../RULES-POLICY.md), nếu rule chung sai;
- hoặc sửa `.review/project-context.md`, nếu chỉ là quy ước riêng của dự án.

---

## 9. Review tự động trên CI

Cài một lần cho dự án. Sau đó **mỗi PR/MR có sẵn công tắc** để bạn bật review: không bật thì không chạy, nên không tốn API vô ích.

### 9.1. Cài vào dự án

Trên máy, trong repo dự án (đã làm mục 3):

```text
/rv:init --ci
```

Kit sẽ:
1. tạo file pipeline theo nơi đặt repo;
2. hỏi rồi tạo 2 label công tắc `rv-auto-review` và `rv-intern` (cần kết nối có quyền ghi);
3. nhắc các biến cần khai.

**GitLab** (gitlab.com hoặc tự host). Kit tạo `.gitlab/rv-review.gitlab-ci.yml`. Bạn làm tiếp:
1. Thêm vào `.gitlab-ci.yml` của dự án (chưa có file này thì tạo mới):

   ```yaml
   include:
     - local: '.gitlab/rv-review.gitlab-ci.yml'
   ```

   Nếu `.gitlab-ci.yml` có khối `workflow: rules`, phải có dòng cho phép pipeline MR: `- if: $CI_PIPELINE_SOURCE == "merge_request_event"`.
2. **Settings → Access tokens** của project: tạo **Project Access Token**, role *Developer*, scope `api`. Token này dùng để bot đọc MR và đăng comment.
3. **Settings → CI/CD → Variables**, bật *Masked*:
   - `ANTHROPIC_API_KEY`;
   - `RV_GITLAB_TOKEN` (token vừa tạo);
   - `RV_KIT_REPO` (tuỳ chọn): chỉ cần khi dùng bản fork/private của kit. Mặc định cài từ `Truong2/review_code_kit`.
4. Kiểm tra project có **GitLab Runner** chạy được image Docker: *Settings → CI/CD → Runners*. Server tự host thường do admin cấp.
5. Commit `.review/`, `.gitlab-ci.yml`, `.gitlab/rv-review.gitlab-ci.yml`.

**GitHub.** Kit tạo `.github/workflows/rv-review.yml`. Bạn làm tiếp:
1. Secret `ANTHROPIC_API_KEY`.
2. `RV_KIT_REPO` trong file đã trỏ sẵn tới repo kit. Chỉ sửa khi dùng bản fork/private (kèm secret `RV_KIT_TOKEN`).
3. Commit.

### 9.2. Bật review trên từng PR/MR

| Muốn | GitLab (MR) | GitHub (PR) |
|---|---|---|
| **Review một lần** | Mở MR → tab **Pipelines** → job **`rv-review`** (biểu tượng ▶, job manual) → **Run** | Comment `/rv review` (chỉ Owner/Member/Collaborator). Bot thả 👀 khi nhận lệnh. Hoặc Actions → *rv-review* → **Run workflow** → nhập số PR |
| **Tự động review mỗi lần push** | Gắn label **`rv-auto-review`** | Gắn label **`rv-auto-review`** (review ngay khi gắn) |
| **Review kiểu intern** (giải thích, chấm điểm) | Gắn thêm label **`rv-intern`** | Gắn thêm `rv-intern`, hoặc comment `/rv review intern` |
| **Tắt** | Gỡ label `rv-auto-review`; nút ▶ vẫn còn để chạy tay | Gỡ label |

Lưu ý:
- MR/PR **draft** không tự chạy; vẫn bấm chạy tay được.
- MR/PR **từ fork** không chạy, để không chạy code lạ khi đang có quyền ghi.

### 9.3. Kết quả trên MR/PR

- **Comment theo dòng:** mỗi phát hiện là một thread (GitLab) hoặc một comment trong review (GitHub). Khối gợi ý sửa bấm *Apply suggestion* được.
- **Comment tổng "Review tự động (rv)":** kết luận, việc phải làm, các phát hiện không gắn được vào dòng. Comment này được **cập nhật tại chỗ** mỗi lần chạy lại, kèm head sha, thời gian, số comment mới.
- **Không spam khi push lại:** phát hiện nào đã có comment (cùng file, cùng rule, cùng dòng code) thì không đăng lại. Chỉ đăng phát hiện mới, hoặc ở chỗ code đã thay đổi.
- Report đầy đủ được lưu thành **artifact** của job, tải về được 14 ngày.

**Chi phí:** mỗi lần job chạy là một lượt review (mục 4.3). Vì vậy label `rv-auto-review` nên dùng cho MR quan trọng; MR thường thì bấm chạy tay khi cần.

---

## 10. Xử lý sự cố

| Hiện tượng | Nguyên nhân | Cách xử lý |
|---|---|---|
| Gõ `/rv:` không thấy lệnh | Plugin chưa cài hoặc đang tắt | `claude plugin list`, rồi `claude plugin enable rv@pr-review-kit`. Mở phiên mới |
| "Chưa kết nối GitHub/GitLab" | Không tìm thấy đăng nhập nào cho host của remote (clone bằng SSH, chưa từng đăng nhập HTTPS) | `/rv:connect`, rồi chạy lệnh `login` nó đưa trong terminal (mục 2.2) |
| "API từ chối: … HTTP 401" | Đăng nhập git là mật khẩu (API không nhận) hoặc token đã hết hạn | Mục 2.2: tạo token mới bằng lệnh `login` |
| Đọc được nhưng "đăng comment ❌" | Token thiếu quyền ghi (GitLab cần scope `api`, GitHub cần `repo`) | Mục 2.2 |
| `HTTP 403`/`404` khi đọc project | Tài khoản đang kết nối không có quyền với repo | Kiểm `/rv:connect` đang dùng tài khoản nào (dòng "@…") |
| "Clone repo rồi chạy lại" | Link MR thuộc repo khác với repo đang mở | `git clone` repo đó, mở Claude Code trong thư mục clone |
| "Không biết nhánh base" | Chưa kết nối và profile chưa có `base_branch` | `/rv:connect`, hoặc khai `base_branch` |
| Report so sai base (diff gồm cả code cũ) | Chưa kết nối, `base_branch` khác nhánh đích thật của MR | `/rv:connect`, hoặc review bằng `base..head` tường minh |
| Báo context cũ và tự refresh mỗi lần | Nhánh base liên tục đổi tài liệu kiến trúc, hoặc đi trước quá 30 commit | Bình thường nếu base thay đổi nhiều. Commit `.review/` sau refresh |
| `checks.md` ghi "chưa chạy" | Nhánh PR không được checkout, PR từ fork, hoặc lệnh cần DB/Docker | Checkout nhánh PR rồi chạy lại, hoặc tự chạy lệnh được gợi ý |
| Validator `FAILED` sau 2 lần sửa | Output lệch định dạng | Xem lỗi trong câu trả lời; dữ liệu nằm ở `.review/pr/<branch>/.run/` |
| Muốn sửa code mà bị chặn "[rv] Đang review…" | Hook chặn ghi trong lượt có `/rv:*` | Gửi yêu cầu sửa ở tin nhắn riêng. Tắt tạm bằng `RV_HOOKS=warn` (không khuyến nghị) |
| Cảnh báo "sha lệch HEAD" khi đăng | MR có commit mới sau lần review | `/rv:recheck` trước rồi mới đăng |
| GitLab `discussionsFailed` khi đăng | GitLab không nhận vị trí dòng đó | Không mất: các comment đó đã được dồn vào note tổng |

---

## 11. Cập nhật và gỡ kit

```bash
# Cập nhật khi kit có bản mới (kit lấy từ git)
claude plugin marketplace update pr-review-kit
claude plugin update rv@pr-review-kit

# Tắt tạm / bật lại
claude plugin disable rv@pr-review-kit
claude plugin enable rv@pr-review-kit

# Gỡ hẳn
claude plugin uninstall rv@pr-review-kit
claude plugin marketplace remove pr-review-kit
```

Gỡ kit **không** xoá `.review/` trong repo dự án. Ref tạm `refs/rv/*` mà kit tạo xoá được bằng:

```bash
git for-each-ref --format="%(refname)" refs/rv/ | xargs -n1 git update-ref -d
```

Xem phiên bản đang dùng bằng `claude plugin list`. Thay đổi giữa các bản ghi ở [CHANGELOG.md](../CHANGELOG.md).
