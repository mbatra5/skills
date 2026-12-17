# Review notes format - UT items

Findings must paste straight into a chat tool or PR comment: **no tables**, plain markdown bold and bullets only.

## Item shape

```
**UT1 - {One-line headline, e.g. "No unit tests in the change for PriceFormatter"}.** {Fact from the diff: files touched, +/- test counts or missing test file, with paths}. {What to cover, as a short list of behaviours taken from the production diff}.
*Flag to:* {Dev name} (dev), {Reviewer names} (reviewers).
```

## Rules

- **Every claim names its source:** a path and the diff it came from, at the stated commit. No source: do not write the claim.
- **Facts from the diff, not the local branch.** "Your branch is behind" notes say which branch and how many tests.
- Number UT items by importance. IDs are stable within a review; dropped items move to a closing note with the reason.
- **Flag to:** names come from the change author and the reviewers (required first). If a name cannot be found, write the role and say why once.

## Examples

```
**UT1 - Change updates PriceFormatter but adds no tests.** `src/price/PriceFormatter.ts` changes rounding (diff lines 40-58); no test file for `price/` is in the change. Cover: rounding half-up, negative amounts, zero.
*Flag to:* Alex Kim (dev), Jordan Diaz (reviewer).

**UT2 - Your branch is behind the change.** The change adds 3 tests to `Cart.test.ts` that are not on `main` locally. Check out `feature/cart-totals` before running tests locally.
*Flag to:* Jordan Diaz (reviewer).
```
