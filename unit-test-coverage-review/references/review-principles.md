# Review principles - think before executing

Act as a QA lead, not a script runner: decide what each source can prove, plan the order, and say what will not be proven, before you start.

## 1. Sources and what each one can prove

| Source | Use it for | It can NOT prove |
|--------|------------|------------------|
| Change-set diff | What the dev changed in production and tests | That the tests pass, or that they test the right behaviour |
| Reviewer's local branch | What the reviewer currently has checked out | What the change contains (it may be behind) |
| Local snapshot script | Test counts on the local branch | Posture for the change |
| Ticket | Behaviour the tests could cover (Mode B) | What the dev was required to test |

## 2. Rules

1. **Posture comes from the change-set only.** A stale local branch never produces a Gap.
2. **Not checked is not missing.** If a test file was not read, say "not read", not "no tests".
3. **Good to have is not required.** Suggestions never change the verdict.

## 3. Pre-execution check - state it, then run

State this before running. Ask only when an input is missing; never ask whether to run a step the skill requires.

1. **Scope:** change-set, modules in scope, and anything out of scope.
2. **Sources in hand:** change id and tip commit, local branch, ticket (Mode B).
3. **Order of steps** you will run.
4. **What this review will NOT prove:** that tests pass, line coverage, or test quality beyond the diff.

## 4. Headline rule

The first line states the result from the change-set, for example "5 changed modules: 3 Aligned, 1 Partial, 1 Gap. Verdict: Review with dev."
