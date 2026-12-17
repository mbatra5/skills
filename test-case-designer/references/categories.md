# Categories - what each must cover and how to find cases

Use with `templates/sheet-format.md` (IDs, columns) and `component-types.md` (starter lists). For every category, work through the **sources** first, then apply the **techniques**. A category is done when every source has been checked, not when it has "enough" rows.

## Sources (read for every category)

1. Ticket acceptance criteria and description.
2. Design frames **and the written notes on them** - notes often hold requirements missing from the ticket.
3. The code on the branch under test: props or parameters and their defaults, conditional rendering, early returns, effects and listeners, media queries, data mapping.
4. The content or data model, if there is one: required fields, validations, allowed link types, localisation, help text.
5. Demo pages or component explorer entries, if the project has them: which variants exist and which are missing.
6. Every place the component can be used (page, modal, other parents) and every browser and device in the run matrix.

Every conditional in the code is a candidate case: one row for each branch whose result a user can see.

## Techniques

| Technique | Use it to find |
|-----------|----------------|
| Equivalence classes | One case per kind of input (each enum value, each variant, image vs no image) |
| Boundary values | Min, max, zero, just above or below a breakpoint, first and last item, empty, very long |
| State transitions | Open, close, reopen; loading, loaded, error; setting toggled mid-session; navigate away and back |
| Combinations | Inputs that change each other's behaviour (only pair the ones that interact) |
| Error guessing | Missing, unpublished, deleted, wrong type, slow, blocked, duplicated data |
| Host contexts | Same component in a page, modal, narrow column, nested parent |

---

## Author (AUTH) - content-driven projects only

Must cover: the component is available where it should be; field labels, order and help text; required fields block publish; allowed link types; dropdown values and defaults; localised fields per locale; preview shows unpublished changes; multiple instances on one page.
Usually manual. Note "Manual check - content editor". Skip this category for projects without authored content.

## Functional (FUNC)

Must cover: the happy path for each variant or mode; each interaction forward and back (scroll, click, keyboard); resize; several instances on one page; each host context where behaviour differs; regression of neighbouring components.
Write Then steps as visible outcomes, not implementation.

## UI (UI)

Must cover: every variant and theme; every breakpoint and the switch between them; spacing and sizes from the design; host-specific layout; visual baseline.
Put the exact expected value in Notes so it can be measured.

## UX (UX)

Must cover: smoothness and feel; touch, mouse wheel and keyboard interaction; behaviour after Back or anchor navigation; perceived loading.
Real-device and feel checks are manual; say so in Notes.

## Accessibility (A11Y)

Must cover: Tab order; no stray `tabindex`; screen reader output; reduced motion; zoom 200% and 400% (WCAG 1.4.10 reflow, tested by zooming a 1280px window to 400%); focus not stolen or obscured; automated scan clean; text colour contrast.
Accessibility tree and Tab checks are automatable; screen reader announcement quality is manual.

## Negative (NEG)

Must cover: each required input missing; each linked item unpublished, deleted, wrong type or empty; image or network failure; invalid values reaching the component; server errors.
For each, state the expected safe outcome (hidden, fallback shown, no broken icon, page still loads, clear error).

## Edge (EDGE)

Must cover: first and last on the page; very short and very long pages; back-to-back instances; the smallest and largest supported widths; orientation change; unusual asset shapes or formats; repeated open and close; settings changed mid-session; very long or empty text.

## Security (SEC)

Must cover: user or author text rendered as text (no HTML or script execution); assets over HTTPS with no mixed content; unpublished or preview data not on the live site; no CSP or console errors; external links use safe attributes where required; no personal data in URLs or analytics.

## Performance (PERF)

Must cover: interaction smoothness with several instances (long tasks); image size and format suited to the display size; layout shift when assets load; lazy-loading expectation; no work done when the feature is inactive.

## SEO (SEO) - web projects only

Must cover: heading outline; decorative images marked decorative, content images have alt; crawlable links and text.

## Analytics (ANA) - projects with tracking only

Must cover: each expected event with its key properties, or an explicit "no events fired" case when the spec has no tracking.

## API (API) - services and integrations

Must cover: success response shape; validation errors; auth failures; not-found; rate limits or timeouts; idempotency where relevant.
