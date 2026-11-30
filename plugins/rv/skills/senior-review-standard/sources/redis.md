# Redis documentation (redis.io)

- **Loại:** docs chính thức (command reference, develop guide, client node-redis)
- **Tác giả/đơn vị:** Redis Ltd.
- **License:** CC BY-NC-SA 4.0 — kit chỉ diễn giải, không trích (điều khoản NC) (website và docs; một phần kế thừa từ repo `redis/redis-doc` theo CC BY-SA 4.0).
- **Phiên bản đối chiếu:** docs "latest" (Redis 8.x lúc đọc). Ghi riêng lệnh mới (`DELEX`, `SET IFEQ` từ 8.4).
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://redis.io/docs/latest/

## SRC-REDIS-1 · `KEYS` là O(N): không dùng trong code ứng dụng

- **Mục:** https://redis.io/docs/latest/commands/keys/#details
- **Rule:** NEST-43
- **Diễn giải:**
  - Độ phức tạp O(N) với N là số key trong DB. Hằng số nhỏ (~40 ms cho 1 triệu key trên laptop), nhưng Redis chạy lệnh trên một luồng nên trong lúc đó mọi client khác phải chờ.
  - Docs cảnh báo: cẩn thận tối đa ở production, có thể huỷ hiệu năng với DB lớn. Lệnh dành cho debug và thao tác đặc biệt (đổi layout keyspace). Muốn tìm key trong một phần keyspace thì dùng `SCAN` hoặc set.
  - Thuộc ACL category `@dangerous`.

## SRC-REDIS-2 · `SCAN`: duyệt từng phần bằng cursor, dùng được ở production

- **Mục:** https://redis.io/docs/latest/commands/scan/#scan-basic-usage
- **Rule:** NEST-43
- **Diễn giải:**
  - `SCAN` là iterator theo cursor: bắt đầu từ `0`, kết thúc khi server trả cursor `0`. Mỗi lần chỉ trả ít phần tử nên không chặn server lâu như `KEYS`.
  - Đánh đổi (`#scan-guarantees`): chỉ bảo đảm hạn chế. Một phần tử có thể được trả **nhiều lần**, và phần tử thêm/xoá trong lúc duyệt có thể có hoặc không. Code phải chịu được trùng lặp.
  - `MATCH` lọc **sau** khi lấy phần tử (`#the-match-option`), nên một lần gọi có thể trả rỗng dù vẫn còn dữ liệu.
  - Phương án thứ ba của NEST-43 ("lưu key tường minh", vd. set các jti của user) tránh được cả việc duyệt. Đây là lựa chọn tốt nhất cho thu hồi token (kit).

## SRC-REDIS-3 · TTL: `EXPIRE` tính bằng giây, `PEXPIRE`/`PX` bằng mili-giây; `SET` xoá TTL cũ

