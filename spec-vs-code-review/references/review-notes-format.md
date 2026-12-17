# Review notes format

Every finding must paste straight into a chat tool or PR comment: **no tables in findings**, plain markdown bold and bullets only.

## 1. Sections, in this order

- **G#** - Still wrong or risky vs spec. The code does not match the acceptance criteria, the design frames or the design spec notes. For the dev.
- **C#** - Spec conflicts to resolve. Sources disagree with each other; the dev followed one of them. Not a dev defect. For the ticket author and designer.
- **Closed** - What matches, plus earlier points that turned out not to be issues. For the reviewer.

Headings:

```
## {Component}: still wrong or risky vs spec (code read @ {sha})
## Spec conflicts to resolve (not dev defects; the dev followed one of the sources)
## Closed
```

Number G items in severity order (High first). IDs are stable within a review: if an item is dropped, move it to Closed with the reason instead of renumbering.

**G vs C test:** one source clearly says X and the code does Y: **G**. Two sources say different things and the code follows one: **C**, naming which source the code followed.

## 2. Item shape

```
**G1 - {One-line headline stating the problem}.** {What the spec says, with the exact value and its source}. {What the code does, with file:line}. {Why it matters, only if not obvious}.
*Flag to:* {Name} ({role}). *Verify:* {rendered check needed, only if a code read cannot prove it}. {Severity}.
```

Rules:
- **Every claim names its source:** `File.tsx:123` at the stated commit, design node id, acceptance criteria text, or command output. No source: do not write the claim.
- **Exact values, both sides:** "design 32px, code 16px (`$radius-lg`)", never "radius looks off".
- **Severity** ends the Flag line: High, Medium or Low. C items carry no severity.
- ***Verify:*** only when a code-read finding needs a rendered or manual check (screen reader, focus, motion, layout at a breakpoint). Never claim it was verified.
- **Scope exclusions** the user asked for are stated once above the sections, not silently dropped.

## 3. Flag to - names, not roles

- Dev: change author.
- Reviewers: required reviewers first.
- Ticket author: from the ticket.
- Designer: ask the user once; until known write "designer (design owner)".

If a lookup fails, write the role and say why once. Do not guess a name.

## 4. Closed section

- **Matches design** - grouped values compared and matching, with node ids.
- **Matches the acceptance criteria** - lines confirmed in code.
- **Dropped** - earlier points that turned out not to be issues, with the evidence.

## 5. Example

```
**G2 - Desktop corner radius is 16px; design says 32px.** Desktop frame `12:345` uses radius 32. The large variant inherits `$radius-lg` (16px) from `ProductCard.scss:14` and does not override it. Mobile at 16px is correct.
*Flag to:* Alex Kim (dev). Medium.

**C1 - Subtitle colour.** Frames `12:350` and `12:351` render the subtitle white. The spec note on `20:100` says "light green". The code follows the note (`ProductCard.scss:88`).
*Flag to:* designer (design owner) to choose one.
```
