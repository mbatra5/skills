# Layer 1 - Design spec

Extract the design intent for every variant and state the component needs. This becomes the "Design" column in Layer 4.

## Sources, in order of preference

1. **A design tool the agent can read** (any design-tool integration available in the session). Call order:
   1. The token or variable list for the component node. Small; always first.
   2. The detailed spec (layout, spacing, text styles, notes) for every node that holds a variant, including device-size frames and spec-note frames. Treat it as a reference spec, not code to copy.
   3. One screenshot of the component frame. Not one per variant.
2. **An exported spec, a token sheet, or screenshots with values** supplied by the user.
3. **A written spec** (ticket text, design notes).

If none is available, Layer 1 is Not run; do not fill the Design column from code.

Store the results for the session. Do not fetch the same node twice.

## What to extract

### Colours - per variant and state

For each variant and each state (rest, hover, focus, active, disabled, reduced motion): background, text, border or outline, icon, overlay and shadow colour, each as token name plus resolved value. Resolve values from the design source, never from the code.

### Spacing and sizing

Padding, margin, gap, radius, width or height constraints, aspect ratio, per breakpoint where the design differs.

### Typography

Per text element: family, size, weight, line height, letter spacing. Skip when there is no text.

### Motion and behaviour

Start and end positions, distances, easing or speed model, scroll source (page or container), reduced-motion behaviour.

### Written requirements

Copy design notes verbatim and tag each as accessibility, motion, edge case or developer note.

## Interaction-state fallback

If the given design shows no hover, focus or active state:
- Do not take the value from the code.
- Ask: "The [component] design doesn't show hover or focus states. Is there a design for the lower-level component (button, link, input) it uses?"
- Once given, extract from it and record the source in the report.

## Output

Table: Variant | State | Property | Token name | Resolved value | Source (node or document)
