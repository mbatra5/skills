# Compliance Brief - {TICKET_REF}

**Generated:** {DATE}
**Mode:** read-only (no code changes, no test scenarios)
**Code read at:** {COMMIT_SHA}

{HEADLINE - source-of-truth comparison, e.g. "10 acceptance criteria and 18 design values compared: 2 gaps, 1 conflict"}

---

## 1. Ticket summary

| Field | Value |
|-------|-------|
| Reference | {TICKET_REF} |
| Title | {TITLE} |
| Type | {TYPE} |
| State | {STATE} |
| Author | {AUTHOR} (used in *Flag to:*) |

### Description
{DESCRIPTION_SUMMARY}

### Acceptance criteria
{AC_LIST - quoted, or "Missing"}

### Linked artifacts
| Type | Reference |
|------|-----------|
| Change-set(s) | {CHANGE_LINKS} |
| Design | {DESIGN_LINKS_OR_NONE} |
| Screenshots | {SCREENSHOTS_OR_NONE} |

---

## 2. Design summary

> If no design was provided, write: "No design input - analysis based on ticket and change-set only."

**Design nodes read:** {NODE_IDS - each device frame and spec-note frame}

### Expected behaviour / UI
{DESIGN_SUMMARY}

### States and breakpoints
{DESIGN_STATES}

### Design vs ticket alignment
| Item | In ticket? | In design? | Notes |
|------|------------|------------|-------|
| ... | ... | ... | ... |

---

## 3. Implementation summary (from the diff)

### Change-set
{CHANGE_DETAILS - author, reviewers, base branch, tip commit}

### Files changed (grouped)
| Group | Files | Purpose |
|-------|-------|---------|
| UI | ... | ... |
| Tracking | ... | ... |
| Core logic | ... | ... |
| Tests | ... | ... |
| Config / other | ... | ... |

### Behavioural summary
{IMPLEMENTATION_SUMMARY}

### Non-behavioural changes
{NON_BEHAVIOURAL}

---

## 4. Review lenses

### User-visible behaviour
- ...

### Analytics / tracking
- ...

### Regression risk
- Shared components affected: ...
- Edge cases a reviewer would flag: ...

### Accessibility / SEO
- ...

---

## 5. Review notes

> Format: `references/review-notes-format.md`. No tables in this section. Scope exclusions: {NONE_OR_LIST}

### {Component}: still wrong or risky vs spec (code read @ {SHA})

**G1 - {Headline}.** {Spec says ... (source)}. {Code does ... (`file:line`)}.
*Flag to:* {Dev name} (dev). {High / Medium / Low}.

### Spec conflicts to resolve (not dev defects; the dev followed one of the sources)

**C1 - {Question to decide}.** {Source A says ...}. {Source B says ...}. The code follows {source} (`file:line`).
*Flag to:* {Ticket author} (ticket author) + designer to choose one.

### Closed

- **Matches design:** ...
- **Matches the acceptance criteria:** ...
- **Dropped:** ... - {evidence}

---

## 6. Open questions

Only questions the review cannot answer itself.

1. ...

---

## 7. Next step

**STOP.** No test scenarios or file edits unless the user asks.

- [ ] Approve the brief
- [ ] Correct the scope and re-run
- [ ] Stop here
