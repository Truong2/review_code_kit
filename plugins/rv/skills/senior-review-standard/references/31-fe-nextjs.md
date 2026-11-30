# 31. Next.js (NX-x), áp cùng `30-fe-react.md`

Xác định trước dự án dùng **App Router** (`app/`) hay **Pages Router** (`pages/`), và phiên bản Next (quy tắc cache đổi theo phiên bản). Project context ghi rõ điều này.

## Ranh giới server / client (App Router)

| ID | Quy tắc | Kịch bản lỗi | Mức |
|---|---|---|---|
| NX-1 | `'use client'` đặt ở lá nhỏ nhất cần tương tác, không ở layout/page lớn | Cả cây thành client, bundle phình, mất lợi ích server render | 🟡–🟠 |
| NX-2 | Code chỉ chạy server (secret, DB, SDK server) không import được vào client component; dùng `import 'server-only'` cho module nhạy cảm | Secret lọt vào bundle | 🔴 |
| NX-3 | Props từ server sang client phải serialize được: không truyền hàm thường, class instance, object prototype null, Symbol không đăng ký. Server Function (`'use server'`), `Date`, `Map`, `Set`, Promise được phép | Lỗi runtime | 🟠 |
| NX-4 | Không dùng hook/`window`/`localStorage` trong server component; trong client component truy cập `window` trong effect | Crash khi SSR | 🟠 |

## Data fetching và cache

| ID | Quy tắc | Mức |
|---|---|---|
| NX-5 | Chọn đúng nơi fetch: server component cho dữ liệu ban đầu/SEO; react-query cho dữ liệu tương tác. Không **render** cùng dữ liệu ở cả RSC và react-query (lệch nhau khi client refetch); prefetch ở server + `HydrationBoundary` là pattern hợp lệ | 🟡 |
| NX-6 | Cache/revalidate có chủ đích: dữ liệu theo user không cache dùng chung (`cache: 'no-store'`, `cookies()`/`headers()` làm route dynamic); dữ liệu public đặt `revalidate` | 🔴 nếu lộ dữ liệu user khác do cache, 🟠 còn lại |
| NX-7 | Sau mutation gọi `revalidatePath`/`revalidateTag` (Next 16: `revalidateTag(tag, profile)`, cần thấy ngay thì `updateTag` trong Server Action) hoặc invalidate react-query cho đúng phạm vi | 🟠 |
| NX-8 | Fetch độc lập ở server chạy song song (`Promise.all`): không để nhiều `await` độc lập nối tiếp trong cùng component/hàm (layout và page mặc định đã render song song). Request sau phụ thuộc request trước thì tuần tự là đúng | 🟡 |
| NX-9 | Có `loading.tsx`/`Suspense` và `error.tsx` cho route có fetch; `notFound()` cho bản ghi không tồn tại | 🟡 |

## Server Actions và Route Handlers

| ID | Quy tắc | Mức |
|---|---|---|
| NX-10 | Server Action là **endpoint public**: luôn kiểm auth + quyền + validate input (zod) bên trong action, không tin dữ liệu từ form | 🔴 |
| NX-11 | Route handler (`app/api/**/route.ts`) áp cùng chuẩn BE: validate, auth, không lộ lỗi nội bộ | 🔴–🟠 |
| NX-12 | Action/handler trả lỗi có cấu trúc để form hiển thị, không ném lỗi thô ra client | 🟡 |

## Env, middleware, i18n

| ID | Quy tắc | Mức |
|---|---|---|
| NX-13 | Chỉ biến thực sự public mới có tiền tố `NEXT_PUBLIC_`; env khai báo và validate qua schema của dự án (ví dụ `@t3-oss/env-nextjs`) | 🔴 nếu lộ secret |
| NX-14 | `middleware.ts` (Next 16: `proxy.ts`): matcher đúng phạm vi, không chạy trên static asset (path bị loại trừ cũng bỏ qua Server Function trên path đó); không gọi DB/tác vụ nặng; auth ở middleware vẫn phải kiểm lại ở server action/handler (kịch bản thật: CVE-2025-29927 bỏ qua middleware) | 🟠 |
| NX-15 | i18n (next-intl…): message lấy theo locale từ server/provider; route có locale đúng quy ước; không hard-code chuỗi | 🟡 |

## Hydration, SEO, asset

| ID | Quy tắc | Mức |
|---|---|---|
| NX-16 | Không render khác nhau giữa server và client (`Date.now()`, `Math.random()`, locale/timezone, `typeof window`) → hydration mismatch | 🟠 |
| NX-17 | `metadata`/`generateMetadata` cho page public; không lộ dữ liệu riêng tư trong metadata | 🟡 |
| NX-18 | `next/image` có `width/height` (trừ ảnh import tĩnh) hoặc `fill`; `sizes` khi `fill` hoặc ảnh responsive; ảnh ngoài khai `images.remotePatterns` (`images.domains` deprecated); `next/link` cho điều hướng nội bộ; `next/font` thay link font ngoài | 🟡 |
| NX-19 | `dynamic(() => import(...), { ssr: false })` chỉ cho thư viện phụ thuộc `window`, và chỉ dùng trong Client Component (trong Server Component sẽ lỗi) | 🟡 |

## Pages Router (nếu dự án dùng)

| ID | Quy tắc | Mức |
|---|---|---|
| NX-20 | `getServerSideProps`/`getStaticProps` không trả secret/dữ liệu thừa trong props (props nằm trong HTML) | 🔴 |
| NX-21 | API routes (`pages/api`) kiểm method, auth, validate | 🟠 |

## Nguồn và phiên bản

- Next.js docs (App Router): Server and Client Components, Data Fetching and Caching, Server Actions, Environment Variables, Middleware — https://nextjs.org/docs/app
- Next.js blog: *How to Think About Security in Next.js* (NX-2, NX-10) — https://nextjs.org/blog/security-nextjs-server-components-actions
- **Phiên bản (kiểm `next` trong `package.json` trước khi báo NX-6/NX-7):**
  - Next **14**: `fetch` mặc định được cache (`force-cache`), route handler GET mặc định static.
  - Next **15+**: `fetch` mặc định **không** cache, route handler GET mặc định dynamic. Lỗi hay gặp đảo chiều: quên đặt cache/revalidate cho dữ liệu public thay vì lỡ cache dữ liệu user.
  - `cookies()`/`headers()` là async từ Next 15, Next 16 bỏ hẳn truy cập đồng bộ. Next 15+: route không dùng Request-time API vẫn prerender lúc build, nên `fetch` không cache chưa chắc là "luôn mới".
  - Next **16** + Cache Components (`cacheComponents: true`, app mới bật sẵn): cache theo `'use cache'`/`cacheLife`/`cacheTag`. Trong phạm vi cached không được gọi `cookies()`/`headers()`, phải truyền giá trị làm tham số (thành cache key). `middleware.ts` đổi thành `proxy.ts`; `revalidateTag` một tham số deprecated.
