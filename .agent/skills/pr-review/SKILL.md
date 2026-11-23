---
name: pr-review
description: Review a GitHub pull request for bugs, security issues, performance and code quality, and post the findings as PR comments. Use when asked to review a PR.
---

# PR Review

The PR branch is already checked out in the current working directory.

## Steps

1. Run `gh pr view <number>` to read the title, description and linked issues.
2. Run `gh pr diff <number>` to see exactly what changed. Review only the changed code, reading surrounding files when you need context.
3. Check the changes against the checklist below.
4. Post inline comments with `mcp__github_inline_comment__create_inline_comment` (with `confirmed: true`) for issues tied to specific lines.
5. Post one summary comment with `gh pr comment <number> --body "..."`.

## Checklist

- **Correctness:** logic errors, unhandled edge cases, null/undefined handling, off-by-one errors.
- **Security:** injection, hardcoded secrets, missing auth checks, unsafe input handling.
- **Performance:** unnecessary loops or queries, N+1 patterns, large allocations.
- **Tests:** new behaviour has tests; changed behaviour has updated tests.
- **Readability:** clear names, no dead code, comments where intent isn't obvious.

## Summary comment format

```
## Claude Review

**Verdict:** Looks good / Minor changes suggested / Changes requested

**Issues found:** short list, most important first (or "None")

**Suggestions:** optional, non-blocking improvements
```

## Rules

- Be specific: name the file and line and say how to fix the issue.
- Mark severity on each inline comment: 🔴 blocking, 🟡 should fix, 🟢 nit.
- Don't comment on pure formatting that a linter would catch.
- If the PR is fine, say so briefly; don't invent problems.
- Only post GitHub comments; don't reply with review text as a message.
