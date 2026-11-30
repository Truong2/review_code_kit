# Mongoose documentation (mongoosejs.com)

- **Loại:** docs chính thức
- **Tác giả/đơn vị:** Automattic và Mongoose contributors
- **License:** MIT (repo `Automattic/mongoose`, gồm thư mục docs)
- **Phiên bản đối chiếu:** Mongoose 9.x (npm 9.13.1 lúc đọc). `sanitizeFilter` có từ Mongoose 6.
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://mongoosejs.com/docs/

## SRC-MONGOOSE-1 · `lean()`: nhanh và nhẹ hơn, trả POJO; dùng cho dữ liệu chỉ đọc

- **Mục:** https://mongoosejs.com/docs/tutorials/lean.html#when-to-use-lean
- **Rule:** EXP-18
- **Diễn giải:**
  - `lean` bảo Mongoose bỏ bước hydrate document. Query nhanh hơn, tốn ít bộ nhớ hơn, nhưng kết quả là plain object chứ không phải Mongoose document.
  - Nên dùng `lean()` khi chạy query rồi gửi kết quả nguyên vẹn (vd. trả về Express response), không sửa kết quả và không dùng custom getter. **Không** dùng khi cần sửa document (`save()`), getter, virtual hoặc transform.
  - EXP-18 viết "`lean()` cho read-only" là đúng nhưng cần thêm ngoại lệ getter/virtual/transform. Thiếu `lean` chỉ là vấn đề hiệu năng, mức thấp hơn injection (kit).
- **Trích:** "In general, if you do not modify the query results and do not use custom getters, you should use lean()."

## SRC-MONGOOSE-2 · `sanitizeFilter`: chống query selector injection (`{ $gt: '' }`)

- **Mục:** https://mongoosejs.com/docs/api/mongoose.html#Mongoose.prototype.sanitizeFilter()
- **Rule:** EXP-18
- **Diễn giải:**
  - `mongoose.sanitizeFilter(obj)` làm sạch filter khỏi query selector injection. Option global `sanitizeFilter: true` (mặc định `false`, xem `Mongoose.prototype.set()`) bọc mọi object lồng có property bắt đầu bằng `$` vào `$eq`.
  - Vì mặc định **tắt**, `Model.find({ email: req.body.email })` với body `{ "email": { "$gt": "" } }` khớp mọi document. Đó là kịch bản của EXP-18 (kit suy ra từ định nghĩa).
  - Cách khác: validate kiểu (chuỗi) trước khi đưa vào filter (SRC-EXPRESS-9), hoặc `mongoose.trusted()` cho filter dựng chủ đích.
- **Trích:** "Sanitizes query filters against query selector injection attacks"

## SRC-MONGOOSE-3 · Index khai trong schema; tắt `autoIndex` ở production

- **Mục:** https://mongoosejs.com/docs/guide.html#indexes
- **Rule:** EXP-18
- **Diễn giải:**
  - Index khai ở schema (field-level hoặc `schema.index(...)`). Khi app khởi động, Mongoose tự gọi `createIndex` cho từng index khai báo.
  - Docs khuyên **tắt** hành vi này ở production (`autoIndex: false` ở schema hoặc connection) vì tạo index có thể ảnh hưởng hiệu năng đáng kể. Index nên được tạo bằng bước triển khai riêng.
  - Vế "index cho field lọc" của EXP-18 nên hiểu là index phải có ở DB, không chỉ khai trong schema. Kiểm cách dự án tạo index (kit).
- **Trích:** "it is recommended this behavior be disabled in production since index creation can cause a significant performance impact."
