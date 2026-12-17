#!/usr/bin/env node
// Compact, component-scoped dump of interactive elements for writing locators.
// Run from the project that has Playwright installed (resolved from the current directory).
//
// Usage:
//   node <skill>/scripts/dom-inspect.js [--storage <file>] [--root "<css>"] [--max <n>] <url> [name=<url> ...]
//
// --storage  Optional Playwright storageState file (only for pages behind login).
// --root     Limit the query to the component container (default: body).
// --max      Max elements printed per page (default: 60).
// Output:    one line per element: TAG .classes #id [testid=] [aria=] [role=] [href=] "text"
//
// Several URLs share one browser launch, so inspect all variants in a single run.

const { chromium } = require(require.resolve("playwright", { paths: [process.cwd()] }));

const args = process.argv.slice(2);
let storage;
let root = "body";
let max = 60;
const targets = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--storage") storage = args[++i];
  else if (args[i] === "--root") root = args[++i];
  else if (args[i] === "--max") max = Number(args[++i]) || max;
  else {
    const eq = args[i].indexOf("=");
    const named = eq > 0 && !args[i].slice(0, eq).includes(":");
    targets.push(named ? [args[i].slice(0, eq), args[i].slice(eq + 1)] : [String(targets.length + 1), args[i]]);
  }
}
if (!targets.length) {
  console.error('Usage: dom-inspect.js [--storage <file>] [--root "<css>"] [--max <n>] <url> [name=<url> ...]');
  process.exit(1);
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext(storage ? { storageState: storage } : {});
  for (const [name, url] of targets) {
    const page = await context.newPage();
    const res = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
    const status = res ? res.status() : 0;
    if (status === 401 || status === 403) {
      console.log(`=== ${name} === ${status} (auth failed: provide or refresh --storage; not a locator problem)`);
      await page.close();
      continue;
    }
    await page.waitForTimeout(2000);
    const lines = await page.evaluate(
      ({ rootSel, limit }) => {
        const scope = document.querySelector(rootSel);
        if (!scope) return [`(root "${rootSel}" not found)`];
        const sel = "a,button,input,select,textarea,[role=button],[role=link],[role=tab],[aria-expanded],[data-testid]";
        return Array.from(scope.querySelectorAll(sel))
          .slice(0, limit)
          .map((el) => {
            const parts = [el.tagName];
            const cls = (typeof el.className === "string" ? el.className : "").trim();
            if (cls) parts.push("." + cls.split(/\s+/).join("."));
            if (el.id) parts.push("#" + el.id);
            const testid = el.getAttribute("data-testid");
            if (testid) parts.push(`testid="${testid}"`);
            const aria = el.getAttribute("aria-label");
            if (aria) parts.push(`aria="${aria}"`);
            const role = el.getAttribute("role");
            if (role) parts.push(`role=${role}`);
            const href = el.getAttribute("href");
            if (href) parts.push(`href=${href.length > 80 ? href.slice(0, 77) + "..." : href}`);
            const text = (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 50);
            if (text && text !== aria) parts.push(`"${text}"`);
            return parts.join(" ");
          });
      },
      { rootSel: root, limit: max },
    );
    console.log(`=== ${name} (${lines.length}) ===`);
    console.log(lines.join("\n"));
    await page.close();
  }
  await browser.close();
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
