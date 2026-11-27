# Chính sách quản lý rule và phiên bản

Report đã gửi cho người khác trích ID rule (`NEST-7`, `CC-13`, `PRJ-4`…), và `feedback.jsonl` thống kê theo ID. Đổi nghĩa một ID là làm sai cả lịch sử. Vì vậy:

## ID rule

1. **Không bao giờ đánh lại số hay tái dùng ID.** Rule mới lấy số tiếp theo của tiền tố đó, kể cả khi chèn vào giữa bảng.
2. **Bỏ rule:** giữ hàng, thêm `(deprecated: <lý do>, từ <version>)` vào ô quy tắc, xoá icon mức độ. Agent không được báo rule deprecated.
3. **Gộp hai rule:** giữ rule cũ hơn, rule kia deprecated và ghi "xem <ID>".
4. **Tiền tố cố định:** `SPEC`, `CC`, `LG`, `SEC`, `TST`, `NEST`, `EXP`, `RE`, `NX`. Stack mới thì thêm tiền tố mới vào `RULE_PREFIXES` trong `scripts/build-rules-index.mjs`.
5. `PRJ-x` là ID **của từng dự án** (trong `.review/project-context.md`), theo cùng luật: refresh context không đánh lại số.

Sau mỗi lần sửa `references/`: chạy `node plugins/rv/skills/senior-review-standard/scripts/build-rules-index.mjs` và commit `rules-index.json`. CI chạy `--check`.

## Phiên bản (semver, ở `plugin.json` và `marketplace.json`)

| Loại thay đổi | Bump |
|---|---|
| Đổi định dạng output (template report/inline, schema finding, tiêu đề mà `post-review.mjs` parse) | **major** |
| Thêm/bỏ rule, đổi mức mặc định hoặc ý nghĩa rule, đổi rubric/trọng số, đổi prompt agent ảnh hưởng kết quả | **minor** |
| Sửa câu chữ, sửa lỗi script không đổi hành vi, thêm nguồn tham khảo | **patch** |

Mỗi bump ghi vào `CHANGELOG.md`. Thay đổi minor/major phải chạy lại eval (`node evals/run.mjs smoke`, và golden nếu có) rồi ghi kết quả vào CHANGELOG.

## Đề xuất từ /rv:retro

Đề xuất ở trạng thái *Proposed*. Người duyệt quyết định sửa ở đâu:
- rule chung sai → sửa kit, theo các luật trên;
- chỉ đúng với một dự án → sửa `.review/project-context.md` của dự án đó (mục *Ghi chú tay*).
