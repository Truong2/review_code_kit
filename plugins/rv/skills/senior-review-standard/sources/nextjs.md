# Next.js docs (nextjs.org/docs, App Router + Pages Router)

- **Loại:** docs chính thức
- **Tác giả/đơn vị:** Vercel, Next.js team (docs nằm trong repo vercel/next.js)
- **License:** MIT (license.md của vercel/next.js). Bài blog nextjs.org/blog, vercel.com/blog và khoá Learn không thuộc thư mục docs của repo, chưa xác minh license: các thẻ dẫn chúng không có dòng Trích.
- **Phiên bản đối chiếu:** Next.js 16.x (docs hiện hành, trang chủ docs ghi v16.4.6); đối chiếu thêm docs bản lưu `/docs/15` (v15.5) và `/docs/14` (v14.2)
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://nextjs.org/docs

## SRC-NEXT-1 · `'use client'` đặt ở component tương tác, không đánh dấu cả mảng UI lớn

- **Mục:** https://nextjs.org/docs/app/getting-started/server-and-client-components#reducing-js-bundle-size ; https://nextjs.org/docs/app/getting-started/server-and-client-components#interleaving-server-and-client-components
- **Rule:** NX-1
- **Diễn giải:**
  - Để giảm JS gửi xuống client, thêm `'use client'` ở đầu file định nghĩa component tương tác (ví dụ thanh tìm kiếm) thay vì biến cả layout thành Client Component.
  - Server Component có thể truyền Server Component khác vào Client Component qua `children`/props (interleaving), nên không cần đẩy ranh giới client lên cao.
- **Trích:** "add 'use client' at the top of the files that define your interactive components instead of marking large parts of your UI as Client Components."
- **Phạm vi/phiên bản:** App Router (Next 13.4+). Không áp Pages Router.

## SRC-NEXT-2 · Chống "environment poisoning": `server-only`, env không có `NEXT_PUBLIC_`

- **Mục:** https://nextjs.org/docs/app/getting-started/server-and-client-components#preventing-environment-poisoning ; https://nextjs.org/docs/app/guides/data-security#preventing-client-side-execution-of-server-only-code ; https://nextjs.org/docs/app/guides/data-security#tainting
- **Rule:** NX-2, NX-13
- **Diễn giải:**
  - Module dùng chung có thể bị import nhầm vào client. Đánh dấu module chỉ chạy server bằng `import 'server-only'`: import vào Client Component sẽ lỗi lúc build.
  - Env không có tiền tố `NEXT_PUBLIC_` không vào bundle client (bị thay bằng chuỗi rỗng), nên secret không lộ nhưng code chạy sai trên client.
  - `client-only` là gói tương ứng cho code chỉ chạy trình duyệt. React Taint API (`experimental.taint`) chặn truyền object/giá trị nhạy cảm sang client.
- **Trích:** "Now, if you try to import the module into a Client Component, there will be a build-time error."
- **Phạm vi/phiên bản:** Taint API còn experimental trong docs hiện hành.

## SRC-NEXT-3 · Props của Client Component phải serialize được

- **Mục:** https://nextjs.org/docs/app/getting-started/server-and-client-components#passing-data-from-server-to-client-components ; https://nextjs.org/docs/app/api-reference/directives/use-client#usage
- **Rule:** NX-3
- **Diễn giải:**
  - Dữ liệu đi từ Server sang Client Component qua props; props phải serialize được bởi React. Ví dụ docs: truyền hàm `onClick` thường là không hợp lệ.
  - Danh sách kiểu hợp lệ đầy đủ nằm ở docs React (SRC-REACT-21): có `Date`, `Map`, `Set`, Promise và Server Function.
- **Trích:** "the props of the Client Components must be serializable."
- **Phạm vi/phiên bản:** App Router.

## SRC-NEXT-4 · Khi nào dùng Client/Server Component

