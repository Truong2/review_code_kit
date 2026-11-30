---
description: Đọc hiểu kiến trúc base + tài liệu mô tả của repo (trên nhánh base), sinh .review/profile.md và .review/project-context.md; kiểm kết nối GitHub/GitLab; --ci cài pipeline review tự động (GitHub Actions hoặc GitLab CI).
argument-hint: "[--refresh] [--base <nhánh>] [--ci] [đường dẫn tài liệu bổ sung, ví dụ baseline review ngoài repo]"
---

Khởi tạo context review cho repo: $ARGUMENTS

Biến dùng trong brief:
- `RV_SKILL_DIR` = `${CLAUDE_PLUGIN_ROOT}/skills/senior-review-standard`
- `REPO_ROOT` = kết quả `git rev-parse --show-toplevel`
- `BASE_REF` lấy theo thứ tự:
  1. `--base`;
  2. `base_branch` trong `.review/profile.md`;
  3. nhánh mặc định của remote (`git symbolic-ref refs/remotes/origin/HEAD`);
  4. `main`.

  Nếu `BASE_REF` chính là nhánh đang checkout mà nhánh đó chưa merge vào nhánh nào khác, hỏi người dùng nhánh nào mới là chuẩn của dự án. Context phải phản ánh code **đã được duyệt**.

1. Chạy:

```bash
node "${CLAUDE_PLUGIN_ROOT}/skills/senior-review-standard/scripts/context-fingerprint.mjs" check "<REPO_ROOT>" --base <BASE_REF>
```

   - `fresh` và không có `--refresh`: báo context còn mới (ngày sinh, base sha), hỏi có muốn sinh lại không rồi dừng.
   - `missing`: `MODE=init`.
   - `stale` hoặc có `--refresh`: `MODE=refresh`, kèm lý do.
2. Delegate `rv-architect` (foreground) với `REPO_ROOT`, `RV_SKILL_DIR`, `BASE_REF`, `MODE`, lý do stale và các đường dẫn tài liệu bổ sung (nguyên văn).
3. Kiểm nhanh `.review/project-context.md`:
   - đủ các mục của template;
   - dòng đầu có `BASE_REF@sha`;
   - mỗi `PRJ-x` có bằng chứng `file:dòng`;
   - ≤ 300 dòng.

   Thiếu thì gửi lại `rv-architect` để sửa (tối đa 2 lần).
4. **Kết nối GitHub/GitLab**: làm đúng bước 1–2 của `/rv:connect` (`connect.mjs status`).
   - Chưa kết nối được thì đưa cách kết nối, nhưng **không** dừng init: context vẫn sinh được, chỉ chưa đọc được metadata PR/MR và chưa đăng được.
   - Provider nhận sai thì ghi `provider` vào profile, kèm `api_url` nếu API ở địa chỉ khác.
5. `--ci`: cài "công tắc" review trên từng PR/MR, chọn theo provider.
   - GitHub: copy `${CLAUDE_PLUGIN_ROOT}/skills/senior-review-standard/templates/github-action/rv-review.yml` vào `REPO_ROOT/.github/workflows/rv-review.yml`.
   - GitLab: copy `${CLAUDE_PLUGIN_ROOT}/skills/senior-review-standard/templates/gitlab-ci/rv-review.gitlab-ci.yml` vào `REPO_ROOT/.gitlab/rv-review.gitlab-ci.yml`. **Không** sửa `.gitlab-ci.yml` của dự án: nhắc người dùng tự thêm `include: { local: '.gitlab/rv-review.gitlab-ci.yml' }`. Nếu `.gitlab-ci.yml` có `workflow: rules`, kiểm xem đã cho phép `merge_request_event` chưa và nhắc nếu chưa.
   - File đã có thì hỏi trước khi ghi đè.
   - **Label công tắc:** hỏi bằng AskUserQuestion *"Tạo label rv-auto-review và rv-intern trên <project>?"*. Đồng ý thì chạy lệnh dưới (cần token có quyền ghi). Không có token hoặc lỗi 403: hướng dẫn tạo tay trong Settings → Labels.

```bash
node "${CLAUDE_PLUGIN_ROOT}/skills/senior-review-standard/scripts/ci-setup.mjs" labels --repo "<REPO_ROOT>"
```

   - Nhắc biến/secret cần khai (ghi ở đầu file template) và cách bật trên từng PR/MR:
     - GitLab: nút ▶ `rv-review` trong pipeline của MR, hoặc label `rv-auto-review`;
     - GitHub: comment `/rv review`, hoặc label `rv-auto-review`.
   - Rồi commit.
6. Trả lời người dùng ngắn gọn:
   - file đã tạo;
   - base dùng làm chuẩn;
   - provider/host và tình trạng kết nối (tài khoản, đọc/đăng được không);
   - tóm tắt 3–5 dòng về kiến trúc agent đã hiểu;
   - số `PRJ-x`, số tài liệu trong Spec index;
   - tài liệu lệch code;
   - nhắc **đọc và sửa** `.review/project-context.md` + `.review/profile.md` (lệnh kiểm tra, `trusted_authors`), rồi commit để team dùng chung.
