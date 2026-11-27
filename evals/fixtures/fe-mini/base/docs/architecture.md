# Kiến trúc (admin-web)

React 19 + Vite + TypeScript, `@tanstack/react-query` v5, zustand 5, react-hook-form 7 + zod.

## Quy ước

1. Gọi API chỉ qua `src/services/api.ts` (`api.get/post/patch`), không dùng `fetch`/`axios` trực tiếp trong component.
2. Server state chỉ nằm trong react-query. Hook đặt ở `src/modules/<Feature>/hooks/`. Query key lấy từ factory trong hook và chứa mọi tham số của `queryFn`.
3. zustand (`src/store/`) chỉ giữ UI state (sidebar, theme). **Không** copy dữ liệu server vào store.
4. Mọi danh sách có đủ 3 trạng thái: loading (`<Spinner />`), lỗi (`<ErrorState onRetry />`), rỗng (`<EmptyState />`), dùng component trong `src/components/`.
5. Form dùng react-hook-form + schema zod ở `src/modules/<Feature>/schema.ts`. Nút submit disable khi `isSubmitting`/`isPending`.
6. Không render HTML từ dữ liệu người dùng (`dangerouslySetInnerHTML`).
7. Effect có listener/timer phải cleanup.

Feature mẫu: `src/modules/Orders/`.
