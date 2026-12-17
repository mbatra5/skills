# Token rules

How design tokens map between the design source, the code and computed CSS. Used by Layers 1, 2, 4 and 5.

## Category rule - CSS property to token category

The same colour value can be different semantic tokens depending on the property. Many design systems name categories like this; use the project's own names where they differ.

| CSS property | Typical token category | Example |
|--------------|------------------------|---------|
| `background-color` | surface / background | `surface-raised` |
| `border-*-color`, `outline-color` | stroke / border | `border-strong` |
| `color` | text / foreground | `text-primary` |
| SVG `fill` / `stroke` | icon | `icon-secondary` |

So `rgb(9, 87, 0)` on a background is a surface token and on a border is a stroke token: same value, distinct tokens. A mismatch in category is a finding even when the value matches.

## Two token systems

Projects often carry a current semantic token set and an older or base-library set. The design uses the current set. If the rendered value equals a legacy value while the code uses a semantic token, a base rule is winning the cascade: verdict **Overridden**.

Legacy signs in the code: variables not defined in `tokenSources`, raw `rgba(0,0,0,0.x)` text colours, or names from `legacyTokenSources`.

## Property naming rule

Assert the property the style rule actually sets (what the browser's Styles panel shows), not a derived one.

| Situation | Use | Not |
|-----------|-----|-----|
| Rule sets `color` | `color` | `text-decoration-color` |
| Rule sets `outline: 1px dashed X` | `outline-color`, `outline-style`, `outline-width` | `outline` shorthand |
| SVG uses `currentColor` | `color` on the parent | `stroke` on the SVG |
| SVG has an explicit `stroke` rule | `stroke` on the SVG | - |

## Locator rule

Assert on the element where the property is set: text colour on the element with the `color` rule, focus outline on the element that receives `:focus-visible`, not on a child.

## Naming conversion

Design tools often use slash names; code uses hyphen or dot names. Convert mechanically (`Text/Primary` -> `text-primary`) and always confirm the resolved value in `tokenSources` before writing an assertion.

## Where interaction states live

| Level | Examples | Has hover and focus in the design? |
|-------|----------|------------------------------------|
| Base element | Link, button, input, icon | Yes |
| Composite | Card, breadcrumb, input group | Sometimes; may inherit |
| Section | Header, hero, carousel | Rarely; states come from the base elements |

If the given design has no states, ask for the base element's design.
