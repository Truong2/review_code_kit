# 00. Tư duy review của senior

## Thứ tự đọc một PR

1. **Mục đích**: đọc tiêu đề, mô tả PR, ticket và đoạn tài liệu mô tả liên quan. Phải trả lời được "PR này hứa làm gì" trước khi đọc code.
2. **Hình dạng thay đổi**: xem danh sách file và số dòng. Tìm những thứ có bán kính ảnh hưởng lớn:
   - migration/schema
   - config, env
   - code dùng chung (`common/`, `shared/`, `lib/`, hook/component dùng nhiều nơi)
   - auth, guard, middleware
   - thay đổi contract public (DTO response, route, error code)
   - dependency mới
3. **Đường chính trước, đường phụ sau**: đọc theo luồng dữ liệu (route → controller → service → DB, hoặc page → hook → api client), không đọc theo thứ tự file trong diff.
4. **Đối chiếu khuôn**: so với module/feature mẫu trong project context. Code mới khác khuôn ở đâu, và khác có lý do không?
5. **Nhánh lỗi**: với mỗi hàm thay đổi, liệt kê các nhánh lỗi (không tìm thấy, không có quyền, trạng thái sai, trùng, timeout, input rỗng/null) và kiểm từng nhánh.
6. **Test**: test có chứng minh các nhánh ở bước 5 không, hay chỉ test happy path / test lặp lại mock?

## Câu hỏi senior luôn đặt

- **Cái gì có thể hỏng?** Input lạ, hai request cùng lúc, service ngoài chết, dữ liệu cũ trong DB, user không có quyền, mạng chậm, người dùng bấm 2 lần.
- **Hỏng thì ai chịu?** Mất dữ liệu > lộ dữ liệu > sai dữ liệu > crash > UX kém > code khó đọc.
- **Có ngược với tài liệu không?** Status code, error code, tên field, kiểu dữ liệu, null hay vắng mặt, phân trang, sort, quyền theo role, UI state.
- **Có làm lại thứ dự án đã có không?** Helper, decorator, base class, hook, component, hằng số.
- **Người sau có sửa được không?** Đặt tên, chỗ đặt code, độ dài hàm, comment giải thích *vì sao*.
- **Có thể revert an toàn không?** Migration có `down()` đúng không, có thay đổi phá tương thích với client đang chạy không?

## Những điều KHÔNG làm

- Không nitpick thứ linter/formatter bắt được.
- Không áp sở thích cá nhân thành lỗi ("tôi thích viết kiểu khác"). Chỉ báo khi vi phạm quy ước dự án, rule có ID, hoặc có kịch bản lỗi.
- Không đòi refactor ngoài phạm vi PR. Nếu thấy nợ cũ đáng nói: 💡 và ghi "ngoài phạm vi PR".
- Không đoán. Chưa đọc đến đoạn code đó thì không kết luận về nó. Chưa chạy lệnh thì không nói "build pass".
- Không viết lại toàn bộ hàm trong comment. Chỉ chỉ ra chỗ sai và hướng sửa, kèm suggestion ngắn nếu cần.

## Bán kính ảnh hưởng: tự động nâng mức chú ý

| Thay đổi | Phải kiểm thêm |
|---|---|
| Migration | Có DROP/ALTER ngoài phạm vi ticket không; `down()` đối xứng; dữ liệu cũ có vi phạm ràng buộc mới; khoá bảng lâu trên bảng lớn; entity có khớp migration (generate lại có ra diff không) |
| DTO/response public | Client hiện tại có vỡ không; contract đã cập nhật chưa; field nhạy cảm có lọt không |
| Guard/middleware/interceptor global | Route nào bị ảnh hưởng; có route public bị khoá nhầm hoặc route private bị mở |
| Code dùng chung | Mọi chỗ gọi có còn đúng không (grep chỗ dùng) |
| Config/env mới | Có validate khi boot; `.env.example` đã thêm; giá trị mặc định an toàn |
| Dependency mới | Có cần thật không; dự án đã có thư viện tương đương chưa; license; kích thước bundle (FE) |

## Nguồn

- Google Engineering Practices: *What to look for in a code review*, *Speed of code reviews* — https://google.github.io/eng-practices/review/reviewer/
- Conventional Comments (nhãn nit/suggestion/issue/praise) — https://conventionalcomments.org/
