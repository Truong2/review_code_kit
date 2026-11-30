# React docs (react.dev)

- **Loại:** docs chính thức
- **Tác giả/đơn vị:** Meta, React team (repo reactjs/react.dev)
- **License:** CC BY 4.0 (LICENSE-DOCS.md của reactjs/react.dev; code mẫu MIT)
- **Phiên bản đối chiếu:** React 19 (react.dev hiện hành), React Compiler bản stable (hỗ trợ React 17, 18, 19)
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://react.dev

## SRC-REACT-1 · Rules of Hooks: chỉ gọi Hook ở cấp cao nhất

- **Mục:** https://react.dev/reference/rules/rules-of-hooks#only-call-hooks-at-the-top-level
- **Rule:** RE-6
- **Diễn giải:**
  - Hook (hàm bắt đầu bằng `use`) chỉ gọi ở cấp cao nhất của function component hoặc custom Hook, **trước mọi early return**.
  - Docs cấm gọi Hook trong điều kiện, vòng lặp, sau `return` có điều kiện, trong event handler, trong class component, trong hàm truyền cho `useMemo`/`useReducer`/`useEffect`, trong `try/catch/finally`.
  - Docs khuyên dùng `eslint-plugin-react-hooks` để bắt lỗi này.
- **Trích:** "Don’t call Hooks inside loops, conditions, nested functions, or try/catch/finally blocks."
- **Phạm vi/phiên bản:** Áp cho mọi phiên bản có Hook. Ngoại lệ: API `use` (React 19) **không phải Hook** và được gọi trong `if`/vòng lặp (https://react.dev/reference/react/use#use-promise). Gọi `use` có điều kiện không vi phạm RE-6.

## SRC-REACT-2 · Dependency của Effect phải khớp code, không tắt linter

- **Mục:** https://react.dev/reference/react/useEffect#specifying-reactive-dependencies ; https://react.dev/learn/removing-effect-dependencies#to-change-the-dependencies-change-the-code
- **Rule:** RE-7
- **Diễn giải:**
  - Mọi giá trị reactive (props, state, biến/hàm khai báo trong thân component) mà Effect đọc phải nằm trong dependency array. Không "chọn" dependency được, danh sách do code quyết định.
  - Muốn bỏ một dependency thì phải đổi code để chứng minh nó không reactive (đưa ra ngoài component, đưa vào trong Effect, dùng updater function, Effect Event), không tắt `react-hooks/exhaustive-deps`.
  - Tắt linter là "nói dối" React về dependency, dẫn tới bug stale closure khó tìm.
- **Trích:** "By suppressing the linter, you “lie” to React about the values your Effect depends on."
- **Phạm vi/phiên bản:** Mọi phiên bản. Docs giới thiệu Effect Event (`useEffectEvent`) là cách hợp lệ để đọc giá trị mới nhất mà không thêm dependency; reviewer không coi đó là "né deps".

## SRC-REACT-3 · Effect cần cleanup: disconnect, unsubscribe, cancel/ignore fetch

- **Mục:** https://react.dev/learn/synchronizing-with-effects#how-to-write-an-effect ; https://react.dev/learn/synchronizing-with-effects#subscribing-to-events ; https://react.dev/learn/synchronizing-with-effects#fetching-data
- **Rule:** RE-8
- **Diễn giải:**
  - Effect nào bắt đầu một việc cần dừng thì phải trả cleanup: connect ↔ disconnect, subscribe ↔ unsubscribe, fetch ↔ abort hoặc bỏ qua kết quả (`ignore` flag).
  - React gọi cleanup trước mỗi lần Effect chạy lại và khi unmount. Ở dev (Strict Mode) Effect chạy setup → cleanup → setup để lộ thiếu cleanup.
  - Với fetch: không "huỷ" được request đã gửi, nhưng cleanup phải đảm bảo response cũ không ghi đè state (ví dụ đổi `userId` từ Alice sang Bob).
- **Trích:** "“connect” needs “disconnect”, “subscribe” needs “unsubscribe”, and “fetch” needs either “cancel” or “ignore”."
- **Phạm vi/phiên bản:** Mọi phiên bản. Hành vi chạy Effect hai lần chỉ có ở development + Strict Mode (React 18+).

## SRC-REACT-4 · Fetch trong Effect: race condition, nên dùng thư viện/framework

- **Mục:** https://react.dev/learn/you-might-not-need-an-effect#fetching-data
- **Rule:** RE-8, RE-3, RE-13
- **Diễn giải:**
  - Fetch trong Effect là hợp lệ (đồng bộ với mạng khi component hiển thị) nhưng phải có cleanup bỏ response cũ, nếu không gõ nhanh "hell" → "hello" có thể hiển thị kết quả sai thứ tự.
  - Docs khuyên tách logic fetch vào custom Hook hoặc dùng cơ chế fetch của framework/thư viện có cache, khử trùng request.
  - RE-3 (chỉ gọi API qua tầng service) và RE-13 là **kit suy ra từ** lời khuyên "đưa fetch ra khỏi component"; docs không nói về interceptor hay tầng service cụ thể.
- **Trích:** "To fix the race condition, you need to add a cleanup function to ignore stale responses"

## SRC-REACT-5 · Không dùng Effect cho dữ liệu dẫn xuất: tính khi render

- **Mục:** https://react.dev/learn/you-might-not-need-an-effect#updating-state-based-on-props-or-state ; https://react.dev/learn/you-might-not-need-an-effect#caching-expensive-calculations
- **Rule:** RE-9, RE-14
- **Diễn giải:**
  - Giá trị tính được từ props/state (ví dụ `fullName = first + last`) không đưa vào state và không cập nhật bằng Effect: tốn một lượt render với giá trị cũ rồi render lại.
  - Tính trực tiếp khi render. Nếu tính toán nặng thì bọc `useMemo`.
- **Trích:** "When something can be calculated from the existing props or state, don’t put it in state. Instead, calculate it during rendering."
- **Phạm vi/phiên bản:** Docs ghi React Compiler có thể tự memo hoá phép tính nặng, giảm nhu cầu `useMemo` thủ công.

## SRC-REACT-6 · Logic do sự kiện người dùng đặt trong event handler

- **Mục:** https://react.dev/learn/you-might-not-need-an-effect#sharing-logic-between-event-handlers ; https://react.dev/learn/you-might-not-need-an-effect#sending-a-post-request ; https://react.dev/learn/separating-events-from-effects#event-handlers-run-in-response-to-specific-interactions
- **Rule:** RE-10
- **Diễn giải:**
  - Câu hỏi docs đặt ra: code chạy *vì sao*? Chạy vì người dùng bấm nút thì đặt trong handler; chỉ chạy vì component hiển thị thì mới là Effect.
  - Ví dụ docs: thông báo "đã thêm vào giỏ" đặt trong Effect phụ thuộc `product` sẽ hiện lại mỗi lần reload trang. POST khi submit form thuộc handler.
- **Trích:** "Use Effects only for code that should run because the component was displayed to the user."

## SRC-REACT-7 · Object/hàm tạo khi render làm Effect chạy lại liên tục

- **Mục:** https://react.dev/reference/react/useEffect#removing-unnecessary-object-dependencies ; https://react.dev/learn/removing-effect-dependencies#does-some-reactive-value-change-unintentionally ; https://react.dev/reference/react/useEffect#my-effect-keeps-re-running-in-an-infinite-cycle
- **Rule:** RE-11, RE-7
- **Diễn giải:**
  - Object/hàm tạo mới mỗi render luôn khác tham chiếu, nên Effect phụ thuộc vào nó chạy lại sau mỗi lần render. Nếu Effect lại set state thì thành vòng lặp vô hạn.
  - Cách docs khuyên: tạo object/hàm **bên trong** Effect, đưa ra ngoài component, hoặc chỉ phụ thuộc vào giá trị primitive. `useMemo`/`useCallback` là cách khác nhưng docs ưu tiên bỏ dependency.
- **Trích:** "Avoid using an object created during rendering as a dependency. Instead, create the object inside the Effect"

## SRC-REACT-8 · Prop object/hàm mới mỗi render vô hiệu hoá `memo`

- **Mục:** https://react.dev/reference/react/memo#minimizing-props-changes ; https://react.dev/reference/react/memo#should-you-add-memo-everywhere
- **Rule:** RE-11, RE-28
- **Diễn giải:**
  - `memo` chỉ bỏ qua render khi mọi prop bằng nhau theo `Object.is`. Prop là object literal hay hàm khai báo trong thân component thì luôn khác, `memo` vô dụng.
  - `memo` chỉ đáng dùng khi component render lại thường xuyên với cùng props và render tốn kém. `memo` là tối ưu hiệu năng, không phải đảm bảo ngữ nghĩa.
- **Trích:** "Optimizing with memo is only valuable when your component re-renders often with the same exact props, and its re-rendering logic is expensive."
- **Phạm vi/phiên bản:** Docs ghi React Compiler tự áp tương đương `memo` cho mọi component.

## SRC-REACT-9 · Tránh state dư thừa và trùng lặp; không mirror props vào state

- **Mục:** https://react.dev/learn/choosing-the-state-structure#avoid-redundant-state ; https://react.dev/learn/choosing-the-state-structure#don-t-mirror-props-in-state ; https://react.dev/learn/choosing-the-state-structure#avoid-duplication-in-state
- **Rule:** RE-14, RE-13
- **Diễn giải:**
  - Thông tin tính được từ props/state hiện có khi render thì không lưu thành state riêng.
  - Copy prop vào state (`useState(props.color)`) làm state không cập nhật khi parent truyền giá trị mới. Docs chỉ chấp nhận khi cố ý bỏ qua mọi cập nhật của prop, và quy ước đặt tên prop bắt đầu bằng `initial` hoặc `default`.
  - Trùng lặp (lưu cả object đã chọn lẫn danh sách) dễ lệch nhau; lưu id thay vì object.
  - RE-13 (không copy server state vào store/`useState`) là **kit suy ra từ** nguyên tắc "không mirror/không trùng lặp" này cùng SRC-TANSTACK-7.
- **Trích:** "you should not put that information into that component’s state."

## SRC-REACT-10 · Chia sẻ state: nâng lên parent chung gần nhất

- **Mục:** https://react.dev/learn/sharing-state-between-components#lifting-state-up-by-example ; https://react.dev/learn/thinking-in-react#step-4-identify-where-your-state-should-live
- **Rule:** RE-12
- **Diễn giải:**
  - Hai component cần state thay đổi cùng nhau: bỏ state ở cả hai, chuyển lên parent chung gần nhất, truyền xuống qua props.
  - Thinking in React bước 4: tìm component chung gần nhất của mọi component dùng state đó để đặt state.
  - Thứ tự "local → parent → feature → global store" trong RE-12 là **kit suy ra từ** nguyên tắc này; docs không nhắc store toàn cục.
- **Trích:** "remove state from both of them, move it to their closest common parent, and then pass it down to them via props."

## SRC-REACT-11 · Trước khi dùng context, hãy thử props hoặc children

- **Mục:** https://react.dev/learn/passing-data-deeply-with-context#before-you-use-context
- **Rule:** RE-12
- **Diễn giải:**
  - Context dễ bị lạm dụng. Truyền props qua vài tầng là bình thường và làm luồng dữ liệu rõ ràng.
  - Nếu phải truyền qua nhiều tầng không dùng dữ liệu, thường là thiếu tách component (truyền JSX qua `children`).
- **Trích:** "Before you use context, try passing props or passing JSX as children."

## SRC-REACT-12 · Không mutate state: tạo object/array mới

- **Mục:** https://react.dev/learn/updating-objects-in-state#treat-state-as-read-only ; https://react.dev/learn/updating-arrays-in-state#updating-arrays-without-mutation ; https://react.dev/reference/rules/components-and-hooks-must-be-pure#state
- **Rule:** RE-15
- **Diễn giải:**
  - State object/array coi như bất biến. Sửa trực tiếp (`obj.x = …`, `arr.push`, `arr[0] = …`) rồi `setState(cùng tham chiếu)` thì React không biết có thay đổi, UI không cập nhật.
  - Dùng spread, `map`, `filter`, `concat`/`[...arr]` để tạo bản mới; Immer là lựa chọn được docs nêu cho cập nhật lồng sâu.
- **Trích:** "Instead of mutating them, you should always replace them."
- **Phạm vi/phiên bản:** Ngoại lệ docs nêu: được mutate giá trị **tạo cục bộ trong lần render đó** (local mutation). Draft của Immer cũng được "mutate".

## SRC-REACT-13 · `key` ổn định, duy nhất; không dùng index cho list thay đổi

- **Mục:** https://react.dev/learn/rendering-lists#rules-of-keys ; https://react.dev/learn/rendering-lists#where-to-get-your-key
- **Rule:** RE-27
- **Diễn giải:**
  - Key phải duy nhất giữa các anh em và không đổi giữa các lần render. Lấy từ id của dữ liệu (DB) hoặc tạo một lần khi tạo item (`crypto.randomUUID()`, counter).
  - Index làm key gây bug khi item được chèn, xoá, sắp xếp lại. Key sinh khi render (`Math.random()`) làm mọi item bị tạo lại và mất input của người dùng.
- **Trích:** "Index as a key often leads to subtle and confusing bugs."
- **Phạm vi/phiên bản:** Docs không cấm index tuyệt đối; lỗi xuất hiện khi thứ tự có thể đổi. List tĩnh không bao giờ đổi thứ tự thì index không gây bug.

## SRC-REACT-14 · `key` quyết định giữ hay reset state; reset form bằng key

- **Mục:** https://react.dev/learn/preserving-and-resetting-state#option-2-resetting-state-with-a-key ; https://react.dev/learn/preserving-and-resetting-state#resetting-a-form-with-a-key ; https://react.dev/learn/you-might-not-need-an-effect#resetting-all-state-when-a-prop-changes
- **Rule:** RE-27, RE-26
- **Diễn giải:**
  - React gắn state theo vị trí trong cây; `key` khác thì React coi là component khác và tạo lại từ đầu, kể cả state con.
  - Muốn reset toàn bộ state khi đổi bản ghi (ví dụ form sửa chuyển từ user A sang B): truyền `key={id}` thay vì Effect reset từng state.
  - Áp vào RE-26 là **kit suy ra**: form sửa đổi bản ghi mà không reset/key sẽ giữ giá trị của bản ghi cũ.
- **Trích:** "Specifying a key tells React to use the key itself as part of the position, instead of their order within the parent."

## SRC-REACT-15 · `useMemo`/`useCallback` chỉ đáng dùng trong vài trường hợp

- **Mục:** https://react.dev/reference/react/useMemo#should-you-add-usememo-everywhere ; https://react.dev/reference/react/useCallback#should-you-add-usecallback-everywhere
- **Rule:** RE-28
- **Diễn giải:**
  - `useMemo` có ích khi: phép tính chậm rõ rệt và deps ít đổi; giá trị truyền làm prop cho component bọc `memo`; giá trị là dependency của Hook khác (`useEffect`, `useMemo`).
  - Ngoài các trường hợp đó thì không có lợi ích; cũng không gây hại đáng kể, nhưng làm code khó đọc. Code không chạy đúng nếu thiếu `useMemo` là có bug khác cần sửa trước.
- **Trích:** "There is no benefit to wrapping a calculation in useMemo in other cases."
- **Phạm vi/phiên bản:** Docs nói thêm memo hoá thường không cần với app có tương tác thô (đổi trang/section), có ích hơn với app tương tác chi tiết (editor vẽ). Docs **không** coi `useMemo` thừa là lỗi, nên RE-28 chỉ ở mức 💡 là hợp lý.

## SRC-REACT-16 · React Compiler: memo hoá tự động, giữ memo cũ

- **Mục:** https://react.dev/learn/react-compiler/introduction#what-should-i-do-about-usememo-usecallback-and-reactmemo ; https://react.dev/learn/react-compiler/introduction#what-does-react-compiler-do
- **Rule:** RE-28, RE-11
- **Diễn giải:**
  - Compiler tự memo hoá giá trị, hàm và component dựa trên phân tích tĩnh, thường chính xác bằng hoặc hơn memo viết tay.
  - `useMemo`/`useCallback` vẫn dùng được làm escape hatch, điển hình khi giá trị memo hoá là dependency của Effect (giữ Effect không chạy lại).
  - Với code có sẵn: docs khuyên giữ memo cũ (bỏ đi có thể đổi output biên dịch) hoặc test kỹ trước khi bỏ.
- **Trích:** "The useMemo and useCallback hooks can continue to be used with React Compiler as an escape hatch"
- **Phạm vi/phiên bản:** Compiler stable, hỗ trợ React 17/18/19 (option `target: '17' | '18'` cần gói `react-compiler-runtime`, theo https://react.dev/reference/react-compiler/target). Khi dự án bật Compiler: không đòi thêm memo (RE-28) và **cũng không đòi xoá memo có sẵn**. Với RE-11, docs vẫn coi `useMemo` là escape hatch hợp lệ cho dependency của Effect; kit không suy ra Compiler tự loại bỏ mọi lỗi RE-11.

## SRC-REACT-17 · Tách component theo một trách nhiệm; dữ liệu xuống qua props, sự kiện lên qua callback

- **Mục:** https://react.dev/learn/thinking-in-react#step-1-break-the-ui-into-a-component-hierarchy ; https://react.dev/learn/thinking-in-react#step-2-build-a-static-version-in-react ; https://react.dev/learn/thinking-in-react#step-5-add-inverse-data-flow
- **Rule:** RE-5, RE-1, RE-2
- **Diễn giải:**
  - Thinking in React dùng nguyên tắc tách mối quan tâm: một component lý tưởng chỉ lo một việc; lớn dần thì tách thành component con.
  - Component trình bày nhận dữ liệu qua props; cập nhật state đi ngược lên qua callback mà parent truyền xuống.
  - Ngưỡng "~250 dòng" (RE-5), "page chỉ compose" (RE-1) và "component trình bày không gọi API" (RE-2) là **kit suy ra từ** nguyên tắc này; docs không đặt ngưỡng số dòng.
- **Trích:** "a component should ideally only be concerned with one thing. If it ends up growing, it should be decomposed into smaller subcomponents."

## SRC-REACT-18 · Custom Hook: gói Effect/logic dùng chung, chia sẻ logic chứ không chia sẻ state

- **Mục:** https://react.dev/learn/reusing-logic-with-custom-hooks#when-to-use-custom-hooks ; https://react.dev/learn/reusing-logic-with-custom-hooks#custom-hooks-let-you-share-stateful-logic-not-state-itself ; https://react.dev/reference/react/useEffect#wrapping-effects-in-custom-hooks
- **Rule:** RE-1, RE-3, RE-4
- **Diễn giải:**
  - Khi viết Effect, cân nhắc gói vào custom Hook (ví dụ `useData(url)`) để nói rõ ý định và luồng dữ liệu; component chỉ gọi Hook.
  - Không cần tách Hook cho mọi đoạn trùng nhỏ (ví dụ bọc một `useState`).
  - RE-4 (dùng hook/component dùng chung của dự án) và RE-3 là **kit suy ra từ** lời khuyên tái dùng logic qua custom Hook; docs không nói về quy ước dự án.
- **Trích:** "whenever you write an Effect, consider whether it would be clearer to also wrap it in a custom Hook."

## SRC-REACT-19 · `lazy` + `Suspense` để tách code component

- **Mục:** https://react.dev/reference/react/lazy#suspense-for-code-splitting ; https://react.dev/reference/react/lazy#my-lazy-components-state-gets-reset-unexpectedly
- **Rule:** RE-30
- **Diễn giải:**
  - `lazy(() => import(...))` hoãn tải code component tới lần render đầu; bọc `Suspense` để hiện fallback khi đang tải.
  - Khai báo `lazy` ở cấp module, không khai báo trong component (mỗi render tạo component mới, mất state).
  - "Không import cả thư viện cho một hàm" là **kit suy ra**; trang `lazy` không nói về tree-shaking.
- **Trích:** "lazy lets you defer loading component’s code until it is rendered for the first time."

## SRC-REACT-20 · `dangerouslySetInnerHTML` với HTML không tin cậy là XSS

- **Mục:** https://react.dev/reference/react-dom/components/common#dangerously-setting-the-inner-html
- **Rule:** SEC-17
- **Diễn giải:**
  - `dangerouslySetInnerHTML` ghi đè `innerHTML`. HTML dựa trên dữ liệu người dùng mà không sanitize thì dễ thành XSS.
  - Nếu site bật Trusted Types: truyền `TrustedHTML` từ policy; policy vẫn phải sanitize đầu vào.
- **Trích:** "Unless the markup is coming from a completely trusted source, it is trivial to introduce an XSS vulnerability this way."
- **Phạm vi/phiên bản:** Mô tả `TrustedHTML` lấy từ docs hiện hành; không kiểm được từ bản React nào.

## SRC-REACT-21 · Prop từ Server Component sang Client Component phải serialize được

- **Mục:** https://react.dev/reference/rsc/use-client#serializable-types
- **Rule:** NX-3
- **Diễn giải:**
  - Prop từ Server sang Client Component phải thuộc kiểu serialize được: primitive, `Array`/`Map`/`Set`/TypedArray, **`Date`**, plain object, JSX, Promise, và **hàm là Server Function** (`'use server'`).
  - Không hỗ trợ: hàm thường (không phải Server Function), class, instance của class (ngoài built-in kể trên), object prototype `null`, Symbol không đăng ký toàn cục.
- **Trích:** "Prop values passed from a Server Component to Client Component must be serializable."
- **Phạm vi/phiên bản:** React Server Components (React 19, Next App Router). `Date` **là** kiểu hợp lệ theo docs. Hàm Server Function truyền được.

## SRC-REACT-22 · Render server và client phải giống nhau (hydration)

- **Mục:** https://react.dev/reference/react/useEffect#displaying-different-content-on-the-server-and-the-client ; https://react.dev/reference/rsc/use-client#using-client-apis
- **Rule:** NX-16, NX-4
- **Diễn giải:**
  - Khi server render, output render đầu ở client phải giống hệt HTML server để hydrate.
  - Cần nội dung chỉ có ở client (ví dụ đọc `localStorage`): render giống server trước, rồi đổi trong Effect (cờ `didMount`). Docs nhắc người dùng sẽ thấy nội dung ban đầu một lúc.
  - Component dùng API trình duyệt (DOM, storage…) phải là Client Component.
- **Trích:** "for hydration to work, your initial render output must be identical on the client and the server."

## SRC-REACT-23 · Input cần `<label>` liên kết

- **Mục:** https://react.dev/reference/react-dom/components/input#providing-a-label-for-an-input
- **Rule:** RE-33
- **Diễn giải:**
  - Đặt `<input>` trong `<label>` hoặc liên kết qua `htmlFor`/`id` (docs gợi ý `useId`). Bấm label thì focus input, screen reader đọc label khi focus.
- **Trích:** "It’s also essential for accessibility: a screen reader will announce the label caption when the user focuses the associated input."
