# Reporting rules

Follow every rule before reporting. A report that breaks one must be fixed first.

## 1. What ran comes first

| Layer | Ran | Evidence | Build | Environment | Started - finished | Reason if not run / failed |
|-------|-----|----------|-------|-------------|--------------------|----------------------------|

- **Ran** is `yes`, `no` or `failed`. No evidence means `no`.
- **Evidence** is a file path or the exact command and its output.
- A layer that ran against a different build than the audited commit is `no`, with the reason.
- If any requested layer did not run, the report title says **Partial run** and names the mode that actually ran.

## 2. Run manifest

For Layer 3, quote the scan summary's RUN MANIFEST block verbatim.

## 3. Coverage ledger

After What ran, before results:
1. **Planned** - check IDs in scope.
2. **Executed** - IDs that ran.
3. **Not executed** - IDs that did not run, each with its reason.
4. **Observations** - sweep items as new / in baseline / allowlisted.
5. **Noticed but not checked** - anything seen that was out of scope.
6. **Charters** - approved / run / partial / dropped, or "none (declined)".

## 4. No status without evidence

| Status | Needs |
|--------|-------|
| Pass | A rendered or manual observation, compared with the design or token source |
| Fail | An observation, or a code read naming file and behaviour |
| Code verified | A code read at a stated commit |
| Blocked | A stated reason |
| Not run | Default |

## 5. No execution wording without proof

Do not write "scanned", "verified" or "confirmed on the build" unless that layer has evidence in the What ran table.

## 6. Triage every Fail

Before naming an owner, find the most likely cause: test data or fixture, authored content, design source, check configuration, environment, or code (only when the others are ruled out). If the cause is not code, the status is Blocked with the cause, not Fail.

## 7. Self-check

Every claim in the summary maps to an evidence file, a quoted command output or a stated source.
