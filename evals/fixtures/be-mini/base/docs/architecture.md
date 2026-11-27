# Kiến trúc (shop-api)

NestJS 11 + TypeORM 0.3 + PostgreSQL. Feature module trong `src/<feature>/`: controller → service → Repository.

## Quy ước

1. Controller mỏng: nhận input, gọi service, trả kết quả. Không inject Repository.
2. Mọi path param `:id` là UUID và phải qua `ParseUUIDPipe`.
3. Lỗi nghiệp vụ ném `BusinessException(ErrorCode.X, status, extraInfo?)` (`src/common/business.exception.ts`).
4. Response user luôn đi qua `toUserResponse()` trong service, không bao giờ trả entity (có `password`).
5. Dữ liệu của người dùng thường luôn lọc theo `@CurrentUser()`; không tin id do client gửi.
6. Ghi nhiều bảng dùng `dataSource.transaction(async (manager) => …)`. Side effect (mail, socket) chạy **sau** khi transaction commit.
7. Mọi ràng buộc DB (`@Check`, `@Index`, FK) khai báo trong entity; migration sinh bằng `migration:generate` và chỉ chứa thay đổi của ticket.
8. PATCH: field không gửi thì giữ nguyên; field gửi `null` bị từ chối nếu cột NOT NULL (`@ValidateIf((_, v) => v !== undefined)`).
9. Không query trong vòng lặp; đếm bằng `loadRelationCountAndMap` hoặc `COUNT ... GROUP BY`.

Module mẫu: `src/orders/`.
