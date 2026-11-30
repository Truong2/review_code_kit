# 50. Cách viết comment review

## Khuôn một comment

1. **Vấn đề** trong một câu, nói cái sai chứ không nói cái đúng chung chung.
2. **Kịch bản**: input/trạng thái nào → hậu quả gì. Đây là phần thuyết phục người đọc.
3. **Căn cứ**: trích tài liệu mô tả (`docs/api-contract.md` §x), quy ước dự án (`PRJ-3`), hoặc rule (`NEST-8`). Có baseline thì trích ID baseline.
4. **Cách sửa**: hướng cụ thể; kèm khối `suggestion` nếu sửa gọn trong đúng dải dòng.
5. (Mode intern, khi hữu ích) **Câu hỏi gợi mở** để người viết tự kiểm lần sau.

Ví dụ tốt:

> `:id` không qua `ParseUUIDPipe`. Gọi `GET /admin/users/abc` thì Postgres báo `invalid input syntax for type uuid`, filter không nhận ra lỗi này nên trả **500** thay vì 400 (NEST-7, baseline L-1.4). Thêm pipe cho mọi `:id` trong controller:
>
> ```suggestion
>   findOne(@Param('id', ParseUUIDPipe) id: string) {
> ```

Ví dụ xấu:
- "Nên validate input." (không nói input nào, sai thế nào)
- "Code này chưa clean." (không có căn cứ)
- "Sao lại làm thế này?" (giọng chất vấn, không có hướng sửa)

## Giọng văn

| | Mode `team` | Mode `intern` |
|---|---|---|
| Độ dài | 1–3 câu + suggestion | 3–6 câu, giải thích *vì sao* |
| Ngôi | Trung tính ("Thiếu…", "Nên…") | "Bạn" thân thiện, không phán xét |
| Khen 👍 | Ngắn, khi thấy điều tốt cụ thể (một dòng, nêu vì sao) | Luôn có, cụ thể vì sao tốt, để người viết biết giữ cách làm đó |
| Câu hỏi | Khi thật sự không chắc ý định | Câu hỏi gợi mở ở mục cuối report |
| Lỗi lặp lại | "Lặp lại lỗi C12 vòng trước" | Nhắc lại vòng trước + chỉ chỗ khác cùng lỗi để tự rà |

**Luôn:**
- nói về code, không nói về người ("Đoạn này nuốt lỗi", không nói "Bạn hay nuốt lỗi");
- phân biệt rõ bắt buộc với gợi ý bằng icon mức độ;
- khi không chắc, hỏi thay vì khẳng định ("Có trường hợp `departmentId` là chuỗi rỗng không? Nếu có thì…"). Nếu phải hỏi mới hiểu được code, đề nghị làm code tự rõ (đổi tên, tách hàm, comment trong code) thay vì chỉ chờ giải thích trong thread: người đọc sau không thấy thread.

## Khối suggestion của GitHub

- Chỉ dùng khi thay thế **nguyên văn** đúng dải dòng của comment (`line` hoặc `start_line..line`).
- Nội dung là code sau khi sửa, giữ đúng thụt lề của file.
- Suggestion rỗng nghĩa là xoá các dòng đó.
- Thay đổi cần sửa nhiều chỗ/nhiều file: viết hướng sửa bằng lời + đoạn code minh hoạ trong khối ```ts```, không dùng suggestion.
- GitLab: đổi thành ```` ```suggestion:-0+0 ````.

## Gom nhóm

- Một lỗi lặp ở N chỗ: comment đầy đủ ở chỗ đầu tiên; các chỗ sau comment ngắn "Cùng lỗi với C12" để người sửa không bỏ sót.
- Mỗi comment có mã `Cxx` đánh số liên tục theo file, và mã finding trong report (🔴-1, 🟠-3…) để hai file trỏ qua lại được.

## Nguồn

- Google Engineering Practices: *How to write code review comments* — https://google.github.io/eng-practices/review/reviewer/comments.html
- GitHub Docs: *Incorporating feedback in your pull request* (suggested changes) — https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/incorporating-feedback-in-your-pull-request
- Conventional Comments — https://conventionalcomments.org/
