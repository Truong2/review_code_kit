# Project context: <tên dự án>

> Sinh bởi `/rv:init` lúc <ISO time> trên nhánh `<branch>` @ `<sha ngắn>`. Mọi reviewer của plugin `rv` nạp file này. Sửa tay được; chạy `/rv:init --refresh` để sinh lại (phần trong khối `<!-- manual -->` được giữ nguyên).

## 1. Tóm tắt kiến trúc

- **Loại dự án / stack:** <NestJS 11 + TypeORM + PostgreSQL + Redis> | <React 19 + Vite + react-query + antd>
- **Mô hình:** <feature module, service dùng Repository trực tiếp, không có tầng use-case>
- **Luồng request / luồng dữ liệu:**

```text
<Client → middleware → guard → pipe → controller → service → repository → DB>
```

## 2. Bản đồ thư mục

| Đường dẫn | Trách nhiệm | Được phép phụ thuộc vào |
|---|---|---|
| `src/modules/<feature>/` | | |

**Khuôn mẫu chuẩn để so sánh:** `<đường dẫn module/feature mẫu>`. Vì sao chọn: <đủ controller/service/dto/spec, sạch nhất>.

## 3. Quy ước bắt buộc (PRJ-x)

| ID | Quy ước (kiểm được trên diff) | Bằng chứng (code / tài liệu) | Mức khi vi phạm |
|---|---|---|---|
| PRJ-1 | | `src/...:12-30`; `docs/...:§3` | 🟠 |

## 4. Thứ đã có sẵn, phải tái dùng

| Tên | Đường dẫn | Dùng khi |
|---|---|---|
| | | |

## 5. Contract nền

- **Envelope thành công:** <trích 1 ví dụ + nơi tạo envelope>
- **Envelope lỗi + registry mã lỗi:** <file registry; exception class; cách gắn extraInfo/field>
- **HTTP status:** <quy ước>
- **Phân trang / sort:** <base DTO, giới hạn>
- **Auth:** <guard global/route, decorator, nơi lấy danh tính, thu hồi phiên>

## 6. Spec index (tài liệu mô tả)

| Tài liệu (đường dẫn + mục/dòng) | Phạm vi (module / endpoint / màn hình / ticket) |
|---|---|
| | |

## 7. Lệnh kiểm tra

| Mục | Lệnh (không sửa file) | Ghi chú |
|---|---|---|
| Build | | |
| Lint | | Không dùng `--fix` |
| Typecheck | | |
| Test | | |
| Khác | | ví dụ kiểm migration drift |

## 8. Tài liệu lệch code (ghi nhận, không phạt PR)

| Tài liệu nói | Code đang làm | Bằng chứng |
|---|---|---|

## 9. Baseline review riêng của dự án

<Không có> | <đường dẫn + cách ánh xạ ID (L-x, A-x, C1–C13)>

<!-- manual -->
## 10. Ghi chú tay của team

<!-- /manual -->
