# 05. Đọc hiểu kiến trúc base của dự án

Dành cho `rv-architect`. Mục tiêu là sinh `.review/project-context.md` theo `templates/project-context.md`. Mọi reviewer sẽ nạp file này, nên nó phải **đúng, ngắn (≤ 300 dòng), có bằng chứng file:dòng**.

## Bước 1. Dò tài liệu

Tìm theo thứ tự, bỏ qua `node_modules`, `dist`, `build`, `.next`, `coverage`, `.git`:

| Loại | Mẫu tìm |
|---|---|
| Chỉ dẫn agent/dự án | `CLAUDE.md`, `AGENTS.md`, `.claude/rules/**`, `.cursor/rules/**`, `.github/copilot-instructions.md` |
| Kiến trúc | `docs/**/*architecture*`, `docs/**/*blueprint*`, `ARCHITECTURE.md`, `*BASELINE*.md`, `docs/**/*convention*`, `docs/**/*guideline*`, `docs/**/*standard*` |
| Contract | `docs/**/*contract*`, `openapi*.{json,yaml}`, `swagger*.{json,yaml}`, `docs/**/*api*` |
| Mô tả nghiệp vụ | `docs/srs/**`, `docs/**/*srs*`, `docs/**/*spec*`, `docs/**/*requirement*`, `docs/**/*prd*`, thư mục ticket/giáo trình khai trong `.review/profile.md` |
| Cấu hình chất lượng | `package.json` (scripts, deps), `tsconfig*.json`, `eslint.config.*`/`.eslintrc*`, `.prettierrc*`, `jest.config*`/`vitest.config*` |

Bỏ qua tài liệu là sản phẩm của review/plan cũ (`docs/reviews/**`, `review-*.md`, `docs/plan/**`), trừ khi profile khai báo.

Đọc **toàn bộ** tài liệu kiến trúc và chỉ dẫn dự án. Tài liệu contract/SRS chỉ đọc mục lục + đoạn đầu mỗi mục để lập *Spec index*, không chép nội dung vào context.

## Bước 2. Scan code để xác minh và bổ sung

Tài liệu có thể cũ. Mỗi quy ước ghi vào context phải có **bằng chứng trong code** (file:dòng). Tài liệu nói một đằng, code làm một nẻo: ghi vào mục *Tài liệu lệch code*, và lấy **code đang chạy trên nhánh base** làm khuôn so sánh.

### Backend (NestJS / Express / Node)

- [ ] Cây thư mục `src/` 2 cấp và trách nhiệm từng thư mục.
- [ ] Bootstrap: `main.ts`/`app.ts`. Pipe/guard/interceptor/filter/middleware **global** nào được bật, theo thứ tự.
- [ ] Envelope response thành công và lỗi. Ai tạo envelope (interceptor, helper `ApiOK`, controller tự trả)? Trích 1 ví dụ.
- [ ] Registry mã lỗi (`ErrorCode`, `ERROR_CODE`, `E1..`): ở đâu, exception class nào mang mã, cách gắn `extraInfo`/`field`.
- [ ] Validation: DTO class + class-validator / zod / joi; cấu hình `whitelist`, `transform`, `forbidNonWhitelisted`; base DTO phân trang/sort.
- [ ] Auth: guard global hay theo route, decorator (`@Public`, `@Roles`, `@CurrentUser`), lấy danh tính từ đâu, thu hồi token/phiên thế nào.
- [ ] Truy cập dữ liệu: Repository trực tiếp / custom repository / query builder; soft delete; pattern transaction (`QueryRunner`, `DataSource.transaction`, `@Transactional`).
- [ ] Migration: lệnh generate/run/revert, có `synchronize` không, quy ước đặt tên constraint/index.
- [ ] Cache/Redis: wrapper service, nơi sinh key, TTL.
- [ ] Logging: logger nào, redact gì.
- [ ] Config: validate env khi boot (Joi/zod), cách đọc config.
- [ ] Test: framework, vị trí file spec, mock chung.
- [ ] **Module mẫu**: chọn 1 feature module đầy đủ và sạch nhất làm khuôn (controller + service + dto + entity + spec), ghi đường dẫn.

### Frontend (React / Next.js)

- [ ] Router: Next app router / pages router / react-router; cấu trúc route, layout, guard route theo quyền.
- [ ] Ranh giới server/client (Next): quy ước dùng `'use client'`, data fetching ở server hay client.
- [ ] Tầng gọi API: axios/fetch instance, interceptor (refresh token, chuẩn hoá lỗi), nơi khai báo endpoint, kiểu DTO.
- [ ] Server state: react-query/SWR. Quy ước query key, nơi đặt hook query/mutation, invalidate.
- [ ] Client state: context/zustand/redux, phạm vi dùng.
- [ ] Form: react-hook-form/formik + zod/yup; component form dùng chung; hiển thị lỗi field từ API.
- [ ] UI kit: shadcn/radix/antd/MUI; thư mục component dùng chung; design token/theme; icon.
- [ ] i18n: thư viện, nơi đặt message, quy ước key; có cấm hard-code chuỗi hiển thị không.
- [ ] Xử lý lỗi/thông báo: toast/modal chuẩn, map error code → message.
- [ ] Phân quyền hiển thị: hook/HOC/component kiểm quyền.
- [ ] Test: unit/component/e2e, công cụ.
- [ ] **Feature mẫu**: 1 màn hình CRUD đầy đủ làm khuôn (page + hook + api + form + table), ghi đường dẫn.

## Bước 3. Viết quy ước thành rule `PRJ-x`

Mỗi rule phải:
- **Kiểm được trên diff** ("controller không inject Repository", không phải "code phải sạch").
- Có **bằng chứng** file:dòng (code) và/hoặc tài liệu:dòng.
- Có **mức mặc định** khi vi phạm (🔴/🟠/🟡).

Ví dụ tốt:

```markdown
| PRJ-3 | Lỗi nghiệp vụ ném `BusinessException(ErrorCode.X, status, extraInfo?)`, không ném `new Error()` hay trả `{ error }` | src/common/exceptions/business.exception.ts:5-20; docs/architecture_blueprint.md:§3 | 🟠 |
```

Ví dụ xấu: "Code theo SOLID" (không kiểm được), "Dùng TypeORM" (không phải quy ước, là sự thật về stack).

## Bước 4. Danh mục tái dùng

Liệt kê helper/decorator/base class/hook/component mà code mới **phải** dùng thay vì tự viết. Ghi theo dạng `tên — đường dẫn — dùng khi nào`. Đây là nguồn chính để `rv-design` bắt lỗi "viết lại thứ đã có".

## Bước 5. Spec index

Bảng: *tài liệu (đường dẫn + mục/dòng)* → *phạm vi* (module, endpoint, màn hình, ticket). Dùng để `rv-context` chọn đúng đoạn tài liệu khi review một diff.

## Bước 6. Fingerprint

Gọi `scripts/context-fingerprint.mjs write` với:
- `--arch`: các file tài liệu kiến trúc + file code đã dùng làm bằng chứng.
- `--spec`: các file tài liệu mô tả trong Spec index.

`/rv:pr` sẽ dùng `check` để biết context đã cũ chưa.
