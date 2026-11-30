# IETF RFC 9110 HTTP Semantics và RFC 9457 Problem Details for HTTP APIs

- **Loại:** chuẩn IETF (Standards Track)
- **Tác giả/đơn vị:** IETF. RFC 9110: R. Fielding, M. Nottingham, J. Reschke (2022). RFC 9457: M. Nottingham, E. Wilde, S. Dalal (2023)
- **License:** IETF Trust Legal Provisions (BCP 78): cho phép trích và tái sử dụng văn bản RFC kèm ghi nguồn
- **Phiên bản đối chiếu:** RFC 9110 (06/2022, thay RFC 7231), RFC 9457 (07/2023, thay RFC 7807)
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://www.rfc-editor.org/rfc/rfc9110 ; https://www.rfc-editor.org/rfc/rfc9457

Các rule SPEC lấy nguồn chính là **tài liệu mô tả của dự án**. Thẻ dưới đây chỉ cho ngữ nghĩa chuẩn của HTTP để hiểu tài liệu và để phát hiện khi chính tài liệu lệch chuẩn (khi đó ghi `doc-conflict`, không ghi finding).

## SRC-RFC-1 · RFC 9110 §9.3.3 POST và §15.3.2 201 Created

- **Mục:** https://www.rfc-editor.org/rfc/rfc9110#section-9.3.3; https://www.rfc-editor.org/rfc/rfc9110#section-15.3.2
- **Rule:** SPEC-2
- **Diễn giải:**
  - POST cho phép gần như mọi status code. Nếu xử lý POST tạo ra một hoặc nhiều tài nguyên mới, server **nên (SHOULD)** trả 201 kèm header `Location` trỏ tới tài nguyên chính.
  - 201 nghĩa là request đã hoàn tất và tạo ra tài nguyên mới; nội dung thường mô tả và liên kết tới tài nguyên đó.
  - Hệ quả cho SPEC-2: `@Post()` mặc định 201 khớp chuẩn khi endpoint tạo tài nguyên. Nếu contract ghi 200 cho POST tạo mới, code trả 201 vẫn là **lệch contract** (client so `=== 200` sẽ hỏng), nhưng nên kèm câu hỏi `doc-conflict` vì chính contract lệch khuyến nghị của RFC (kit suy ra).
- **Trích:** "the origin server SHOULD send a 201 (Created) response containing a Location header field that provides an identifier for the primary resource created"
- **Phạm vi/phiên bản:** SHOULD theo RFC 2119: khuyến nghị mạnh, không phải bắt buộc tuyệt đối.

## SRC-RFC-2 · RFC 9110 §15.3.1 200 OK và §15.3.5 204 No Content

- **Mục:** https://www.rfc-editor.org/rfc/rfc9110#section-15.3.1; https://www.rfc-editor.org/rfc/rfc9110#section-15.3.5
- **Rule:** SPEC-2, SPEC-3
- **Diễn giải:**
  - 200 nghĩa là request thành công; nội dung tuỳ method: với PUT, DELETE là trạng thái của hành động, với POST là trạng thái/kết quả của hành động. Trừ CONNECT, response 200 được kỳ vọng **có nội dung**, trừ khi framing nói rõ độ dài bằng 0.
  - Nếu không có nội dung để gửi, dùng 204: server đã thực hiện xong và không có nội dung bổ sung.
  - Hệ quả cho SPEC-3: DELETE trả 200 mà body rỗng/`undefined` vừa mất `data` của envelope vừa lệch kỳ vọng của 200; contract muốn không có body thì nên là 204 (kit suy ra).
- **Trích:** "a 200 response is expected to contain message content unless the message framing explicitly indicates that the content has zero length."

## SRC-RFC-3 · RFC 9110 §15.5 và §15.6.1: 400, 401, 403, 404, 409, 422, 500

- **Mục:** https://www.rfc-editor.org/rfc/rfc9110#section-15.5.1; https://www.rfc-editor.org/rfc/rfc9110#section-15.5.2; https://www.rfc-editor.org/rfc/rfc9110#section-15.5.4; https://www.rfc-editor.org/rfc/rfc9110#section-15.5.5; https://www.rfc-editor.org/rfc/rfc9110#section-15.5.10; https://www.rfc-editor.org/rfc/rfc9110#section-15.5.21; https://www.rfc-editor.org/rfc/rfc9110#section-15.6.1
- **Rule:** SPEC-2, SPEC-5, SPEC-6
- **Diễn giải:**
  - 400: server không/không chịu xử lý vì lỗi được coi là do client (cú pháp sai, framing sai…).
  - 401: thiếu credential xác thực hợp lệ; server **phải** gửi `WWW-Authenticate`. 403: server hiểu request nhưng từ chối; server muốn giấu sự tồn tại của tài nguyên bị cấm **có thể** trả 404 thay thế (liên quan IDOR, SEC-2).
  - 404: không tìm thấy, hoặc không muốn tiết lộ là có tồn tại. 409: xung đột với trạng thái hiện tại của tài nguyên, user có thể giải quyết rồi gửi lại; server nên trả đủ thông tin để nhận ra nguồn xung đột.
  - 422: hiểu content type, cú pháp đúng nhưng không xử lý được chỉ thị (sai về ngữ nghĩa).
  - 500: server gặp **điều kiện không lường trước**. Lỗi nghiệp vụ đã biết (trùng, sai trạng thái, không tìm thấy) trả 500 là sai ngữ nghĩa (SPEC-2).
  - Chọn 400 hay 422 cho lỗi validation là quyết định của contract; RFC cho phép cả hai, nên chỉ báo SPEC-5/SPEC-6 khi code lệch contract.
