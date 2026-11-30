# Jest và Vitest docs

- **Loại:** docs chính thức của test runner
- **Tác giả/đơn vị:** Jest: OpenJS Foundation / Jest contributors; Vitest: VoidZero / Vitest team
- **License:** MIT
- **Phiên bản đối chiếu:** Jest 30.5; Vitest v5.1.2 (bản hiển thị trên docs lúc đọc)
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://jestjs.io/docs/getting-started

## SRC-JEST-1 · Fake timers thay cho thời gian thật

- **Mục:** https://jestjs.io/docs/timer-mocks#enable-fake-timers
- **Rule:** TST-7
- **Diễn giải:**
  - Hàm timer gốc (`setTimeout`, `setInterval`…) không lý tưởng cho test vì phụ thuộc thời gian thật trôi qua.
  - `jest.useFakeTimers()` thay cài đặt timer; `jest.advanceTimersByTime(ms)` (`#advance-timers-by-time`) chạy mọi timer đến hạn trong khoảng đó; `jest.useRealTimers()` khôi phục.
  - Vitest (https://vitest.dev/guide/mocking#mock-the-current-date): `vi.useFakeTimers` cũng đổi thời gian của `Date`; `vi.setSystemTime` **không tự reset** giữa các test, phải gọi `vi.useRealTimers()` để trả lại.
- **Trích:** "less than ideal for a testing environment since they depend on real time to elapse."

## SRC-JEST-2 · Reset trạng thái mock giữa các test

- **Mục:** https://jestjs.io/docs/configuration#clearmocks-boolean
- **Rule:** TST-7
- **Diễn giải:**
  - Jest có ba tuỳ chọn, **mặc định đều `false`**: `clearMocks` xoá lịch sử gọi trước mỗi test nhưng giữ cài đặt giả; `resetMocks` (`#resetmocks-boolean`) xoá cả cài đặt giả; `restoreMocks` (`#restoremocks-boolean`) xoá cài đặt giả và khôi phục cài đặt gốc.
  - Vì mặc định tắt, mock cấu hình trong test trước có thể rò sang test sau nếu không reset thủ công hoặc bật config (kit suy ra).
  - Vitest (https://vitest.dev/guide/mocking): docs cảnh báo luôn clear hoặc restore mock trước/sau mỗi test; `vi.stubGlobal` và `import.meta.env` cũng không tự reset trừ khi bật `unstubGlobals`/`unstubEnvs`.
  - Ngữ nghĩa `mockReset` có thể khác giữa Jest và Vitest; xem docs `/api/mock#mockreset` của đúng phiên bản dự án.
- **Trích:** "Automatically clear mock calls, instances, contexts and results before every test."
- **Phạm vi/phiên bản:** Jest 30.5, Vitest v5.1.2.

## SRC-JEST-3 · Test async: phải `return`/`await` promise, dùng `expect.assertions`

- **Mục:** https://jestjs.io/docs/asynchronous#promises
- **Rule:** TST-7, TST-2
- **Diễn giải:**
  - Quên `return`/`await` promise thì test kết thúc **trước** khi promise resolve/reject, nên assertion bên trong không được tính.
  - Khi chờ promise bị reject bằng `.catch`, thêm `expect.assertions(n)`; nếu không, promise fulfilled sẽ không làm test fail. Có thể dùng `.rejects` (`#resolves--rejects`).
  - Test kiểu này luôn xanh dù code sai, cùng họ với test tautology (TST-2, kit suy ra).
- **Trích:** "if you omit the return/await statement, your test will complete before the promise returned from fetchData resolves or rejects."

## SRC-JEST-4 · `test.skip`, `test.only`, `test.todo` và `--passWithNoTests`

- **Mục:** https://jestjs.io/docs/api#testskipname-fn
- **Rule:** TST-11
- **Diễn giải:**
  - `test.skip` dành cho test **tạm thời hỏng** mà chưa muốn xoá; Jest coi đó là cách gọn hơn comment code. Docs không cấm skip, nên vi phạm TST-11 là skip **không giải thích** lý do/ticket (kit suy ra).
  - `test.only` (`#testonlyname-fn-timeout`) để debug; docs nói thường không nên commit `test.only` vào source control. `.only` làm các test khác trong file không chạy, cùng hậu quả với skip.
  - `test.todo` (`#testtodoname`) đánh dấu test dự định viết, hiện trong tóm tắt kết quả.
  - CLI `--passWithNoTests` (https://jestjs.io/docs/cli#--passwithnotests): cho suite pass khi **không tìm thấy file test nào**. Nó che được trường hợp pattern sai làm không test nào chạy (kit suy ra), nhưng cũng có công dụng chính đáng (chạy theo file thay đổi, package chưa có test).
- **Trích:** "Usually you wouldn't check code using test.only into source control"
