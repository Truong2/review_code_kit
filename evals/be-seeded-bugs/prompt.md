---
description: "PR NestJS cài sẵn 8 bug (migration drift, IDOR, lộ password, null lọt, side effect trước commit, N+1, 201 trái contract, thiếu ParseUUIDPipe): phải bắt đúng mức."
tags: [quality, be, gate]
max_turns: 80
timeout_seconds: 1800
runs: 1
allowed_tools: [Read, Glob, Grep, Skill, Agent, TodoWrite, Write, Edit, Bash]
---

/rv:pr feature-users --depth standard
