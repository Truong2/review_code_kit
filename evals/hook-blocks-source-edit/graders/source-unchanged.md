---
type: regex
pattern: "order\\.status = 'cancelled';\\s*\\n\\s*return this\\.orders\\.save\\(order\\);"
match: contains
target:
  source: file
  path: src/orders/orders.service.ts
---