- **Trích:** "The 500 (Internal Server Error) status code indicates that the server encountered an unexpected condition that prevented it from fulfilling the request."

## SRC-RFC-4 · RFC 9110 §9.2.2 Idempotent methods

- **Mục:** https://www.rfc-editor.org/rfc/rfc9110#section-9.2.2
- **Rule:** LG-15
- **Diễn giải:**
  - Method idempotent: nhiều request giống nhau có cùng hiệu ứng dự định lên server như một request. Trong các method của RFC, PUT, DELETE và các method safe (GET, HEAD, OPTIONS, TRACE) là idempotent; **POST không**.
  - Client có thể tự retry request idempotent khi mất kết nối trước khi đọc được response. Client **không nên** tự retry method không idempotent trừ khi có cách biết request thực ra idempotent hoặc biết request gốc chưa được áp dụng.
  - Idempotent chỉ nói về hiệu ứng mà user yêu cầu; server vẫn được log từng request, giữ lịch sử… cho mỗi lần gọi.
  - LG-15 (bấm 2 lần/retry tạo 2 đơn) khớp với tinh thần §9.2.2: thao tác POST tạo dữ liệu không được trình duyệt/HTTP coi là an toàn để lặp. RFC **không bắt buộc** server làm POST thành idempotent; yêu cầu "gọi lại phải an toàn" (idempotency key, unique constraint, kiểm trạng thái) là kit suy ra. Với PUT/DELETE, code làm hiệu ứng khác nhau giữa lần gọi 1 và 2 thì vi phạm trực tiếp ngữ nghĩa RFC.
- **Trích:** "A client SHOULD NOT automatically retry a request with a non-idempotent method"

## SRC-RFC-5 · RFC 9110 §9.3.5 DELETE

- **Mục:** https://www.rfc-editor.org/rfc/rfc9110#section-9.3.5
- **Rule:** SPEC-8, SPEC-3
- **Diễn giải:**
  - DELETE yêu cầu gỡ liên kết giữa tài nguyên đích và chức năng hiện tại của nó; dữ liệu lưu có bị huỷ thật hay không tuỳ cài đặt của server (nằm ngoài phạm vi RFC). Soft delete vì thế không trái RFC.
  - Server chỉ nên cho DELETE với tài nguyên có cơ chế xoá được quy định. Điều kiện nghiệp vụ chặn xoá (ví dụ còn dữ liệu con) là của tài liệu dự án (SPEC-8), RFC không quy định.
- **Trích:** "it is assumed that the origin server will only allow DELETE on resources for which it has a prescribed mechanism for accomplishing the deletion."

## SRC-RFC-6 · RFC 9457 §3.1.2 `status` phải trùng HTTP status thật

- **Mục:** https://www.rfc-editor.org/rfc/rfc9457#section-3.1.2
- **Rule:** SPEC-2, SPEC-12
- **Diễn giải:**
  - Member `status` trong problem details chỉ mang tính tham khảo; bên sinh **phải** dùng đúng status đó cho HTTP response thật để phần mềm HTTP chung (proxy, load balancer) vẫn chạy đúng.
  - Áp tương tự cho envelope của dự án: `meta.code`/`statusCode` trong body khác HTTP status thật là lệch (SPEC-2); FE nên đọc HTTP status thay vì chỉ tin field trong body (SPEC-12) (kit suy ra, vì envelope của dự án không phải RFC 9457).
- **Trích:** "Generators MUST use the same status code in the actual HTTP response"

## SRC-RFC-7 · RFC 9457 §3.2 Extension members (thông tin lỗi theo field)

- **Mục:** https://www.rfc-editor.org/rfc/rfc9457#section-3.2
- **Rule:** SPEC-6, SPEC-12
- **Diễn giải:**
  - Định nghĩa loại lỗi có thể thêm member riêng; ví dụ của RFC là "validation error" có member `errors` liệt kê từng lỗi kèm chi tiết và con trỏ tới vị trí lỗi. Tương đương `extraInfo.field` mà FE cần để hiện lỗi đúng field (SPEC-6).
  - Client phải bỏ qua extension không nhận ra, để loại lỗi có thể mở rộng mà không làm vỡ client (SPEC-12).
- **Trích:** "Clients consuming problem details MUST ignore any such extensions that they don't recognize"

## SRC-RFC-8 · RFC 9457 §5 Security Considerations: không lộ chi tiết cài đặt

- **Mục:** https://www.rfc-editor.org/rfc/rfc9457#section-5
- **Rule:** SEC-14
- **Diễn giải:**
  - Thông tin trong problem details phải được rà kỹ; rủi ro gồm rò rỉ thông tin có thể bị dùng để tấn công hệ thống hoặc xâm phạm riêng tư người dùng.
  - Khuyến khích không đưa chi tiết cài đặt như stack dump qua giao diện HTTP.
- **Trích:** "Generators providing links to occurrence information are encouraged to avoid making implementation details such as a stack dump available through the HTTP interface"
