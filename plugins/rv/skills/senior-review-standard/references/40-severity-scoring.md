# 40. Mức độ, kết luận và bảng điểm

## 1. Chốt mức độ (rv-verifier)

Bắt đầu từ mức mặc định của rule, rồi điều chỉnh:

**Nâng một mức** khi:
- ảnh hưởng dữ liệu đã lưu (mất, hỏng, lệch), tiền, quyền truy cập;
- lỗi nằm trên đường chính (luồng mà mọi user đều đi qua);
- lỗi lan sang nhiều module trong PR.

Lỗi **lặp lại** sau khi đã được góp ý ở vòng trước: ghi nhãn "lặp lại" và nhắc trong phần mentoring/điểm (mode intern), nhưng **không** tự nâng mức. Mức phản ánh tác động; chỉ nâng khi việc lặp lại làm tác động lớn thật (lan sang nhiều endpoint). Không đẩy 🟡/💡 lên 🟠 chỉ vì lặp lại (theo Google eng-practices: mức độ dựa trên tác động, không chặn merge vì chuyện quy trình).

**Hạ một mức** khi:
- cần điều kiện hiếm và khó tạo (ví dụ chỉ khi admin tự thao tác sai);
- đã có lớp bảo vệ khác chặn hậu quả (ví dụ DB constraint chặn, chỉ ra mã lỗi xấu);
- code nằm sau feature flag/tắt ở production.

**Loại bỏ** finding khi:
- không tái hiện được kịch bản bằng cách đọc code thật;
- đã được xử lý ở chỗ khác (filter global, interceptor, base class, middleware);
- là sở thích cá nhân, không có rule/quy ước/kịch bản;
- linter/type-checker đã bắt.

## 2. Kết luận PR

| Kết luận | Điều kiện |
|---|---|
| ✅ Đạt | Không có 🔴, không có 🟠. Lệnh build/lint/test đã chạy và pass |
| 🟡 Đạt có điều kiện | Không có 🔴; 🟠 ≤ 2 và đều sửa nhanh, rủi ro thấp; hoặc có lệnh chưa chạy được vì lý do môi trường |
| ❌ Cần sửa trước khi merge | Có ≥ 1 🔴, hoặc 🟠 > 2, hoặc build/test fail |

**Luật trần:** còn 🔴 ở nhóm Bảo mật hoặc Toàn vẹn dữ liệu (transaction, migration, khớp contract làm client hỏng) thì kết luận tối đa ❌, bất kể điểm.

## 3. Bảng điểm (mode `intern`, hoặc mode `team` có `--score`)

Mỗi tiêu chí chấm 0–4:

| Điểm | Ý nghĩa |
|---|---|
| 0 | Không có / sai nghiêm trọng (có 🔴 thuộc tiêu chí) |
| 1 | Có nhưng không nhất quán, nhiều 🟠 |
| 2 | Đạt mức bắt buộc, còn lỗi nhỏ giống baseline |
| 3 | Tốt, phần lớn quy tắc liên quan được tuân thủ, có test |
| 4 | Mẫu mực, có test chứng minh, có thể đưa ngược về baseline |

**Tổng = Σ(điểm × trọng số) / (4 × Σ trọng số) × 100.** Tiêu chí không áp dụng cho PR (ví dụ PR không đụng Redis) thì ghi "N/A" và loại khỏi cả tử lẫn mẫu.

Nếu project context khai báo **baseline có rubric riêng** (ví dụ `CODE_REVIEW_BASELINE.md` §7 với C1–C13, tổng trọng số 25), dùng **nguyên rubric đó** để điểm so được với các vòng trước. Finding SPEC-x khi đó tính vào tiêu chí tương ứng (contract lỗi → C6, quyền → C3, migration → C11), và kết quả đối chiếu tài liệu trình bày ở mục riêng của report.

### Rubric BE mặc định

| # | Tiêu chí | Trọng số | Rule liên quan |
|---|---|---|---|
| C0 | Khớp tài liệu mô tả (contract, SRS, ticket) | 3 | SPEC-1..9, SPEC-13 |
| C1 | Kiến trúc & phân tầng (theo project context) | 2 | PRJ-x, NEST-1..5, CC-25..29 |
| C2 | Validation input | 2 | NEST-6..12, EXP-9..11 |
| C3 | Bảo mật AuthN/AuthZ | 3 | SEC-1..16, NEST-17..21 |
| C4 | Toàn vẹn dữ liệu: transaction | 3 | NEST-22..27, LG-18..21 |
| C5 | Concurrency & state machine | 3 | LG-12..16 |
| C6 | Error contract | 2 | NEST-13..15, LG-22 |
| C7 | Truy vấn & hiệu năng | 2 | NEST-36..40, LG-26..29 |
| C8 | Cache & Redis | 2 | NEST-41..45 |
| C9 | Tích hợp ngoài & async | 1 | LG-7..11 |
| C10 | Observability | 1 | NEST-46..47 |
| C11 | Config & migration | 1 | NEST-28..35, NEST-48..49 |
| C12 | Test | 2 | TST-x |
| C13 | Chất lượng code | 1 | CC-x |
| | **Tổng** | **28** | |

### Rubric FE mặc định

| # | Tiêu chí | Trọng số | Rule liên quan |
|---|---|---|---|
| F0 | Khớp SRS / API contract | 3 | SPEC-10..13 |
| F1 | Kiến trúc & phân tầng (theo project context) | 2 | PRJ-x, RE-1..5 |
| F2 | Hooks & effect đúng | 3 | RE-6..11, NX-1..4, NX-16 |
| F3 | State & server state | 2 | RE-12..22, NX-5..9 |
| F4 | Form & validation | 2 | RE-23..26 |
| F5 | UX state & a11y | 1 | RE-31..33 |
| F6 | Bảo mật FE | 2 | SEC-16..20, NX-10..14, NX-20..21 |
| F7 | Hiệu năng & bundle | 1 | RE-27..30, NX-18..19 |
| F8 | Tái dùng design system & i18n | 1 | RE-4, RE-34, NX-15 |
| F9 | Test | 2 | TST-x |
| F10 | Chất lượng code | 1 | CC-x |
| | **Tổng** | **20** | |

PR fullstack: chấm 2 bảng riêng, ghi 2 điểm. Không gộp.

## 4. Đọc điểm

- Dưới 40: cần làm lại đáng kể.
- 40–59: đạt mức bắt buộc, còn nhiều chỗ phải sửa.
- 60–79: tốt.
- 80 trở lên: mẫu mực.

Điểm chỉ để theo dõi tiến bộ qua các vòng. Kết luận merge theo mục 2, không theo điểm.

## Nguồn

- Google Engineering Practices: *Comments* (phân biệt Nit/Optional/FYI với lỗi bắt buộc) — https://google.github.io/eng-practices/review/reviewer/comments.html
- Rubric BE C1–C13: kế thừa `CODE_REVIEW_BASELINE.md` §7 (nội bộ).
