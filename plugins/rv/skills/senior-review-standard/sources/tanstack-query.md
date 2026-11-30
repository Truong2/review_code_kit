# TanStack Query docs (React)

- **Loại:** docs chính thức
- **Tác giả/đơn vị:** TanStack (Tanner Linsley và cộng sự), repo TanStack/query
- **License:** MIT (LICENSE của TanStack/query; docs nằm trong repo)
- **Phiên bản đối chiếu:** TanStack Query v5 (nhánh "latest"); đối chiếu thêm docs v4 (`/query/v4`)
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://tanstack.com/query/latest/docs/framework/react/overview

## SRC-TANSTACK-1 · Query key chứa mọi biến mà queryFn dùng

- **Mục:** https://tanstack.com/query/latest/docs/framework/react/guides/query-keys#if-your-query-function-depends-on-a-variable-include-it-in-your-query-key ; https://tanstack.com/query/latest/docs/framework/react/guides/query-keys#array-keys-with-variables
- **Rule:** RE-18, RE-21
- **Diễn giải:**
  - Query key mô tả duy nhất dữ liệu được fetch, nên phải chứa mọi biến thay đổi mà `queryFn` dùng (id, filter, page).
  - Query key đóng vai trò dependency: thêm biến vào key thì mỗi giá trị được cache riêng và query tự refetch khi biến đổi.
  - RE-21 (không gọi `refetch()` trong effect để đồng bộ) là **kit suy ra từ** câu "keys act as dependencies": key đủ biến thì refetch là tự động.
  - "Factory key của dự án" là quy ước dự án; docs chỉ dẫn bài cộng đồng (Effective React Query Keys) ở mục Further reading.
- **Trích:** "they should include any variables you use in your query function that change."
- **Phạm vi/phiên bản:** v4 và v5 như nhau.

## SRC-TANSTACK-2 · Invalidate sau mutation, khớp theo prefix

- **Mục:** https://tanstack.com/query/latest/docs/framework/react/guides/invalidations-from-mutations ; https://tanstack.com/query/latest/docs/framework/react/guides/query-invalidation#query-matching-with-invalidatequeries
- **Rule:** RE-19, NX-7
- **Diễn giải:**
  - Mutation thành công thường làm các query liên quan lỗi thời; dùng `onSuccess` + `queryClient.invalidateQueries({ queryKey })`. Trả về Promise của invalidate để mutation chờ refetch xong.
  - `invalidateQueries` khớp theo prefix (`['todos']` khớp mọi key bắt đầu bằng `todos`) hoặc chính xác (`exact: true`). Query bị invalidate được đánh dấu stale và refetch nếu đang render.
  - `invalidateQueries()` không tham số (invalidate toàn bộ) là API hợp lệ trong docs; "không invalidate toàn bộ cache" là **kit suy ra** vì lý do hiệu năng.
- **Trích:** "Usually when a mutation in your app succeeds, it's VERY likely that there are related queries in your application that need to be invalidated"

## SRC-TANSTACK-3 · Query phụ thuộc dùng `enabled`

- **Mục:** https://tanstack.com/query/latest/docs/framework/react/guides/dependent-queries#usequery-dependent-query ; https://tanstack.com/query/latest/docs/framework/react/guides/disabling-queries#typesafe-disabling-of-queries-using-skiptoken
- **Rule:** RE-20
- **Diễn giải:**
  - Query cần kết quả của query khác (hoặc id chưa có) dùng `enabled: !!userId` để chỉ chạy khi đủ điều kiện.
  - Với TypeScript, `skipToken` thay `enabled: false` để tắt query an toàn kiểu; `refetch()` không chạy với `skipToken`.
  - Query phụ thuộc tạo waterfall; docs nhắc điều này ở mục "A note about performance".
- **Trích:** "To achieve this, it's as easy as using the enabled option to tell a query when it is ready to run"
- **Phạm vi/phiên bản:** `skipToken` có trong docs v5 hiện hành; chưa kiểm từ bản v5 nhỏ nào, v4 không có.

## SRC-TANSTACK-4 · Trạng thái query: `isPending`, `isError`, `isSuccess`; v4 dùng `isLoading`

- **Mục:** https://tanstack.com/query/latest/docs/framework/react/guides/queries#query-basics ; https://tanstack.com/query/latest/docs/framework/react/guides/queries#fetchstatus ; https://tanstack.com/query/v4/docs/framework/react/guides/queries#query-basics
- **Rule:** RE-22, RE-31
- **Diễn giải:**
  - Query ở một trong các trạng thái: `isPending` (chưa có data), `isError` (có `error`), `isSuccess` (có `data`). Thường kiểm `isPending` → `isError` → render thành công.
  - `fetchStatus` (`fetching`/`paused`/`idle`) tách biệt với `status`: query có data vẫn có thể đang refetch nền.
  - Trạng thái "rỗng" (success nhưng danh sách trống) và nút thử lại trong RE-31 là **kit suy ra**; docs chỉ mô tả các trạng thái của query.
- **Trích:** "isPending or status === 'pending' - The query has no data yet"
- **Phạm vi/phiên bản:** v4: `isLoading`/`status === 'loading'` mang nghĩa này (xem SRC-TANSTACK-5).

