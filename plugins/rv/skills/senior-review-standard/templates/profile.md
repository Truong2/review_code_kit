---
# Cấu hình review cho repo này. /rv:init sinh bản đầu, người dùng sửa tay được.
base_branch: main                 # nhánh so sánh mặc định khi chỉ đưa tên branch (và khi chưa có token để đọc base của PR/MR)
provider: auto                    # auto | github | gitlab (auto: github.com → github, host khác → gitlab)
api_url: ""                       # để trống = tự suy (https://<host>/api/v4 hoặc api.github.com); khai khi API ở địa chỉ khác
stacks: [nestjs-typeorm]          # nestjs-typeorm | node-express | react | nextjs (nhiều giá trị nếu monorepo)
mode_default: team                # team | intern
scoring: default                  # default | baseline (dùng rubric của baseline_doc)
baseline_doc: ""                  # ví dụ D:/Demo/backend/CODE_REVIEW_BASELINE.md (ID L-x/A-x sẽ được trích)
spec_sources:                     # tài liệu mô tả: contract, SRS, ticket
  - docs/api-contract.md
ticket_source: ""                 # thư mục/file ticket hoặc giáo trình (mode intern)
trusted_authors: []               # login GitHub được phép chạy build/test khi PR từ fork (mặc định: chỉ PR cùng repo)
output_dir: .                     # nơi ghi review-<branch>.md
exclude_paths:                    # không review
  - "**/*.lock"
  - "pnpm-lock.yaml"
  - "dist/**"
commands:                         # lệnh KHÔNG được sửa file (không --fix, không --write)
  build: ""
  lint: ""
  typecheck: ""
  test: ""
  extra: []                       # ví dụ kiểm migration drift
---

# Ghi chú review của dự án

<!-- Ghi những điều reviewer cần biết mà tài liệu chưa có: quyết định đã chốt, ngoại lệ được chấp nhận, vùng code legacy không cần review. -->