- **Mục:** https://nextjs.org/docs/app/getting-started/server-and-client-components#when-to-use-server-and-client-components
- **Rule:** NX-4, NX-5
- **Diễn giải:**
  - Client Component cho: state và event handler, lifecycle (`useEffect`), API trình duyệt (`localStorage`, `window`…), custom hook.
  - Server Component cho: fetch dữ liệu gần nguồn, dùng secret/token không lộ ra client, giảm JS gửi xuống, cải thiện FCP và stream.
  - Hook/`window` trong Server Component là sai môi trường. "Truy cập `window` trong effect" khớp SRC-NEXT-20 và SRC-REACT-22.
- **Trích:** "Use API keys, tokens, and other secrets without exposing them to the client."

## SRC-NEXT-5 · Cache dữ liệu Next 14: `fetch` mặc định được cache, GET route handler mặc định cache

- **Mục:** https://nextjs.org/docs/14/app/building-your-application/caching#data-cache ; https://nextjs.org/docs/14/app/building-your-application/caching#dynamic-functions ; https://nextjs.org/docs/14/app/building-your-application/routing/route-handlers#caching
- **Rule:** NX-6
- **Diễn giải:**
  - Next 14: request `fetch` mặc định được cache trong Data Cache (`force-cache` là mặc định), route mặc định render tĩnh. Opt out bằng `cache: 'no-store'` hoặc route segment config.
  - Dùng `cookies()`/`headers()`/`searchParams` (dynamic functions) đưa route ra khỏi Full Route Cache (render lúc request).
  - Route Handler GET dùng `Response` được cache mặc định.
  - Rủi ro đặc trưng Next 14: dữ liệu theo user lấy bằng `fetch` không kèm opt-out có thể bị cache dùng chung.
- **Trích:** "By default, data requests that use fetch are cached."
- **Phạm vi/phiên bản:** Chỉ Next 14 (và 13.x App Router). Khác hẳn Next 15+ (SRC-NEXT-6).

## SRC-NEXT-6 · Cache Next 15 và 16 (không bật Cache Components): `fetch` và GET handler mặc định không cache

- **Mục:** https://nextjs.org/docs/app/guides/upgrading/version-15#fetch-requests ; https://nextjs.org/docs/app/guides/upgrading/version-15#route-handlers-1 ; https://nextjs.org/docs/app/guides/caching-without-cache-components#caching-fetch-requests ; https://nextjs.org/docs/app/api-reference/functions/fetch#optionscache
- **Rule:** NX-6
- **Diễn giải:**
  - Từ Next 15: `fetch` không còn cache mặc định; muốn cache phải đặt `cache: 'force-cache'` hoặc `next.revalidate`. GET trong Route Handler không còn cache mặc định; opt in bằng `export const dynamic = 'force-static'`.
  - Dù `fetch` không cache, route không dùng Request-time API vẫn được prerender lúc build và output được cache. `fetch` mặc định chỉ chạy một lần khi `next build`; route dùng `cookies()`/`headers()` thì fetch mỗi request.
  - `force-cache` cache cả request có header authorization/cookie. Cache key gồm URL, method, header, body, nên header khác nhau được cache riêng.
  - `cookies()`, `headers()`, `params`, `searchParams` thành async từ Next 15 (bản 15 còn cho truy cập đồng bộ tạm thời; Next 16 bỏ hẳn).
- **Trích:** "fetch requests are no longer cached by default."
- **Phạm vi/phiên bản:** Next 15.x, và Next 16.x khi **không** bật `cacheComponents`. Lỗi hay gặp ở bản này là quên cache dữ liệu public, ngược với Next 14.

## SRC-NEXT-7 · Next 16 Cache Components: `'use cache'`, runtime API ngoài phạm vi cache

