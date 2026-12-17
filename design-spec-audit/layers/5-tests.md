# Layer 5 - Tests (requires approval)

Turn approved Layer 4 findings into automated style assertions that follow the project's existing test patterns.

Start only after the user says something like "Approved, write the style tests".

## Step A - Audit existing tests (read-only)

1. Find existing tests for the component with `styleTests.paths` from settings (grep for the component name, root selector or test id). If settings have no `styleTests`, ask where style or visual assertions live; if none exist, go to Step C.
2. Find hard-coded style assertions, for example `toHaveCSS("color", "rgb(...)")`, `toHaveStyle(...)`, `assert el.value_of_css_property(...) == ...`.
3. For each value, check against Layer 4:
   - Does it match the token source, or a legacy value?
   - Is the property name the one the style rule sets (see `references/token-rules.md`)?
   - Is the locator on the element where the property is set?
4. Check whether the project already has a token-based assertion helper (search for a helper that takes a token or token path). Reuse it when present.
5. Present findings and get confirmation before writing.

## Step B - Update existing tests

Only for confirmed findings:
1. Replace hard-coded values with the token-based helper, or with the corrected value if the project has no helper.
2. Add missing token entries to the project's test token map, if it has one.
3. Move the assertion to the correct element where needed.

```typescript
// Before
await expect(button).toHaveCSS("outline-color", "rgb(0, 0, 0)");
// After (when the project has a token helper)
await expectCssFromToken(button, "button.primary.focus");
```

## Step C - Create new tests

Ask before writing: which states, which variations, which elements, and whether a page object or helper already exists.

Read one existing test in the same suite and copy its structure, naming, tags, fixtures and helpers exactly. Create only what is missing (page object or selector map, target URL data, test or step file). Do not introduce a new framework, pattern or helper the project does not already use; if one seems needed, propose it and wait.

## Step D - Run

Run only the new or changed tests with `styleTests.runCommand`. On failure: stop, report what you tried, the exact error and the likely cause, and wait.

## Surgical changes

- Touch only files needed for the approved findings.
- Never refactor unrelated assertions in the same file.
- One attempt per approved item.
- Never commit or push.
