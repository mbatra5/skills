# Discovery & Capture — Codegen + dataLayer Dump

How to discover *which* interactions to test and capture the *actual* event payloads they fire. This is the part of analytics testing that differs from normal UI testing: you are not asserting on the page, you are asserting on `window.dataLayer`.

## The split that matters

Two different jobs, two different tools:

| Job | Tool | Output |
|-----|------|--------|
| Which elements/interactions fire events? | **Playwright codegen** | Selectors + interaction sequence |
| What payload does each interaction push? | **`window.dataLayer` dump** | The actual event JSON |

Codegen records the user journey. The dump reads what tracking pushed. You need both: codegen to know what to click, the dump to know what the click produced.

## When to use codegen

- The interaction sequence is unknown (open dropdown -> select option -> submit).
- Elements are not already covered by an existing page object.
- A live page has many similar elements and you need the exact one the user means.

## When NOT to use codegen

- Existing page objects already expose the selectors — reuse them (see `locator-rules.md`).
- A single, obvious element (one CTA) — a quick DOM inspection is faster.
- You only need the payload, not the interaction — go straight to the dump.

## How to run codegen (any framework)

```bash
npx playwright codegen --output /tmp/{component}-codegen.ts 'TARGET_URL'
```

Always single-quote the URL. Query strings often contain `!`, `&` or `;`, which zsh and bash interpret inside double quotes.

Authenticated pages (optional — only if the page is behind login/SSO). `--load-storage` is Playwright's standard flag for loading a saved session; point it at your own `storageState` file:

```bash
npx playwright codegen --load-storage path/to/storageState.json --output /tmp/{component}-codegen.ts 'TARGET_URL'
```

The user clicks the target elements and closes the browser. Read `/tmp/{component}-codegen.ts` for the recorded selectors and interaction order.

## Codegen is the source of truth for interactions

- Codegen decides **which** elements and interactions to test. Do not invent interactions it did not record. If it clicked items 1 and 6, those are the two — not items 1 and 2.
- Translate its `getByRole`/`getByText` output into a tag-free, container-scoped locator (`data-testid`, `aria-label` attribute, or semantic class — see `locator-rules.md`). Codegen's role locators break when a CTA renders as `<a>` in one variant and `<button>` in another.
- If codegen is ambiguous (the same locator matches several elements), ask the user which one they meant before writing the page object.

## Capturing the payload — `window.dataLayer` dump

After codegen tells you the interaction, capture the payload by dumping `window.dataLayer`. Run a short script, read the output, then move on:

```bash
node -e "
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ headless: true });
  // add storageState here only if the page needs auth:
  const c = await b.newContext();
  const p = await c.newPage();
  await p.goto('TARGET_URL', { waitUntil: 'domcontentloaded', timeout: 30000 });
  // If the page gates tracking behind a consent banner, accept it here (see Consent Gating below).
  await p.waitForTimeout(3000);

  // Optional interaction (mirror what codegen recorded). For a CTA that navigates,
  // suppress navigation so the push is not lost:
  // await p.evaluate((sel) => {
  //   const el = document.querySelector(sel);
  //   if (el) el.addEventListener('click', e => e.preventDefault(), { capture: true, once: true });
  // }, 'YOUR_SELECTOR');
  // await p.locator('YOUR_SELECTOR').click();
  // await p.waitForTimeout(2000);

  const dl = await p.evaluate(() => window.dataLayer || []);
  dl.filter(e => e.event === 'EVENT_NAME').forEach((e) => {
    delete e['gtm.uniqueEventId'];
    console.log(JSON.stringify(e, null, 2));
  });
  await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });
"
```

Strip `gtm.uniqueEventId` (it changes every push). Capture every other property — never trim fields to make a payload look cleaner.

## Interactions that leave the page

| Interaction | How to capture |
|-------------|----------------|
| Same-tab CTA, event fires on click | Add `preventDefault` before the click (as in the script above), then dump |
| Same-tab CTA, preventing default also stops the event | Record pushes outside the page before clicking (`startEventCapture()` in `datalayer-util.ts`, which uses `page.exposeBinding`), then read them after the navigation |
| CTA opens a new tab | The event is pushed on the original page; dump the original page. Only follow the new tab if you need its URL, and wait with `waitForURL('**/destination**')` rather than `load` |

If a test both asserts the event and checks the redirect target, split it into two scenarios: one that prevents navigation and asserts the payload, one that lets navigation happen and asserts the URL.

## Consent gating (CONDITIONAL — only if the page requires it)

Tracking often does not fire until the user accepts a cookie/consent banner. This is the most common reason every event reads "Not Found."

- IF the target page gates analytics behind a consent banner: accept it before capturing. Find the banner's accept control and wait for it to be visible before clicking — use `waitFor({ state: 'visible' })`, never `isVisible()` (which races and can silently leave consent denied so nothing fires).

```javascript
await p.locator('YOUR_ACCEPT_BUTTON_SELECTOR').waitFor({ state: 'visible', timeout: 10000 });
await p.locator('YOUR_ACCEPT_BUTTON_SELECTOR').click();
await p.waitForTimeout(1000);
```

- IF the page has no consent gate: skip this entirely. Do not add banner handling pre-emptively.
- The accept selector is project/vendor specific — ask the user for it rather than guessing.

## Pre-flight: is tracking even loaded?

Before deciding a missing event is a locator or spec problem, confirm tracking is present on the page:

```bash
node -e "
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ headless: true });
  const p = await (await b.newContext()).newPage();
  await p.goto('TARGET_URL', { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(3000);
  const present = await p.evaluate(() => Array.isArray(window.dataLayer));
  const count = await p.evaluate(() => (window.dataLayer || []).length);
  console.log('dataLayer present:', present, '| events:', count);
  await b.close();
})();
"
```

If `dataLayer present: false` or `events: 0`, the issue is "tracking not deployed / consent not given," not a wrong selector. Report that distinction to the user.

If `page.goto` returns 401 or 403, authentication failed (missing or expired `storageState`). Stop and ask the user for a fresh session; it is not a tracking or locator failure.

## Diagnostic-script guardrails

These apply to every Node diagnostic script:

- **Never `stopImmediatePropagation()`** — it blocks the analytics click handler, so the event never fires and you capture nothing. Use `preventDefault()` only.
- **Never `CSS.escape()` in Node** — it is a browser-only API; Node throws `CSS is not defined`. Use Playwright's `locator()` / `getByRole()` with plain selectors instead.
- **Navigation prevention** uses exactly `addEventListener('click', e => e.preventDefault(), { capture: true, once: true })` — nothing more elaborate.

## How this feeds execution

```
codegen (which interactions)  +  dataLayer dump (payloads)
        -> page object + steps/spec
        -> run (see workflow.md, Step 4)
        -> extract -> compare -> update on approval (see extraction-workflow.md)
```

Codegen and the dump replace guessing. Once you have both, you create files and run the real test exactly as described in `workflow.md`.
