# Kiểm tra lại PR `<head>`

| Hạng mục | Nội dung |
|---|---|
| Report vòng trước | `<đường dẫn report>` (dừng ở `<sha cũ>`) |
| Phạm vi | <n> commit sửa `<sha cũ>` → `<sha mới>` |
| Ngày kiểm tra | <dd/mm/yyyy> |
| Số dòng | Tính tại commit `<sha mới>` |

**Kết quả lệnh:** `<build>` ✅/❌ · `<lint>` ✅/❌ · `<test>` ✅ x/y. <Lệnh khác>.

**Kết luận:** <các lỗi 🔴/🟠 vòng trước đã sửa đúng / còn n mục>. Còn **<n> mục bắt buộc sửa trước khi merge**, liệt kê bên dưới.

## Trạng thái phát hiện vòng trước

| Phát hiện | Trạng thái | Bằng chứng |
|---|---|---|
| 🔴-1 <tên> | ✅ Đã sửa đúng / ⚠️ Sửa chưa đủ / ❌ Chưa sửa | `<sha>` `file:dòng` |

---

## 1. `<file>`: dòng <n>–<m>

**Lỗi:** <một câu>. <(mới phát sinh khi sửa | còn lại từ 🟠-n)>

<Kịch bản lỗi cụ thể.>

**Cách sửa:** <hướng sửa + code minh hoạ>

---

## Ghi nhận tốt ở vòng sửa

- …