## SRC-TANSTACK-5 · Migrate v4 → v5: `loading` → `pending`, `isLoading` mang nghĩa mới

- **Mục:** https://tanstack.com/query/latest/docs/framework/react/guides/migrating-to-v5#status-loading-has-been-changed-to-status-pending-and-isloading-has-been-changed-to-ispending-and-isinitialloading-has-now-been-renamed-to-isloading ; https://tanstack.com/query/latest/docs/framework/react/guides/migrating-to-v5#supports-a-single-signature-one-object ; https://tanstack.com/query/latest/docs/framework/react/guides/disabling-queries#isloading-previously-isinitialloading
- **Rule:** RE-22, RE-20, RE-24
- **Diễn giải:**
  - v5 đổi `status: 'loading'` → `'pending'`, `isLoading` → `isPending` (cả query lẫn mutation).
  - v5 vẫn có `isLoading`, nhưng là cờ dẫn xuất `isPending && isFetching` (trước là `isInitialLoading`).
  - Query bị tắt (`enabled: false`/lazy) ở `pending` ngay từ đầu, nên spinner theo `isPending` sẽ quay mãi; docs khuyên dùng `isLoading` cho query disabled/lazy.
  - v5 chỉ nhận một chữ ký object: `useQuery({ queryKey, queryFn, ... })`.
- **Trích:** "The loading status has been renamed to pending, and similarly the derived isLoading flag has been renamed to isPending."
- **Phạm vi/phiên bản:** Dùng `isLoading` ở code v5 **không** tự động là lỗi; chỉ sai nếu dùng nó với ý "chưa có data" cho query không fetch. Callback `onSuccess`/`onError`/`onSettled` của `useQuery` bị bỏ ở v5 (vẫn còn ở `useMutation`).

## SRC-TANSTACK-6 · Mutation: `isPending` trong lúc chạy, `onSuccess`/`onError`

- **Mục:** https://tanstack.com/query/latest/docs/framework/react/guides/mutations ; https://tanstack.com/query/latest/docs/framework/react/guides/mutations#mutation-side-effects
- **Rule:** RE-24, RE-22
- **Diễn giải:**
  - `mutation.isPending` đúng khi mutation đang chạy; dùng để disable nút submit và hiện loading.
  - `onSuccess`/`onError`/`onSettled` cho side effect (invalidate, toast, map lỗi).
  - Map `extraInfo.field` của BE sang lỗi field là quy ước dự án (kit suy ra), xem SRC-RHF-4.
- **Trích:** "isPending or status === 'pending' - The mutation is currently running"
- **Phạm vi/phiên bản:** v4 gọi là `isLoading`.

## SRC-TANSTACK-7 · TanStack Query thay phần cache server state trong store client

- **Mục:** https://tanstack.com/query/latest/docs/framework/react/guides/does-this-replace-client-state
- **Rule:** RE-13
- **Diễn giải:**
  - Redux/MobX/Zustand lưu dữ liệu bất đồng bộ được nhưng kém hiệu quả so với TanStack Query. Chuyển server state (projects, users…) sang TanStack Query thì global state còn lại thường rất nhỏ.
  - TanStack Query không thay quản lý state client/local; app có nhiều state đồng bộ chỉ ở client vẫn cần store.
  - "Copy data của query vào store rồi tự đồng bộ là lỗi" là **kit suy ra từ** trang này cùng SRC-REACT-9.
- **Trích:** "TanStack Query is not a replacement for local/client state management."

## SRC-TANSTACK-8 · SSR với Server Components: ai sở hữu dữ liệu

- **Mục:** https://tanstack.com/query/latest/docs/framework/react/guides/advanced-ssr#data-ownership-and-revalidation ; https://tanstack.com/query/latest/docs/framework/react/guides/advanced-ssr#prefetching-and-de-hydrating-data
- **Rule:** NX-5
- **Diễn giải:**
  - Có thể prefetch ở Server Component rồi `dehydrate` + `HydrationBoundary` để Client Component dùng `useQuery` với dữ liệu sẵn.
  - Render cùng dữ liệu ở cả Server Component lẫn Client Component sẽ lệch nhau khi React Query refetch ở client (nó không revalidate được Server Component). Trừ khi `staleTime: Infinity`.
- **Trích:** "React Query has no idea of how to revalidate the Server Component"
- **Phạm vi/phiên bản:** Next App Router + TanStack Query v5.

## SRC-TANSTACK-9 · Phân trang với `placeholderData`

- **Mục:** https://tanstack.com/query/latest/docs/framework/react/guides/paginated-queries#better-paginated-queries-with-placeholderdata
- **Rule:** RE-29, RE-18
- **Diễn giải:**
  - Đưa số trang vào query key; dùng `placeholderData: keepPreviousData` để giữ trang cũ khi tải trang mới, tránh UI nhảy giữa pending và success.
  - "Phân trang server cho list lớn" là **kit suy ra**; docs chỉ mô tả cách làm phân trang.
- **Trích:** "the UI would jump in and out of the success and pending states as different queries are created and destroyed for each page"
- **Phạm vi/phiên bản:** v5 bỏ `keepPreviousData` option, thay bằng `placeholderData: keepPreviousData` (mục `removed-keeppreviousdata-in-favor-of-placeholderdata-identity-function` của migration guide).
