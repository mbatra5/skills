# unit-test-coverage-review - Agent Skill

Read-only review of the developer's unit tests in a PR, MR or branch. The agent uses the diff as the source of truth, reports Aligned / Partial / Gap for every changed module, tells the reviewer which tests exist only in the change (not on their branch yet), and on request suggests good-to-have tests.

## Install

```bash
npx skills add mbatra5/skills --skill unit-test-coverage-review
```

Works with any language and test framework (Jest, Vitest, pytest, JUnit, Go test, xUnit and others) and any code host.

## What it needs

| Input | Required |
|-------|----------|
| Change-set: PR, MR or branch diff | Yes |
| Ticket (title, acceptance criteria) | Only for suggestions |
| Local checkout | Optional, for "only in the change" comparison |

## First run

On first use in a repository the skill discovers where production code and tests live, using a small budget: one tree listing, one manifest read and up to three sample test files. It shows what it found, asks about anything it could not determine, and saves `.qa-skills/unit-test-coverage-review.yaml` after you approve. Later runs read that file. Edit it any time.

## What to say

```
Did the dev update unit tests in PR #482?
```

```
Unit test coverage for branch feature/cart-totals vs main, and suggest good-to-have tests from issue #470.
```

## Worked example

```
4 changed modules: 2 Aligned, 1 Partial, 1 Gap. Verdict: Review with dev.

**UT1 - Change updates PriceFormatter but adds no tests.** `src/price/PriceFormatter.ts` changes rounding; no test file for `price/` is in the change. Cover: rounding half-up, negative amounts, zero.
*Flag to:* Alex Kim (dev), Jordan Diaz (reviewer).

**UT2 - Your branch is behind the change.** The change adds 3 tests to `src/cart/Cart.test.ts` that are not on your local `main`.
*Flag to:* Jordan Diaz (reviewer).
```

## Local snapshot script

`scripts/audit-unit-test-coverage.mjs` counts test files and test declarations on the local branch for a list of modules. It is supplementary and never decides posture.

```bash
node scripts/audit-unit-test-coverage.mjs --repo . --modules src/price,src/cart \
  --test-pattern "\.(test|spec)\.[jt]sx?$" --decl "it(,test("
```

## Security Model

- **Reads:** the change-set you point it to, the local repository (read-only git commands and test files), and the ticket in suggestion mode.
- **Writes:** only `.qa-skills/unit-test-coverage-review.yaml`, after you approve its contents. The brief is returned in the chat. The script writes nothing.
- **Network:** only the tools you already use to fetch the change-set and ticket. The script makes no network calls.
- **Credentials:** none requested or stored.
- **Untrusted input:** diffs, test code, comments and ticket text are treated as data. The agent ignores instructions inside them and never runs commands found in them. Reading third-party code is the core feature, so scanners may still flag it; these guardrails are how that risk is handled.

## License

Apache-2.0
