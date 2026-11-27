# Project context: shop-api

> Sinh cho eval từ `main` (fixture). Mọi reviewer của plugin `rv` nạp file này.

## 1. Tóm tắt kiến trúc

- **Stack:** NestJS 11 + TypeORM 0.3 + PostgreSQL.
- **Mô hình:** feature module `src/<feature>/`, service dùng Repository trực tiếp.

```text
Client → AuthGuard('jwt') (theo controller) → ValidationPipe → Controller → Service → Repository → PostgreSQL
```

## 2. Bản đồ thư mục

| Đường dẫn | Trách nhiệm | Được phép phụ thuộc vào |
|---|---|---|
| `src/<feature>/` | controller, service, entity, dto của feature | `src/common`, `src/auth`, `src/mail` |
| `src/common/` | `BusinessException`, `ErrorCode` | — |
| `src/auth/` | `@CurrentUser()` | — |
| `src/database/migrations/` | migration sinh bằng `migration:generate` | — |

**Khuôn mẫu chuẩn để so sánh:** `src/orders/` (controller mỏng, `@CurrentUser()` + lọc `userId`, `BusinessException`).

## 3. Quy ước bắt buộc (PRJ-x)

| ID | Quy ước (kiểm được trên diff) | Bằng chứng (code / tài liệu) | Mức khi vi phạm |
|---|---|---|---|
| PRJ-1 | Controller không inject Repository, chỉ gọi service | `src/orders/orders.controller.ts:9`; `docs/architecture.md` quy ước 1 | 🟠 |
| PRJ-2 | Mọi `:id` qua `ParseUUIDPipe` | `docs/architecture.md` quy ước 2 | 🟠 |
| PRJ-3 | Lỗi nghiệp vụ ném `BusinessException(ErrorCode.X, status, extraInfo?)` | `src/common/business.exception.ts:4-8`; `src/orders/orders.service.ts:18` | 🟠 |
| PRJ-4 | Response user qua `toUserResponse()`, không trả entity | `docs/architecture.md` quy ước 4; `src/users/user.entity.ts:16-17` (`password`) | 🔴 |
| PRJ-5 | Dữ liệu người dùng thường lọc theo `@CurrentUser()` | `src/orders/orders.service.ts:12-20`; `docs/architecture.md` quy ước 5 | 🔴 |
| PRJ-6 | Ghi nhiều bảng dùng `dataSource.transaction`; side effect sau commit | `docs/architecture.md` quy ước 6 | 🟠 |
| PRJ-7 | Ràng buộc DB khai báo ở entity; migration chỉ chứa thay đổi của ticket | `src/orders/order.entity.ts:4` (`@Check CHK_orders_status`); `docs/architecture.md` quy ước 7 | 🔴 |
| PRJ-8 | PATCH: `null` bị từ chối với cột NOT NULL (`@ValidateIf((_, v) => v !== undefined)`) | `docs/architecture.md` quy ước 8 | 🟠 |
| PRJ-9 | Không query trong vòng lặp | `docs/architecture.md` quy ước 9 | 🟠 |

## 4. Thứ đã có sẵn, phải tái dùng

| Tên | Đường dẫn | Dùng khi |
|---|---|---|
| `BusinessException`, `ErrorCode` | `src/common/` | mọi lỗi nghiệp vụ |
| `@CurrentUser()` | `src/auth/current-user.decorator.ts` | lấy danh tính |
| `MailService.sendWelcome` | `src/mail/mail.service.ts` | gửi mail |
| `OrdersService.findMine(userId, id)` | `src/orders/orders.service.ts:16` | lấy đơn có kiểm sở hữu |

## 5. Contract nền

- **Envelope thành công:** HTTP 200 cho mọi endpoint, `{ data, meta: { code: 200 } }` (`docs/api-contract.md` §1).
- **Lỗi:** `{ meta: { code, errorCode, extraInfo } }`, mã ở `src/common/error-codes.ts`.
- **Auth:** `@UseGuards(AuthGuard('jwt'))` cấp controller; danh tính từ `@CurrentUser()`.

## 6. Spec index (tài liệu mô tả)

| Tài liệu | Phạm vi |
|---|---|
| `docs/api-contract.md` §1–2 | envelope, mã lỗi |
| `docs/api-contract.md` §3 | `/orders`, `/orders/:id`, `/orders/:id/cancel` |
| `docs/api-contract.md` §4 | `/users` |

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