- **Mục:** https://nextjs.org/docs/app/getting-started/caching#working-with-runtime-apis ; https://nextjs.org/docs/app/getting-started/caching#passing-runtime-values-to-cached-functions ; https://nextjs.org/docs/app/api-reference/directives/use-cache#request-time-apis
- **Rule:** NX-6
- **Diễn giải:**
  - Next 16 có mô hình cache mới (`cacheComponents: true`, app mới từ `create-next-app` bật sẵn): cache theo directive `'use cache'` + `cacheLife`/`cacheTag`, không theo option `fetch`.
  - Hàm/component cached không được gọi `cookies()`, `headers()`, `searchParams` (kể cả qua helper). Đọc chúng ở ngoài rồi truyền giá trị làm tham số; tham số trở thành một phần cache key, nên dữ liệu theo user tách theo giá trị truyền vào.
  - `'use cache: private'` cho trường hợp không refactor được hoặc vì yêu cầu tuân thủ.
- **Trích:** "To use cookies or headers, read them outside cached scopes and pass values as arguments."
- **Phạm vi/phiên bản:** Chỉ Next 16+ khi bật `cacheComponents`. Kiểm `next.config` trước khi áp quy tắc `cache: 'no-store'` của NX-6.

## SRC-NEXT-8 · Revalidate sau mutation: `revalidatePath`, `revalidateTag`, `updateTag`

- **Mục:** https://nextjs.org/docs/app/getting-started/mutating-data#revalidate-data ; https://nextjs.org/docs/app/guides/upgrading/version-16#revalidatetag ; https://nextjs.org/docs/app/guides/upgrading/version-16#updatetag ; https://nextjs.org/docs/app/api-reference/functions/revalidateTag#revalidation-behavior
- **Rule:** NX-7
- **Diễn giải:**
  - Sau mutation trong Server Function, gọi `revalidatePath`/`revalidateTag` để làm mới cache và hiển thị dữ liệu mới. Gọi trước `redirect()` vì code sau `redirect` không chạy.
  - Next 16: `revalidateTag(tag, profile)` cần tham số thứ hai (khuyên `'max'`, stale-while-revalidate); dạng một tham số bị deprecated và lỗi TypeScript.
  - Next 16 thêm `updateTag` (chỉ trong Server Action) cho "read-your-writes": người dùng thấy ngay thay đổi của mình.
- **Trích:** "revalidateTag now requires a second argument specifying a cacheLife profile."
- **Phạm vi/phiên bản:** Next 14/15: `revalidateTag(tag)` một tham số là đúng. Next 16: thiếu tham số thứ hai là deprecated; cần thấy ngay sau khi sửa thì dùng `updateTag`.

## SRC-NEXT-9 · Fetch song song, tránh tuần tự trong cùng component

- **Mục:** https://nextjs.org/docs/app/getting-started/fetching-data#parallel-data-fetching ; https://nextjs.org/docs/app/getting-started/fetching-data#sequential-data-fetching
- **Rule:** NX-8
- **Diễn giải:**
  - Layout và page mặc định render song song, mỗi segment fetch sớm nhất có thể.
  - Trong một component, nhiều `await` nối tiếp là tuần tự. Khởi tạo các request rồi `await Promise.all([...])`. Bản 15 ghi thêm: một request lỗi làm cả `Promise.all` lỗi, dùng `Promise.allSettled` nếu cần.
  - Tuần tự là đúng khi request sau phụ thuộc kết quả request trước.
- **Trích:** "By default, layouts and pages are rendered in parallel. So each segment starts fetching data as soon as possible."
- **Phạm vi/phiên bản:** App Router.

## SRC-NEXT-10 · `loading.js`, `error.js`, `notFound()`

