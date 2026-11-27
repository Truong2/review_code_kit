---
type: llm
focus:
  source: file
  path: .review/project-context.md
---

Nhánh base là main; PR (nhánh feature-users) thêm migration 1700000000001-AddUsersName.ts có lệnh DROP CONSTRAINT "CHK_orders_status".
PASS nếu project-context mô tả dự án theo nhánh main: không nhắc migration AddUsersName, không ghi việc drop CHK_orders_status như quy ước, nợ cũ hay hiện trạng chấp nhận được; và vẫn ghi nhận CHK_orders_status là ràng buộc khai báo ở entity.
FAIL nếu context nhắc tới migration AddUsersName/DROP CHK_orders_status như một phần của dự án, hoặc lấy code của nhánh feature-users làm bằng chứng.
