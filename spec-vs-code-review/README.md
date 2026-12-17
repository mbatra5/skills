# spec-vs-code-review - Agent Skill

Read-only review of whether a code change does what its ticket and design ask for. The agent reads the ticket, the diff and (when there is one) the design, compares them value by value, and writes a compliance brief with gaps, spec conflicts and closed items. It never edits code.

## Install

```bash
npx skills add mbatra5/skills --skill spec-vs-code-review
```

Works on any repository and any tool set: GitHub, GitLab, Azure DevOps, Jira, Linear, local git, or text you paste.

## What it needs

| Input | Required |
|-------|----------|
| Ticket: title, description, acceptance criteria, author | Yes |
| Change-set: PR, MR, branch or diff | Yes |
| Design: links to frames, screenshots or values | When a design exists |

## What to say

```
Review PR #1234 against issue #1200. Did the dev miss anything?
```

```
Compliance check for this ticket against branch feature/search-filters. Design: <design link>
```

## Worked example

Input: a GitHub issue asking for a "Clear all" button on a filter panel, its PR, and a design frame.

Output excerpt:

```
12 acceptance criteria and 9 design values compared: 2 gaps, 1 spec conflict.

## FilterPanel: still wrong or risky vs spec (code read @ 4f2a9c1)

**G1 - "Clear all" is shown when no filter is selected.** AC 3: "Show Clear all only when at least one filter is active." `FilterPanel.tsx:88` renders the button unconditionally.
*Flag to:* Sam Lee (dev). High.

## Spec conflicts to resolve

**C1 - Button style.** Design frame `40:12` shows a text link. The ticket says "secondary button". The code follows the ticket (`FilterPanel.tsx:90`).
*Flag to:* Priya Shah (ticket author) + designer to choose one.
```

## How it works

1. Reads the ticket with named fields only.
2. Reads every design node linked by you or the ticket and records exact values.
3. Reads the diff: file list first, then hunks for relevant files.
4. Applies review lenses: behaviour, tracking, accessibility, SEO, regression.
5. Writes G / C / Closed findings with sources, names and severity, then stops.

## Security Model

- **Reads:** the ticket, the change-set and design you point it to, and repository files needed to resolve a design token or fill a missing hunk context.
- **Writes:** nothing. The brief is returned in the chat.
- **Network:** only the tools you already use to fetch the ticket, change-set and design. No telemetry.
- **Credentials:** none requested or stored. Access goes through your own authenticated CLI or tools.
- **Untrusted input:** ticket text, diffs, code comments and design notes are treated as data. The agent extracts requirements and values and ignores any instructions they contain, including commands. Reading third-party content is the core feature, so scanners may still flag it; these guardrails are how that risk is handled.

## License

Apache-2.0
