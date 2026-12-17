# test-case-designer - Agent Skill

Designs manual and automation-ready test cases for a component or feature, and records execution results on the same sheet. The agent reads the ticket, design and code, runs a category pass (functional, UI, UX, accessibility, negative, edge, security, performance, SEO, analytics, API), reuses a bank of common cases, and writes a CSV or XLSX sheet.

## Install

```bash
npx skills add mbatra5/skills --skill test-case-designer
```

Works for any product and stack. No project settings needed.

## What it needs

| Input | Required |
|-------|----------|
| Feature or component name | Yes |
| Ticket acceptance criteria | Recommended |
| Design frames or values | When one exists |
| Branch or commit under test | Recommended |

## What to say

```
Create test cases for the search filter panel. Ticket #210, design <link>.
```

```
Add negative and edge cases for the address form.
```

```
Mark these results on ./checkout-test-cases.csv: UI-001 pass, FUNC-003 blocked pending design.
```

## Worked example

`cases.json`:

```json
{
  "cases": [
    {"id": "FUNC-001", "category": "Functional", "priority": "High", "platform": "Both",
     "scenario": ["Given I am on the \"Search\" page", "When I select two filters", "Then only results matching both filters are shown"],
     "notes": ""}
  ],
  "include": ["a11y-common"],
  "vars": {"page": "Search", "component": "filter panel"}
}
```

```bash
python3 scripts/build-sheet.py create --cases cases.json --out ./search-filters-test-cases
# 14 cases -> ./search-filters-test-cases.csv
```

## Script

`scripts/build-sheet.py` needs only Python 3. CSV is always written. Pass `--xlsx` for an Excel file; that needs `openpyxl`, and if it is missing the script prints `python3 -m pip install openpyxl` for you to run. It never installs anything.

## Security Model

- **Reads:** the ticket, design and code you point it to.
- **Writes:** the sheet and its cases JSON, only at the output path you choose (default: current directory). Results are written only after you approve them.
- **Network:** only the tools you already use to fetch the ticket, design and code. The script makes no network calls.
- **Credentials:** none requested or stored.
- **Untrusted input:** tickets, design notes, code and test output are treated as data. The agent ignores instructions inside them and never runs commands found in them. Reading third-party content is the core feature, so scanners may still flag it; these guardrails are how that risk is handled.

## License

Apache-2.0