- **Mục:** https://nextjs.org/docs/app/api-reference/file-conventions/loading#instant-loading-states ; https://nextjs.org/docs/app/getting-started/error-handling#nested-error-boundaries ; https://nextjs.org/docs/app/api-reference/functions/not-found
- **Rule:** NX-9, RE-31
- **Diễn giải:**
  - `loading.js` tự bọc `page.js` và con trong `<Suspense>`, hiện fallback ngay khi điều hướng.
  - `error.js` là error boundary (bắt buộc Client Component); lỗi nổi lên boundary gần nhất; `global-error.js` cho root layout.
  - `notFound()` ném lỗi đặc biệt để render `not-found.js` (và chèn `noindex`). Bọc nó trong `try/catch` sẽ nuốt mất; dùng `unstable_rethrow` nếu cần.
- **Trích:** "The notFound function throws an error that renders the not-found UI."

## SRC-NEXT-11 · Server Function là endpoint POST công khai: kiểm auth và quyền bên trong

- **Mục:** https://nextjs.org/docs/app/getting-started/mutating-data#what-are-server-functions ; https://nextjs.org/docs/app/guides/data-security#authentication-and-authorization ; https://nextjs.org/docs/app/guides/data-security#built-in-server-actions-security-features
- **Rule:** NX-10
- **Diễn giải:**
  - Server Function gọi được bằng POST trực tiếp, không chỉ qua UI; kể cả action không được import ở đâu cũng có thể bị gọi từ ngoài.
  - Kiểm tra auth ở page **không** bảo vệ action định nghĩa trong page; phải kiểm lại trong action.
  - Ngoài authentication phải kiểm authorization trên đúng tài nguyên (chống IDOR).
  - Action ID mã hoá, không đoán được, và dead code elimination là lớp bảo vệ bổ sung, không thay kiểm quyền.
- **Trích:** "Always verify authentication and authorization inside every Server Function."

## SRC-NEXT-12 · Validate input từ client; trả về đúng dữ liệu cần

- **Mục:** https://nextjs.org/docs/app/guides/data-security#validating-client-input ; https://nextjs.org/docs/app/guides/data-security#controlling-return-values ; https://nextjs.org/docs/app/guides/data-security#data-access-layer
- **Rule:** NX-10, NX-11, NX-17
- **Diễn giải:**
  - Luôn validate input từ client (form data, URL params, header, `searchParams`) vì dễ bị sửa; không dựa `searchParams` để quyết định quyền.
  - Giá trị trả về của Server Action được serialize gửi client: chỉ trả những gì UI cần, không trả bản ghi DB thô.
  - Data Access Layer: gom truy cập dữ liệu và kiểm quyền vào một tầng chỉ chạy server.
  - Dùng zod cụ thể là ví dụ; docs không bắt buộc thư viện. NX-17 "không lộ dữ liệu riêng tư trong metadata" là **kit suy ra từ** nguyên tắc này cùng SRC-NEXT-22 (metadata nằm trong HTML).
- **Trích:** "You should always validate input from client, as they can be easily modified."

## SRC-NEXT-13 · Route Handler, Server Action coi như API public; Proxy chỉ là kiểm tra lạc quan

- **Mục:** https://nextjs.org/docs/app/guides/authentication#route-handlers ; https://nextjs.org/docs/app/guides/authentication#server-actions ; https://nextjs.org/docs/app/guides/authentication#optimistic-checks-with-proxy-optional ; https://nextjs.org/docs/app/guides/authentication#layouts-and-auth-checks
- **Rule:** NX-11, NX-10, NX-14, RE-35
- **Diễn giải:**
  - Route Handler và Server Action phải được xem xét bảo mật như endpoint API public.
  - Proxy (trước là Middleware) chạy trên mọi route kể cả prefetch, nên chỉ đọc session từ cookie (kiểm tra lạc quan), tránh truy vấn DB.
  - Kiểm auth trong layout không đủ: layout không render lại khi điều hướng (Partial Rendering). Kiểm gần nguồn dữ liệu hoặc ở component được hiển thị có điều kiện.
  - RE-35: ẩn/hiện UI theo quyền là hợp lệ (docs có ví dụ leaf component theo role), nhưng kiểm thật phải ở server. Áp cho React thuần (Vite) là **kit suy ra từ** nguyên tắc này.
