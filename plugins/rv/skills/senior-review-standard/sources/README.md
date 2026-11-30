# Kho nguồn đối chiếu (sources/)

Mỗi rule trong `references/` phải truy được về **nguồn gốc có thật**: sách, docs chính thức, chuẩn bảo mật. Kho này để **kiểm chứng**, không hiện ra comment trên PR/MR:
- `rv-verifier` tra nguồn của rule trước khi chốt một finding (đúng phạm vi, đúng phiên bản, đúng mức). Có thể nó loại hoặc hạ mức finding nếu nguồn không ủng hộ.
- Reviewer tra khi chưa chắc một rule áp dụng thế nào.
- Người bảo trì dùng kho này để biết rule nào dựa trên đâu khi sửa rule.

Tra cứu: `node scripts/sources.mjs lookup <RULE-ID...>`, `search <từ khoá...>`, `get <SRC-ID...>`, `check`.

## Định dạng

Mỗi file là một nguồn (một cuốn sách, một bộ docs). Mỗi thẻ `## SRC-…` là một mục cụ thể của nguồn đó.

```markdown
# React docs (react.dev)

- **Loại:** docs chính thức
- **Tác giả/đơn vị:** Meta, React team
- **License:** CC BY 4.0
- **Phiên bản đối chiếu:** React 19
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://react.dev

## SRC-REACT-1 · Rules of Hooks: chỉ gọi Hook ở cấp cao nhất

- **Mục:** https://react.dev/reference/rules/rules-of-hooks
- **Rule:** RE-1, RE-2
- **Diễn giải:**
  - Điều nguồn quy định, viết lại bằng lời của kit, đủ để chốt đúng/sai cho một đoạn code.
  - Ngoại lệ mà nguồn nêu rõ.
- **Trích:** "Câu nguyên văn ngắn, ≤ 25 từ." (tuỳ chọn)
- **Phạm vi/phiên bản:** Điều kiện áp dụng, khác biệt giữa các phiên bản. (tuỳ chọn)
```

## Luật

1. **ID thẻ** có dạng `SRC-<KEY>-<n>`. `KEY` là chữ in hoa hoặc số, mỗi file một `KEY`. ID không bao giờ đánh lại số hay tái dùng; thẻ bỏ thì ghi `(deprecated)` vào tiêu đề. Luật giống ID rule trong RULES-POLICY.md.
2. **Rule:** chỉ ghi ID có thật trong `references/rules-index.json`. Một thẻ có thể ủng hộ nhiều rule, một rule có thể có nhiều thẻ.
3. **Chỉ ghi điều nguồn thật sự nói.**
   - Đã mở trang và đọc: ghi URL có anchor tới đúng mục.
   - Với sách không đọc nguyên văn được: ghi chương/mục chính xác, như `Clean Code (2008), ch.17, F3 Flag Arguments`.
   - Rule là suy luận của kit, nguồn không nói thẳng: ghi rõ trong *Diễn giải* "kit suy ra từ…".
4. **Bản quyền:**
   - Sách có bản quyền (*Clean Code*, *Refactoring*…): chỉ ghi mã mục + diễn giải, **không** có dòng *Trích*. Không dùng bản PDF/EPUB lậu làm nguồn.
   - License có điều khoản NonCommercial/NoDerivatives (CC BY-NC-SA, CC BY-NC-ND…): cũng chỉ diễn giải, vì kit có thể dùng trong công ty hoặc public.
   - Nguồn license mở (CC BY, MIT, CC BY-SA, Apache…): trích tối đa 25 từ mỗi thẻ, ghi license ở đầu file.
   - `sources.mjs check` chặn dòng *Trích* khi dòng License có "bản quyền", "copyright" hoặc NC/ND.
5. Không chép code mẫu dài từ nguồn. Cần minh hoạ thì viết lại tối giản.
