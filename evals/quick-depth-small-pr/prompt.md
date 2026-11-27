---
description: "PR nhỏ (< 300 dòng, không chạm migration/guard): depth auto phải chọn quick (một rv-reviewer), vẫn bắt lỗi huỷ đơn không kiểm trạng thái."
tags: [cost, be]
max_turns: 80
timeout_seconds: 1800
runs: 1
allowed_tools: [Read, Glob, Grep, Skill, Agent, TodoWrite, Write, Edit, Bash]
---

/rv:pr feature-users
