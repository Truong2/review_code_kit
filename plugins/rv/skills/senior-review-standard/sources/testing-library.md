# Testing Library docs

- **Loại:** docs chính thức (DOM Testing Library / React Testing Library)
- **Tác giả/đơn vị:** Kent C. Dodds và cộng đồng Testing Library
- **License:** MIT
- **Phiên bản đối chiếu:** docs hiện hành trên testing-library.com lúc đọc (không gắn số phiên bản)
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://testing-library.com/docs/

## SRC-RTL-1 · Guiding Principles: test giống cách phần mềm được dùng

- **Mục:** https://testing-library.com/docs/guiding-principles
- **Rule:** TST-9, TST-5
- **Diễn giải:**
  - Nguyên tắc cốt lõi: test càng giống cách người dùng dùng phần mềm thì càng đáng tin.
  - Tiện ích render/query nên làm việc với **DOM node**, không với component instance; API nên giúp test component theo cách người dùng tương tác.
  - Hệ quả (kit suy ra): test dựa vào state nội bộ, tên class CSS hay cấu trúc DOM lồng nhau là test chi tiết cài đặt, vỡ khi refactor dù hành vi không đổi.
- **Trích:** "The more your tests resemble the way your software is used, the more confidence they can give you."

## SRC-RTL-2 · Thứ tự ưu tiên query: role, label, text trước; test id là đường lui cuối

- **Mục:** https://testing-library.com/docs/queries/about#priority
- **Rule:** TST-9
- **Diễn giải:**
  - Ưu tiên query ai cũng tiếp cận được: `getByRole` (lựa chọn hàng đầu cho hầu hết trường hợp), `getByLabelText`, `getByPlaceholderText`, `getByText`, `getByDisplayValue`.
  - Kế đến là query ngữ nghĩa: `getByAltText`, `getByTitle`.
  - `getByTestId` là **đường lui cuối** khi không khớp được bằng role/text/label (ví dụ text động); người dùng không thấy hay nghe được thuộc tính này.
  - Mục *Manual Queries*: dùng `querySelector` theo class/id **không được khuyến nghị** vì người dùng không thấy chúng; cần đường lui thì dùng test id.
  - Như vậy `data-testid` là ngoại lệ được chấp nhận, không phải vi phạm TST-9; `container.querySelector('.btn-primary')` là vi phạm.
- **Trích:** "getByRole … should be your top preference for just about everything."

## SRC-RTL-3 · Chờ xuất hiện/biến mất và kiểm phần tử vắng mặt

- **Mục:** https://testing-library.com/docs/guide-disappearance
- **Rule:** TST-10, TST-7
- **Diễn giải:**
  - Chờ phần tử xuất hiện sau thao tác async: dùng query `findBy…` hoặc `waitFor` (`#waiting-for-appearance`). `findBy` reject sau timeout mặc định 1000ms (trang queries/about).
  - Chờ biến mất (ví dụ spinner loading): `waitForElementToBeRemoved` (`#waiting-for-disappearance`).
  - Kiểm phần tử **không** có mặt: dùng `queryBy…` (trả `null`) vì `getBy…` ném lỗi khi không tìm thấy (`#asserting-elements-are-not-present`).
  - Đây là công cụ để viết test cho loading/empty/error state và quyền hiển thị (TST-10). Việc **bắt buộc** có các test đó khi SRS yêu cầu là kit suy ra; Testing Library không quy định phạm vi test. Dùng `findBy`/`waitFor` thay `setTimeout` thật giúp tránh test chập chờn (TST-7, kit suy ra).
- **Trích:** "the standard getBy methods throw an error when they can't find an element"
