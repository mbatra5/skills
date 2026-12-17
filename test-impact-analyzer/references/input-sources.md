# Input sources and lean fetching

Use whatever is available, in this order: content already in the conversation (a compliance or unit test brief), local git, a CLI, an MCP or API tool, or ask the user to paste it.

## Change-set

| Tool | Example |
|------|---------|
| Local git | `git diff <base>...HEAD --name-status`, then `git diff <base>...HEAD -- <path>` |
| GitHub | `gh pr view <n> --json files,baseRefName`, then `gh pr diff <n>` |
| GitLab | `glab mr view <n>`, `glab mr diff <n>` |
| Azure DevOps | PR fetch with changed files only, then changes with diffs and without full line content, paginated |
| Pasted | Use as given |

File list first; exclude lockfiles, snapshots, generated and build output; then hunks for relevant files.

## Ticket

| Tool | Example |
|------|---------|
| GitHub | `gh issue view <n> --json title,body` |
| Jira / Linear / Azure DevOps | Fetch title and acceptance criteria only |

Skip comments and history.
