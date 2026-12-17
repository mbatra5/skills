# Input sources and lean fetching

The skill names what it needs. How it is fetched depends on the user's tools. Use whatever is available, in this order of preference: content already in the conversation, local git, a CLI, an MCP or API tool, or ask the user to paste it.

## Ticket

| Tool | Example |
|------|---------|
| GitHub | `gh issue view <n> --json title,body,author,labels` |
| GitLab | `glab issue view <n>` |
| Azure DevOps | work item fetch with only title, type, state, created-by, description, acceptance criteria |
| Jira / Linear | issue fetch limited to summary, description, acceptance criteria, reporter |
| Pasted | Use as given |

Rules:
- Request named fields only, never "all fields".
- Fetch linked changes (PR or MR links) in a separate small request.
- Skip comments and history unless the user asks.
- If acceptance criteria are in a non-standard field, check once; do not fetch everything to find it.
- Strip HTML to plain text before writing the brief.

## Change-set

| Tool | Example |
|------|---------|
| Local git | `git diff <base>...HEAD --stat`, then `git diff <base>...HEAD -- <path>` |
| GitHub | `gh pr view <n> --json files,author,reviewRequests,baseRefName`, then `gh pr diff <n>` |
| GitLab | `glab mr view <n>`, `glab mr diff <n>` |
| Azure DevOps | PR fetch with changed files only, then changes with diffs and without full line content, paginated |
| Pasted | Use as given |

Rules:
- File list first, then diffs for the filtered subset.
- Exclude lockfiles, snapshots, generated files, build output and vendored code before fetching diffs.
- If there are many relevant files, group by module and diff the highest-signal files first.
- Never request full file bodies for every changed file.

## Design

| Tool | Approach |
|------|----------|
| Design tool MCP (for example Figma) | Read the specific node ids from the links: variables or tokens, structured design context, one screenshot |
| Screenshots | Read as given; note that exact values may be unavailable |
| Spec document | Extract the values and rules it states |

Rules:
- Use node ids from the links; never browse the whole file.
- One reference screenshot per component, not per frame.
- Screenshot-only comparison cannot prove exact values; say so.
