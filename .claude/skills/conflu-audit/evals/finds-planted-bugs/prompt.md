---
tags: [conflu-audit]
max_turns: 120
timeout_seconds: 3600
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash, Agent]
---

Run a full audit of the site in this checkout and tell me what's broken. Report only, don't change anything. Skip the lead-time audit and the full UI test suite this time; they take too long.

Input files: planted.patch
