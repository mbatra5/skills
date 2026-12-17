# Locator Rules

Anchor every locator to what the element **means** (its test id, accessible name, or a semantic component class), not to how it happens to be rendered (tag name, position, layout wrappers). Analytics tests click the same CTAs across many variants of a component, and the rendering often changes between them while the meaning doesn't.

Never "heal" a tracking test by loosening the payload. The payload is the source of truth; only the locator adapts.

## Priority Order

Pick the first hook that exists **and is unique within the component**:

| # | Hook | Example | Confidence |
|---|------|---------|------------|
| 1 | `data-testid` | `root.locator("[data-testid='hero-cta']")` | Highest |
| 2 | `aria-label` attribute | `root.locator("[aria-label='Next slide']")` | High |
| 3 | Semantic component class | `root.locator(".product-card__cta")` | High |
| 4 | Static `id` | `root.locator("#newsletter-email")` | Medium (check it isn't generated) |
| 5 | Visible text | `root.getByText("Download report")` | Low (copy changes; last resort) |

Avoid:
- Tag-pinned selectors (`a.cta`, `button[aria-label='Next']`) — see the strip-the-tag test.
- `getByRole('button' | 'link', ...)` on clickables — the role flips with the tag.
- `.nth()` / `.first()` / `.last()` and `:nth-child()` unless the order is itself part of what you are testing. Add a one-line comment when you do use them.
- Dynamic ids (`id="input_1234"`) and utility/layout classes (`flex`, `mt-4`, hashed CSS-module classes).
- Guessed attributes. Verify every hook against the live DOM first.

## The Strip-the-Tag Test

Before keeping a selector, delete the tag name from it. If it is still unique, use the tag-free version.

```typescript
// Tag-pinned: breaks when the same CTA renders as <button> in another variant
root.locator("a[aria-label='Learn more']")

// Tag-free: survives <a> <-> <button> changes
root.locator("[aria-label='Learn more']")
```

Clickables are the usual culprit: the same CTA is an `<a>` when it has an href and a `<button>` when it opens a modal or runs a script. `getByRole('link')` fails in exactly the same way, which is why role locators score low for clickables. Role locators remain fine for elements whose role cannot change (e.g. `getByRole('tab')`, `getByLabel()` for form inputs).

## Payload Fields Are Not DOM Contracts

A payload saying `"type": "Button"` or `"link_type": "download"` describes the tracking classification, not the HTML. Never derive a locator from it (`button.download`). Look at the DOM.

## Scope to a Container Field

Give the page object a `root` field for the component and chain every child from it. This resolves ambiguity at the container instead of the leaf, and keeps the page object readable.

```typescript
import { Locator, Page } from "@playwright/test";

class ProductCarouselAnalytics {
  page: Page;
  root: Locator;
  nextButton: Locator;
  prevButton: Locator;
  activeSlideCta: Locator;

  constructor(page: Page) {
    this.page = page;
    this.root = page.locator(".product-carousel");
    this.nextButton = this.root.locator("[aria-label='Next slide']");
    this.prevButton = this.root.locator("[aria-label='Previous slide']");
    // Every slide has a CTA; scope to the active slide instead of using nth().
    this.activeSlideCta = this.root.locator(".product-carousel__slide.is-active .product-carousel__cta");
  }
}

export default ProductCarouselAnalytics;
```

If one button changes label with state (e.g. a Pause button that becomes Play), define one locator per state keyed on the label, so each step targets the state it expects:

```typescript
this.pauseButton = this.root.locator(".product-carousel__toggle[aria-label='Pause']");
this.playButton = this.root.locator(".product-carousel__toggle[aria-label='Play']");
```

If no unique container exists, surface the ambiguity to the user before writing the locator.

## No Stable Hook?

If none of hooks 1-4 is unique, do not invent a fragile workaround (`:nth-child(2)` in place of `.nth(1)` hides the problem without fixing it). Use the best available option with a justification comment, and suggest the user ask the component developers to add a `data-testid`.

## DOM Inspection

Locators come from the **live rendered DOM**, never from reading the product's source code.

Use the bundled script; it prints one compact line per interactive element and can inspect several variants in one browser launch:

```bash
node <skill>/scripts/dom-inspect.js --root ".product-carousel" \
  default='https://example.test/carousel' \
  autoplay='https://example.test/carousel?autoplay=true'
```

Add `--storage path/to/storageState.json` only for pages behind login. A 401/403 is reported as an auth failure, not a locator problem.

Sample output:

```
=== default (4) ===
BUTTON .product-carousel__toggle aria="Pause"
BUTTON .product-carousel__prev aria="Previous slide"
BUTTON .product-carousel__next aria="Next slide"
A .product-carousel__cta href=/products/new "Shop now"
```

Inspect every variant you need in **one** run, before writing the page object.

## CTA Navigation

On live pages, clicking a CTA navigates away, and navigation **clears `window.dataLayer`**, so the event you wanted to assert is lost.

**Decision flow — do not add prevention pre-emptively:**
1. Write the simplest step first: click, then a short wait.
2. Run it.
3. If the event is captured — done.
4. If the event is missing because navigation cleared the dataLayer, choose:

| Situation | Approach |
|-----------|----------|
| The event fires on click and the test can stay on the page | `preventCtaNavigation(locator)` before the click |
| Preventing default also stops the event (tracking fires on navigation) | `startEventCapture()` before the click, then assert with `findCapturedEvent` after the new page loads |
| Opens a new tab | Assert the dataLayer on the original page; if you need the destination, wait for the new page with `waitForURL` on the destination URL, not `load` |

```typescript
// Pass the page-object Locator — scoping and filtering are preserved
await dataLayerUtils.preventCtaNavigation(componentPage.activeSlideCta);
await componentPage.activeSlideCta.click();
```

`preventCtaNavigation` also accepts a plain CSS selector string, but prefer the Locator: a selector string goes through `document.querySelector`, which returns the first match on the whole page.

Use only `preventDefault()` — never `stopImmediatePropagation()`, which blocks the analytics handler so the event never fires.

## Reusing Existing Locators

If the project already has component tests or page objects, read those first and reuse their hooks — then apply the rules above (strip the tag, scope to a root). If an element isn't covered yet, mark it:

```typescript
this.submitButton = this.root.locator("TODO_VERIFY_SELECTOR");
```
