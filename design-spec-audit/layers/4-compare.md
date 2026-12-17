# Layer 4 - Compare and report

Merge Layers 1, 2 and 3 into one verdict table, then map verdicts to test-case statuses.

## Verdicts

| Verdict | Meaning |
|---------|---------|
| **Match** | Design, code and rendered value agree. |
| **Code wrong** | The code uses a different token or value from the design. |
| **Overridden** | The code is right, but another rule wins the cascade at runtime; the rendered value differs from the code. |
| **Missing in design** | Behaviour exists in code but the design does not specify it. |
| **Spec unclear** | Design and ticket disagree, or the value is not specified. |
| **Target unreachable** | No page renders the component in the situation the check needs, or the target did not load. The check cannot run. |

## Assignment rules

1. Layer 3 ran and matches Layer 1 -> **Match**, even if the code reaches it by another route.
2. Layer 3 differs from Layer 1 and Layer 2 also differs -> **Code wrong**.
3. Layer 2 matches Layer 1 but Layer 3 differs -> **Overridden**.
4. Layer 3 did not run: Layer 2 matches -> **Match** (code-only, not runtime-verified); Layer 2 differs -> **Code wrong**.
5. The design has no value for the property -> **Missing in design**.
6. Design and ticket contradict -> **Spec unclear**.
7. The check needs a target that does not exist or did not load -> **Target unreachable**.

## Normalise before comparing

- Pixel values: compare as numbers, +-1px tolerance on sizes.
- rem: convert at the root font size (16px unless the project sets another).
- Colours: normalise hex, `rgb()` and `rgba()` to `rgb(r, g, b)` / `rgba(r, g, b, a)`. Exact match, no tolerance.
- `line-height: normal`: treat as 1.2 x font size.
- Custom properties: compare their computed value.

## Report

Fill `templates/audit-report.md`. Group checks: colours; spacing and layout; motion and behaviour; props and variations; accessibility; images and network; target coverage; console and security. Each row: ID | Check | Design | Code | Rendered | Verdict | Notes.

## Status mapping

| Verdict | Evidence | Status |
|---------|----------|--------|
| Match | Render scan or manual run | Pass |
| Match | Code read only | Code verified |
| Code wrong / Overridden | any | Fail |
| Missing in design / Spec unclear | any | Blocked - "Pending dev/design confirmation: ..." |
| Target unreachable | any | Blocked - "Target unreachable: ..." |
| Out of scope for this run | - | Not run |

A code read never gives Pass. A sweep observation never gives any status.

Before mapping a mismatch to Fail, triage it per `references/reporting-rules.md` (fixture, authored content, design source, check config, environment, code). Non-code causes map to Blocked with the cause.

Every result records the build it was checked against. Before writing results, confirm `git rev-parse origin/{branch}` still equals the audited commit; if not, say the results belong to the older commit.

Present the results. With the user's approval, write them to the project's test case sheet (the `test-case-designer` skill can do this in Results mode, if installed).

## Summary to present

Apply `references/reporting-rules.md` first (What ran, skipped steps, manifest, coverage ledger). Then:

```
Audit: {Component} - {mode that ran} (requested: {mode}) - {date}
Target: {URL base} / Commit: {sha}

Totals: {n} Match | {n} Code wrong | {n} Overridden | {n} Missing in design | {n} Spec unclear | {n} Target unreachable

Action items:
  - Developer: Code wrong, Overridden, Spec unclear
  - Design: Missing in design
  - QA: Target unreachable, manual checks remaining

Statuses ready. Approve to write them.
```
