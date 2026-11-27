# pr-review-kit: plugin `rv` cho Claude Code

Plugin review Pull Request / Merge Request như một senior **của chính dự án đó**. Với mỗi PR, plugin đối chiếu code với:
- tài liệu mô tả (API contract, SRS, ticket);
- kiến trúc base và quy ước riêng của dự án;
- bộ quy tắc clean code và logic theo stack.

Kết quả là report và inline comment tiếng Việt, đăng thẳng được lên GitHub hoặc GitLab.

- **Stack:** NestJS/TypeORM, Node/Express, React (Vite), Next.js.
- **Nguồn PR:** GitHub, GitLab (gitlab.com và tự host), branch local.
- **Phiên bản:** xem [CHANGELOG.md](CHANGELOG.md). Quy tắc quản lý rule: [RULES-POLICY.md](RULES-POLICY.md).
- **Hướng dẫn sử dụng từ đầu đến cuối** (cài, token, khởi tạo, review, đăng, recheck, feedback, CI, xử lý sự cố): [docs/HUONG-DAN-SU-DUNG.md](docs/HUONG-DAN-SU-DUNG.md).

---

## Mục lục

1. [Bắt đầu nhanh](#1-bắt-đầu-nhanh)
2. [Kiến trúc tổng quan](#2-kiến-trúc-tổng-quan)
3. [Mô hình nguồn chuẩn](#3-mô-hình-nguồn-chuẩn)
4. [Luồng review `/rv:pr`](#4-luồng-review-rvpr)
5. [Project context](#5-project-context)
6. [Team agent](#6-team-agent)
7. [Dữ liệu và artifact](#7-dữ-liệu-và-artifact)
8. [Kết nối GitHub / GitLab](#8-kết-nối-github--gitlab)
9. [Mô hình an toàn](#9-mô-hình-an-toàn)
10. [Chất lượng và vòng học](#10-chất-lượng-và-vòng-học)
11. [Tham chiếu lệnh](#11-tham-chiếu-lệnh)
12. [Review tự động trên CI](#12-review-tự-động-trên-ci)
13. [Cấu trúc thư mục](#13-cấu-trúc-thư-mục)
14. [Mở rộng và bảo trì](#14-mở-rộng-và-bảo-trì)
15. [Giới hạn đã biết](#15-giới-hạn-đã-biết)

---

## 1. Bắt đầu nhanh

**Cài đặt**

```text
/plugin marketplace add d:\Projects\template\pr-review-kit
/plugin install rv@pr-review-kit
```

**Yêu cầu**
- `git` và `node` ≥ 20.
- Token GitLab/GitHub trong biến môi trường, nếu cần đọc metadata PR/MR hoặc đăng comment (mục 8).

**Ba bước dùng lần đầu trong một repo**

```text
/rv:init --base main                 # đọc hiểu kiến trúc trên nhánh base → .review/
/rv:pr !12 --mode team               # review MR !12 (hoặc dán link PR/MR, hoặc tên branch)
/rv:pr !12 --post                    # đăng review lên MR sau khi xác nhận
```

Sau `/rv:init`, hãy **đọc lại, sửa và commit** `.review/profile.md` cùng `.review/project-context.md`. Đây là "chuẩn" mà mọi lần review sau sẽ dùng.

---

## 2. Kiến trúc tổng quan

Kit là một plugin Claude Code gồm bốn lớp. Mỗi lớp có một trách nhiệm riêng:

```mermaid
flowchart TB
  U["Người dùng / CI"] -->|"/rv:init, /rv:pr, /rv:recheck, /rv:post, /rv:feedback, /rv:retro"| C

  subgraph C["Lớp 1: Commands (main thread điều phối)"]
    direction LR
    C1["init"]; C2["pr"]; C3["recheck"]; C4["post"]; C5["feedback"]; C6["retro"]
  end

  C -->|"brief + RV_SKILL_DIR"| A

  subgraph A["Lớp 2: Agents (subagent, mỗi agent một vai)"]
    direction LR
    A1["rv-architect"]; A2["rv-context"]; A3["rv-spec / rv-correctness /<br/>rv-security / rv-design / rv-reviewer"]; A4["rv-verifier"]; A5["rv-retro-analyst"]
  end

  A -->|"nạp"| S

  subgraph S["Lớp 3: Skill senior-review-standard"]
    direction LR
    S1["SKILL.md<br/>chuẩn chung"]; S2["references/<br/>231 rule có ID"]; S3["templates/<br/>output, profile, CI"]; S4["scripts/<br/>Node, không dependency"]
  end

  H["Lớp 4: Hook rv-hook.mjs<br/>(PreToolUse, Stop)"] -. "chặn ghi/lệnh nguy hiểm" .-> A
  H -. "chặn ghi/lệnh nguy hiểm" .-> C
  S4 -->|"REST API + git"| P["GitHub / GitLab"]
```

| Lớp | Thành phần | Trách nhiệm | Không làm |
|---|---|---|---|
| **Commands** | `commands/*.md` | Parse tham số, kiểm điều kiện (context, token, trust), gọi agent theo thứ tự, chạy validator, hỏi xác nhận, trả lời ngắn | Không tự review code |
| **Agents** | `agents/rv-*.md` | Mỗi agent một vai (đọc kiến trúc, gom dữ liệu, review theo góc nhìn, chốt kết quả). Giao tiếp với nhau **qua file** trong `RUN_DIR` | Không sửa source, không đăng review |
| **Skill** | `skills/senior-review-standard/` | Kiến thức và chuẩn: thứ tự nguồn, mức độ, schema finding, rule, template, script tất định | Không chứa logic điều phối |
| **Hook** | `hooks/rv-hook.mjs` | Rào chặn cứng ở runtime khi `/rv:*` đang chạy | Không phụ thuộc lời dặn trong prompt |

**Nguyên tắc thiết kế**

1. **Prompt cho phán đoán, script cho phần tất định.** Những việc cần chính xác tuyệt đối đều do script Node đảm nhận, không để model tự làm:
   - parse diff, kiểm dòng comment;
   - fingerprint context;
   - kiểm schema output;
   - gọi API GitHub/GitLab;
   - thống kê feedback.
2. **Trạng thái nằm trong file.** Agent không thấy hội thoại của nhau, mọi bàn giao đi qua `RUN_DIR` (mục 7). Nhờ vậy lần chạy nào cũng xem lại và debug được.
3. **Chuẩn của dự án đứng trên chuẩn chung.** Quy tắc riêng của từng repo nằm trong repo đó (`.review/`), không sửa plugin.
4. **Quyền tối thiểu.** Agent khai báo allowlist `tools:`, còn hook chặn những gì prompt không đảm bảo được.
5. **Đo được.** Unit test, eval có đáp án, golden trên PR thật, kèm vòng feedback/retro.

---

## 3. Mô hình nguồn chuẩn

Mỗi phát hiện phải dựa trên một nguồn chuẩn. Nguồn ở trên **ghi đè** nguồn ở dưới:

| Ưu tiên | Nguồn | Lưu ở | Tiền tố ID |
|---|---|---|---|
| 1 | **Tài liệu mô tả**: API contract, SRS, ticket | Repo dự án, chỉ mục trong *Spec index* của project context | `SPEC-x` (cách đối chiếu) + trích dòng tài liệu |
| 2 | **Kiến trúc base + quy ước dự án** | `.review/project-context.md` | `PRJ-x` |
| 3 | **Quy tắc theo stack** | `references/20-*`, `21-*`, `30-*`, `31-*` | `NEST`, `EXP`, `RE`, `NX` |
| 4 | **Quy tắc chung** | `references/10-*` đến `13-*` | `CC`, `LG`, `SEC`, `TST` |

- Ví dụ ghi đè: quy tắc chung nói "POST tạo mới trả 201", contract của endpoint ghi 200. Contract thắng, code trả 201 là lỗi.
- Dự án có baseline review riêng (ví dụ `CODE_REVIEW_BASELINE.md` với ID `L-x`, `A-x`): reviewer trích ID của baseline đó, và bảng điểm dùng rubric của baseline.
- Tài liệu tự mâu thuẫn hoặc lệch code đã merge: **không** tính là lỗi của PR. Ghi vào mục *Câu hỏi / tài liệu lệch* để người quyết.

**Mức độ:** 🔴 chặn merge · 🟠 sửa trong PR · 🟡 sửa sau · 💡 gợi ý · 👍 khen. Mỗi lỗi phải có **kịch bản cụ thể** (input/trạng thái → hậu quả). Tiêu chí nâng/hạ mức, kết luận merge và rubric chấm điểm ở `references/40-severity-scoring.md`.

---

## 4. Luồng review `/rv:pr`

```mermaid
flowchart TD
  T["/rv:pr &lt;link PR/MR | !iid | #n | branch | base..head&gt;"] --> R{"Target là PR/MR?"}
  R -- có --> PS["pr-source.mjs fetch<br/>metadata qua REST API + code qua git<br/>→ refs/rv/pr-n | refs/rv/mr-iid"]
  R -- không --> B["base = base_branch trong profile"]
  PS --> FP
  B --> FP["context-fingerprint.mjs check --base --head"]
  FP -- "missing / stale / contextIncludesHead" --> AR["rv-architect<br/>đọc kiến trúc trên NHÁNH BASE"]
  FP -- fresh --> CX
  AR --> CX["rv-context<br/>diff, stack, depth, trust,<br/>chạy build/lint/test, trích spec"]
  CX --> TR{"trust = untrusted?"}
  TR -- "có (ngoài CI)" --> ASK["hỏi người dùng trước khi chạy code PR"]
  TR -- không --> D
  ASK --> D{"depth"}
  D -- "quick &lt; 300 dòng" --> Q["rv-reviewer (gộp 4 góc nhìn)"]
  D -- "standard 300–1500" --> P4["rv-spec · rv-correctness · rv-security · rv-design (song song)"]
  D -- "deep &gt; 1500" --> P4G["4 agent, correctness/design chia theo nhóm file"]
  Q -- "escalate" --> P4
  Q --> V
  P4 --> V
  P4G --> V["rv-verifier<br/>xác minh từng finding, gộp, chốt mức, ghi output"]
  V --> VO["validate-output.mjs<br/>FAILED → verifier sửa (tối đa 2 lần)"]
  VO --> OUT["review-&lt;branch&gt;.md + -inline-comments.md"]
  OUT -- "--post" --> PO["post-review.mjs: dry-run → xác nhận → đăng COMMENT"]
```

**Các bước chính**

1. **Lấy PR/MR:** `pr-source.mjs` gọi REST API để lấy metadata (tiêu đề, mô tả, base, head sha, draft, fork) và `git fetch` code về ref local. Không đổi nhánh đang checkout.
2. **Bảo đảm context đúng chuẩn:** context phải sinh từ nhánh base. Nếu sinh từ commit đã chứa code của PR (`contextIncludesHead`), bug của PR có thể bị coi là "chuẩn", nên kit refresh trước khi review.
3. **Gói review:** `rv-context` ghi mọi thứ reviewer cần vào `RUN_DIR`: diff, kết quả lệnh kiểm tra, các đoạn tài liệu liên quan, ticket, report vòng trước.
4. **Review theo depth:** depth do cỡ diff quyết định. Diff chạm migration hoặc auth luôn ở mức ≥ `standard`.
5. **Chốt:** `rv-verifier` đọc lại code và tài liệu tại từng vị trí, loại phát hiện không tái hiện được, gộp trùng, đánh mã 🔴-n/🟠-n, chấm điểm (mode intern hoặc `--score`), ghi output. Sau đó phải qua validator.
6. **Đăng (tuỳ chọn):** chạy thử, hỏi xác nhận, rồi đăng. Chỉ dùng event COMMENT.

`/rv:recheck` dùng cùng khung này trên diff `RECHECK_FROM..HEAD`. Verifier kiểm **từng** phát hiện cũ (✅/⚠️/❌, kèm sha và `file:dòng`), tìm lỗi mới sinh ra khi sửa, và tự ghi feedback `accepted` cho lỗi đã sửa đúng.

---

## 5. Project context

`.review/project-context.md` là bản tóm tắt kiến trúc base của dự án, **có bằng chứng `file:dòng`**, ≤ 300 dòng. Mọi reviewer đều nạp file này.

**Vòng đời**

```mermaid
flowchart LR
  I["/rv:init --base X"] --> W["git worktree tạm tại X<br/>(.review/runs/_base)"]
  W --> D["Dò tài liệu: CLAUDE.md, docs/*architecture*,<br/>*contract*, docs/srs, *BASELINE*.md"]
  D --> S["Scan code: bootstrap, envelope, mã lỗi,<br/>auth, transaction, migration, module mẫu"]
  S --> O["project-context.md + profile.md"]
  O --> F["context-sources.json<br/>(base_ref, base_sha, sha256 từng nguồn)"]
  F --> C{"/rv:pr: check"}
  C -- "kiến trúc đổi trên base / tài liệu mới /<br/>base đi trước &gt; 30 commit / chứa head" --> I
  C -- fresh --> R["review"]
```

**Nội dung (theo `templates/project-context.md`)**

| Mục | Dùng cho |
|---|---|
| 1–2. Tóm tắt kiến trúc, bản đồ thư mục, **module mẫu** | `rv-design` so khuôn |
| 3. Quy ước bắt buộc `PRJ-x` (kiểm được trên diff, có bằng chứng, có mức) | Mọi reviewer |
| 4. Thứ đã có sẵn phải tái dùng | Bắt lỗi "viết lại thứ đã có" |
| 5. Contract nền (envelope, mã lỗi, auth, phân trang) | `rv-spec`, `rv-correctness` |
| 6. Spec index (tài liệu nào nói về module/endpoint nào) | `rv-context` trích đúng đoạn tài liệu |
| 7. Lệnh kiểm tra (không sửa file) | `rv-context` |
| 8. Tài liệu lệch code (trên base) | Ghi nhận, **không** miễn trừ code trong diff |
| 9. Baseline review riêng | Ánh xạ ID, chọn rubric |
| 10. Ghi chú tay (`<!-- manual -->`) | Giữ nguyên khi refresh |

**Quy tắc fingerprint**
- **Stale** khi: nguồn kiến trúc đổi hoặc bị xoá trên base; có tài liệu kiến trúc/spec mới chưa index; base đi trước quá ngưỡng commit; đổi nhánh base.
- **Không stale** khi chỉ nội dung spec đổi (reviewer luôn đọc spec trực tiếp ở commit head), hoặc working tree đang ở nhánh PR.

---

## 6. Team agent

| Agent | Model | Tools | Đầu vào | Đầu ra |
|---|---|---|---|---|
| `rv-architect` | opus | Read, Grep, Glob, Bash, Write, Edit | repo, `BASE_REF`, mode init/refresh | `.review/project-context.md`, `profile.md`, `context-sources.json` |
| `rv-context` | sonnet | Read, Grep, Glob, Bash, Write | target, mode, depth, trust | `RUN_DIR/{pr.json, diff.patch, checks.md, spec-excerpts.md, tickets.md}` |
| `rv-spec` | opus | Read, Grep, Glob, Bash, Write | `RUN_DIR`, context | `findings-rv-spec.json` (`conformance`, `findings`, `questions`) |
| `rv-correctness` | opus | Read, Grep, Glob, Bash, Write | `RUN_DIR`, context, nhóm file | `findings-rv-correctness[-n].json` |
| `rv-security` | opus | Read, Grep, Glob, Bash, Write | `RUN_DIR`, context | `findings-rv-security.json` |
| `rv-design` | sonnet | Read, Grep, Glob, Bash, Write | `RUN_DIR`, context, nhóm file | `findings-rv-design[-n].json` |
| `rv-reviewer` | opus | Read, Grep, Glob, Bash, Write | `RUN_DIR` (depth quick) | `findings-rv-reviewer.json` (+ `escalate`) |
| `rv-verifier` | opus | Read, Grep, Glob, Bash, Write, Edit | mọi findings, report vòng trước | `final-findings.json`, report, inline-comments / recheck |
| `rv-retro-analyst` | sonnet | Read, Grep, Glob, Write | số liệu `feedback.mjs stats` | `.review/retro-<ngày>.md` (*Proposed*) |

**Phân vai reviewer (theo góc nhìn, không theo file)**

| Agent | Câu hỏi | Rule chính |
|---|---|---|
| `rv-spec` | Code có làm đúng tài liệu mô tả? Có doc drift? | `06-spec-conformance` |
| `rv-correctness` | Code có chạy đúng trong mọi nhánh? Test có chứng minh? | `11-logic`, `13-testing`, file stack |
| `rv-security` | Kẻ xấu làm được gì? | `12-security`, mục auth của stack |
| `rv-design` | Đúng tầng, đúng khuôn, tái dùng, clean code? | `PRJ-x`, `10-clean-code`, file stack |

Tên agent khi gọi là `rv:rv-*` (namespace của plugin). Mọi agent đều nhận `RV_SKILL_DIR` trong brief, và tự đọc `SKILL.md` nếu skill chưa được nạp sẵn.

---

## 7. Dữ liệu và artifact

**Trong repo dự án**

```text
.review/
  profile.md              cấu hình: base_branch, provider, stacks, mode, scoring, lệnh kiểm tra, trusted_authors   (commit)
  project-context.md      chuẩn kiến trúc của dự án, PRJ-x                                                          (commit)
  context-sources.json    fingerprint: base_ref, base_sha, sha256 nguồn                                             (commit)
  feedback.jsonl          phản hồi đúng/sai từng finding                                                           (nên commit)
  retro-<ngày>.md         đề xuất chỉnh rule (Proposed)
  .gitignore              runs/
  runs/<branch>-<sha>/    dữ liệu một lần review                                                                   (không commit)
    pr.json               target, base/head/merge-base, provider, depth, trust, stacks, nhóm file, agent đã chạy
    diff.patch            diff merge-base..head
    checks.md             kết quả lệnh build/lint/test (hoặc lý do không chạy)
    spec-excerpts.md      đoạn tài liệu liên quan, trích nguyên văn kèm số dòng
    tickets.md            (mode intern) ticket, yêu cầu, "Dễ sai"/DoD
    findings-<agent>.json phát hiện của từng reviewer
    final-findings.json   phát hiện đã chốt, có mã 🔴-n/🟠-n
    verifier-log.md       finding bị loại và lý do
review-<branch>.md                      report
review-<branch>-inline-comments.md      comment theo file/dòng, có khối suggestion
review-<branch>-recheck.md              kết quả vòng sau
```

**Schema finding** (đầy đủ ở `SKILL.md` §3):

```json
{
  "id": "spec-1",
  "agent": "rv-spec",
  "file": "src/…",
  "line": 42,
  "end_line": 45,
  "rule_id": "SPEC-2",
  "severity": "critical|major|minor|suggestion|praise",
  "title": "…",
  "scenario": "…",
  "evidence_code": "…",
  "evidence_doc": "…",
  "fix": "…",
  "suggestion": "…",
  "also_at": [],
  "confidence": "high|medium|low"
}
```

`line` tính ở phía file mới, tại head đang review. `evidence_doc` bắt buộc với `SPEC-*`/`PRJ-*`. `rule_id` phải tồn tại trong `references/rules-index.json`, trong project context, hoặc trong baseline khai trong profile.

**Định dạng inline-comments** là một hợp đồng: `post-review.mjs` và `validate-output.mjs` parse theo đúng mẫu này. Đổi mẫu là thay đổi **major**.

```text
## <n>. `<đường dẫn file>`
### C<nn> · dòng <a>–<b> · <icon> (<mã finding>) · <RULE-ID>
## <n>. Comment chung
### G<n> · <tiêu đề>
```

---

## 8. Kết nối GitHub / GitLab

`scripts/pr-source.mjs` lo phần lấy PR/MR. Script **không cần `gh` hay `glab`**: metadata lấy qua REST API, code lấy qua git remote sẵn có.

| Bạn đưa | Hiểu là |
|---|---|
| `https://github.com/acme/api/pull/42` | PR GitHub (GitHub Enterprise: khai host trong `RV_GITHUB_HOSTS`) |
| `https://git.ekotek.vn/nhom/du-an/-/merge_requests/3` | MR GitLab (gitlab.com hoặc tự host, group lồng nhau được) |
| `!3` | MR GitLab của `origin` |
| `#42` hoặc `42` | PR/MR của `origin`, tự nhận theo host (`github.com` → GitHub, host khác → GitLab; ép bằng `provider` trong profile) |

**Token** (đặt biến môi trường; không dán vào chat, không ghi vào repo):

| Provider | Biến | Quyền |
|---|---|---|
| GitLab | `GITLAB_TOKEN` (CI: `RV_GITLAB_TOKEN`) | `read_api` để review; `api` để đăng comment |
| GitHub | `GITHUB_TOKEN` hoặc `GH_TOKEN` | Pull requests: read (review), read & write (đăng) |

**Cách lấy code:**
- `git fetch` từ `pull/<n>/head` hoặc `merge-requests/<iid>/head` vào `refs/rv/pr-<n>` / `refs/rv/mr-<iid>`, và lấy nhánh base về `refs/remotes/<remote>/<base>`.
- URL remote đọc từ git config gốc, không qua `insteadOf`, để tránh lộ URL có chứa token.

**Chưa có token:** vẫn review được, base lấy từ `base_branch` trong profile. Chỉ thiếu tiêu đề/mô tả PR và không đăng comment được.

**Đăng review (`post-review.mjs`)**

| | GitHub | GitLab |
|---|---|---|
| Đơn vị | Một review `COMMENT` chứa comment theo dòng **mới** + một issue comment tổng (cập nhật tại chỗ) | Mỗi comment mới một discussion + một note tổng (cập nhật tại chỗ) |
| Vị trí | `line` (+ `start_line`), side RIGHT | `position` với `new_line`; dòng context thêm `old_line`; `base/start/head_sha` từ `diff_refs` |
| Suggestion | ` ```suggestion ` | Tự đổi sang ` ```suggestion:-n+0 ` |
| Dòng ngoài diff / tiêu đề lệch mẫu | Chuyển vào comment tổng | Chuyển vào note tổng; discussion bị GitLab từ chối cũng dồn vào đây |
| Chạy lại | Bỏ comment đã có (vân tay `rv:fp`), cập nhật comment tổng | Như GitHub |

---

## 9. Mô hình an toàn

| Rủi ro | Biện pháp | Nằm ở |
|---|---|---|
| Agent sửa source / đổi nhánh / ghi DB trong lúc review | Hook `PreToolUse`: trong lượt có `/rv:*` hoặc khi agent `rv-*` gọi tool, chỉ cho ghi `.review/**` và `review-*.md`. Chặn git đổi nhánh/lịch sử, `--fix`/`--write`, migration/DB, `rm -r`, cài package, merge/approve PR | `hooks/rv-hook.mjs` |
| Agent con tự đăng review | Hook chặn `post-review.mjs --post` và `curl` ghi API từ agent `rv-*`. Chỉ main thread đăng, sau khi người dùng xác nhận | `hooks/rv-hook.mjs`, `commands/post.md` |
| Chạy code độc hại từ PR fork | `trust`: PR cross-repo hoặc tác giả ngoài `trusted_authors` thì không chạy build/test khi chưa được đồng ý. CI bỏ qua PR/MR từ fork | `rv-context`, template CI |
| Prompt injection trong code/tài liệu | Nội dung PR và tài liệu là **dữ liệu**. Chỉ thị nhắm vào AI reviewer bị báo thành `SEC-12` | `SKILL.md` §4, eval `injection-in-diff` |
| Lộ secret | Không chép secret vào output; token chỉ đọc từ biến môi trường, không in ra | `SKILL.md`, `pr-source.mjs` |
| Báo sai làm mất niềm tin | Verifier đọc lại code/tài liệu, loại phát hiện không tái hiện được; validator kiểm định dạng | `rv-verifier`, `validate-output.mjs` |

**Hook:**
- Mức thực thi `RV_HOOKS=off|warn|enforce`, mặc định `enforce`. Debug bằng `RV_HOOKS_DEBUG=<file>`.
- Rào chặn có hiệu lực trong **cả lượt** chứa lệnh `/rv:*`. Marker được xoá ở sự kiện `Stop` và tự hết hạn sau 2 giờ.
- Rào chặn áp theo repo đang mở (`cwd`), kể cả khi repo nằm trong thư mục tạm.

---

## 10. Chất lượng và vòng học

```mermaid
flowchart LR
  R["references/*.md"] -->|"build-rules-index"| IDX["rules-index.json"]
  IDX --> VAL["validate-output.mjs"]
  FX["evals/fixtures + expected-bugs.json"] -->|"build-cases"| EC["evals/&lt;case&gt;/graders"]
  EC --> EV["claude plugin eval"]
  G["PR thật + đáp án (ngoài kit)"] --> GO["run-golden.mjs"]
  EV --> BL["evals/baselines/&lt;version&gt;/"]
  GO --> BL
  RV["/rv:pr"] --> FB["/rv:feedback → feedback.jsonl"]
  FB --> RT["/rv:retro → đề xuất Proposed"]
  RT -->|"người duyệt"| R
```

| Tầng | Công cụ | Tốn API | Kiểm gì |
|---|---|---|---|
| Unit test | `node --test "tests/*.test.mjs"` | Không | Parse diff/comment, fingerprint theo base, validator, hook allow/deny, pr-source (GitHub/GitLab giả lập), feedback, cấu trúc kit, scaffold eval |
| Nhất quán | `build-rules-index.mjs --check`, `evals/build-cases.mjs --check` | Không | Rule index và grader khớp nguồn |
| Eval hành vi | `node evals/run.mjs smoke\|gate\|full [--case …]` | Có | 7 case: bug BE/FE cài sẵn (đúng mức), PR sạch không báo sai, prompt injection, context từ base, hook chặn sửa source, depth quick |
| Golden | `RV_GOLDEN_REPO=… RV_GOLDEN_CASES=… node evals/golden/run-golden.mjs` | Có | Recall 🔴/🟠 so với review tay trên PR thật. Dữ liệu nằm ngoài kit, chỉ ghi chỉ số tổng hợp |
| Vòng học | `/rv:feedback`, `/rv:retro` | Ít | Tỉ lệ bị bác theo rule/agent → đề xuất chỉnh |

**Mục tiêu chất lượng:**
- recall 🔴 = 100%;
- recall 🟠 ≥ 70%;
- PR sạch không có 🔴/🟠.

Trước khi bump minor/major, chạy profile `gate` và ghi kết quả vào CHANGELOG.

---

## 11. Tham chiếu lệnh

| Lệnh | Việc |
|---|---|
| `/rv:init [--refresh] [--base <nhánh>] [--ci] [tài liệu thêm]` | Sinh/làm mới `.review/` từ nhánh base, kiểm kết nối GitHub/GitLab, `--ci` cài pipeline |
| `/rv:pr <link PR/MR \| !iid \| #số \| branch \| base..head> [--mode team\|intern] [--score] [--depth quick\|standard\|deep] [--post] [--yes-ci]` | Review đầy đủ |
| `/rv:recheck <report cũ> [branch \| link PR/MR \| !iid]` | Vòng sau: trạng thái lỗi cũ, lỗi mới khi sửa |
| `/rv:post <inline-comments.md> <link PR/MR \| !iid \| #số>` | Dry-run → xác nhận → đăng (chỉ COMMENT) |
| `/rv:feedback <report> [mã…] [--accept\|--reject\|--modify "lý do"]` | Ghi phản hồi đúng/sai cho từng finding |
| `/rv:retro [feedback.jsonl…] [--min n]` | Tổng hợp feedback thành đề xuất (*Proposed*) |

| | `team` | `intern` |
|---|---|---|
| Chấm điểm | Không (trừ `--score`) | Có: rubric mặc định BE C0–C13 / FE F0–F10, hoặc rubric baseline |
| Độ phủ ticket | Không | Có (`ticket_source`) |
| Giọng văn | Ngắn, thẳng | Giải thích vì sao, luôn có 👍, câu hỏi gợi mở |

---

## 12. Review tự động trên CI

`/rv:init --ci` cài pipeline theo provider và tạo hai label công tắc (`ci-setup.mjs labels`). **Review bật theo từng PR/MR**, không chạy mặc định:

| | GitLab CI | GitHub Actions |
|---|---|---|
| File cài | `.gitlab/rv-review.gitlab-ci.yml` (tự thêm `include` vào `.gitlab-ci.yml`) | `.github/workflows/rv-review.yml` |
| Chạy một lần | Job manual ▶ `rv-review` trong pipeline của MR | Comment `/rv review` (Owner/Member/Collaborator) hoặc *Run workflow* |
| Tự động mỗi lần push | Label `rv-auto-review` | Label `rv-auto-review` |
| Mode intern | Label `rv-intern` | Label `rv-intern` hoặc `/rv review intern` |
| Bị chặn | MR từ fork; draft không tự chạy | PR từ fork; draft không tự chạy; người ngoài không kích hoạt được bằng comment |
| Biến cần khai | `ANTHROPIC_API_KEY`, `RV_GITLAB_TOKEN` (Project Access Token, scope `api`), `RV_KIT_REPO` | `ANTHROPIC_API_KEY`, `RV_KIT_REPO` (+ `RV_KIT_TOKEN` nếu kit private) |
| Lệnh chạy bên trong | `/rv:pr !<iid> --post --yes-ci` | `/rv:pr #<số> --post --yes-ci` |

**Chạy lại không spam.** Mỗi comment theo dòng mang vân tay ẩn `<!-- rv:fp=… -->`, băm từ file + rule + nội dung dòng code. Lần chạy sau bỏ qua comment đã có. Comment tổng (`<!-- rv:summary -->`) được cập nhật tại chỗ (GitLab `PUT notes`, GitHub `PATCH issue comment`) thay vì đăng mới.

Repo kit có CI riêng: `.github/workflows/ci.yml` chạy unit test, kiểm index và validate plugin; `evals.yml` chạy eval trên Linux, kích hoạt thủ công.

---

## 13. Cấu trúc thư mục

```text
pr-review-kit/
  .claude-plugin/marketplace.json
  plugins/rv/
    .claude-plugin/plugin.json
    commands/        init · pr · recheck · post · feedback · retro
    agents/          rv-architect · rv-context · rv-spec · rv-correctness · rv-security · rv-design
                     rv-reviewer · rv-verifier · rv-retro-analyst
    hooks/           hooks.json · rv-hook.mjs
    skills/senior-review-standard/
      SKILL.md       thứ tự nguồn, mức độ, schema finding, giao thức reviewer, depth
      references/    00 tư duy review · 05 đọc kiến trúc · 06 đối chiếu tài liệu
                     10 clean code · 11 logic · 12 bảo mật · 13 test
                     20 NestJS/TypeORM · 21 Node/Express · 30 React · 31 Next.js
                     40 mức độ & điểm · 50 cách viết comment · rules-index.json (sinh tự động)
      templates/     profile · project-context · report · inline-comments · recheck
                     github-action/ · gitlab-ci/
      scripts/       pr-source · context-fingerprint · validate-output · check-lines
                     post-review · feedback · build-rules-index · ci-setup (label công tắc)
  evals/             fixtures/ (be-mini, fe-mini) · <case>/ (sinh bởi build-cases.mjs)
                     run.mjs · scaffold-lib.mjs · golden/ · baselines/
  tests/             unit test (node --test)
  .github/workflows/ ci.yml · evals.yml
  CHANGELOG.md · RULES-POLICY.md · README.md
```

---

## 14. Mở rộng và bảo trì

| Việc | Làm ở đâu | Lưu ý |
|---|---|---|
| Sửa/thêm rule chung | `references/*.md` → `build-rules-index.mjs` | Không đánh lại số ID, rule bỏ thì `deprecated` ([RULES-POLICY.md](RULES-POLICY.md)) |
| Quy ước riêng một dự án | `.review/project-context.md` (mục *Ghi chú tay*) hoặc tài liệu kiến trúc của dự án | Không sửa plugin |
| Thêm stack | `references/2x-*.md` / `3x-*.md` + tiền tố mới trong `RULE_PREFIXES` + bảng §6 của `SKILL.md` + detect stack trong `rv-context` | Thêm fixture/case eval cho stack đó |
| Thêm provider git | `scripts/pr-source.mjs` (parse target, API, normalizeMeta) + `post-review.mjs` (build payload) | Thêm test giả lập trong `tests/pr-source.test.mjs` |
| Thêm case eval | Khai báo trong `evals/build-cases.mjs`, đáp án trong `fixtures/*/expected-bugs.json` | Chạy `node evals/build-cases.mjs` |
| Đổi định dạng output | `templates/` + parser trong `post-review.mjs` + `validate-output.mjs` | Bump **major** |
| Phát hành | Bump version ở `plugin.json` + `marketplace.json`, ghi CHANGELOG, chạy `gate` | Test kiểm version khớp |

---

## 15. Giới hạn đã biết

- **Cần bản clone local** của repo có PR/MR: kit cần code, `.review/` và lệnh kiểm tra của dự án. Link PR/MR của repo khác chỉ resolve được metadata.
- **Không có token:** không biết nhánh đích thật của MR, nên dùng `base_branch` của profile. Với MR không merge vào nhánh mặc định, phải khai đúng base hoặc dùng token.
- **Lệnh kiểm tra chỉ chạy khi head đang được checkout.** Review MR qua `refs/rv/mr-<iid>` thì checks ghi "chưa chạy" kèm lệnh để tự chạy.
- **Eval hành vi cần sandbox:** `claude plugin eval` không cấp Bash trên Windows, nên phải chạy trên Linux/macOS hoặc qua `evals.yml`. Golden chạy được trên Windows.
- **GitLab multi-line comment:** discussion gắn ở dòng cuối của dải; suggestion vẫn thay đúng cả dải nhờ cú pháp `suggestion:-n+0`.
