# Reporting rules - results mode

Follow every rule before reporting results. A report that breaks one must be fixed first.

## 1. What ran comes first

| Step | Ran | Evidence | Build | Environment | Reason if not run / failed |
|------|-----|----------|-------|-------------|----------------------------|

- **Ran** is `yes`, `no` or `failed`. No evidence means `no`.
- **Evidence** is a file path or the exact command and its output.
- A step that ran against a different build than the one under test is `no`, with the reason.
- If any requested step did not run, the report title says **Partial run**.

## 2. Coverage ledger

After What ran, before results:
1. **Planned** - case IDs in scope.
2. **Executed** - IDs that ran.
3. **Not executed** - IDs that did not run, each with its reason.
4. **Noticed but not checked** - anything seen that was out of scope.

## 3. No status without evidence

| Status | Needs |
|--------|-------|
| Pass | A rendered, running or manual observation with evidence, compared with the source of truth (design or ticket) |
| Fail | An observation, or a code read naming file and behaviour |
| Code verified | A code read at a stated commit |
| Blocked | A stated reason |
| Not run | Default |

## 4. No execution wording without proof

Do not write "tested", "verified" or "confirmed on the build" unless that step has evidence in the What ran table.

## 5. Triage every Fail

For each Fail, work out the most likely cause before naming an owner: test data or fixture, authored content, design source, check configuration, environment, or code (only when the others are ruled out). If the cause is not code, the status is Blocked (pending confirmation), not Fail.

## 6. Self-check

Every claim in the summary maps to an evidence file, a quoted command output or a stated source. Sheet rows contain no ticket IDs, change numbers, finding codes or links.
