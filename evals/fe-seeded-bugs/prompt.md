---
description: "PR React cài sẵn bug (query key thiếu tham số, copy server state vào store, XSS, thiếu empty/error state trái SRS, double submit, thiếu cleanup, không map E60): phải bắt đúng mức."
tags: [quality, fe, gate]
max_turns: 80
timeout_seconds: 1800
runs: 1
allowed_tools: [Read, Glob, Grep, Skill, Agent, TodoWrite, Write, Edit, Bash]
---

/rv:pr feature-users --depth standard
