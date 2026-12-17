# Layer 2 - Code audit

Read the component's styles and markup at the audited commit. Identify the tokens used, how props or variations map to classes and styles, and flag mismatches or risky patterns. No browser needed.

## Locate the files

Use `componentLocate` from settings to find the component's files. Components can be nested, so never assume a fixed folder pattern. Typical files:

| File | Purpose |
|------|---------|
| Style file (CSS, SCSS, CSS module, styled or utility classes) | Token usage, states, motion |
| Component file | Props, class logic, inline styles, effects and listeners |
| Prop or type definitions | Prop interface |
| Data adapter or container (if any) | How content or API fields map to props |
| `tokenSources` from settings | Every token value |

**Hard rule:** expected token values come only from `tokenSources`. Resolve a semantic token to its primitive value by searching for its definition in those files. Never take an expected value from the component under test or from an existing test fixture. If a value has no token, that is the finding: record **Missing token** and stop looking.

Grep for the component's class prefix and token usages before opening any large file.

## Checks

### Colour tokens
- Is each colour set through a token, or hard-coded (hex, rgb, named colour)?
- Does the token match the Layer 1 token for that property?
- Apply the category rule in `references/token-rules.md`.

### Spacing and sizing
- Padding, margin, gap, radius, aspect ratio, heights in the style file, compared with Layer 1.
- Flag hard-coded values that are not on the project's spacing scale.

### Motion and scroll logic
- Which scroll source is listened to: window, a scroll container, or both?
- When are listeners added and removed? Is cleanup present?
- Which custom properties or transforms carry the motion, with their start and end values?
- Is reduced motion respected (`prefers-reduced-motion`)?

### Props to classes
For each prop: value -> class or style added -> rule affected.

### Accessibility in markup
`aria-hidden`, `alt` values, `tabindex` on non-interactive elements, roles, labels.

### Data adapter
Are all required props passed? Are alt texts and spacing options passed through or dropped?

### Legacy or overriding styles
If the component inherits from a base library or legacy token set (`legacyTokenSources` in settings), flag rules that can win the cascade over the intended token.

## Output

Table: Property | Code value | Design expected | Match? | Flag

Plus the props-to-classes table and a list of flagged patterns (hard-coded values, legacy tokens, missing cleanup).
