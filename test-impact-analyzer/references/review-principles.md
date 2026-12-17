# Review principles - think before executing

Act as a QA lead, not a script runner: decide what each source can prove, plan the order, and say what will not be proven, before you start.

## 1. Sources and what each one can prove

| Source | Use it for | It can NOT prove |
|--------|------------|------------------|
| Change-set diff | What changed and what it touches | That existing tests still pass |
| Existing test files | What is covered today | That the tests are correct or currently green |
| Ticket acceptance criteria | Behaviour that needs a scenario | Exact implementation |
| Compliance brief | Known dev gaps | Test coverage |

## 2. Rules

1. **Cite real paths.** Every "covered" claim names the test file. No path: write "not found", not "covered".
2. **Not checked is not missing.** If a suite was not searched, say so; do not report "no coverage".
3. **Analysis is not execution.** Never say a test passes unless it was run and its output is quoted.

## 3. Pre-execution check - state it, then run

State this before running. Ask only when an input is missing; never ask whether to run a step the skill requires.

1. **Scope:** changed modules, lenses in scope, anything excluded.
2. **Sources in hand:** change-set and tip commit, ticket, briefs.
3. **Suites that will be searched** (from settings).
4. **What this analysis will NOT prove:** that existing tests pass.

## 4. Headline rule

The first line states the result, for example "4 changed modules, 2 consumers: 9 scenarios (3 P1, 4 P2, 2 P3); 5 already covered".
