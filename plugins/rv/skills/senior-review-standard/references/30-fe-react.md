# 30. Frontend React (RE-x), áp cho React/Vite và phần React trong Next.js

Kiến trúc FE thường chia: page (compose) → feature module (component, hook, constants/schema/type) → services (api client) → store. Project context ghi rõ khuôn của từng dự án, và khuôn đó ghi đè file này.

## Phân tầng component

| ID | Quy tắc | Mức |
|---|---|---|
| RE-1 | Page/route entry chỉ compose layout + hook, không chứa mapping API, business flow dài, hay JSX hàng trăm dòng | 🟡–🟠 |
| RE-2 | Component trình bày không gọi API, không chuẩn hoá lỗi; nhận props, phát event | 🟡 |
| RE-3 | Gọi API chỉ qua tầng service/api client của dự án (interceptor refresh token, chuẩn hoá lỗi), không `fetch`/`axios` trực tiếp trong component | 🟠 |
| RE-4 | Dùng component/hook/util dùng chung có sẵn (Table, Modal, Form field, toast, `usePermission`…) thay vì tự viết hoặc import thẳng thư viện UI khi dự án đã bọc. Quy ước dự án: phải chỉ ra bản bọc có sẵn trong project context hoặc code trước khi chốt | 🟠 nếu lệch hành vi chuẩn |
| RE-5 | Component trên ~250 dòng hoặc nhiều trách nhiệm (form + table + modal + fetch): tách | 🟡 |

## Hooks

| ID | Quy tắc | Kịch bản lỗi | Mức |
|---|---|---|---|
| RE-6 | Rules of Hooks: không gọi hook trong điều kiện/vòng lặp/sau early return. API `use` (React 19) không phải Hook, gọi có điều kiện được | Crash "Rendered more hooks than during the previous render" | 🔴 |
| RE-7 | Dependency array đầy đủ và đúng; không tắt `react-hooks/exhaustive-deps` để né | Stale closure: handler dùng giá trị cũ; effect không chạy lại khi id đổi | 🟠 |
| RE-8 | Effect có subscription/timer/listener/request phải cleanup (`return () => …`, `AbortController`) | Rò rỉ bộ nhớ; set state sau unmount; response cũ ghi đè response mới (race khi đổi filter nhanh) | 🟠 |
| RE-9 | **Không dùng effect để tính dữ liệu dẫn xuất** (`useEffect(() => setFull(first + last))`): tính trực tiếp khi render hoặc `useMemo` | Render thừa, state lệch 1 nhịp | 🟡 |
| RE-10 | Không dùng effect để phản ứng sự kiện người dùng; logic đó đặt trong event handler | Chạy lại ngoài ý muốn khi deps đổi | 🟡–🟠 |
| RE-11 | Object/array/hàm tạo mới mỗi render truyền vào deps hoặc prop của component memo → effect chạy liên tục | Vòng lặp fetch vô hạn | 🟠 |

## State

| ID | Quy tắc | Mức |
|---|---|---|
| RE-12 | Chọn phạm vi state nhỏ nhất: local → lift lên parent → feature → global store | 🟡 |
| RE-13 | **Không copy server state** (dữ liệu react-query/SWR) vào store/`useState` rồi tự đồng bộ | 🟠 |
| RE-14 | Không lưu state dư thừa có thể tính ra từ state/props khác | 🟡 |
| RE-15 | Không mutate state (`arr.push`, `obj.x = …` rồi `setState(obj)`) | 🟠 (UI không cập nhật) |
| RE-16 | Store (zustand…): selector chọn đúng phần cần; selector trả object/array mới phải dùng `useShallow`/so sánh nông | 🟠 với Zustand v5 (có thể vòng cập nhật vô hạn "Maximum update depth exceeded"), 🟡 với v4 (re-render thừa) |
| RE-17 | State đồng bộ với URL (filter, page, tab) đặt trong query string nếu dự án quy định, để reload/share link giữ nguyên | 🟡 |

## Server state (react-query)

| ID | Quy tắc | Kịch bản lỗi | Mức |
|---|---|---|---|
| RE-18 | Query key chứa **mọi** biến dùng trong `queryFn` (id, filter, page) theo factory key của dự án | Đổi filter mà không refetch, hiện dữ liệu sai | 🟠 |
| RE-19 | Mutation thành công invalidate đúng phạm vi (list + detail liên quan), không invalidate toàn bộ cache | Danh sách không cập nhật sau khi sửa | 🟠 |
| RE-20 | `enabled` cho query phụ thuộc (id chưa có thì không gọi) | Gọi `/users/undefined` | 🟠 |
| RE-21 | Không gọi `refetch()` trong effect để "đồng bộ" khi key đã đủ | 🟡 |
| RE-22 | Xử lý `isPending`/`isError`/rỗng ở UI; lỗi mutation map theo error code của BE (`extraInfo.field` → lỗi field của form) | 🟠 |

