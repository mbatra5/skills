# Test Case Sheet - {FEATURE_NAME}

Deliverable for QA sign-off and automation planning. Always produce a file when the user asks for test cases; never only list them in chat. CSV is the default; add XLSX when the user asks and `openpyxl` is available.

---

## 1. Columns (exact order)

| Column | Content |
|--------|---------|
| **ID** | `{PREFIX}-{NNN}`: prefix from section 2, three-digit number, restart per prefix. No project prefix. |
| **Category** | One value from section 2 |
| **Priority** | High / Medium / Low |
| **Platform** | Desktop / Mobile / Both (or the project's own platform names) |
| **Scenario** | Given / And / When / Then, one step per line, simple English. Match the wording style of the project's existing feature or test files when there are any. |
| **Notes** | Plain text only. No ticket IDs, change numbers, finding codes or links. Use for: expected values, why it matters, "Pending dev confirmation: ...", "Manual check". |

The execution columns (Status, Actual result, Run date, Environment, Build, Browser-specific) are defined in `execution-format.md`. They ship empty with the design sheet.

## 2. Categories and ID prefixes

| Category | Prefix | Covers |
|----------|--------|--------|
| Author | AUTH | Content authoring: fields, validation, publish, preview, localisation |
| Functional | FUNC | Core behaviour, regression of neighbouring features |
| UI | UI | Layout, colours, spacing, breakpoints, aspect ratios, visual baselines |
| UX | UX | Smoothness, feel, interaction quality, state after navigation |
| Accessibility | A11Y | Keyboard, screen reader, reduced motion, automated scan, reflow, focus |
| Negative | NEG | Missing or invalid data, failed loads, validation |
| Edge | EDGE | Boundary positions, extreme widths, orientation, unusual assets |
| Security | SEC | Untrusted text rendering, mixed content, data leakage, console errors |
| Performance | PERF | Interaction performance, asset weight, layout shift |
| SEO | SEO | Heading outline, image alt, crawlable markup |
| Analytics | ANA | Tracking events fired or explicitly not fired |
| API | API | Request and response behaviour of services |

Skip a category only when it does not apply, and say so in the chat summary rather than leaving empty rows.

## 3. Writing rules

1. **Simple English.** A tester who has never seen the code can run it.
2. **One behaviour per case.** Split "and also checks X" into a new row.
3. **Automation-ready wording.** Steps should map 1:1 to test steps:
   - `Given I am on the "<page>" page`
   - `When I press Tab` / `When I open the modal`
   - `Then I can see ...` / `Then I cannot see ...`
4. **Observable outcomes only.** No implementation detail in Then steps unless it is the only check (note it as a developer-tools check).
5. **Spec over code** when they disagree. Write the expected behaviour from the ticket or design; put `Pending dev confirmation: <what the build does today>` in Notes.
6. **Multiple contexts, one case.** If the same behaviour must hold in several hosts, write it once ("Given a page or modal contains ...") and state the rule in the chat summary.
7. **Cross-browser is a run rule, not a row.** Every case runs on the browser and device matrix in the chat summary.
8. **Manual vs automation** goes in Notes when it cannot be automated in the current suite.

## 4. Coverage

Coverage rules per category: `references/categories.md`. Starter lists per kind of component: `references/component-types.md`. Apply both every time.

## 5. File output

- Save to a path the user chooses; default `./{feature-kebab}-test-cases.csv` in the current directory.
- Keep the cases JSON next to it (`{feature-kebab}-cases.json`) so later edits regenerate the same sheet.
- CSV: UTF-8, all fields quoted, steps separated by line breaks inside the quoted cell.
- XLSX (on request): header bold and frozen, wrapped Scenario, Notes and Actual result.
- Generate with `scripts/build-sheet.py create`. Never commit sheets or case JSON unless the user asks.

## 6. Chat summary after the files

State: file paths, row count per category, the browser and device run matrix, the multi-context rule, and which rows are "Pending dev confirmation".
