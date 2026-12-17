# Layer 3 - Render scan (Full mode only)

Open the target in Playwright, loop through viewports and variations, and measure. The script does the comparing; read only its compact summary.

## Setup

1. Copy `scripts/scan-config.example.json` to a working file and fill it:
   - `component`, `build` (the audited commit from Layer 0), `url` or `urlTemplate`, `root`, `variations`.
   - `playwrightProject`: a folder whose `node_modules` contains Playwright (default: the current directory).
   - `viewports`: from settings; omit to use mobile 375, tablet 768, desktop 1440.
   - `checks`: one per test-case ID. Every component-specific value (selector, parameter, expected value) goes in the config, never in the script.
   - `attributes.expect` is an exact match; never use placeholders like `"truthy"`. For an attribute with an unpredictable value (a generated id), use `ariaSnapshot` or check the linked element instead.
   - Pages behind a login: set `storageState` to a Playwright storage state file the user provides, optionally `requiredCookies` (names to check for expiry) and `authUrl` (visited once before the scan). Never create or print the file's contents.
   - Component explorer target: see `references/component-explorer.md`.
2. Run once: `node scripts/cdp-scan.mjs --config <config file>`. Before launching, the script enforces:
   - **Playwright** resolvable from `playwrightProject`, and a matching browser in `PLAYWRIGHT_BROWSERS_PATH` or the default Playwright cache. Exit 3 if not: report and ask, never install.
   - **Storage state** (only if configured): exists, and the required cookies are valid for 5+ minutes. Exit 4 if not: ask the user for a fresh file.
   - **Preflight:** the target returns 2xx and renders `root`. Otherwise the run stops and every check is Not executed, so an error page can never produce a Match.
   Any other failure: one attempt, then stop and report the manifest's `outcome` line.
3. Read the summary file only. Quote its RUN MANIFEST block verbatim in the report. Open the JSON evidence only to investigate a specific mismatch.

Do not pre-check the target with `curl`; the preflight is the gate.

## Check types

`style` (optional `state` forced through CDP), `ratio`, `noHorizontalScroll`, `attributes` (or `expectAbsent`), `focusSkip`, `ariaSnapshot`, `motion` (samples translateY at scroll progress points; `expect.static`, `start`, `end`; optional `scrollContainer`, `reducedMotion`), `listeners` (scroll listeners, compared with `lessThanVariation`), `network`, `console`, `axe` (needs `@axe-core/playwright` next to Playwright).

Motion checks scroll with `behavior: "instant"`. A sample that cannot reach its scroll target is an Error, not a Mismatch.

## Exit codes

0 all Match, 1 any Mismatch, 2 any Error, Not executed, fatal or bad config, 3 Playwright or browser missing, 4 storage state missing or expiring.

## Outputs (in `outputDir`, default the OS temp folder)

- `design-audit-{component}-{ts}.json` - manifest, every result, not-executed IDs, sweep observations.
- `design-audit-{component}-{ts}-summary.txt` - the only file to read.
- `design-audit-{component}-{ts}-observations.json` - sweep keys; pass as `sweep.baselineFile` next run.

## Three tiers

| Tier | What | Runs | Output |
|------|------|------|--------|
| 1 Planned checks | `checks`, one per test-case ID | Always | Match / Mismatch / Error / Info |
| 2 Invariant sweep | Generic checks on every variation and viewport | Unless `sweep.enabled: false` (report as Not run) | Observations only |
| 3 Charters | Risk-based exploration | Only with user approval | Observations with evidence |

### Tier 2 - invariant sweep

Per variation and viewport: console and page errors, framework warnings, failed and slow requests (`sweep.slowRequestMs`, default 3000), mixed content, page overflow, elements past the right edge, clipped text, images more than 2x their displayed size, layout shift above `sweep.clsThreshold` (default 0.1).

On the primary viewport (`sweep.primaryViewport`, default `desktop`): axe on the root; tab order with a visible-focus check; token conformance of every colour in the component. The token set comes from `sweep.tokensFile` (JSON, CSS or SCSS); without one, from the colour custom properties defined on `:root` and the component root (`sweep.liveTokens: false` turns this off). The summary names the token source used.

Once: forced colours and reduced motion on the first variation; pairwise combinations from `sweep.pairwise` (needs `urlTemplate` or the explorer adapter; capped by `sweep.maxPairwise`); explorer contract (adapter only).

**Baseline and allowlist.** `sweep.baselineFile` marks known observations; `sweep.allowlist` (regex on `category|where|detail`) hides accepted noise but still counts it. Without a baseline every observation is new.

**Reporting.** Observations go in the coverage ledger as new / in baseline / allowlisted, with counts and the first few items. A sweep step that did not run is listed with its reason. An observation never changes a test-case status; the user decides whether it becomes a case or a bug.

### Tier 3 - charters (opt-in)

1. After Tiers 1-2, propose 3-5 charters, each tied to a risk seen in the code, design or sweep: `Explore {area} with {technique} to discover {risk}`, with a time box (default 10 minutes) and the evidence it will produce.
2. Run only the charters the user approves.
3. Log every probe with the command, the time and an evidence file named `design-audit-{component}-charter-{n}-*` in the output folder. A probe without evidence is not reported.
4. Stop at the time box; report unfinished charters as partial.

If the user declines, the ledger says "Charters: none (declined)".

## Waits before measuring

The script waits for network idle, `document.fonts.ready`, image load and two animation frames; after a scroll, two frames plus 200 ms. Use the same waits in any charter probe.

## Browser-specific checks

Forced pseudo-states, event-listener inspection and the full accessibility tree are Chromium-only; the summary marks them. Portable checks (computed style, bounding box, axe, keyboard, reduced motion) can be repeated in Firefox and WebKit with Playwright; record which browser each result came from.
