# Input sources and lean fetching

Use whatever is available, in this order: content already in the conversation, local git, a CLI, an MCP or API tool, or ask the user to paste it.

## Change-set

| Tool | Example |
|------|---------|
| Local git | `git diff <target>...<source> --name-status`, then `git diff <target>...<source> -- <test paths>` |
| GitHub | `gh pr view <n> --json files,author,reviewRequests,baseRefName,headRefName`, then `gh pr diff <n>` |
| GitLab | `glab mr view <n>`, `glab mr diff <n>` |
| Azure DevOps | PR fetch with changed files only, then changes with diffs and without full line content, paginated until all files are covered |
| Pasted | Use as given |

Rules:
- Get the **complete** changed file list. Paginate; never stop at the first page.
- Exclude `excludeFromChangeSet` paths before fetching diffs.
- Read hunks, not full files.

## Ticket (Mode B only)

Fetch only title and acceptance criteria. Skip comments and history.