- **Mục:** https://redis.io/docs/latest/commands/expire/
- **Rule:** NEST-42
- **Diễn giải:**
  - `EXPIRE key seconds` đặt timeout **giây**. Bản mili-giây là `PEXPIRE`. `SET` có `EX seconds`, `PX milliseconds`, `EXAT`/`PXAT` (mốc unix), `KEEPTTL` (https://redis.io/docs/latest/commands/set/#optional-arguments).
  - `https://redis.io/docs/latest/develop/using-commands/keyspace/#key-expiration`: TTL đặt được theo giây hoặc mili-giây, độ phân giải luôn 1 ms. Hết TTL thì key tự huỷ.
  - **Bẫy:** `SET` thành công **xoá TTL cũ** của key. Ghi đè một key có TTL bằng `SET` không kèm `EX`/`PX`/`KEEPTTL` biến nó thành key vĩnh viễn (vi phạm NEST-42). Gọi `EXPIRE` trên key đã có TTL thì TTL được **làm mới** (`#refreshing-expires`).
  - Trộn đơn vị giây (Redis `EX`) với mili-giây (cache-manager, SRC-NEST-26) là nguồn lỗi của vế "đơn vị thống nhất" (kit).

## SRC-REDIS-4 · `SET NX PX` để lấy lock; nhả lock bằng so-khớp-rồi-xoá

- **Mục:** https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/#correct-implementation-with-a-single-instance
- **Rule:** NEST-44
- **Diễn giải:**
  - Lấy lock: `SET resource my_random_value NX PX 30000`. `NX` chỉ set khi key chưa có; `PX` cho hạn để lock tự nhả nếu client chết.
  - Giá trị phải **ngẫu nhiên, duy nhất** cho mọi client và mọi lần lấy lock, để nhả an toàn: chỉ xoá khi giá trị đang lưu đúng là của mình. Xoá bằng `DEL` trơn có thể xoá lock của client khác sau khi lock mình đã hết hạn (`https://redis.io/docs/latest/commands/set/#patterns`).
  - Nhả lock: Redis ≥ 8.4 dùng `DELEX key IFEQ value`. Bản trước dùng Lua script `if redis.call("get",KEYS[1]) == ARGV[1] then return redis.call("del",KEYS[1]) …` (atomic). Khớp vế "Lua compare-and-delete" của NEST-44.
  - Giới hạn docs nêu rõ: một instance đủ cho ứng dụng chấp nhận race thỉnh thoảng xảy ra. Cần an toàn khi failover thì đọc Redlock và phần phân tích (`#the-redlock-algorithm`, `#analysis-of-redlock`). Trang `SET` gọi pattern `SET NX` đơn giản là "discouraged in favor of Redlock".
- **Phạm vi/phiên bản:** `DELEX` và `SET … IFEQ` có từ Redis 8.4. Redis ≤ 8.2 (và phần lớn bản managed hiện có) phải dùng Lua.

## SRC-REDIS-5 · `DEL` trả số key đã xoá: dùng để chống dùng lại refresh token

- **Mục:** https://redis.io/docs/latest/commands/del/#return-information
- **Rule:** NEST-44
- **Diễn giải:**
  - `DEL` trả **integer**: số key thực sự bị xoá. Key không tồn tại bị bỏ qua.
  - Vì `DEL` là một lệnh atomic, hai request đồng thời cùng xoá một key thì chỉ một bên nhận `1`. Dùng kết quả này để quyết định "token còn hiệu lực và vừa bị tiêu thụ" là cách chống replay của NEST-44 (kit suy ra). `GET` rồi `DEL` riêng thì có race.

## SRC-REDIS-6 · `UNLINK`: xoá không chặn, thu hồi bộ nhớ ở luồng khác

- **Mục:** https://redis.io/docs/latest/commands/unlink/
- **Rule:** NEST-43
- **Diễn giải:**
  - Giống `DEL` nhưng phần thu hồi bộ nhớ chạy ở luồng khác: O(1) mỗi key trên luồng chính, rồi O(N) ở nền. `DEL` một key lớn (hash/set nhiều phần tử) thì chặn server.
  - Liên quan NEST-43 theo cùng nguyên tắc "không chạy thao tác O(N) chặn server trên đường request" (kit mở rộng). `UNLINK` trả số key đã unlink, nên vẫn dùng được cho mẫu của SRC-REDIS-5.
- **Phạm vi/phiên bản:** Có từ Redis 4.0.

## SRC-REDIS-7 · Tên key: Redis không có namespace, tự tránh trùng; quy ước dấu `:`

- **Mục:** https://redis.io/docs/latest/develop/using-commands/keyspace/#content-of-keys
- **Rule:** NEST-41
- **Diễn giải:**
  - Redis không hỗ trợ namespace, nên ứng dụng phải tự tránh trùng tên. Quy ước phổ biến là tách phần bằng `:` (`person:1`, `office:NewYork:1`).
  - NEST-41 (sinh key từ một hàm/const chung) là kit suy ra: khi format key là quy ước của ứng dụng, ghép chuỗi tay ở nhiều nơi dễ lệch format, ví dụ ghi `refresh:{id}:{jti}` nhưng xoá `refresh:{jti}`.

## SRC-REDIS-8 · node-redis: phải nghe sự kiện `error`; cache lỗi thì fallback

- **Mục:** https://redis.io/docs/latest/develop/clients/nodejs/error-handling/#error-events
- **Rule:** NEST-45
- **Diễn giải:**
  - Client node-redis không có listener `error` mà gặp lỗi thì lỗi bị throw, có thể làm process Node thoát bất ngờ. Đăng ký `client.on('error', …)` là bắt buộc.
  - `#pattern-2-graceful-degradation`: với đường cache, bắt lỗi kết nối (`ECONNREFUSED`, `ECONNRESET`, `ETIMEDOUT`…), log warning rồi **fallback sang DB**. Đúng vế đầu của NEST-45.
  - Pattern "fail fast" (`#pattern-1-fail-fast`) hợp với dữ liệu bắt buộc phải có. Docs không nói riêng về thu hồi token. Lựa chọn fail-closed cho đường bảo mật là kit suy ra.
  - Checklist production: https://redis.io/docs/latest/develop/clients/nodejs/produsage/#handling-errors (xử lý error, reconnect, timeout).
- **Phạm vi/phiên bản:** Docs viết cho client node-redis (package `redis`). Dự án dùng ioredis thì đối chiếu docs của ioredis; ioredis cũng phát sự kiện `error` qua EventEmitter.
