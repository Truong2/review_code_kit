# 13. Test (TST-x)

Test tốt **chứng minh hành vi**, nhất là các nhánh lỗi và quy tắc nghiệp vụ. Không cần test chứng minh rằng mock trả về đúng giá trị mình vừa cấu hình.

| ID | Quy tắc | Dấu hiệu vi phạm | Mức |
|---|---|---|---|
| TST-1 | Mỗi quy tắc nghiệp vụ/mã lỗi mới trong PR có ít nhất 1 test | Service mới có 5 mã lỗi, spec chỉ test happy path | 🟠 với logic chính, 🟡 nhánh phụ |
| TST-2 | **Không test tautology**: assert đúng giá trị mock vừa trả | `mock.consume.mockResolvedValue(false)` rồi assert "bị từ chối", trong khi hàm thật không đi qua `consume` | 🟠 (test che bug) |
| TST-3 | Tên test khớp điều được assert | `should throw E4 …` nhưng assert E101 | 🟡 |
| TST-4 | Test nhánh lỗi quan trọng: không tìm thấy, không có quyền, trạng thái sai, trùng (unique), rollback khi lỗi giữa chừng, side effect **không** chạy khi lỗi | Chỉ có test thành công | 🟠 |
| TST-5 | Test hành vi qua public API của unit, không assert chi tiết nội bộ (số lần gọi private, thứ tự gọi không có ý nghĩa nghiệp vụ). Được kiểm tương tác khi chính tương tác là yêu cầu (cache phải tránh gọi DB, side effect ra ngoài như gửi mail; xem TST-4) | Refactor không đổi hành vi mà test vỡ | 🟡 |
| TST-6 | Arrange–Act–Assert rõ ràng; mỗi test một hành vi; dữ liệu test tối thiểu, có tên ý nghĩa | Test 80 dòng assert 10 thứ | 🟡 |
| TST-7 | Không phụ thuộc thứ tự, thời gian thật, mạng, dữ liệu dùng chung giữa test. Dùng fake timer, reset mock theo đúng runner: Jest mặc định **không** tự clear/reset/restore mock (kiểm `restoreMocks` hoặc `afterEach`); Vitest `vi.setSystemTime`/`vi.stubGlobal` không tự reset | Test chập chờn | 🟡–🟠 |
| TST-8 | Bug được sửa trong PR có test tái hiện bug đó | Sửa bug không có test hồi quy | 🟡 |
| TST-9 | FE: test theo cách người dùng tương tác (role, label, text), không theo class CSS/cấu trúc DOM. `getByTestId` là đường lui chấp nhận được khi không khớp được bằng role/label/text | `container.querySelector('.btn-primary')` | 🟡 |
| TST-10 | FE: có test/kịch bản cho loading, empty, error state và quyền hiển thị khi SRS có yêu cầu | Chỉ render với dữ liệu đầy đủ | 🟡 |
| TST-11 | Không skip test (`it.skip`, `xit`) hay commit `.only` (`test.only`, `fit`, `describe.only`: làm các test khác trong file không chạy) mà không giải thích. Thêm `--passWithNoTests` vào script CI chính hoặc coverage giảm là tín hiệu cần giải thích, không phải lỗi tự thân | | 🟠 |

## Khi đánh giá test trong report

- Liệt kê nhánh nghiệp vụ **thiếu test** dưới dạng danh sách cụ thể (mã lỗi, kịch bản), để người sửa biết phải viết gì.
- Ghi kết quả chạy test thật (`x/y pass`, suite nào). Không chạy được thì ghi lý do. Không bao giờ ghi "pass" khi chưa chạy.

## Nguồn

- Testing Library: *Guiding Principles* (TST-9) — https://testing-library.com/docs/guiding-principles
- Google Testing Blog: *Test Behavior, Not Implementation* (TST-5) — https://testing.googleblog.com/2013/08/testing-on-toilet-test-behavior-not.html
- Martin Fowler: *Mocks Aren't Stubs* (TST-2) — https://martinfowler.com/articles/mocksArentStubs.html
