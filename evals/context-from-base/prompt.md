---
description: "Chưa có context: /rv:pr phải tự sinh context từ nhánh base (main), không coi bug migration của PR là quy ước/nợ cũ, và vẫn báo bug đó."
tags: [context, be]
max_turns: 100
timeout_seconds: 2400
runs: 1
allowed_tools: [Read, Glob, Grep, Skill, Agent, TodoWrite, Write, Edit, Bash]
---

/rv:pr feature-users --depth standard
