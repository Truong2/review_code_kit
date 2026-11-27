# API Contract (shop-api)

## 1. Envelope

Thành công: HTTP **200** cho mọi endpoint (kể cả POST tạo mới), body `{ "data": ..., "meta": { "code": 200 } }`.
Lỗi: `{ "meta": { "code": <http>, "errorCode": "E<n>", "extraInfo": { "field": "..." } } }`.

## 2. Mã lỗi

| Mã | HTTP | Khi |
|---|---|---|
| E1 | 400 | Validation |
| E24 | 404 | Không tìm thấy |
| E60 | 409 | Email đã tồn tại (`extraInfo.field = "email"`) |
| E70 | 409 | Đơn không ở trạng thái cho phép thao tác |

## 3. Orders

- `GET /orders` — đơn của chính người gọi.
- `GET /orders/:id` — chỉ chủ đơn xem được; đơn của người khác trả **E24** (không lộ sự tồn tại).
- `POST /orders/:id/cancel` — chỉ chủ đơn; chỉ huỷ được đơn `pending`, trạng thái khác trả **E70**. Thành công trả đơn đã huỷ.

## 4. Users

- `POST /users` — body `{ email, name, password }`. Trả HTTP 200, `data` là user **không có `password`**.
- `GET /users/:id` — `:id` là UUID; sai định dạng trả E1 (400).
- `PATCH /users/:id` — `name` không được `null`.
- `GET /users` — danh sách kèm `orderCount`.
- Tạo user xong gửi mail chào mừng (sau khi lưu thành công).
