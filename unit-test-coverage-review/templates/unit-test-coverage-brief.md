# Unit Test Coverage Brief - {CHANGE_REF}

**Generated:** {DATE}
**Mode:** {A - Coverage | B - Coverage + suggestions}
**Source of truth:** change-set diff

**Change:** {CHANGE_REF} - `{SOURCE_BRANCH}` -> `{TARGET_BRANCH}`, tip {COMMIT_SHA}
**Reviewer local branch:** `{LOCAL_BRANCH}` (comparison only)

{HEADLINE - e.g. "5 changed modules: 3 Aligned, 1 Partial, 1 Gap. Verdict: Review with dev."}

---

## 1. Purpose

**Mode A:** Did the developer add or update unit tests in the change for the code they changed?
**Mode B:** Mode A plus good-to-have suggestions, as requested.

> Posture is based on the change-set diff, not the local checkout.

---

## 2. Inputs

| Source | Used |
|--------|------|
| Change-set (primary) | {CHANGE_REF} - all changed files and hunks |
| Ticket | {TICKET_REF_OR_NONE} |
| Compliance brief | {YES_NO} |
| Local snapshot | {YES_NO} - supplementary only |

---

## 3. Production vs tests in the change

| Metric | Count |
|--------|-------|
| Production files changed | {P_COUNT} |
| Unit test files changed | {T_COUNT} |
| New tests (from diff) | {NEW_TEST_COUNT} |
| Modules with production changes | {MODULE_COUNT} |

### Production files
| Module | Paths |
|--------|-------|
| ... | ... |

### Test files
| Module | Path | Diff summary |
|--------|------|--------------|
| ... | ... | e.g. +3 tests; amount -> total |

---

## 3b. Change vs local branch

| Check | Result |
|-------|--------|
| Source branch available locally? | {YES / NO - diff-only analysis} |
| Local branch | `{LOCAL_BRANCH}` |

| Item | In change | On local | Notes |
|------|-----------|----------|-------|
| ... | ... | ... | e.g. 3 new tests only in the change |

**Summary for reviewer:** {e.g. "The change adds 3 tests that are not on your branch yet."}

---

## 4. Module posture (from the change-set)

| Module | Production changed | Tests changed | Diff (tests) | Posture | Notes |
|--------|--------------------|---------------|--------------|---------|-------|
| ... | Yes/No | Yes/No | +N, -N | Aligned / Partial / Gap | ... |

- **Aligned** - production and tests both changed
- **Partial** - production changed; existing tests not updated
- **Gap** - production changed; no test changes

---

## 5. Verdict

| Verdict | {ADEQUATE / REVIEW WITH DEV / UNKNOWN} |
|---------|----------------------------------------|

**Rationale (facts from the change):** {PARAGRAPH}

---

## 6. Confirm with dev

> Format: `references/review-notes-format.md`. No tables in this section.

**UT1 - {Headline}.** {Fact from the diff, with paths}. {What to cover}.
*Flag to:* {Dev name} (dev), {Reviewer names} (reviewers).

---

## 7. Good-to-have tests (Mode B only)

| ID | Type | Module | Good-to-have suggestion | Source |
|----|------|--------|-------------------------|--------|
| UT-S1 | Existing / Coverage / New | ... | ... | Diff / Ticket |

---

## 8. Local snapshot (optional - not used for posture)

> Informational, on `{LOCAL_BRANCH}` at the time of review.

| Module | Local test files | Local test count |
|--------|------------------|------------------|
| ... | ... | ... |

---

## 9. Next step

**STOP.**

- [ ] Adequate - no action
- [ ] Check out the source branch before running tests locally
- [ ] Discuss sections 6 and 7 with the dev
