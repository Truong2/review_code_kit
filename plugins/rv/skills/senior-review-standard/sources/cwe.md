# MITRE CWE (Common Weakness Enumeration)

- **Loại:** danh mục điểm yếu phần mềm (chuẩn tham chiếu)
- **Tác giả/đơn vị:** The MITRE Corporation, chương trình CWE
- **License:** CWE Terms of Use: miễn phí cho nghiên cứu, phát triển, thương mại; bản sao phải giữ ghi chú bản quyền của MITRE và điều khoản này. Vì vậy thẻ dưới đây chỉ diễn giải, không trích nguyên văn.
- **Phiên bản đối chiếu:** CWE List 4.20 (2026-04-30)
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://cwe.mitre.org/

## SRC-CWE-1 · CWE-639 Authorization Bypass Through User-Controlled Key

- **Mục:** https://cwe.mitre.org/data/definitions/639.html#Description
- **Rule:** SEC-2
- **Diễn giải:**
  - Chức năng phân quyền không ngăn một user truy cập dữ liệu/bản ghi của user khác bằng cách sửa giá trị khoá định danh dữ liệu đó.
  - Phần mô tả mở rộng nêu kẻ tấn công thường phải là user đã xác thực; lỗi nằm ở chỗ thao tác truy cập dữ liệu không được kiểm đúng quyền. Kịch bản khai thác SEC-2 vì vậy thường là "user thường", không phải anonymous.

## SRC-CWE-2 · CWE-915 Improperly Controlled Modification of Dynamically-Determined Object Attributes

- **Mục:** https://cwe.mitre.org/data/definitions/915.html#Description
- **Rule:** SEC-4, LG-21
- **Diễn giải:**
  - Sản phẩm nhận từ upstream nhiều thuộc tính/field cần khởi tạo hoặc cập nhật trên một đối tượng nhưng không kiểm soát đúng thuộc tính nào được sửa. Tên khác: Mass Assignment.

## SRC-CWE-3 · CWE-204 Observable Response Discrepancy

- **Mục:** https://cwe.mitre.org/data/definitions/204.html#Description
- **Rule:** SEC-6, LG-17
- **Diễn giải:**
  - Sản phẩm trả phản hồi khác nhau cho các request theo cách làm lộ trạng thái nội bộ cho bên ngoài không được phép. Khác biệt về message, mã lỗi hay status giữa "tài khoản không tồn tại", "sai mật khẩu", "tài khoản bị khoá" là dạng này. Authentication Cheat Sheet của OWASP dẫn trực tiếp CWE-204 khi nói về "discrepancy factor".

## SRC-CWE-4 · CWE-1333 Inefficient Regular Expression Complexity (ReDoS)

- **Mục:** https://cwe.mitre.org/data/definitions/1333.html#Description; https://cwe.mitre.org/data/definitions/1333.html#Potential_Mitigations
- **Rule:** SEC-11
- **Diễn giải:**
  - Sản phẩm dùng regex có độ phức tạp tính toán trường hợp xấu nhất kém, có thể theo cấp số mũ. Tên khác: ReDoS.
  - Hậu quả CWE ghi là DoS do tiêu tốn tài nguyên (CPU), không phải thực thi mã hay lộ dữ liệu.
  - Biện pháp: dùng regex không hỗ trợ backtracking (bỏ quantifier lồng nhau), CWE ghi đây là một trong số ít giải pháp hiệu quả khi regex do người dùng cung cấp; đặt giới hạn backtracking/thời gian; không dùng regex với input không tin cậy.

## SRC-CWE-5 · CWE-1022 Use of Web Link to Untrusted Target with window.opener Access (tabnabbing)

- **Mục:** https://cwe.mitre.org/data/definitions/1022.html#Description; https://cwe.mitre.org/data/definitions/1022.html#Potential_Mitigations
- **Rule:** SEC-20
- **Diễn giải:**
  - Ứng dụng web tạo link tới site ngoài tầm kiểm soát nhưng không ngăn site đó sửa thuộc tính quan trọng của `window.opener` (như `location`). Tên khác: tabnabbing.
  - Biện pháp: link `<a>` có `target` (ví dụ `_blank`) thì thêm `rel="noopener noreferrer"`; mở bằng JS thì đặt `opener` về `null`; hoặc không dùng `_blank` (ảnh hưởng usability).
  - CWE ghi Likelihood Of Exploit là Medium.

## SRC-CWE-6 · CWE-601 URL Redirection to Untrusted Site (Open Redirect)

- **Mục:** https://cwe.mitre.org/data/definitions/601.html#Description
- **Rule:** SEC-20
- **Diễn giải:**
  - Ứng dụng web nhận input do người dùng kiểm soát chỉ định một link tới site ngoài và dùng link đó để redirect. Tên khác: Open Redirect, Cross-site Redirect.

## SRC-CWE-7 · CWE-489 Active Debug Code

- **Mục:** https://cwe.mitre.org/data/definitions/489.html#Description; https://cwe.mitre.org/data/definitions/489.html#Potential_Mitigations
- **Rule:** SEC-21
- **Diễn giải:**
  - Sản phẩm được phát hành mà code debug vẫn bật hoặc còn hoạt động. Hậu quả CWE nêu gồm vượt cơ chế bảo vệ; ví dụ minh hoạ là code debug dùng để bỏ qua xác thực.
  - Biện pháp: gỡ code debug trước khi triển khai. Endpoint seed/test đăng ký ở mọi môi trường là dạng này.
