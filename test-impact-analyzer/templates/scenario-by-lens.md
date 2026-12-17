# Test Scenario Proposal - {CHANGE_REF}

**Generated:** {DATE}
**Mode:** read-only analysis (no code changes)
**Change tip:** {COMMIT_SHA}

**Inputs:**
- Ticket: {TICKET_REF_OR_UNKNOWN}
- Compliance brief: {ATTACHED | NOT_USED}
- Unit test brief: {ATTACHED | NOT_USED}

{HEADLINE - e.g. "4 changed modules, 2 consumers: 9 scenarios (3 P1, 4 P2, 2 P3); 5 already covered"}

---

## 1. Change summary

| Changed area | Files | Primary lenses |
|--------------|-------|----------------|
| ... | ... | ... |

### Fan-out (one level)
| Changed module | Consumers | Their tests |
|----------------|-----------|-------------|
| ... | ... | ... |

---

## 2. Existing coverage

What automation already exists for the affected modules (from the repository, never guessed):

| Suite | Path | Covers today |
|-------|------|--------------|
| {suite name from settings} | `...` | ... |

---

## 3. Dev gap vs test gap (when a compliance brief exists)

| Gap | Dev gap? | Test covers? | Test gap? | Recommendation |
|-----|----------|--------------|-----------|----------------|
| G1 | Yes / No | Yes / Partial / No | Yes / No | Fix dev / Add test / Run existing test / No action |

---

## 4. Scenarios by lens

> Natural language, so a reviewer can approve without reading test code. Number within each lens (F1, U1, A11y1, A1, API1, SEO1, P1...). Include only lenses in scope.

### {Lens name}

| ID | Scenario | Suite / tag | Platform | Priority | vs existing | Action |
|----|----------|-------------|----------|----------|-------------|--------|
| F1 | ... | `{suite}` `{tag}` | {platform or All} | P1 / P2 / P3 | Covered / Partial / Missing | No change / Update data / Update locator / Update steps / New scenario / Manual |

---

## 5. Summary

| Category | P1 | P2 | P3 | Total |
|----------|----|----|----|-------|
| New scenario | ... | ... | ... | ... |
| Update data | ... | ... | ... | ... |
| Update locator | ... | ... | ... | ... |
| Update steps | ... | ... | ... | ... |
| No change | ... | ... | ... | ... |
| Dev gap - run existing test | ... | ... | ... | ... |
| Manual (no suite) | ... | ... | ... | ... |

---

## 6. Targeted validation commands (after approval)

```bash
# From settings runCommand, with {tag} or {path} filled in per approved scenario
{RUN_COMMAND}
```

---

## 7. Next step

To implement, reply with the scenario IDs, for example: `Implement F1 and A11y2.`

**STOP.** No file edits until IDs are approved.
