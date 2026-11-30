# Node.js documentation (API docs và Learn)

- **Loại:** docs chính thức
- **Tác giả/đơn vị:** OpenJS Foundation, Node.js project
- **License:** MIT (theo repo nodejs/node và nodejs.org)
- **Phiên bản đối chiếu:** Node.js v26.13.1 (API docs "current" lúc đọc); guide *Don't Block the Event Loop* trên nodejs.org/en/learn
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://nodejs.org/api/

## SRC-NODE-1 · Unhandled rejection: mặc định `throw` từ v15, process sập nếu không có handler

- **Mục:** https://nodejs.org/api/cli.html#--unhandled-rejectionsmode
- **Rule:** LG-7
- **Diễn giải:**
  - Cờ `--unhandled-rejections` chọn cách xử lý rejection không có handler: `throw` (mặc định), `strict`, `warn`, `warn-with-error-code`, `none`.
  - Chế độ `throw`: phát sự kiện `unhandledRejection` (https://nodejs.org/api/process.html#event-unhandledrejection); nếu không có listener thì rejection được ném như **uncaught exception**, tức process thoát.
  - Lịch sử phiên bản trên trang: v15.0.0 đổi mặc định sang `throw`; trước đó chỉ in cảnh báo.
  - Hệ quả cho LG-7: quên `await` trên Node ≥ 15 thường làm **sập process** chứ không "nuốt lỗi" im lặng; lỗi chỉ bị nuốt khi app đăng ký listener `unhandledRejection` mà không xử lý, hoặc chạy với `warn`/`none`. Dù vậy, các hậu quả khác của LG-7 (commit trước khi ghi xong, response trả sớm) vẫn đúng bất kể phiên bản.
- **Trích:** "throw: Emit unhandledRejection. If this hook is not set, raise the unhandled rejection as an uncaught exception. This is the default."
- **Phạm vi/phiên bản:** Node ≥ 15 mặc định `throw`; Node 12–14 mặc định cảnh báo.

## SRC-NODE-2 · Lan truyền lỗi: API trả Promise có thể reject

- **Mục:** https://nodejs.org/api/errors.html#error-propagation-and-interception
- **Rule:** LG-7, LG-22
- **Diễn giải:**
  - Với phương thức async trả Promise, luôn phải tính tới khả năng nó reject; ví dụ trên trang dùng `await` trong `try…catch`.
  - Lỗi phát qua sự kiện `'error'` của EventEmitter không bắt được bằng `try…catch` vì ném sau khi code gọi đã thoát; không có listener `'error'` thì process sập.
  - Một số API thường async vẫn ném đồng bộ; Node không có danh sách đầy đủ, phải đọc docs từng hàm.
  - Việc ánh xạ lỗi kỹ thuật thành mã lỗi nghiệp vụ (LG-22) là kit suy ra; Node chỉ nói lỗi phải được xử lý ở đúng kênh.
- **Trích:** "Some asynchronous methods returns a <Promise>, you should always take into account that it might be rejected."

## SRC-NODE-3 · Đừng chặn event loop: độ phức tạp của callback và giới hạn input

- **Mục:** https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop#dont-block-the-event-loop
- **Rule:** LG-27, LG-28, LG-29
- **Diễn giải:**
  - Node xử lý nhiều client trên ít thread; một callback chạy lâu làm mọi client khác phải chờ. Sự công bằng giữa client là **trách nhiệm của ứng dụng**: không làm quá nhiều việc cho một client trong một callback.
  - Trang so sánh handler O(n) và O(n²) theo tham số người dùng gửi lên. Với tác vụ phức tạp, nên **giới hạn kích thước input** và từ chối input quá dài.
  - LG-28 (O(n²) trên dữ liệu lớn) là áp dụng trực tiếp. LG-27 (load toàn bộ bảng, list không `limit`) là kit suy ra: kích thước kết quả không bị chặn thì chi phí xử lý/serialize trên event loop cũng không bị chặn (xem SRC-NODE-5).
- **Trích:** "The fair treatment of clients is thus the responsibility of your application."

## SRC-NODE-4 · ReDoS và API đồng bộ của core module

- **Mục:** https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop#blocking-the-event-loop-redos
- **Rule:** LG-29
- **Diễn giải:**
  - Regex dễ tổn thương có thể chạy thời gian mũ trên "evil input". Quy tắc ngón tay cái: tránh quantifier lồng như `(a+)*`, tránh OR chồng lấn như `(a|a)*`, tránh backreference; khớp chuỗi đơn giản thì dùng `indexOf`. Cẩn trọng khi dùng regex phức tạp để validate input người dùng.
  - Mục `#blocking-the-event-loop-nodejs-core-modules`: trong server không nên dùng các API đồng bộ: `crypto.randomBytes` (bản sync), `crypto.randomFillSync`, `crypto.pbkdf2Sync`; `zlib.inflateSync`, `zlib.deflateSync`; API `fs` đồng bộ; `child_process.spawnSync`/`execSync`/`execFileSync`. Trang ghi danh sách này "khá đầy đủ tính tới Node v9".
  - Danh sách là các API **tốn kém**, không phải mọi hàm crypto có hậu tố Sync; ví dụ băm một chuỗi ngắn không nằm trong danh sách. Finding "sync crypto" phải chỉ ra thao tác tốn kém (dẫn xuất khoá, input lớn).
- **Trích:** "A vulnerable regular expression is one on which your regular expression engine might take exponential time, exposing you to REDOS on 'evil input'."

## SRC-NODE-5 · JSON DoS: `JSON.parse`/`JSON.stringify` trên input lớn

- **Mục:** https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop#blocking-the-event-loop-json-dos
- **Rule:** LG-27, LG-29
- **Diễn giải:**
  - `JSON.parse` và `JSON.stringify` là O(n) nhưng với n lớn vẫn chạy lâu đáng kể; ví dụ trên trang với chuỗi khoảng 50MB mất cỡ một giây và chặn event loop suốt thời gian đó.
  - Với JSON lớn hoặc do client gửi, trang gợi ý parser dạng stream/async; với tính toán nặng, chia nhỏ (`#partitioning`) hoặc chuyển sang Worker Pool (`#offloading`).
  - JSON nhỏ không thành vấn đề; finding phải chỉ ra kích thước không bị chặn.
- **Trích:** "JSON.parse and JSON.stringify are other potentially expensive operations."
