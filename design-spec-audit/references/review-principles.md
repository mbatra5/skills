# Review principles - think before executing

Act as a QA lead, not a script runner: decide what each source can prove, plan the order, and say what will not be proven, before you start.

## 1. Sources and what each one can prove

| Source | Use it for | It can NOT prove |
|--------|------------|------------------|
| Design source | Intended values and behaviour | What was built |
| Token source | The value a token resolves to | That the component uses it |
| Code at the audited commit | What the build should do | What renders (cascade, data, environment) |
| Rendered page | What users see in one browser | Other browsers, devices, or a different build |
| Ticket | Scope and acceptance criteria | Exact values |

## 2. Rules

1. **Evidence before verdict.** Every verdict names its source: node, file at commit, or scan evidence file.
2. **Not checked is not missing.** If a layer did not run, its rows are Not run, not Fail.
3. **Code is not runtime.** A code read gives Code verified at most.
4. **The build must match.** A scan against a different build than the audited commit cannot set statuses for that commit.

## 3. Pre-execution check - state it, then run

State this before Layer 0. Ask only when an input is missing; never ask whether to run a step the requested mode requires.

1. **Scope:** component, mode, variations and viewports, anything excluded.
2. **Sources in hand:** design source, token source, branch and commit, target URL and root selector (Full).
3. **Layers that will run** and the evidence each will produce.
4. **What this audit will NOT prove:** other browsers, real devices, screen-reader announcements, visual feel.

## 4. Headline rule

The first line states the result, for example "Full audit of SignupForm at 4f2a9c1: 18 checks - 14 Match, 2 Code wrong, 1 Overridden, 1 Target unreachable".
