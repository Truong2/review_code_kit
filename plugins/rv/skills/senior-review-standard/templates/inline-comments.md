# Comment inline cho PR `<head>` → `<base>`

Danh sách comment để dán trực tiếp lên PR (hoặc đăng bằng `/rv:post`), theo từng file và dòng.

- **Số dòng** tính tại commit `<sha>` (phía file mới, cột phải trong tab *Files changed*). Nếu PR có commit mới, số dòng có thể lệch: tìm theo đoạn code được trích.
- **Mức độ:** 🔴 bắt buộc sửa (chặn merge) · 🟠 nên sửa trong PR này · 🟡 nhỏ, có thể sửa sau · 💡 gợi ý · 👍 khen.
- **Mã trong ngoặc** (🔴-1, 🟠-3…) trỏ về mục tương ứng trong `<tên file report>`.
- Khối ` ```suggestion ` là *Suggested change* của GitHub: thay đúng dải dòng ghi ở tiêu đề.
- Mục cuối ("Comment chung") là góp ý ngoài diff hoặc cho cả PR, đăng trong ô comment tổng.

Tổng: <n> comment inline (<a> 🔴 · <b> 🟠 · <c> 🟡 · <d> 💡 · <e> 👍) và <m> comment chung.

<!-- ĐỊNH DẠNG BẮT BUỘC (post-review.mjs parse theo đúng mẫu này):
  ## <số>. `<đường dẫn file>`
  ### C<số 2 chữ số> · dòng <n> · <icon mức> (<mã finding>) · <rule id>
  ### C<số> · dòng <n>–<m> · <icon mức> (<mã finding>) · <rule id>
  ## <số>. Comment chung
  ### G<số> · <tiêu đề>
  Không chèn heading cấp 2/3 nào khác bên trong thân comment. -->

---

## 1. `<đường dẫn file>`

### C01 · dòng <n>–<m> · 🔴 (🔴-1) · <RULE-ID>

<Vấn đề. Kịch bản. Căn cứ. Cách sửa.>

```suggestion
<code thay thế>
```

### C02 · dòng <n> · 👍

<Điểm tốt, vì sao.>

---

## <N>. Comment chung

### G1 · Kết luận review

<Request changes / Approve có điều kiện. Danh sách việc phải làm, trỏ mã C/finding.>

### G2 · <tiêu đề>

<Góp ý cho dòng ngoài diff hoặc cho cả PR.>
