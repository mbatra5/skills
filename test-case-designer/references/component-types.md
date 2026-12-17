# Component types - starter checklists

Pick every type that applies (most components are more than one), merge their lists, then run the category pass in `categories.md`. These lists are a starting point, not a ceiling.

## Content-driven block (CMS or data-driven pages)

- Allowed in every parent it should be in; not in the others
- Required fields, validations, help text, defaults
- Unpublished, deleted or wrong-type linked content and assets
- Localised fields per locale; preview
- Multiple instances; first and last block on the page
- Renders the same in every environment where it is shown (data mapping of every field)

## Scroll-linked or animated

- Start, middle and end positions; direction; distance; speed curve
- Scroll forward and back; fast scroll; keyboard and touch scroll
- Scroll source: window, modal body, any scrolling ancestor
- Reduced motion on load and toggled mid-session
- Static variant does no scroll work (no listeners)
- Short page where the block can never reach its end position
- Performance with several instances

## Media (image / video)

- Each aspect ratio per breakpoint; cropping vs stretching; focal point
- Transparent vs opaque assets; very large and very small source files
- Missing, slow, failed and blocked loads; no broken-image icon
- Decorative vs content (alt text, accessibility tree); HTTPS
- Lazy-loading expectation; layout shift
- Video: autoplay rules, controls, captions, poster image, reduced motion

## Interactive control (button, link, call to action)

- Rest, hover, focus-visible, active and disabled styles per variant and theme
- Keyboard activation (Enter, Space), focus order, visible focus
- Link targets: internal, external (new tab rules), download
- Long labels, icon-only variants (accessible name)
- Analytics event on click, if the project tracks one

## Forms and inputs

- Each field type valid, invalid, empty and at boundary length
- Required, pattern and server-side errors; error message text and placement
- Labels, descriptions, error announcement to screen readers
- Submit success, failure, double submit, slow network
- Autofill, paste, keyboard-only completion
- Personal data not leaked in URL or analytics

## Navigation and menus

- Open and close by mouse, touch, keyboard (Esc); focus trap where required
- Current page indication; deep levels; long labels
- Breakpoint switch between desktop and mobile patterns
- Sticky behaviour on scroll; Back navigation state

## Overlays (modal, drawer, tooltip)

- Open, close (button, Esc, backdrop), reopen several times
- Focus moves in and returns to the trigger; background inert
- Scrolling inside the overlay; body scroll locked
- Content hosted inside the overlay
- Deep link or URL state if supported

## Lists, filters, search, pagination

- Zero, one, many and maximum results; very long titles
- Filter combinations; clear all; persistence in URL; Back button
- Page boundaries (first, last, beyond last); page size changes
- Loading, empty and error states; result count announcement

## Disclosure (accordion, tabs, carousel)

- Default state; expand and collapse; one vs many open
- Keyboard pattern per WAI-ARIA (arrows, Home, End)
- Autoplay pause, reduced motion, swipe on touch
- First and last item boundaries; single item; many items

## Text and rich text

- Every typography style per breakpoint
- Very long words, very long paragraphs, empty fields
- Embedded items, links, lists, tables inside rich text
- Heading levels within the page outline
- User or author HTML rendered as text

## Embedded third-party

- Consent gating; blocked by the browser
- Load failure and timeout; layout before load
- Keyboard access into and out of the embed; title attribute
- CSP and console errors

## API endpoint

- Success response and schema
- Each validation error; missing and extra fields
- Unauthenticated and unauthorised requests
- Not found; conflict; rate limit; timeout
- Pagination and sorting boundaries
