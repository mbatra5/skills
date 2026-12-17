# Scan capabilities

What the render scan can verify on its own, what needs care, and what stays manual.

## Fully automated

| Check | Method |
|-------|--------|
| Colour in every state (rest, hover, focus, active, disabled) | `getComputedStyle` + CDP `CSS.forcePseudoState`; exact match |
| Font family, size, weight, line height, letter spacing | `getComputedStyle` |
| Padding, margin, gap, radius | `getComputedStyle` |
| Width, height, aspect ratio | `getBoundingClientRect` |
| No sideways overflow | `scrollWidth <= innerWidth` on `<html>` |
| Layout changes at breakpoints | Resize and measure per viewport |
| Each variation gives the right style; a missing prop gives the right fallback | Open each variation, read computed style |
| Focus skips the block, or nothing inside takes focus | Press Tab, read `document.activeElement` |
| Exposure to assistive technology | `locator.ariaSnapshot()`; CDP `Accessibility.getFullAXTree` when needed |
| Image `alt` values | `getAttribute('alt')` |
| Scroll listeners attached or not | CDP `DOMDebugger.getEventListeners` |
| Motion follows scroll; stays still when it should | Scroll to progress points, read transform |
| Scroll source is a container, not the window | Scroll the container, read the change |
| Reduced motion stops movement | `page.emulateMedia({ reducedMotion: 'reduce' })` |
| Images on HTTPS and returning 2xx | Network events |
| No console errors or CSP warnings | Console events |
| Axe violations inside the component | `@axe-core/playwright` scoped to the root |

## Automated, read with care

| Check | Note |
|-------|------|
| Screenshot vs design | Rendering differs between tools. A review aid, not a gate. |
| Screenshot vs previous build | Reliable for regression. |
| Scroll smoothness | Layout shift and long tasks catch big problems; real-device feel is not measured. |
| Colour contrast | Reliable on solid backgrounds; not on gradients or images. |
| `line-height: normal` | Varies by font; compare as 1.2 x font size and flag large gaps. |

## Still manual

| Check | Why |
|-------|-----|
| Firefox and Safari for Chromium-only checks | Forced states, listener inspection and the full AX tree are Chromium-only. |
| Real phones and tablets | Momentum scroll, touch, mobile browser rendering. |
| Content authoring (CMS fields, validation, publishing) | Not visible to a render scan. |
| Screen-reader announcement quality | The tree shows exposure; a real screen reader shows the announcement. |
| Visual polish and motion feel | Beyond measured values. |
| Cases pending dev or design confirmation | Need a decision before a check can be written. |
| Targets that do not exist | Cannot scan what is not rendered. |

## Chromium-only methods

Flag results from these as browser-specific:
- `CSS.forcePseudoState`
- `DOMDebugger.getEventListeners`
- `Accessibility.getFullAXTree`

Portable alternatives: keyboard Tab, computed style, axe, network and console events.