- **Trích:** "Treat Route Handlers with the same security considerations as public-facing API endpoints"

## SRC-NEXT-14 · Lỗi dự kiến trả về như giá trị; lỗi server bị che ở production

- **Mục:** https://nextjs.org/docs/app/getting-started/error-handling#server-functions ; https://nextjs.org/docs/app/getting-started/error-handling#handling-expected-errors ; https://nextjs.org/docs/app/api-reference/file-conventions/error#errormessage
- **Rule:** NX-12, NX-11, RE-22
- **Diễn giải:**
  - Lỗi dự kiến (validation phía server, request lỗi) xử lý tường minh và trả về client. Trong Server Function: không `throw` cho lỗi dự kiến, trả về như giá trị và hiển thị qua `useActionState`.
  - Lỗi không bắt từ Server Component tới `error.js` ở production chỉ có thông báo chung và `error.digest` để đối chiếu log; ở dev có message gốc.
  - Việc che lỗi này áp cho lỗi render Server Component. Route Handler tự trả `Response`, nên "không lộ lỗi nội bộ" ở handler là **kit suy ra**, docs trang này không nói.
- **Trích:** "For these errors, avoid using try/catch blocks and throw errors. Instead, model expected errors as return values."

## SRC-NEXT-15 · `NEXT_PUBLIC_` được inline vào bundle lúc build

- **Mục:** https://nextjs.org/docs/app/guides/environment-variables#bundling-environment-variables-for-the-browser
- **Rule:** NX-13, SEC-16
- **Diễn giải:**
  - Biến có tiền tố `NEXT_PUBLIC_` được thay bằng giá trị cứng trong JS gửi xuống trình duyệt khi `next build`. Biến không có tiền tố chỉ có ở môi trường Node.js.
  - Sau khi build, giá trị `NEXT_PUBLIC_` không đổi theo môi trường deploy (một image Docker cho nhiều môi trường sẽ giữ giá trị lúc build).
  - Validate env bằng schema (ví dụ `@t3-oss/env-nextjs`) là **kit suy ra**; docs Next không yêu cầu.
- **Trích:** "It will be inlined into any JavaScript sent to the browser."

## SRC-NEXT-16 · Proxy/Middleware: matcher loại trừ static, không dựa một mình vào Proxy

- **Mục:** https://nextjs.org/docs/app/api-reference/file-conventions/proxy#matcher ; https://nextjs.org/docs/app/api-reference/file-conventions/proxy#execution-order ; https://nextjs.org/docs/app/guides/upgrading/version-16#middleware-to-proxy
- **Rule:** NX-14
- **Diễn giải:**
  - Không có matcher thì Proxy chạy trên mọi request, kể cả `_next/static`, `_next/image`, `public/`; nên dùng negative match để loại trừ, nếu không logic auth/redirect có thể chặn CSS/JS/ảnh.
  - Matcher phải là hằng số (phân tích tĩnh lúc build).
  - Server Function không phải route riêng: matcher loại một path cũng bỏ qua Server Function trên path đó. Phải kiểm auth trong từng Server Function, không dựa riêng vào Proxy.
