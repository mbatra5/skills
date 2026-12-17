# Layer 0 - Intake

Runs first on every audit. Collects inputs, pins the commit, decides which checks apply, and builds the variation matrix.

## Step 1 - Collect inputs

Ask for any missing input from the SKILL.md table in one question. Do not start another layer until the inputs for the requested mode are confirmed. If an input cannot be obtained, offer the lower mode explicitly; never switch on your own.

## Step 2 - Pin the commit

`git fetch origin {branch}` and record `git rev-parse origin/{branch}` (or the given commit) as the **audited commit**. Read code only at that commit: `git show {sha}:{path}` or a fresh worktree. If an older worktree exists, reset it to the commit first. State the commit in the report and on every result.

For Full mode, also check that the target URL serves that commit. Use whatever the project exposes (a deploy log, a build ID in the page, a version endpoint, a PR comment from the deploy pipeline). If the deploy is more than 30 minutes older than the last push, warn that the scan may be against a stale build. If nothing shows the deployed build, say so in the report.

## Step 3 - Decide which checks apply

Infer from the component name, the design and the source folder:

| Component characteristic | Checks activated |
|--------------------------|------------------|
| Uses design tokens | Layers 1 and 2, always |
| Reacts to scroll or has motion | Layer 3 motion checks |
| Has hover, focus or active states | Layer 3 forced pseudo-state checks |
| Can sit inside a modal or scrolling container | Layer 3 scroll-parent check; a target that renders it in a container |
| Has text | Typography checks |
| Has images | Image and network checks |
| Has interactive elements | Keyboard and focus checks |

## Step 4 - Check the targets exist (Full mode)

For each characteristic above, a page must render the component in that situation (for example a long page for scroll motion, a modal for scroll-parent behaviour, maximum content for overflow). Each missing target becomes a **Target unreachable** finding in Layer 4.

When the target is a component explorer such as Storybook, use `references/component-explorer.md` for the contract and URL format.

## Step 5 - Build the variation matrix

List the prop or state combinations to scan. Each variation reaches the component in one of three ways:
- a per-variation URL;
- query parameters filled into a URL template (`?theme={theme}`);
- explorer arguments (component-explorer adapter only).

| Variation | How it is reached |
|-----------|-------------------|
| default | base URL |
| dark | `theme=dark` |
| errors | `/signup?demo=errors` |

Persist the URL(s), the root selector and the matrix so Layers 3 and 5 can reuse them without asking again.

## Step 6 - Confirm and proceed

State the mode, the layers that will run, the checks in scope, any Target unreachable findings, and the build-match result. Then load the next layer.
