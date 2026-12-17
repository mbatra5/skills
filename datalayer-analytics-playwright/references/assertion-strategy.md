# Assertion Strategy

## Three Assertion Types

Each assertion type is available in both Standard and BDD mode:

### 1. First-Match with Clear (default)

BDD:
```gherkin
Then the dataLayer should contain expected "cta_click" event
```

Standard:
```typescript
await expectEvent(testData, "cta_click");
```

- Finds first event in `window.dataLayer` matching the `event` property name
- Asserts with `toMatchObject()` (expected is a subset of actual)
- **Clears `window.dataLayer` after assertion** — critical for sequential tests
- Use for: most cases (one event per name in the dataLayer)

### 2. Deep Partial Match

BDD:
```gherkin
Then the dataLayer should contain a matching "form_interaction_focus" event
```

Standard:
```typescript
await expectMatchingEvent(testData, "form_interaction_focus");
```

- Uses `findMatchingDataLayerEvent`: narrows by event name + component name (+ variant), then picks the event that deep-matches the expected payload
- If none matches exactly, returns the closest candidate so `toMatchObject` shows a field diff instead of "not found"
- Does NOT clear dataLayer
- Use for: same event name fires multiple times (different nested properties, or several components on one page)

### 3. Deep Partial Match with Clear

BDD:
```gherkin
Then the dataLayer should contain a matching "cta_click" event and clear
```

Standard:
```typescript
await expectMatchingEventAndClear(testData, "cta_click");
```

- Same as deep partial match, but clears dataLayer after assertion
- Use for: interaction events on live pages with multiple components

## When to Use Which

**Default to first-match with clear** unless you have a specific reason not to.

### Example: Different event names → use first-match

BDD:
```gherkin
When I click submit
Then the dataLayer should contain expected "cta_click" event
Then the dataLayer should contain expected "form_submit" event
```

Standard:
```typescript
await buttonPage.submitButton.click();
await page.waitForTimeout(500);
await expectEvent(testData, "cta_click");
await expectEvent(testData, "form_submit");
```

Each event has a unique name. First-match works. DataLayer clears between assertions.

### Example: Same event name, different props → use deep match

When an input field fires `form_interaction` twice (once for "Focus", once for "Value Changed"):

```json
{
  "form_interaction_focus": {
    "event": "form_interaction",
    "field_name": "email",
    "interaction_type": "focus"
  },
  "form_interaction_value_changed": {
    "event": "form_interaction",
    "field_name": "email",
    "interaction_type": "value_changed",
    "field_value": "user@example.com"
  }
}
```

BDD:
```gherkin
Then the dataLayer should contain a matching "form_interaction_focus" event
And the dataLayer should contain a matching "form_interaction_value_changed" event
```

Standard:
```typescript
await expectMatchingEvent(testData, "form_interaction_focus");
await expectMatchingEvent(testData, "form_interaction_value_changed");
```

The JSON key (`form_interaction_focus`) is the lookup key. The `event` property inside can be the same across multiple entries. Deep matching differentiates them by nested properties.

## Sequential Events (Setup + Target)

For scenarios where you need to perform a setup action before the target action (e.g., click next before clicking previous), assert-and-clear the setup event first:

BDD:
```gherkin
When I click the next button
Then the dataLayer should contain expected "carousel_next" event
When I click the previous button
Then the dataLayer should contain expected "carousel_previous" event
```

Standard:
```typescript
await carouselPage.nextButton.click();
await page.waitForTimeout(500);
await expectEvent(testData, "carousel_next");

await carouselPage.prevButton.click();
await page.waitForTimeout(500);
await expectEvent(testData, "carousel_previous");
```

The first assertion clears the dataLayer, so the second assertion only sees the "previous" event.

## Simultaneous Events (one action, several pushes)

Some actions push two events in the same tick (e.g. a click that pushes both `cta_click` and `select_content`, or a viewport event and a load event). A clearing assertion on the first would wipe the second. Assert the first **without** clearing, then the last with clearing:

```gherkin
When I click the product card
Then the dataLayer should contain a matching "select_content" event
And the dataLayer should contain expected "cta_click" event
```

## Two Page Contexts

| | Isolated component page (e.g. Storybook or a component sandbox) | Live page (real site, many components) |
|---|---|---|
| What fires | Only this component's events | Every component's events, often with the same names |
| Default assertion | First-match + clear (`contain expected`) | Component-aware (`contain a matching ... [and clear]`) |
| Before asserting | Short wait after load | Accept consent if the page gates tracking, then `waitForGtmReady()` |
| Below the fold | Rare | Common: scroll the component into view before viewport assertions |
| Navigation | Rare | Common: see "CTA Navigation" in `locator-rules.md` |

### Live pages

Several components fire events with the same name (e.g. a breadcrumb and a hero both push `element_visibility`). `findMatchingDataLayerEvent(expected)` reads the component name from the expected JSON and only considers that component's events.

| Assertion | BDD Step | Lookup | Clears? |
|-----------|----------|--------|---------|
| Component-aware match | `contain a matching "{key}" event` | `findMatchingDataLayerEvent` (event + component name) | No |
| Component-aware + clear | `contain a matching "{key}" event and clear` | Same | Yes |
| Captured across navigation | `the captured dataLayer should contain a matching "{key}" event` | `findCapturedEvent` (same matching) | n/a |

**Don't use** `findDataLayerEvent` (first match by name) on live pages — it can return another component's event.

**Where the component name lives.** The default key is `component_name` (top level), with `component_variant` for the variant. If your events nest them, pass dotted paths once:

```typescript
new DataLayerUtils(page, {
  componentKey: "parameters.content.name",
  variantKey: "parameters.content.variant",
});
```

**GTM readiness.** On a fresh live page, GTM can initialise a few seconds after `load`. Call `waitForGtmReady()` (waits for `gtm.load`) after navigation and consent instead of a fixed sleep; otherwise early clicks happen before tracking listeners exist.

## How Deep Matching Works

The `deepMatch()` function recursively checks that every key in the expected object exists in the actual object with the same value:

```
deepMatch({ a: { b: 1, c: 2, d: 3 } }, { a: { b: 1 } }) → true
deepMatch({ a: { b: 1 } }, { a: { b: 2 } }) → false
deepMatch({ a: 1 }, { a: 1, b: 2 }) → false (extra key in expected)
```

This is why `toMatchObject()` is used — it allows the actual event to have additional properties not in the expected payload.
