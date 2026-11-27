# 10. Clean code (CC-x), áp cho mọi stack

<!-- rv:default-severity minor -->

Clean code ở đây là **code người khác đọc đúng ý, sửa không sợ vỡ**. Không phải code ngắn nhất hay "đẹp" theo sở thích. Mỗi rule dưới đây có lý do kiểm chứng được. Quy ước dự án (`PRJ-x`) ghi đè các rule này khi khác nhau.

Mức mặc định là 🟡. Chỉ nâng lên 🟠 khi vi phạm gây bug thật, hoặc lan ra nhiều nơi khiến PR sau dễ sai.

## Đặt tên

| ID | Quy tắc | Sai → Đúng |
|---|---|---|
| CC-1 | Tên nói **ý nghĩa nghiệp vụ**, không nói kiểu dữ liệu hay cách cài đặt | `data`, `list2`, `tmp`, `obj` → `activeUsers`, `pendingInvoices` |
| CC-2 | Boolean đọc như câu hỏi đúng/sai | `status`, `flag`, `check` → `isLocked`, `hasPermission`, `canDelete` |
| CC-3 | Hàm bắt đầu bằng động từ, tên khớp **toàn bộ** việc hàm làm, kể cả side effect | `getUser()` mà còn ghi log + cập nhật `lastLogin` → `recordLoginAndGetUser()`, hoặc tách 2 hàm |
| CC-4 | Một khái niệm một tên trong toàn dự án | `fetchUser` / `getUser` / `loadUser` cho cùng một việc; `dept` / `department` / `division` |
| CC-5 | Không viết tắt khó hiểu, không mã hoá kiểu (`strName`, `IUser` nếu dự án không dùng) | `usrCnt` → `userCount` |

## Hàm

| ID | Quy tắc | Vì sao |
|---|---|---|
| CC-6 | **Một hàm một việc ở một mức trừu tượng.** Hàm vừa validate, vừa query, vừa format response, vừa gửi mail thì phải tách | Không test riêng được từng phần; sửa một phần dễ vỡ phần khác |
| CC-7 | Hàm dài trên ~40 dòng hoặc lồng trên 3 cấp: xem xét tách. Đây là **tín hiệu**, không phải luật cứng | Dài và lồng sâu thường che nhánh lỗi |
| CC-8 | **Early return / guard clause** thay cho if lồng | Đường chính nằm ở mức thụt lề thấp nhất, dễ thấy |
| CC-9 | Không dùng boolean param để chọn hành vi (`save(user, true)`) | Người đọc không biết `true` là gì. Tách 2 hàm hoặc dùng object option có tên |
| CC-10 | Từ 3–4 tham số trở lên thì gom thành object có kiểu | Tránh truyền nhầm thứ tự |
| CC-11 | Không sửa tham số đầu vào (mutate) trừ khi đó là mục đích rõ ràng của hàm | Bug khó tìm ở caller |
| CC-12 | Hàm query (trả giá trị) không có side effect ẩn; hàm command (thay đổi trạng thái) nói rõ trong tên | Tách command/query |

```ts
// Sai: lồng sâu, nhánh lỗi lẫn trong đường chính
async function lock(id: string, actor: User) {
  const user = await repo.findOne({ where: { id } });
  if (user) {
    if (user.id !== actor.id) {
      if (user.status !== 'locked') { /* ... */ }
      else throw new BusinessException(E.ALREADY_LOCKED);
    } else throw new BusinessException(E.SELF_LOCK);
  } else throw new BusinessException(E.NOT_FOUND);
}

// Đúng: guard clause, thứ tự kiểm tra rõ ràng
async function lock(id: string, actor: User) {
  const user = await repo.findOne({ where: { id } });
  if (!user) throw new BusinessException(E.NOT_FOUND);
  if (user.id === actor.id) throw new BusinessException(E.SELF_LOCK);
  if (user.status === UserStatus.LOCKED) throw new BusinessException(E.ALREADY_LOCKED);
  /* ... */
}
```

## Trùng lặp và trừu tượng