## Form

| ID | Quy tắc | Mức |
|---|---|---|
| RE-23 | Validation theo schema dùng chung của dự án (zod + resolver), khớp ràng buộc BE/SRS (độ dài, format, bắt buộc) | 🟠 |
| RE-24 | Submit: disable/loading khi đang gửi (chống double submit; RHF `isSubmitting` chỉ đúng khi `onSubmit` trả/await Promise), reset/đóng modal đúng lúc (RHF: không `reset` trong `onSubmit`, reset khi `isSubmitSuccessful`), giữ dữ liệu khi lỗi | 🟠 |
| RE-25 | Giá trị gửi API chuẩn hoá (trim, chuỗi rỗng → `undefined`/`null` theo contract, số là number, ngày đúng format/timezone) | 🟠 |
| RE-26 | Form sửa: `reset` khi dữ liệu detail về, hoặc prop `values` (RHF ≥ 7.41, tự cập nhật); không khởi tạo `defaultValues` từ dữ liệu chưa tải xong (chỉ đọc một lần) | 🟠 |

## Render và hiệu năng

| ID | Quy tắc | Mức |
|---|---|---|
| RE-27 | `key` ổn định và duy nhất (id), không dùng index với list có thể thêm/xoá/sắp xếp | 🟠 (state lệch hàng) |
| RE-28 | Không tối ưu sớm: `useMemo`/`useCallback`/`memo` chỉ khi có lý do (deps của effect, prop cho component memo, tính toán nặng) | 💡 |
| RE-29 | List lớn: phân trang server hoặc virtualize; không render hàng nghìn hàng | 🟡–🟠 |
| RE-30 | Lazy load route/thư viện nặng (chart, pdf, xlsx) theo quy ước dự án; không import cả thư viện cho một hàm | 🟡 |

## UX bắt buộc và a11y

| ID | Quy tắc | Mức |
|---|---|---|
| RE-31 | Đủ 4 trạng thái: loading, empty, error, success; error có hành động thử lại khi hợp lý | 🟠 nếu SRS yêu cầu, 🟡 còn lại |
| RE-32 | Hành động phá huỷ (xoá, khoá) có xác nhận theo pattern dự án, hoặc có undo/khôi phục (WCAG 3.3.4 chấp nhận một trong hai) | 🟠 |
| RE-33 | Phần tử tương tác dùng `button`/`a` thật, có label (input có `label`, icon button có `aria-label`); không `div onClick` | 🟠 khi không dùng được bằng bàn phím hoặc không có tên truy cập (WCAG 2.1.1, 4.1.2 mức A); 🟡 khi chỉ chọn sai thẻ nhưng đã đủ role/tabIndex/phím |
| RE-34 | Chuỗi hiển thị qua i18n nếu dự án có i18n; key đặt theo quy ước; đủ mọi ngôn ngữ đang hỗ trợ | 🟡 |
| RE-35 | Ẩn/hiện theo quyền qua hook/component quyền của dự án; route cần quyền có guard | 🟠 |

## An toàn

Xem SEC-17 (XSS), SEC-16 (secret trong `VITE_*`/`NEXT_PUBLIC_*`), SEC-18 (lưu token).

## Nguồn và phiên bản

- React docs: Rules of Hooks — https://react.dev/reference/rules/rules-of-hooks
- React docs: *You Might Not Need an Effect* (RE-9, RE-10) — https://react.dev/learn/you-might-not-need-an-effect
- React docs: *Synchronizing with Effects* (cleanup, RE-8) — https://react.dev/learn/synchronizing-with-effects
- React docs: *Choosing the State Structure* (RE-12..15) — https://react.dev/learn/choosing-the-state-structure
- TanStack Query: Query Keys, Query Invalidation, Dependent Queries — https://tanstack.com/query/latest/docs/framework/react/guides/query-keys
- React Hook Form + resolvers — https://react-hook-form.com/docs/useform
- WAI-ARIA Authoring Practices (RE-33) — https://www.w3.org/WAI/ARIA/apg/
- **Phiên bản:**
  - RE-28: dự án bật **React Compiler** (stable, React 17/18/19) thì `useMemo`/`useCallback` thủ công càng ít cần: không đòi thêm memo, và **không đòi xoá** memo có sẵn (docs khuyên giữ hoặc test kỹ). `useMemo` vẫn là escape hatch cho dependency của Effect.
  - RE-18..22: viết cho TanStack Query v5 (`isPending`, object syntax). Với v4 thì `isLoading` tương đương. v5 **vẫn có** `isLoading` (= `isPending && isFetching`), không báo lỗi khi dùng; query `enabled: false`/chưa có id ở `pending` ngay từ đầu nên spinner theo `isPending` quay mãi, dùng `isLoading`.
