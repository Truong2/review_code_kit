# WAI-ARIA Authoring Practices Guide (APG), Using ARIA, WCAG 2.2

- **Loại:** chuẩn/hướng dẫn W3C
- **Tác giả/đơn vị:** W3C Web Accessibility Initiative (WAI)
- **License:** APG và Using ARIA: W3C Software and Document License (permissive). WCAG 2.2: W3C Document License (cho phép trích dẫn kèm ghi nguồn).
- **Phiên bản đối chiếu:** WCAG 2.2 (W3C Recommendation 12/12/2024); APG bản web hiện hành; Using ARIA (W3C Note)
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://www.w3.org/WAI/ARIA/apg/

## SRC-ARIA-1 · No ARIA is better than bad ARIA: role là một lời hứa

- **Mục:** https://www.w3.org/WAI/ARIA/apg/practices/read-me-first/#noariaisbetterthanbadaria
- **Rule:** RE-33
- **Diễn giải:**
  - Thêm `role="button"` vào `<div>` là cam kết đã tự viết đủ hành vi bàn phím của nút. ARIA role không làm trình duyệt cấp hành vi bàn phím hay style như phần tử HTML gốc.
  - ARIA sai làm trải nghiệm của người dùng screen reader sai lệch nghiêm trọng.
- **Trích:** "Unlike HTML input elements, ARIA roles do not cause browsers to provide keyboard behaviors or styling."

## SRC-ARIA-2 · Quy tắc thứ nhất của ARIA: dùng phần tử HTML gốc

- **Mục:** https://www.w3.org/TR/using-aria/#firstrule
- **Rule:** RE-33
- **Diễn giải:**
  - Có phần tử/thuộc tính HTML gốc mang đúng ngữ nghĩa và hành vi thì dùng nó, không tái dụng phần tử khác rồi gắn ARIA.
  - Ngoại lệ tài liệu nêu: tính năng HTML chưa được hỗ trợ hoặc không hỗ trợ accessibility, hoặc ràng buộc thiết kế không style được phần tử gốc. `div onClick` có đủ `role`, `tabIndex`, xử lý Enter/Space không vi phạm WCAG nhưng vẫn trái quy tắc này.
- **Trích:** "If you can use a native HTML element [HTML] or attribute with the semantics and behavior you require already built in"

## SRC-ARIA-3 · Button pattern: Enter và Space kích hoạt; nhãn của nút

- **Mục:** https://www.w3.org/WAI/ARIA/apg/patterns/button/#keyboardinteraction ; https://www.w3.org/WAI/ARIA/apg/patterns/button/#wai-ariaroles,states,andproperties
- **Rule:** RE-33
- **Diễn giải:**
  - Nút đang focus phải kích hoạt bằng Space và Enter; focus sau khi bấm theo loại hành động (mở dialog thì vào dialog, đóng thì về nút mở).
  - Nút phải có accessible label: mặc định tính từ nội dung chữ, hoặc cấp qua `aria-labelledby`/`aria-label`. Icon button không có chữ vì thế cần `aria-label` (kit suy ra từ mục này).
- **Trích:** "Space: Activates the button."

## SRC-ARIA-4 · WCAG 4.1.2 Name, Role, Value và 2.1.1 Keyboard (Level A)

- **Mục:** https://www.w3.org/TR/WCAG22/#name-role-value ; https://www.w3.org/TR/WCAG22/#keyboard
- **Rule:** RE-33
- **Diễn giải:**
  - Mọi thành phần giao diện (kể cả do script tạo) phải xác định được tên và role bằng chương trình. Control HTML chuẩn dùng đúng spec đã đạt tiêu chí này.
  - Mọi chức năng dùng được bằng bàn phím. `div onClick` không focus được, không xử lý phím là vi phạm 2.1.1.
- **Trích:** "the name and role can be programmatically determined; states, properties, and values that can be set by the user can be programmatically set"
- **Phạm vi/phiên bản:** Level A, cả WCAG 2.1 lẫn 2.2. Mức 🟡 của RE-33 thấp hơn mức WCAG coi là tối thiểu; dự án có yêu cầu a11y thì nâng lên.

## SRC-ARIA-5 · WCAG 3.3.2 Labels or Instructions, 3.3.1 Error Identification

- **Mục:** https://www.w3.org/TR/WCAG22/#labels-or-instructions ; https://www.w3.org/TR/WCAG22/#error-identification
- **Rule:** RE-33, RE-22, RE-31
- **Diễn giải:**
  - Có label hoặc hướng dẫn khi nội dung cần người dùng nhập.
  - Lỗi nhập được phát hiện tự động thì phải chỉ ra field lỗi và mô tả lỗi bằng chữ (hỗ trợ việc map lỗi BE vào đúng field trong RE-22).
- **Trích:** "If an input error is automatically detected, the item that is in error is identified and the error is described to the user in text."

## SRC-ARIA-6 · WCAG 3.3.4 Error Prevention (Legal, Financial, Data): đảo ngược, kiểm tra, hoặc xác nhận

- **Mục:** https://www.w3.org/TR/WCAG22/#error-prevention-legal-financial-data
- **Rule:** RE-32
- **Diễn giải:**
  - Trang gây cam kết pháp lý/giao dịch tài chính, **sửa hoặc xoá dữ liệu người dùng kiểm soát**, hoặc nộp bài kiểm tra phải đạt ít nhất một: thao tác đảo ngược được (undo), dữ liệu được kiểm và cho sửa, hoặc có bước xem lại/xác nhận trước khi hoàn tất.
  - Hộp xác nhận chỉ là một trong ba cách. "Xoá có undo/khôi phục" cũng đạt.
- **Trích:** "Submissions are reversible."
- **Phạm vi/phiên bản:** Level AA. Không áp cho hành động không đụng dữ liệu người dùng.

## SRC-ARIA-7 · Alert dialog cho prompt xác nhận

- **Mục:** https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/#about
- **Rule:** RE-32
- **Diễn giải:**
  - Alert dialog là modal ngắt luồng làm việc để báo thông tin quan trọng và lấy phản hồi; ví dụ điển hình là prompt xác nhận hành động.
  - Dùng component dialog của dự án đã có role/focus đúng (RE-4) thay vì `window.confirm` hay div tự chế là **kit suy ra**.
- **Trích:** "An alert dialog is a modal dialog that interrupts the user's workflow to communicate an important message and acquire a response."

## SRC-ARIA-8 · WCAG 4.1.3 Status Messages

- **Mục:** https://www.w3.org/TR/WCAG22/#status-messages
- **Rule:** RE-31
- **Diễn giải:**
  - Thông báo trạng thái (đang tải xong, lỗi, không có kết quả, đã lưu) phải xác định được bằng role/thuộc tính (ví dụ `role="status"`, `role="alert"`) để công nghệ hỗ trợ đọc mà không cần chuyển focus.
  - Yêu cầu "đủ 4 trạng thái loading/empty/error/success" là **kit suy ra**; WCAG chỉ yêu cầu thông báo trạng thái tiếp cận được.
- **Trích:** "status messages can be programmatically determined through role or properties such that they can be presented to the user by assistive technologies without receiving focus."
- **Phạm vi/phiên bản:** Level AA.
