# Zustand docs

- **Loại:** docs chính thức
- **Tác giả/đơn vị:** Poimandres (pmndrs), repo pmndrs/zustand
- **License:** MIT (LICENSE của pmndrs/zustand; docs nằm trong repo)
- **Phiên bản đối chiếu:** Zustand v5 (docs zustand.docs.pmnd.rs + README nhánh main)
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://zustand.docs.pmnd.rs

## SRC-ZUSTAND-1 · Chọn state bằng selector; lấy cả store thì render lại mỗi lần store đổi

- **Mục:** https://zustand.docs.pmnd.rs/learn/getting-started/introduction#then-bind-your-components-and-thats-it ; https://github.com/pmndrs/zustand#fetching-everything
- **Rule:** RE-16
- **Diễn giải:**
  - Gọi hook với selector (`useBear((s) => s.bears)`): component chỉ render lại khi phần được chọn đổi.
  - Gọi hook không selector (lấy cả store) thì component cập nhật ở **mọi** thay đổi state.
- **Trích:** "Select your state and the consuming component will re-render when that state changes."

## SRC-ZUSTAND-2 · Selector trả object/array: `useShallow`; v5 có thể lặp vô hạn

- **Mục:** https://zustand.docs.pmnd.rs/learn/guides/prevent-rerenders-with-use-shallow#prevent-rerenders-with-useshallow ; https://zustand.docs.pmnd.rs/reference/hooks/use-shallow#i-get-maximum-update-depth-exceeded-when-reading-multiple-values-from-the-store ; https://github.com/pmndrs/zustand#selecting-multiple-state-slices
- **Rule:** RE-16
- **Diễn giải:**
  - Selector so sánh bằng `Object.is`. Selector dựng object/array mới (`(s) => ({ a: s.a, b: s.b })`) luôn khác tham chiếu.
  - Bọc bằng `useShallow` để so sánh nông; hoặc gọi nhiều selector trả giá trị đơn.
  - Từ v5: selector trả tham chiếu mới mỗi render có thể gây vòng cập nhật vô hạn ("Maximum update depth exceeded"), không chỉ render thừa.
- **Trích:** "Since v5, selectors that return a new reference on every render can trigger infinite update loops"
- **Phạm vi/phiên bản:** v4: chỉ render thừa (có thể truyền `shallow` làm equality fn). v5: lỗi runtime; mức 🟡 của RE-16 thấp so với hậu quả ở v5.