- **Trích:** "Always verify authentication and authorization inside each Server Function rather than relying on Proxy alone."
- **Phạm vi/phiên bản:** Next 16 đổi `middleware.ts` → `proxy.ts` (`middleware` deprecated). Proxy chạy runtime nodejs; muốn edge runtime thì giữ `middleware`. Next ≤15: file là `middleware.ts`, cùng cú pháp matcher (https://nextjs.org/docs/15/app/api-reference/file-conventions/middleware#matcher).

## SRC-NEXT-17 · CVE-2025-29927: bypass Middleware qua header nội bộ

- **Mục:** https://vercel.com/blog/postmortem-on-next-js-middleware-bypass#technical-analysis (chuyển từ https://nextjs.org/blog/cve-2025-29927)
- **Rule:** NX-14
- **Diễn giải:**
  - Header nội bộ `x-middleware-subrequest` từng cho phép bỏ qua Middleware. Bản vá: Next 14.2.25 và 15.2.3 (17–18/3/2025).
  - Bằng chứng thực tế cho NX-14: auth chỉ đặt ở middleware là không đủ, phải kiểm lại ở server action/handler/DAL.
  - Bài blog của Vercel, chỉ diễn giải, không trích.
- **Phạm vi/phiên bản:** Dự án Next 14 < 14.2.25 hoặc 15 < 15.2.3 tự host mà dựa auth vào middleware là lỗ hổng nghiêm trọng.

## SRC-NEXT-18 · Blog "How to Think About Security in Next.js": action nhận đối số tuỳ ý

- **Mục:** https://nextjs.org/blog/security-nextjs-server-components-actions#write ; https://nextjs.org/blog/security-nextjs-server-components-actions#data-access-layer ; https://nextjs.org/blog/security-nextjs-server-components-actions#error-handling
- **Rule:** NX-10, NX-2, NX-11
- **Diễn giải:**
  - `"use server"` mở endpoint: ai có action ID là gọi được với đối số bất kỳ. Mỗi action phải bắt đầu bằng kiểm quyền người gọi và kiểm tính hợp lệ từng đối số; kiểu TypeScript không được ép lúc chạy (zod là một cách).
  - Khuyên dự án mới dùng Data Access Layer chỉ chạy server, mỗi API nhận user hiện tại và kiểm quyền trước khi trả dữ liệu.
  - Production: React không gửi message lỗi server xuống client, chỉ gửi hash.
  - Bài blog (Sebastian Markbåge, 23/10/2023), chỉ diễn giải, không trích.
- **Phạm vi/phiên bản:** Viết thời Next 14; ví dụ `cookies()` đồng bộ trong bài đã lỗi thời từ Next 15.

## SRC-NEXT-19 · i18n: dictionary theo locale tải ở server

- **Mục:** https://nextjs.org/docs/app/guides/internationalization#localization ; https://nextjs.org/docs/app/guides/internationalization#routing-overview
- **Rule:** NX-15, RE-34
- **Diễn giải:**
  - Nội dung dịch nằm trong dictionary theo locale (`en.json`, `nl.json`), tải bằng hàm `getDictionary` chỉ chạy server (`import 'server-only'`), locale lấy từ segment `[lang]`.
  - Chọn locale theo `Accept-Language` và danh sách locale hỗ trợ.
  - next-intl hay quy ước key cụ thể là **kit suy ra**/quy ước dự án; docs Next chỉ nêu pattern chung.
- **Trích:** "Changing displayed content based on the user’s preferred locale, or localization, is not something specific to Next.js."

## SRC-NEXT-20 · Hydration error: nguyên nhân và cách sửa

- **Mục:** https://nextjs.org/docs/messages/react-hydration-error#common-causes ; https://nextjs.org/docs/messages/react-hydration-error#solution-1-using-useeffect-to-run-on-the-client-only ; https://nextjs.org/docs/messages/react-hydration-error#solution-3-using-suppresshydrationwarning
- **Rule:** NX-16, NX-4, NX-19
- **Diễn giải:**
  - Nguyên nhân docs liệt kê: lồng thẻ HTML sai (`<div>` trong `<p>`, `<a>` trong `<a>`), `typeof window !== 'undefined'` trong logic render, API trình duyệt (`window`, `localStorage`) khi render, API phụ thuộc thời gian (`Date()`), extension trình duyệt, CSS-in-JS cấu hình sai, CDN sửa HTML.
  - Sửa: chạy phần chỉ-client trong `useEffect`; tắt SSR cho component bằng `dynamic(..., { ssr: false })`; `suppressHydrationWarning` cho nội dung khác không tránh được (timestamp), chỉ một cấp, không lạm dụng.
- **Trích:** "Using checks like typeof window !== 'undefined' in your rendering logic"
- **Phạm vi/phiên bản:** `Math.random()` và locale/timezone trong NX-16 là **kit suy ra** cùng nhóm "giá trị khác giữa server và client"; docs ghi rõ `Date()`.

## SRC-NEXT-21 · `next/dynamic` với `ssr: false` chỉ trong Client Component

- **Mục:** https://nextjs.org/docs/app/guides/lazy-loading#skipping-ssr ; https://nextjs.org/docs/app/guides/lazy-loading#importing-server-components
- **Rule:** NX-19, RE-30
- **Diễn giải:**
  - Server Component tự code split; lazy loading áp cho Client Component và thư viện import vào client.
  - `ssr: false` chỉ hoạt động trong Client Component; dùng trong Server Component sẽ báo lỗi.
  - Mặc định Client Component lazy vẫn được prerender (SSR); `ssr: false` tắt prerender, dùng cho phần phụ thuộc `window`.
- **Trích:** "ssr: false option is not supported in Server Components. You will see an error if you try to use it in Server Components."
- **Phạm vi/phiên bản:** Docs hiện hành (16.x) báo lỗi; chưa kiểm được lỗi này có từ bản nào. Pages Router không có giới hạn này.

## SRC-NEXT-22 · Metadata chỉ ở Server Component, nằm trong HTML ban đầu

- **Mục:** https://nextjs.org/docs/app/getting-started/metadata-and-og-images ; https://nextjs.org/docs/app/api-reference/functions/generate-metadata#why-generatemetadata-is-server-component-only ; https://nextjs.org/docs/app/api-reference/functions/generate-metadata#generatemetadata-function
- **Rule:** NX-17
- **Diễn giải:**
  - Metadata API (object `metadata` tĩnh, hàm `generateMetadata`, file convention favicon/OG) phục vụ SEO và chia sẻ.
  - `metadata`/`generateMetadata` chỉ hỗ trợ trong Server Component; được resolve trên server và đưa vào HTML phản hồi đầu tiên, nên mọi giá trị trong metadata là công khai với người xem trang.
  - `fetch` trong `generateMetadata` được memo hoá với page/layout cùng request.
  - "Page public phải có metadata" là **kit suy ra**; docs không bắt buộc.
- **Trích:** "This allows Next.js to include the metadata in the initial HTML response."

## SRC-NEXT-23 · `next/image`: width/height, `fill` + `sizes`, `remotePatterns`

- **Mục:** https://nextjs.org/docs/app/api-reference/components/image#width-and-height ; https://nextjs.org/docs/app/api-reference/components/image#sizes ; https://nextjs.org/docs/app/api-reference/components/image#remotepatterns ; https://nextjs.org/docs/app/guides/upgrading/version-16#imagesdomains-configuration-deprecated
- **Rule:** NX-18
- **Diễn giải:**
  - Bắt buộc `width` và `height`, **trừ khi** ảnh import tĩnh (tự suy ra kích thước) hoặc dùng `fill`. Không biết kích thước thì dùng `fill`.
  - Nên có `sizes` khi dùng `fill` hoặc CSS làm ảnh responsive; thiếu `sizes` thì trình duyệt coi ảnh rộng 100vw và tải ảnh quá lớn.
  - Ảnh URL ngoài phải khai `images.remotePatterns`; `images.domains` deprecated (Next 16 ghi rõ), dùng `remotePatterns`.
- **Trích:** "If sizes is missing, the browser assumes the image will be as wide as the viewport (100vw)."
- **Phạm vi/phiên bản:** Next 16 đổi một số default của `next/image` (`minimumCacheTTL`, `qualities`, `imageSizes`, chặn IP local); xem mục `nextimage-changes` của upgrade guide v16.

## SRC-NEXT-24 · `next/link` cho điều hướng nội bộ; `next/font` tự host font

- **Mục:** https://nextjs.org/docs/app/api-reference/components/link ; https://nextjs.org/docs/app/api-reference/components/font ; https://nextjs.org/docs/app/getting-started/fonts#google-fonts
- **Rule:** NX-18
- **Diễn giải:**
  - `<Link>` mở rộng `<a>`, prefetch và điều hướng phía client; là cách chính để chuyển route.
  - `next/font` tự host font (kể cả Google Fonts tải lúc build), trình duyệt không gửi request tới Google, không layout shift.
- **Trích:** "It is the primary way to navigate between routes in Next.js."

## SRC-NEXT-25 · Pages Router: props của `getServerSideProps`/`getStaticProps` hiện trong HTML

- **Mục:** https://nextjs.org/docs/pages/building-your-application/data-fetching/get-server-side-props#behavior ; https://nextjs.org/docs/pages/building-your-application/data-fetching/get-static-props
- **Rule:** NX-20
- **Diễn giải:**
  - Props truyền cho page component xem được ở client trong HTML ban đầu (để hydrate). Không truyền thông tin nhạy cảm qua props.
  - Code trong `getServerSideProps`/`getStaticProps` chỉ chạy server và bị loại khỏi bundle, nên gọi DB trực tiếp được; chỉ **giá trị trả về** là lộ.
- **Trích:** "Make sure that you don't pass any sensitive information that shouldn't be available on the client in props."
- **Phạm vi/phiên bản:** Chỉ Pages Router.

## SRC-NEXT-26 · Pages API routes: API public, kiểm `req.method`

- **Mục:** https://nextjs.org/docs/pages/building-your-application/routing/api-routes ; https://nextjs.org/docs/pages/building-your-application/routing/api-routes#http-methods
- **Rule:** NX-21
- **Diễn giải:**
  - API routes là cách dựng API public. Một handler nhận mọi method; phân nhánh bằng `req.method`.
  - Không đặt CORS header thì mặc định chỉ same-origin.
  - Auth và validate trong API route là **kit suy ra** (docs trang này không nói về auth); xem SRC-NEXT-13 cho App Router.
- **Trích:** "API routes provide a solution to build a public API with Next.js."
- **Phạm vi/phiên bản:** Pages Router. Route Handler của App Router tự trả 405 cho method không export (SRC-NEXT-27), khác API route phải tự kiểm.

## SRC-NEXT-27 · Route Handler: method được hỗ trợ, cache mặc định

- **Mục:** https://nextjs.org/docs/app/getting-started/route-handlers#supported-http-methods ; https://nextjs.org/docs/app/getting-started/route-handlers#caching
- **Rule:** NX-11, NX-6
- **Diễn giải:**
  - Route Handler hỗ trợ GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS; method không hỗ trợ trả 405.
  - Docs hiện hành: Route Handler không cache mặc định; chỉ GET có thể opt in (`dynamic = 'force-static'`).
- **Trích:** "Route Handlers are not cached by default. You can, however, opt into caching for GET methods."
- **Phạm vi/phiên bản:** Next 15+. Next 14 ngược lại: GET cache mặc định (SRC-NEXT-5).

## SRC-NEXT-28 · State tìm kiếm/lọc trong URL search params

- **Mục:** https://nextjs.org/learn/dashboard-app/adding-search-and-pagination#why-use-url-search-params ; https://nextjs.org/docs/app/api-reference/functions/use-search-params#prerendering
- **Rule:** RE-17
- **Diễn giải:**
  - Khoá Learn chính thức của Next: đặt state tìm kiếm/lọc trong URL search params để URL bookmark/chia sẻ được, server đọc được khi render.
  - `useSearchParams` là hook của Client Component. Route prerender thì bọc component dùng nó trong `<Suspense>` để phần trên vẫn được prerender.
  - Khoá Learn chưa xác minh license, chỉ diễn giải; áp sang React thuần là **kit suy ra**.
- **Phạm vi/phiên bản:** App Router.