| ID | Quy tắc | Ghi chú |
|---|---|---|
| CC-13 | **Logic nghiệp vụ** trùng từ 2 chỗ trở lên (cùng quy tắc, cùng lý do thay đổi) phải gom một chỗ | Sửa một chỗ quên chỗ kia là bug. Ví dụ 40 dòng sinh token reset lặp ở `forgot` và `resend` |
| CC-14 | **Không gom sớm** code chỉ giống về hình thức nhưng khác lý do thay đổi | "Abstraction sai đắt hơn trùng lặp". Hàm chung nhận 5 cờ để phục vụ 5 caller là dấu hiệu gom sai |
| CC-15 | Dùng helper/hằng số/component **dự án đã có** (xem danh mục tái dùng trong project context) | Viết lại thứ đã có thì vi phạm `PRJ-x`, mức 🟠 nếu bản mới lệch hành vi bản chuẩn |

## Giá trị và kiểu

| ID | Quy tắc | Sai → Đúng |
|---|---|---|
| CC-16 | Không magic number/string. Hằng số nghiệp vụ đặt tên và để ở chỗ chung | `if (retry > 5)`, `EX: 300`, `status === 'active'` rải rác → `MAX_OTP_RETRY`, `OTP_TTL_SECONDS`, `UserStatus.ACTIVE` |
| CC-17 | Literal trạng thái/role/loại dùng enum hoặc `as const` tập trung, không lặp chuỗi | Gõ sai `'actvie'` không bị compiler bắt |
| CC-18 | Không `any`, `as unknown as X`, `@ts-ignore` để né lỗi kiểu. Cần thì dùng `unknown` + thu hẹp kiểu | `any` tắt luôn kiểm tra ở mọi chỗ giá trị đi qua |
| CC-19 | Kiểu public (DTO, props, return của service) khai báo tường minh | Suy luận kiểu từ implementation làm contract đổi theo khi sửa code |
| CC-20 | Ưu tiên bất biến: `const`, `readonly`, trả object mới thay vì sửa object chung | Nhất là state FE và object lấy từ cache |

## Comment, code chết, log

| ID | Quy tắc |
|---|---|
| CC-21 | Comment giải thích **vì sao** (ràng buộc nghiệp vụ, workaround, lý do thứ tự), không kể lại code làm gì |
| CC-22 | Không để code bị comment-out, `TODO` không có ticket/owner, hàm/biến/import không dùng |
| CC-23 | Không `console.log`/`debugger`/`print` debug trong code commit. Dùng logger của dự án |
| CC-24 | Comment/JSDoc sai so với code thì nguy hiểm hơn không có. Sửa code thì sửa comment |

## Cấu trúc file và module

| ID | Quy tắc |
|---|---|
| CC-25 | Code đặt đúng thư mục/tầng theo project context (feature vs shared vs infra) |
| CC-26 | File trên ~400 dòng hoặc class có quá nhiều dependency (trên ~6 inject): tín hiệu cần tách theo use case |
| CC-27 | Không import vòng; feature không import nội bộ của feature khác (chỉ qua public API/module export) |
| CC-28 | Tên file, thư mục, kiểu chữ theo quy ước dự án (kebab-case, `*.service.ts`, `use*.ts`…) |
| CC-29 | Thay đổi ngoài phạm vi ticket (đổi config không liên quan, format lại cả file) phải tách PR hoặc giải thích |

## Xử lý lỗi (mức clean code; logic lỗi xem 11-logic-correctness)

| ID | Quy tắc |
|---|---|
| CC-30 | Không nuốt lỗi: `catch {}` trống, `catch → return null` mà caller không phân biệt được "không có" với "lỗi" |
| CC-31 | Lỗi ném ra mang đủ ngữ cảnh (mã lỗi, id liên quan) theo cơ chế lỗi của dự án; không ném string |
| CC-32 | Bắt lỗi ở tầng biết cách xử lý, không bọc try/catch ở mọi hàm chỉ để log rồi ném lại |

## Nguồn

- Robert C. Martin, *Clean Code* (2008): đặt tên, hàm, comment, xử lý lỗi.
- Martin Fowler, *Refactoring* (bản 2, 2018), catalog code smell — https://refactoring.com/catalog/
- Sandi Metz, *The Wrong Abstraction* (CC-14) — https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction
- TypeScript Handbook: `unknown` thay cho `any`, thu hẹp kiểu (CC-18) — https://www.typescriptlang.org/docs/handbook/2/narrowing.html
