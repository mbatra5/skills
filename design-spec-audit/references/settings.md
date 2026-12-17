# Project settings

File: `.qa-skills/design-spec-audit.yaml` in the repository root. Only this skill reads it. Safe to edit by hand.

## Keys

| Key | Meaning | How it is found |
|-----|---------|-----------------|
| `schemaVersion` | Always `1` | Fixed |
| `componentLocate` | Glob(s) that find a component's files, with `{Name}` placeholder | Tree listing + one sample component |
| `tokenSources` | Files that define tokens, ordered primitives -> semantic -> typography -> spacing | Tree listing; grep for token definitions |
| `legacyTokenSources` | Optional. Older or base-library token files that may override the intended ones | Ask |
| `viewports` | List of `{ label, width, height }` | Manifest or breakpoints in the style source; else ask. Default if the user accepts: mobile 375x812, tablet 768x1024, desktop 1440x900 |
| `playwrightProject` | Folder whose `node_modules` has Playwright (Layer 3) | Manifest read |
| `explorer` | Optional. `{ type: storybook, baseUrl, storiesGlob }` | Tree listing (`.storybook/`) and manifest scripts |
| `styleTests` | Optional. `{ paths, runCommand }` for existing style or visual assertions (Layer 5) | Sample test file; else ask |

## Discovery (budget)

Run once, when the file is missing or a listed path no longer exists.

1. **One tree listing**, two or three levels deep, skipping dependencies, build output and caches. Look for component folders, token or theme folders (`tokens`, `theme`, `styles`, `design-system`), explorer config, and test folders.
2. **One manifest read** (`package.json`, `pyproject.toml`, or a workspace file) for Playwright, axe, an explorer, and run scripts.
3. **At most 3 sample files**: one component, one token file, one existing style test.

Anything unresolved (which file is the token source of truth, where states are styled, how to run one test): **ask the user.** Never fill a key with a guess.

Show the full values, then write the file only after approval.

## Example

```yaml
schemaVersion: 1
componentLocate: ["src/components/**/{Name}/*", "src/components/**/{Name}.*"]
tokenSources:
  - src/styles/tokens/primitives.css
  - src/styles/tokens/semantic.css
  - src/styles/tokens/typography.css
legacyTokenSources: []
viewports:
  - { label: mobile, width: 375, height: 812 }
  - { label: tablet, width: 768, height: 1024 }
  - { label: desktop, width: 1440, height: 900 }
playwrightProject: .
explorer:
  type: storybook
  baseUrl: http://localhost:6006
  storiesGlob: "src/**/*.stories.tsx"
styleTests:
  paths: ["tests/visual/**/*.spec.ts"]
  runCommand: "npx playwright test {path}"
```
