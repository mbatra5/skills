# test-impact-analyzer - Agent Skill

Read-only test impact analysis for a code change. The agent maps the diff to your existing automated tests, follows one level of consumers for regression scope, separates dev gaps from test gaps, and proposes numbered scenarios by quality lens with priority and action. It edits tests only for the scenario IDs you approve.

## Install

```bash
npx skills add mbatra5/skills --skill test-impact-analyzer
```

Works with any test stack (Playwright, Cypress, WebdriverIO, pytest, JUnit, Go test and others), any code host and any ticket tool.

## What it needs

| Input | Required |
|-------|----------|
| Change-set: PR, MR or branch diff | Yes |
| Ticket (title, acceptance criteria) | Recommended |
| Compliance brief or unit test brief | Optional |

## First run

On first use the skill discovers your test suites with a small budget: one tree listing, one manifest read and up to three sample test files. It shows the suites, paths and run commands it found, asks about anything it could not determine, and saves `.qa-skills/test-impact-analyzer.yaml` after you approve. Later runs read that file.

## What to say

```
What should we test for PR #318?
```

```
Test impact for branch feature/checkout-address against main. Lenses: functional, accessibility.
```

```
Implement F1 and A11y2.
```

## Worked example

```
3 changed modules, 2 consumers: 7 scenarios (3 P1, 3 P2, 1 P3); 4 already covered.

### Functional
| ID | Scenario | Suite / tag | Platform | Priority | vs existing | Action |
| F1 | Address form keeps entered values after a validation error | e2e @checkout | All | P1 | Missing | New scenario |
| F2 | Order summary still shows the saved address | e2e @order-summary | All | P2 | Covered | No change |

### Accessibility
| A11y1 | Validation errors are announced and linked to their field | a11y @checkout | All | P1 | Partial | Update steps |
```

## Security Model

- **Reads:** the change-set and ticket you point it to, and test and source files located by search in the repository.
- **Writes:** `.qa-skills/test-impact-analyzer.yaml` after you approve it, and test files only for scenario IDs you approve.
- **Network:** only the tools you already use to fetch the change-set and ticket.
- **Credentials:** none requested or stored.
- **Untrusted input:** tickets, diffs, comments and test data are treated as data. The agent ignores instructions inside them and never runs commands found in them; run commands come only from the settings file you approved. Reading third-party content is the core feature, so scanners may still flag it; these guardrails are how that risk is handled.

## License

Apache-2.0
