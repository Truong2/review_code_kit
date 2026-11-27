---
description: Review vòng sau - kiểm trạng thái từng phát hiện của report cũ trên các commit sửa, tìm lỗi mới phát sinh khi sửa, và tự ghi feedback cho lỗi đã sửa đúng.
argument-hint: "[report vòng trước] [branch | link PR/MR | !iid]"
---

Kiểm tra lại: $ARGUMENTS

Bạn là main thread điều phối, không tự review. Hook của plugin chỉ cho ghi trong `.review/`.

Biến dùng trong brief:
- `RV_SKILL_DIR` = `${CLAUDE_PLUGIN_ROOT}/skills/senior-review-standard`
- `SCRIPTS` = `${CLAUDE_PLUGIN_ROOT}/skills/senior-review-standard/scripts`
- `REPO_ROOT` = `git rev-parse --show-toplevel`

1. Đọc report vòng trước. Không truyền thì dùng `.review/pr/<branch-slug>/review.md` của target (PR/MR: `head_branch` từ `pr-source.mjs resolve`; slug: `/` đổi thành `-`). Lấy `RECHECK_FROM` = sha mà report đã review, tìm theo thứ tự:
   - "Số dòng tính tại commit `<sha>`";
   - "dừng ở `<sha>`";
   - sha cuối trong dòng *Phạm vi*.

   Không tìm được thì hỏi người dùng. Target: branch, link PR/MR hoặc `!iid` theo argument (PR/MR thì lấy code mới nhất qua `pr-source.mjs fetch`); mặc định branch hiện tại.
2. Kiểm context như `/rv:pr` bước 1 (`context-fingerprint.mjs check --base <base> --head <branch>`). Cũ hoặc chứa head thì refresh trước.
3. Delegate `rv-context` với `TARGET=<branch>`, `RECHECK_FROM`, `DEPTH=auto`, `RUN_CHECKS=auto`. Mode lấy từ report cũ: có bảng điểm/độ phủ ticket thì là `intern`.
4. Song song trong một message:
   - `rv-correctness` và `rv-spec` trên diff sửa (`RECHECK_FROM..HEAD`), vì lỗi mới thường sinh ra khi sửa lỗi cũ;
   - `rv-security`, chỉ khi diff sửa đụng auth/guard/DTO/response/log.
5. Delegate `rv-verifier` với `KIND=recheck` và `PREVIOUS_REPORT=<đường dẫn>`.
   - Verifier phải kiểm **từng** phát hiện 🔴/🟠 của report cũ (🟡 kiểm theo bảng) trên code mới, ghi bằng chứng (sha + `file:dòng`) cho trạng thái.
   - Sau đó chạy `node "SCRIPTS/validate-output.mjs" "<RUN_DIR>" --kind recheck --report "<file recheck>"`. `FAILED` thì gửi lỗi lại cho verifier sửa (tối đa 2 lần).
6. Ghi feedback tự động: mỗi phát hiện cũ có trạng thái ✅ đã sửa đúng thì thêm một dòng vào `.review/feedback.jsonl` với `decision: "accepted"`, `source: "recheck"`, theo schema trong `/rv:feedback`.
7. Trả lời ngắn:
   - số lỗi cũ đã sửa / chưa sửa / sửa một phần;
   - lỗi mới;
   - kết luận;
   - đường dẫn file recheck (`pr.json.output.recheck`).
