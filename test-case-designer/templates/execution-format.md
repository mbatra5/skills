# Execution format - recording results on the test case sheet

Results go into extra columns on the same sheet as the test cases. A new run overwrites the result cells for the rows it covers. Rows the run did not cover keep their previous values, and the **Build** column shows which build each result belongs to.

---

## 1. Columns (after Notes, exact order)

| Column | Content |
|--------|---------|
| **Status** | One value from section 2 |
| **Actual result** | What happened. Required when Status is Fail, Blocked or Code verified; optional for Pass. |
| **Run date** | `YYYY-MM-DD` |
| **Environment** | Where it ran: environment name, host, or `code read` |
| **Build** | Short commit SHA of the code checked, or the deployed build ID |
| **Browser-specific** | `Yes` when the result depends on a browser-specific method (for example forced pseudo-states or an engine-only accessibility tree). Otherwise `No`. |

## 2. Status values

| Status | Meaning | Who sets it |
|--------|---------|-------------|
| **Pass** | Behaviour observed on a rendered or running build and matches the expected result | Automated run, tester |
| **Fail** | Observed behaviour differs from the expected result | Automated run, code read (when the code clearly cannot meet the spec), tester |
| **Code verified** | The code clearly implements the expected result, but it has not been observed running | Code read only |
| **Blocked** | Cannot be judged yet. Actual result starts with the reason: `Pending dev confirmation: ...`, `Pending design confirmation: ...`, `Target unreachable: ...`, `Environment unavailable: ...` | Anyone |
| **Not run** | Not covered by this run | Default |

Rules:
- A code read never gives **Pass**. Upgrade Code verified to Pass only after a rendered or running check.
- Never set a status for code that is not the build under test. Record the build every time.
- A Fail from a code read names the file and the exact behaviour in Actual result.

## 3. Writing results

1. Collect results as JSON:
   ```json
   {
     "runDate": "2026-01-15",
     "environment": "staging",
     "build": "4f2a9c1",
     "results": [
       { "id": "UI-001", "status": "Pass", "actual": "", "browserSpecific": "No" },
       { "id": "FUNC-003", "status": "Blocked", "actual": "Pending design confirmation: build uses 70px, design shows 80px", "browserSpecific": "No" }
     ]
   }
   ```
   `runDate`, `environment` and `build` apply to every row unless a result overrides them.
2. Show the results table to the user and wait for approval.
3. Run `scripts/build-sheet.py results --sheet <csv or xlsx> --results <json>`. It updates the sheet and the other format beside it if one exists, and reports unknown IDs instead of adding rows.

## 4. Chat summary after a results run

State: counts per status, the build and environment, which IDs changed status, and every Fail and Blocked with its reason.
