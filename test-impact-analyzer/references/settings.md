# Project settings

File: `.qa-skills/test-impact-analyzer.yaml` in the repository root. Only this skill reads it. Safe to edit by hand.

## Keys

| Key | Meaning | How it is found |
|-----|---------|-----------------|
| `schemaVersion` | Always `1` | Fixed |
| `sourceRoots` | Folders with production code (used for fan-out search) | Tree listing |
| `suites` | One entry per automated test suite (see below) | Tree listing, manifest scripts, sample files |
| `changeSignals` | Path globs mapped to lenses | Derived from source layout; confirm with the user |
| `excludeFromSearch` | Generated output, reports, caches | Defaults below; user may extend |

Each suite:

| Key | Meaning |
|-----|---------|
| `name` | Short label, e.g. `e2e`, `visual`, `a11y`, `api` |
| `lens` | Primary lens: functional, ui_visual, accessibility, analytics, api, seo, performance |
| `paths` | Globs for the suite's test files |
| `tagSyntax` | How tests are tagged or selected, e.g. `@tag`, `-k name`, `--grep`, none |
| `runCommand` | Command for a targeted run, with `{tag}` or `{path}` placeholder |
| `platforms` | Optional list, e.g. `[desktop, mobile]` |

## Discovery (budget)

Run once, when the file is missing or a listed path no longer exists.

1. **One tree listing**, two or three levels deep, skipping dependencies, build output and caches. Look for test folders (`test`, `tests`, `e2e`, `spec`, `__tests__`, `cypress`, `playwright`) and config files (`playwright.config.*`, `cypress.config.*`, `jest.config.*`, `pytest.ini`, `wdio.conf.*`).
2. **One manifest read** (`package.json`, `pyproject.toml`, `pom.xml`, `build.gradle`, `go.mod`, `Makefile`, or a workspace file). Scripts give the run commands.
3. **At most 3 sample files**, one per suite type found, to confirm naming, tagging and structure.

Anything still unresolved (which folder is which suite, how to run one test, which lens a suite covers): **ask the user.** Never fill a key with a guess.

Show the full values to the user, then write the file only after approval.

## Example - Playwright web project

```yaml
schemaVersion: 1
sourceRoots: [src]
suites:
  - name: e2e
    lens: functional
    paths: ["tests/e2e/**/*.spec.ts"]
    tagSyntax: "@tag in test title"
    runCommand: "npx playwright test --grep {tag}"
    platforms: [desktop, mobile]
  - name: a11y
    lens: accessibility
    paths: ["tests/a11y/**/*.spec.ts"]
    tagSyntax: "@tag in test title"
    runCommand: "npx playwright test tests/a11y --grep {tag}"
changeSignals:
  - lens: [ui_visual, functional, accessibility]
    globs: ["src/components/**"]
  - lens: [analytics]
    globs: ["src/**/*tracking*", "src/**/*analytics*"]
  - lens: [api]
    globs: ["src/api/**"]
excludeFromSearch: ["test-results/**", "playwright-report/**", "node_modules/**"]
```

## Example - Python service

```yaml
schemaVersion: 1
sourceRoots: [app]
suites:
  - name: integration
    lens: api
    paths: ["tests/integration/**/test_*.py"]
    tagSyntax: "pytest -k expression"
    runCommand: "pytest tests/integration -k {tag}"
changeSignals:
  - lens: [api]
    globs: ["app/routes/**", "app/services/**"]
excludeFromSearch: [".pytest_cache/**", "htmlcov/**"]
```
