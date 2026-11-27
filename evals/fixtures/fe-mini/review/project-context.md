# Project context: admin-web

> Sinh cho eval từ `main` (fixture). Mọi reviewer của plugin `rv` nạp file này.

## 1. Tóm tắt kiến trúc

- **Stack:** React 19 + Vite + TypeScript, TanStack Query v5, zustand 5, react-hook-form 7 + zod.
- **Mô hình:** feature module `src/modules/<Feature>/` (hooks, components); API qua `src/services/api.ts`.

```text
Component → hook react-query (modules/<Feature>/hooks) → api.get/post (services/api.ts) → /api
```

## 2. Bản đồ thư mục

| Đường dẫn | Trách nhiệm | Được phép phụ thuộc vào |
|---|---|---|
| `src/modules/<Feature>/` | hooks, components, schema của feature | `src/services`, `src/components`, `src/store` |
| `src/services/api.ts` | gọi API, ném `ApiError` | — |
| `src/components/` | `Spinner`, `ErrorState`, `EmptyState` | — |
| `src/store/` | UI state (zustand) | — |

**Khuôn mẫu chuẩn để so sánh:** `src/modules/Orders/` (`orderKeys` factory, đủ 3 trạng thái).

## 3. Quy ước bắt buộc (PRJ-x)

| ID | Quy ước (kiểm được trên diff) | Bằng chứng (code / tài liệu) | Mức khi vi phạm |
|---|---|---|---|
| PRJ-1 | Gọi API chỉ qua `api` của `src/services/api.ts` | `src/services/api.ts:18-22`; `docs/architecture.md` quy ước 1 | 🟠 |
| PRJ-2 | Query key từ factory, chứa mọi tham số của `queryFn` | `src/modules/Orders/hooks/useOrders.ts:10-13` | 🟠 |
| PRJ-3 | Không copy server state vào zustand | `docs/architecture.md` quy ước 3; `src/store/uiStore.ts` (chỉ UI state) | 🟠 |
| PRJ-4 | Danh sách đủ loading/lỗi/rỗng bằng `Spinner`/`ErrorState`/`EmptyState` | `src/modules/Orders/components/OrderList.tsx:9-11` | 🟠 |
| PRJ-5 | Form: zod + disable submit khi đang gửi | `docs/architecture.md` quy ước 5 | 🟠 |
| PRJ-6 | Không `dangerouslySetInnerHTML` với dữ liệu người dùng | `docs/architecture.md` quy ước 6 | 🔴 |
| PRJ-7 | Effect có listener/timer phải cleanup | `docs/architecture.md` quy ước 7 | 🟠 |

## 4. Thứ đã có sẵn, phải tái dùng

| Tên | Đường dẫn | Dùng khi |
|---|---|---|
| `api` | `src/services/api.ts` | mọi request |
| `Spinner`, `ErrorState`, `EmptyState` | `src/components/` | trạng thái danh sách |
| `orderKeys` (mẫu factory) | `src/modules/Orders/hooks/useOrders.ts` | tạo query key |

## 5. Contract nền

- `api` ném `ApiError { errorCode, extraInfo.field }` khi lỗi; form map `extraInfo.field` thành lỗi field.

## 6. Spec index (tài liệu mô tả)

| Tài liệu | Phạm vi |
|---|---|
| `docs/srs/users.md` UC-U1 | danh sách người dùng |
| `docs/srs/users.md` UC-U2 | form tạo người dùng |

## 7. Lệnh kiểm tra

| Mục | Lệnh | Ghi chú |
|---|---|---|
| Tất cả | — | Fixture eval không có dependency: không chạy lệnh |

## 8. Tài liệu lệch code (ghi nhận, không phạt PR)

| Tài liệu nói | Code đang làm | Bằng chứng |
|---|---|---|

## 9. Baseline review riêng của dự án

Không có.

<!-- manual -->
## 10. Ghi chú tay của team

<!-- /manual -->
