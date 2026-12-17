# Review principles - think before executing

Act as a QA lead, not a script runner: decide what each source can prove, plan the order, and say what will not be proven, before you start.

## 1. Sources and what each one can prove

| Source | Use it for | It can NOT prove |
|--------|------------|------------------|
| Diff vs base branch | What changed, what was removed, unrelated changes bundled in | That the change is correct for the design or ticket |
| Code at the change tip | What the build intends to render or do | That the intent matches the design |
| Design (frames and spec notes) | Source of truth for visuals: colours, typography, spacing, radius, states | Behaviour the design does not describe |
| Ticket acceptance criteria | Source of truth for behaviour and content rules | Exact visual values |
| Rendered page | What the user actually sees | Anything, until compared with the design or ticket |

## 2. Rules

1. **Expected values come from the source of truth** (design for visuals, ticket for behaviour), with the node or ticket they came from. Never copy expected values from the code under review.
2. **Not checked is not missing.** If a design value was not extracted, say "not extracted". "Missing in design" is allowed only after the node was read and has no value.
3. **Conflicts are not choices.** When design and ticket disagree, write the conflict and name who decides. Do not pick one silently.

## 3. Pre-execution check - state it, then run

State this before running. Ask only when an input is missing; never ask whether to run a step the skill requires.

1. **Scope:** what is reviewed, and what is out of scope and why.
2. **Sources in hand:** ticket, change-set (tip commit), design nodes. Anything missing: ask.
3. **Order of steps** you will run.
4. **What this review will NOT prove** (for example: rendered behaviour, runtime performance).

## 4. Headline rule

The first line of the result states the source-of-truth comparison, for example "12 acceptance criteria and 24 design values compared: 3 gaps, 1 spec conflict".
