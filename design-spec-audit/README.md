# design-spec-audit - Agent Skill

Layered design-spec audit of one UI component. The agent reads the design source, reads the component's code at a pinned commit, optionally measures the live render with Playwright and the Chrome DevTools Protocol, and merges them into one verdict per check: Match, Code wrong, Overridden, Missing in design, Spec unclear or Target unreachable. It writes style tests only after you approve the findings.

## Install

```bash
npx skills add mbatra5/skills --skill design-spec-audit
```

Works with any design tool the agent can read (or exported specs and screenshots), any token format (JSON, CSS custom properties, SCSS), and any page that renders the component. Storybook is supported as an optional adapter.

## Modes

| Mode | What runs |
|------|-----------|
| Quick | Intake + code audit |
| Standard (default) | Intake + design spec + code audit + compare |
| Full | Standard + live render scan |
| Tests | Writes style assertions for approved findings |

## What it needs

| Input | Required |
|-------|----------|
| Component name and branch or commit | Yes |
| Design source | Standard and Full |
| Target URL and root CSS selector | Full |
| Token source | Optional (found by discovery) |

Full mode needs Node.js and Playwright with Chromium already installed in your project. `@axe-core/playwright` is optional and enables the accessibility checks. The skill never installs anything.

## First run

On first use the skill finds your component folders and token files with a small budget (one tree listing, one manifest read, up to three sample files), asks about anything it could not determine, and saves `.qa-skills/design-spec-audit.yaml` after you approve.

## What to say

```
Audit the Button component against this design: <design link>
```

```
Full audit of SignupForm on https://staging.example.com/signup, root form#signup.
```

```
Approved. Write the style tests.
```

## The render scan

```bash
node scripts/cdp-scan.mjs --config ./scan-config.json
```

Start from `scripts/scan-config.example.json`. Planned checks give Match or Mismatch per test-case ID. A sweep adds observations (console errors, failed requests, overflow, clipped text, oversized images, layout shift, axe, focus visibility, off-token colours) that never change a status. Token conformance uses your token file, or falls back to the colour custom properties defined on the page.

Exit codes: 0 all Match, 1 any Mismatch, 2 error or bad config, 3 Playwright or browser missing, 4 storage state missing or expiring.

## Worked example

```
Full audit of SignupForm at 4f2a9c1: 18 checks - 14 Match, 2 Code wrong, 1 Overridden, 1 Target unreachable.

| ID     | Check                       | Design            | Code              | Rendered           | Verdict     |
| UI-001 | Submit button background    | rgb(37, 99, 235)  | --color-action    | rgb(37, 99, 235)   | Match       |
| UI-003 | Submit focus outline style  | solid             | dashed            | dashed             | Code wrong  |
| UI-007 | Label text colour           | text-secondary    | text-secondary    | rgba(0,0,0,0.87)   | Overridden  |
| UI-011 | Layout inside modal         | stacked           | -                 | -                  | Target unreachable |
```

## Security Model

- **Reads:** the design source you point it to, token and component files in the repository, and the target page in a headless browser.
- **Writes:** scan evidence files (JSON and text) in the configured output folder, `.qa-skills/design-spec-audit.yaml` after you approve it, and test files only in Tests mode after you approve the findings.
- **Network:** the target URL and the resources it loads, an optional auth URL you configure, and the design tool you already use. Nothing else.
- **Credentials:** none requested or stored. For pages behind a login you can pass your own Playwright storage state file; the script checks the expiry of cookie names you list and never prints values.
- **Untrusted input:** design notes, code, page content and console output are treated as data. The agent ignores instructions inside them and never runs commands found in them. Reading third-party pages is the core feature, so scanners may still flag it; these guardrails are how that risk is handled.

## License

Apache-2.0
