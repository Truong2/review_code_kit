# Review PR: `<head>` → `<base>`

| Hạng mục | Nội dung |
|---|---|
| Người viết PR | <tên nếu biết> |
| Nhánh / PR | `<head>` so với `<base>` <(#PR)> |
| Phạm vi | <n> commit `<sha đầu>` → `<sha cuối>`, <n> file, +<a> / −<d> |
| Lần review | <Lần 1 / Lần 2 (vòng trước dừng ở `<sha>`)> |
| Mode | <team / intern> |
| Cấu hình review | depth `<quick/standard/deep>` · <số agent> agent (<model>) · kit rv `<version>` |
| Run | `.review/runs/<branch-slug>-<sha ngắn>` (dữ liệu trung gian, dùng cho `/rv:feedback`) |
| Chuẩn đối chiếu | `.review/project-context.md` · <tài liệu mô tả đã dùng> · <baseline nếu có> |

**Kết quả lệnh trên `<sha>`:** `<build>` ✅/❌ · `<lint>` ✅/❌ · `<test>` ✅ x/y (<n> suite). <Lệnh chưa chạy được và lý do>.

**Kết luận: <✅ Đạt | 🟡 Đạt có điều kiện | ❌ Cần sửa trước khi merge>.**
- <2–4 gạch đầu dòng: điều quan trọng nhất người đọc phải biết>

<Mode intern / --score:> Điểm <n>/100 <(vòng trước: n)>. <Câu về luật trần nếu áp dụng>.

---

## 1. Khớp tài liệu mô tả

| Đơn vị (endpoint / màn hình / ticket) | Tài liệu | Kết quả | Ghi chú |
|---|---|---|---|
| `POST /...` | `docs/api-contract.md` §x | ✅ Đạt / ⚠️ Lệch / ➖ Không có tài liệu | <tham chiếu 🟠-n> |

<Mode intern: thêm bảng Độ phủ ticket | Ticket | Trạng thái | Ghi chú |>

## 2. Trạng thái các phát hiện vòng trước

<Chỉ có từ vòng 2. Bỏ mục nếu là lần đầu.>

| Phát hiện | Trạng thái |
|---|---|
| 🔴-1 <tên> | ✅ Đã sửa / ❌ Chưa sửa / ⚠️ Sửa một phần / 🔁 Lặp lại ở <file> |

## 3. Điểm làm tốt (giữ lại)

- **<Điều tốt>** (`file:dòng`): <vì sao tốt, rule liên quan>.

## 4. Phát hiện chi tiết

Mức độ: 🔴 Critical · 🟠 Major · 🟡 Minor · 💡 Gợi ý. Comment inline tương ứng ở `<tên file inline-comments>`.

### 🔴-1. <Tiêu đề> *(mới | vòng 1, chưa sửa | lặp lại)*

- **Vị trí:** `file:dòng` <+ các vị trí khác>
- **Căn cứ:** <trích tài liệu / PRJ-x / rule ID>
- **Kịch bản lỗi:** <input/trạng thái → hậu quả>
- **Sửa:** <hướng sửa cụ thể; code minh hoạ nếu cần>

### 🟠-1. …

### 🟡 Nhỏ

| # | Vị trí | Vấn đề | Đề xuất | Rule |
|---|---|---|---|---|

### 💡 Gợi ý

- …

## 5. Test

- **Tốt:** …
- **Thiếu test cho:** <danh sách nhánh/mã lỗi cụ thể>
- **Test có vấn đề:** <tautology, tên sai…>

## 6. Câu hỏi / tài liệu lệch

<Tài liệu mâu thuẫn, quyết định cần người chốt. Không tính là lỗi của PR.>

1. …

## 7. Bảng điểm

<Chỉ mode intern hoặc --score. Rubric: default BE/FE hoặc baseline của dự án.>

| Tiêu chí | Trọng số | <Vòng trước> | Điểm | Ghi chú / bằng chứng |
|---|---|---|---|---|
| **Tổng** | | | **≈ n** | |

## 8. Việc phải làm trước khi merge (theo thứ tự)

1. **<Nhóm việc>:** <các bước>, kèm test.

## 9. Câu hỏi cho buổi review

<Mode intern: 3–5 câu hỏi gợi mở bám đúng lỗi trong PR.>
