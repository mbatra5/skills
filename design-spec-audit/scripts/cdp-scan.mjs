/**
 * cdp-scan.mjs - Layer 3 render scan for a component on any URL.
 *
 * Usage:
 *   node cdp-scan.mjs --config ./scan-config.json
 *
 * Target model (see scan-config.example.json):
 *   url + root            any page, plus a CSS selector for the component's root element
 *   urlTemplate           optional; variations fill {name} placeholders from their "params"
 *   variation.url         optional; a variation can point at its own URL
 *   adapter: "storybook"  optional; builds Storybook iframe URLs from storybook.baseUrl + storyId,
 *                         passes variation params as story args, and enables the story-contract sweep
 *
 * Pre-steps the script enforces before launching anything:
 *   - Playwright: resolved from config.playwrightProject, else the current directory. Exit 3 if missing.
 *   - Browser: uses PLAYWRIGHT_BROWSERS_PATH if it holds the revision Playwright needs, else the
 *     platform's default Playwright cache. Never installs. Exit 3 if neither has it.
 *   - Storage state (optional): only when config.storageState is set. Names listed in
 *     config.requiredCookies must exist and stay valid for 5+ minutes. Exit 4 otherwise.
 *     Values are never printed.
 *   - Preflight: the target must return 2xx and render config.root, else the run stops.
 *
 * Two tiers in one browser session:
 *   Tier 1 - planned checks (config.checks). Each carries a test-case ID and returns
 *            Match / Mismatch / Error / Info.
 *   Tier 2 - invariant sweep (config.sweep, on unless enabled:false). Observations only.
 *
 * Outputs (in config.outputDir, default the OS temp directory):
 *   design-audit-{component}-{ts}.json               full evidence (manifest, results, sweep)
 *   design-audit-{component}-{ts}-summary.txt        compact summary (the only file the agent reads)
 *   design-audit-{component}-{ts}-observations.json  sweep observation keys (pass as next baseline)
 *
 * Exit codes: 0 all Match, 1 any Mismatch, 2 any Error / Not executed / fatal / bad config,
 * 3 Playwright or browser missing, 4 storage state missing or expiring.
 */

import { existsSync, readFileSync, writeFileSync } from "fs";
import { createRequire } from "module";
import { homedir, platform, tmpdir } from "os";
import { dirname, join, resolve } from "path";

const CHROME_ONLY_TYPES = new Set(["listeners"]);
const USAGE = "Usage: node cdp-scan.mjs --config /path/to/scan-config.json";
const DEFAULT_VIEWPORTS = [
  { label: "mobile", width: 375, height: 812 },
  { label: "tablet", width: 768, height: 1024 },
  { label: "desktop", width: 1440, height: 900 },
];

function loadConfig() {
  const i = process.argv.indexOf("--config");
  if (i === -1 || !process.argv[i + 1]) {
    console.error(USAGE);
    process.exit(2);
  }
  let cfg;
  try {
    cfg = JSON.parse(readFileSync(process.argv[i + 1], "utf8"));
  } catch (e) {
    console.error(`[cdp-scan] cannot read config: ${e.message}`);
    process.exit(2);
  }
  const problems = [];
  if (!cfg.root) problems.push("root (CSS selector for the component) is required");
  const sb = cfg.adapter === "storybook";
  if (sb && !(cfg.storybook?.baseUrl && cfg.storybook?.storyId)) problems.push("adapter storybook needs storybook.baseUrl and storybook.storyId");
  const allVariationUrls = cfg.variations?.length > 0 && cfg.variations.every((v) => v.url);
  if (!sb && !cfg.url && !cfg.urlTemplate && !allVariationUrls) problems.push("set url, urlTemplate, or a url on every variation");
  if (problems.length) {
    console.error(`[cdp-scan] invalid config:\n  - ${problems.join("\n  - ")}`);
    process.exit(2);
  }
  cfg.component ??= "component";
  return cfg;
}

const paramsOf = (variation = {}) => variation.params ?? variation.args ?? {};

function targetUrl(cfg, variation = {}) {
  if (variation.url) return variation.url;
  const params = paramsOf(variation);
  if (cfg.adapter === "storybook") {
    const pairs = Object.entries(params).map(([k, v]) => `${k}:${v}`);
    const argPart = pairs.length ? `&args=${pairs.join(";")}` : "";
    return `${cfg.storybook.baseUrl.replace(/\/$/, "")}/iframe.html?id=${cfg.storybook.storyId}&viewMode=story${argPart}`;
  }
  if (cfg.urlTemplate) return cfg.urlTemplate.replace(/\{(\w+)\}/g, (_, k) => encodeURIComponent(params[k] ?? ""));
  return cfg.url;
}

const norm = (v) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ") : v);

function defaultBrowserCache() {
  const p = platform();
  if (p === "darwin") return join(homedir(), "Library", "Caches", "ms-playwright");
  if (p === "win32") return join(process.env.LOCALAPPDATA ?? join(homedir(), "AppData", "Local"), "ms-playwright");
  return join(process.env.XDG_CACHE_HOME ?? join(homedir(), ".cache"), "ms-playwright");
}

function resolvePlaywright(cfg) {
  const base = resolve(cfg.playwrightProject ?? process.cwd());
  const req = createRequire(join(base, "package.json"));
  try {
    req.resolve("playwright");
    return req;
  } catch {
    console.error(
      `[cdp-scan] Playwright not found from ${base}.\n` +
        "Set playwrightProject in the config to a folder whose node_modules contains playwright. This script does not install packages.",
    );
    process.exit(3);
  }
}

// Uses PLAYWRIGHT_BROWSERS_PATH if it holds the revision Playwright needs; otherwise the default cache.
// Some sandboxes set PLAYWRIGHT_BROWSERS_PATH to an empty folder, so it is checked, not trusted.
function resolveBrowser(req) {
  const coreDir = dirname(req.resolve("playwright-core/package.json"));
  const { browsers } = JSON.parse(readFileSync(join(coreDir, "browsers.json"), "utf8"));
  const entry = browsers.find((b) => b.name === "chromium-headless-shell") ?? browsers.find((b) => b.name === "chromium");
  const sub = `${entry.name.replace(/-/g, "_")}-${entry.revision}`;
  const candidates = [process.env.PLAYWRIGHT_BROWSERS_PATH, defaultBrowserCache()].filter(Boolean);
  const browsersPath = candidates.find((p) => existsSync(join(p, sub)));
  if (!browsersPath) {
    console.error(
      `[cdp-scan] browser missing: ${sub} not found in ${candidates.join(" or ")}\n` +
        `Playwright needs ${entry.name} revision ${entry.revision}. This script does not install browsers. Ask the user how to proceed.`,
    );
    process.exit(3);
  }
  process.env.PLAYWRIGHT_BROWSERS_PATH = browsersPath;
  return { browsersPath, revision: entry.revision };
}

// Optional storage state. Reports names and expiry only, never values.
function checkStorageState(cfg) {
  if (!cfg.storageState) return null;
  const file = resolve(cfg.storageState);
  const fail = (msg) => {
    console.error(`[cdp-scan] storage state: ${msg}\nRefresh the storage state file, then re-run.`);
    process.exit(4);
  };
  if (!existsSync(file)) fail(`file not found: ${file}`);
  let cookies;
  try {
    cookies = JSON.parse(readFileSync(file, "utf8")).cookies ?? [];
  } catch (e) {
    fail(`cannot parse ${file}: ${e.message}`);
  }
  const required = cfg.requiredCookies ?? [];
  const missing = required.filter((n) => !cookies.some((c) => c.name === n));
  if (missing.length) fail(`missing in ${file}: ${missing.join(", ")}`);
  const soon = Date.now() / 1000 + 300;
  const expiring = cookies.filter((c) => required.includes(c.name) && c.expires > 0 && c.expires < soon);
  if (expiring.length) fail(`expired or expiring within 5 minutes: ${expiring.map((c) => c.name).join(", ")}`);
  const expiries = cookies.filter((c) => required.includes(c.name) && c.expires > 0).map((c) => c.expires);
  return { file, expiresAt: expiries.length ? new Date(Math.min(...expiries) * 1000).toISOString() : "not checked" };
}

const ok2xx = (s) => s >= 200 && s < 300;

async function settle(page) {
  await page.waitForLoadState("networkidle");
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      Array.from(document.images).map((img) =>
        img.complete
          ? null
          : new Promise((r) => {
              img.addEventListener("load", r, { once: true });
              img.addEventListener("error", r, { once: true });
            }),
      ),
    );
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
}

async function afterScroll(page) {
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.waitForTimeout(200);
}

function loadAxe(req) {
  try {
    const mod = req("@axe-core/playwright");
    return mod.default ?? mod;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Tier 1 - check runners. Each returns { actual, match } or throws.
// ---------------------------------------------------------------------------

async function withForcedState(cdp, selector, state, fn) {
  if (!state || state === "rest") return fn();
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  const { root } = await cdp.send("DOM.getDocument", { depth: 0 });
  const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector });
  if (!nodeId) throw new Error(`not found: ${selector}`);
  await cdp.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: [state] });
  try {
    return await fn();
  } finally {
    await cdp.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: [] });
  }
}

const runners = {
  async style({ page, cdp }, c) {
    const props = Object.keys(c.expect);
    const actual = await withForcedState(cdp, c.selector, c.state, () =>
      page.evaluate(({ selector, props }) => {
        const el = document.querySelector(selector);
        if (!el) return null;
        const cs = getComputedStyle(el);
        return Object.fromEntries(props.map((p) => [p, cs.getPropertyValue(p).trim()]));
      }, { selector: c.selector, props }),
    );
    if (!actual) throw new Error(`not found: ${c.selector}`);
    const match = props.every((p) => norm(actual[p]) === norm(c.expect[p]));
    return { actual, match };
  },

  async ratio({ page }, c) {
    const r = await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return { width: b.width, height: b.height };
    }, c.selector);
    if (!r) throw new Error(`not found: ${c.selector}`);
    const ratio = r.width / r.height;
    return { actual: { ...r, ratio }, match: Math.abs(ratio - c.expect) <= (c.tolerance ?? 0.01) };
  },

  async noHorizontalScroll({ page }) {
    const actual = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    return { actual, match: actual.scrollWidth <= actual.innerWidth };
  },

  async attributes({ page }, c) {
    const names = Object.keys(c.expect);
    const actual = await page.evaluate(({ selector, names }) => {
      const els = Array.from(document.querySelectorAll(selector));
      return els.map((el) => Object.fromEntries(names.map((n) => [n, el.getAttribute(n)])));
    }, { selector: c.selector, names });
    if (actual.length === 0) {
      if (c.expectAbsent) return { actual: "absent", match: true };
      throw new Error(`not found: ${c.selector}`);
    }
    if (c.expectAbsent) return { actual, match: false };
    const match = actual.every((a) => names.every((n) => a[n] === c.expect[n]));
    return { actual, match };
  },

  async focusSkip({ page, cfg }, c) {
    const root = c.selector ?? cfg.root;
    await page.locator("body").click({ position: { x: 1, y: 1 } });
    const presses = c.tabs ?? 15;
    for (let i = 1; i <= presses; i++) {
      await page.keyboard.press("Tab");
      const inside = await page.evaluate((sel) => !!document.querySelector(sel)?.contains(document.activeElement), root);
      if (inside) return { actual: `focus inside block after ${i} Tab presses`, match: false };
    }
    return { actual: `never inside after ${presses} Tab presses`, match: true };
  },

  async ariaSnapshot({ page }, c) {
    const actual = (await page.locator(c.selector).first().ariaSnapshot()).trim();
    return { actual, match: actual === (c.expect ?? "").trim() };
  },

  async motion({ page }, c) {
    // Samples the layer's translateY at scroll progress points through the block.
    // progress 0 = block top at viewport bottom, 1 = block bottom at viewport top.
    const points = c.points ?? [0, 0.5, 1];
    const samples = [];
    for (const p of points) {
      const reached = await page.evaluate(({ block, container, p }) => {
        const el = document.querySelector(block);
        if (!el) return null;
        const sc = container ? document.querySelector(container) : null;
        const vh = sc ? sc.clientHeight : window.innerHeight;
        const scTop = sc ? sc.getBoundingClientRect().top : 0;
        const current = sc ? sc.scrollTop : window.scrollY;
        const r = el.getBoundingClientRect();
        const absTop = r.top - scTop + current;
        const target = absTop - vh + p * (vh + r.height);
        // "instant" overrides any CSS scroll-behavior: smooth, which would leave the read mid-animation.
        (sc ?? window).scrollTo({ top: target, behavior: "instant" });
        const now = sc ? sc.scrollTop : window.scrollY;
        return { requested: target, actual: now };
      }, { block: c.block, container: c.scrollContainer ?? null, p });
      if (!reached) throw new Error(`not found: ${c.block}`);
      await afterScroll(page);
      const y = await page.evaluate((sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const t = getComputedStyle(el).transform;
        return t === "none" ? 0 : new DOMMatrixReadOnly(t).m42;
      }, c.layer);
      if (y === null) throw new Error(`not found: ${c.layer}`);
      samples.push({ progress: p, translateY: y, scrollClamped: Math.abs(reached.requested - reached.actual) > 1 });
    }
    const clamped = samples.filter((s) => s.scrollClamped).map((s) => s.progress);
    if (clamped.length) throw new Error(`scroll did not reach progress ${clamped.join(", ")}; samples ${JSON.stringify(samples)}`);
    const tol = c.tolerance ?? 2;
    const ys = samples.map((s) => s.translateY);
    const spread = Math.max(...ys) - Math.min(...ys);
    let match;
    if (c.expect.static) {
      match = spread <= tol;
    } else {
      match = spread > tol;
      if (c.expect.start !== undefined) match &&= Math.abs(ys[0] - c.expect.start) <= tol;
      if (c.expect.end !== undefined) match &&= Math.abs(ys[ys.length - 1] - c.expect.end) <= tol;
    }
    return { actual: { samples, spread }, match };
  },

  async listeners({ cdp }, c) {
    // Counts scroll listeners on window (and an optional scroll container) for this page.
    // Compare against another variation with expect.lessThanVariation, resolved after all groups run.
    const count = async (expression) => {
      const { result } = await cdp.send("Runtime.evaluate", { expression });
      if (!result.objectId) return 0;
      const { listeners } = await cdp.send("DOMDebugger.getEventListeners", { objectId: result.objectId });
      return listeners.filter((l) => l.type === "scroll").length;
    };
    const win = await count("window");
    const container = c.scrollContainer
      ? await count(`document.querySelector(${JSON.stringify(c.scrollContainer)})`)
      : 0;
    return { actual: { window: win, container, total: win + container }, match: null };
  },

  async network({ events }) {
    const bad = events.images.filter((r) => (!r.url.startsWith("https://") && !r.url.startsWith("data:")) || r.status >= 400);
    return { actual: { images: events.images.length, bad }, match: bad.length === 0 };
  },

  async console({ events }) {
    return { actual: events.errors, match: events.errors.length === 0 };
  },

  async axe({ page, cfg, req }, c) {
    const AxeBuilder = loadAxe(req);
    if (!AxeBuilder) throw new Error("@axe-core/playwright not installed next to Playwright");
    const { violations } = await new AxeBuilder({ page }).include(c.selector ?? cfg.root).analyze();
    return { actual: violations.map((v) => `${v.id} (${v.nodes.length})`), match: violations.length === 0 };
  },
};

// ---------------------------------------------------------------------------
// Page helpers
// ---------------------------------------------------------------------------

const CLS_INIT = `
  window.__cls = 0;
  try {
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
    }).observe({ type: "layout-shift", buffered: true });
  } catch {}
`;

function attachEvents(page, slowMs) {
  const events = { images: [], errors: [], warnings: [], failed: [], slow: [], mixed: [] };
  const started = new Map();
  page.on("request", (r) => started.set(r, Date.now()));
  page.on("requestfinished", (r) => {
    const t = started.get(r);
    if (t && Date.now() - t > slowMs) events.slow.push({ url: r.url(), ms: Date.now() - t });
  });
  page.on("requestfailed", (r) => events.failed.push({ url: r.url(), error: r.failure()?.errorText ?? "failed" }));
  page.on("response", (r) => {
    const url = r.url();
    if (r.request().resourceType() === "image") events.images.push({ url, status: r.status() });
    if (r.status() >= 400) events.failed.push({ url, error: `HTTP ${r.status()}` });
    if (url.startsWith("http://") && page.url().startsWith("https://")) events.mixed.push({ url });
  });
  page.on("console", (m) => {
    if (m.type() === "error") events.errors.push(m.text());
    else if (m.type() === "warning") events.warnings.push(m.text());
  });
  page.on("pageerror", (e) => events.errors.push(e.message));
  return events;
}

async function openTarget(context, cfg, { variation, viewport, reducedMotion, forcedColors, slowMs, manifest, label }) {
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  const events = attachEvents(page, slowMs);
  await page.addInitScript(CLS_INIT);
  await page.setViewportSize({ width: viewport.width, height: viewport.height });
  const media = {};
  if (reducedMotion) media.reducedMotion = "reduce";
  if (forcedColors) media.forcedColors = "active";
  if (Object.keys(media).length) await page.emulateMedia(media);
  const url = targetUrl(cfg, variation);
  const resp = await page.goto(url, { timeout: 30000 });
  const status = resp?.status() ?? null;
  manifest.pages.push({ label, url, status });
  await settle(page);
  const rootFound = (await page.locator(cfg.root).count()) > 0;
  return { page, cdp, events, status, rootFound };
}

// ---------------------------------------------------------------------------
// Tier 2 - invariant sweep. Produces observations { category, where, detail }.
// ---------------------------------------------------------------------------

function pairwise(params) {
  const keys = Object.keys(params);
  if (keys.length === 0) return [];
  if (keys.length === 1) return params[keys[0]].map((v) => ({ [keys[0]]: v }));
  const vals = keys.map((k) => params[k]);
  const pairKey = (i, a, j, b) => `${i}:${a}|${j}:${b}`;
  const uncovered = new Set();
  for (let i = 0; i < keys.length; i++)
    for (let j = i + 1; j < keys.length; j++)
      for (let a = 0; a < vals[i].length; a++)
        for (let b = 0; b < vals[j].length; b++) uncovered.add(pairKey(i, a, j, b));
  const tests = [];
  while (uncovered.size) {
    const [first] = uncovered;
    const [[i, a], [j, b]] = first.split("|").map((s) => s.split(":").map(Number));
    const pick = new Array(keys.length).fill(null);
    pick[i] = a;
    pick[j] = b;
    for (let k = 0; k < keys.length; k++) {
      if (pick[k] !== null) continue;
      let best = 0, bestScore = -1;
      for (let v = 0; v < vals[k].length; v++) {
        let score = 0;
        for (let m = 0; m < keys.length; m++) {
          if (pick[m] === null || m === k) continue;
          const key = m < k ? pairKey(m, pick[m], k, v) : pairKey(k, v, m, pick[m]);
          if (uncovered.has(key)) score++;
        }
        if (score > bestScore) { best = v; bestScore = score; }
      }
      pick[k] = best;
    }
    for (let m = 0; m < keys.length; m++)
      for (let n = m + 1; n < keys.length; n++) uncovered.delete(pairKey(m, pick[m], n, pick[n]));
    tests.push(Object.fromEntries(keys.map((k, x) => [k, vals[x][pick[x]]])));
  }
  return tests;
}

function hexToRgb(hex) {
  let h = hex.slice(1);
  if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join("");
  const n = (i) => parseInt(h.slice(i, i + 2), 16);
  if (h.length === 6) return `rgb(${n(0)},${n(2)},${n(4)})`;
  if (h.length === 8) {
    const a = Math.round((n(6) / 255) * 100) / 100;
    return a === 1 ? `rgb(${n(0)},${n(2)},${n(4)})` : `rgba(${n(0)},${n(2)},${n(4)},${a})`;
  }
  return null;
}

// Declared token file: JSON, CSS custom properties, SCSS variables, or any text holding colour values.
function loadTokenColours(file) {
  const colours = new Set();
  const scan = (text) => {
    for (const m of text.matchAll(/rgba?\([^)]+\)/g)) colours.add(m[0].replace(/\s+/g, ""));
    for (const m of text.matchAll(/#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/g)) {
      const rgb = hexToRgb(m[0]);
      if (rgb) colours.add(rgb);
    }
  };
  const raw = readFileSync(file, "utf8");
  if (file.endsWith(".json")) {
    const walk = (v) => {
      if (typeof v === "string") scan(v);
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(JSON.parse(raw));
  } else scan(raw);
  return colours;
}

// Zero-config fallback: colour values of CSS custom properties defined on :root and the component root.
async function liveTokenColours(page, root) {
  const list = await page.evaluate((rootSel) => {
    const names = new Set();
    const collect = (rules) => {
      for (const r of rules) {
        if (r.style) for (const p of r.style) if (p.startsWith("--")) names.add(p);
        if (r.cssRules) collect(r.cssRules);
      }
    };
    for (const sheet of document.styleSheets) {
      try {
        collect(sheet.cssRules);
      } catch {}
    }
    const probe = document.createElement("span");
    document.body.appendChild(probe);
    const out = new Set();
    for (const el of [document.documentElement, document.querySelector(rootSel)].filter(Boolean)) {
      const cs = getComputedStyle(el);
      for (const n of names) {
        const v = cs.getPropertyValue(n).trim();
        if (!v) continue;
        probe.style.color = "";
        probe.style.color = v;
        if (!probe.style.color) continue;
        out.add(getComputedStyle(probe).color.replace(/\s+/g, ""));
      }
    }
    probe.remove();
    return [...out];
  }, root);
  return new Set(list);
}

async function layoutChecks(page, root) {
  return page.evaluate((rootSel) => {
    const out = { overflow: null, offscreen: [], clipped: [], oversized: [], cls: window.__cls ?? null, rootSize: null };
    const de = document.documentElement;
    if (de.scrollWidth > window.innerWidth) out.overflow = { scrollWidth: de.scrollWidth, innerWidth: window.innerWidth };
    const rootEl = document.querySelector(rootSel);
    if (!rootEl) return out;
    const rb = rootEl.getBoundingClientRect();
    out.rootSize = { width: Math.round(rb.width), height: Math.round(rb.height) };
    const name = (el) => el.tagName.toLowerCase() + (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/)[0] : "");
    for (const el of [rootEl, ...rootEl.querySelectorAll("*")]) {
      const b = el.getBoundingClientRect();
      if (b.width && b.right > window.innerWidth + 1) out.offscreen.push(`${name(el)} right=${Math.round(b.right)}`);
      const cs = getComputedStyle(el);
      const hasText = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim());
      if (hasText && /(hidden|clip)/.test(cs.overflowX + cs.overflowY) && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1))
        out.clipped.push(name(el));
      if (el.tagName === "IMG" && el.naturalWidth && b.width) {
        const factor = el.naturalWidth / (b.width * window.devicePixelRatio);
        if (factor > 2) out.oversized.push(`${el.currentSrc.split("?")[0].split("/").pop()} natural=${el.naturalWidth} rendered=${Math.round(b.width)} x${factor.toFixed(1)}`);
      }
    }
    return out;
  }, root);
}

async function collectColours(page, root) {
  return page.evaluate((rootSel) => {
    const rootEl = document.querySelector(rootSel);
    if (!rootEl) return [];
    const found = [];
    const name = (el) => el.tagName.toLowerCase() + (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/)[0] : "");
    for (const el of [rootEl, ...rootEl.querySelectorAll("*")]) {
      const cs = getComputedStyle(el);
      const props = ["background-color"];
      if (Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim())) props.push("color");
      for (const side of ["top", "right", "bottom", "left"])
        if (parseFloat(cs.getPropertyValue(`border-${side}-width`)) > 0) props.push(`border-${side}-color`);
      for (const p of props) {
        const v = cs.getPropertyValue(p).replace(/\s+/g, "");
        if (v && v !== "rgba(0,0,0,0)" && v !== "transparent") found.push({ el: name(el), prop: p, value: v });
      }
    }
    return found;
  }, root);
}

async function tabOrder(page, maxTabs) {
  await page.locator("body").click({ position: { x: 1, y: 1 } });
  const stops = [];
  for (let i = 0; i < maxTabs; i++) {
    await page.keyboard.press("Tab");
    const s = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const cs = getComputedStyle(el);
      const visible = (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none";
      const label = el.tagName.toLowerCase() + (el.id ? `#${el.id}` : "") + (el.getAttribute("aria-label") ? `[${el.getAttribute("aria-label")}]` : "");
      return { label, visible };
    });
    if (!s) break;
    if (stops.length && stops[0].label === s.label) break;
    stops.push(s);
  }
  return stops;
}

async function runSweep(context, cfg, ctx) {
  const sw = cfg.sweep ?? {};
  const steps = {};
  const obs = [];
  const add = (category, where, detail) => obs.push({ category, where, detail: String(detail).slice(0, 300) });
  const mark = (name, ran, reason) => { steps[name] = ran ? { ran: true } : { ran: false, reason }; };
  const primary = ctx.viewports[sw.primaryViewport ?? "desktop"] ?? Object.values(ctx.viewports).at(-1);
  const variations = cfg.variations ?? [{ label: "default" }];
  let tokens = sw.tokensFile && existsSync(sw.tokensFile) ? loadTokenColours(sw.tokensFile) : null;
  let tokenSource = tokens ? `file ${sw.tokensFile}` : null;
  const liveTokens = !tokens && !(sw.tokensFile && !existsSync(sw.tokensFile)) && sw.liveTokens !== false;
  const AxeBuilder = loadAxe(ctx.req);
  const tabOrders = {};

  const passive = (events, where) => {
    events.errors.forEach((e) => add("console-error", where, e));
    events.warnings.filter((w) => /Warning:|React/.test(w)).forEach((w) => add("framework-warning", where, w));
    events.failed.forEach((f) => add("request-failed", where, `${f.error} ${f.url}`));
    events.slow.forEach((s) => add("request-slow", where, `${s.ms}ms ${s.url}`));
    events.mixed.forEach((m) => add("mixed-content", where, m.url));
  };

  // Each step records its own errors; one failure never stops the rest of the sweep.
  const errs = {};
  const guard = async (name, where, fn) => {
    try {
      await fn();
    } catch (e) {
      (errs[name] ??= []).push(`${where}: ${e.message.split("\n")[0]}`);
    }
  };
  const visit = async (name, where, opts, fn) => {
    let page;
    await guard(name, where, async () => {
      const s = await openTarget(context, cfg, { slowMs: ctx.slowMs, manifest: ctx.manifest, label: `sweep ${where}`, ...opts });
      page = s.page;
      if (!ok2xx(s.status)) throw new Error(`target page HTTP ${s.status}`);
      try {
        await fn(s);
      } finally {
        passive(s.events, where);
      }
    });
    if (page) await page.close();
  };

  // Per variation x viewport: console, network, overflow, clipping, image size, layout shift.
  for (const v of variations) {
    for (const vp of Object.values(ctx.viewports)) {
      const where = `${v.label}/${vp.label}`;
      await visit("console+network+layout", where, { variation: v, viewport: vp }, async ({ page }) => {
        const lay = await layoutChecks(page, cfg.root);
        if (!lay.rootSize) add("empty-render", where, `root ${cfg.root} not found`);
        else if (!lay.rootSize.width || !lay.rootSize.height) add("empty-render", where, `root size ${lay.rootSize.width}x${lay.rootSize.height}`);
        if (lay.overflow) add("overflow", where, `scrollWidth ${lay.overflow.scrollWidth} > ${lay.overflow.innerWidth}`);
        lay.offscreen.slice(0, 5).forEach((o) => add("overflow", where, o));
        lay.clipped.forEach((c) => add("clipped-text", where, c));
        lay.oversized.forEach((o) => add("oversized-image", where, o));
        if (lay.cls !== null && lay.cls > (sw.clsThreshold ?? 0.1)) add("layout-shift", where, `CLS ${lay.cls.toFixed(3)}`);
        if (vp.label !== primary.label) return;
        if (AxeBuilder)
          await guard("axe", where, async () => {
            const { violations } = await new AxeBuilder({ page }).include(cfg.root).analyze();
            violations.forEach((x) => add("axe", where, `${x.id} (${x.nodes.length})`));
          });
        if (!tokens && liveTokens)
          await guard("tokens", where, async () => {
            const live = await liveTokenColours(page, cfg.root);
            if (live.size) {
              tokens = live;
              tokenSource = `live CSS custom properties (${live.size} colours)`;
            }
          });
        if (tokens)
          await guard("tokens", where, async () => {
            for (const c of await collectColours(page, cfg.root))
              if (!tokens.has(c.value)) add("token", where, `${c.el} ${c.prop} ${c.value}`);
          });
        await guard("tab-order", where, async () => {
          const stops = await tabOrder(page, sw.maxTabs ?? 20);
          tabOrders[v.label] = stops.map((s) => s.label);
          stops.filter((s) => !s.visible).forEach((s) => add("focus-indicator", where, `no visible focus on ${s.label}`));
        });
      });
    }
  }
  mark("console+network+layout", true);
  mark("axe", !!AxeBuilder, "@axe-core/playwright not installed next to Playwright");
  mark(
    "tokens",
    !!tokens,
    sw.tokensFile && !existsSync(sw.tokensFile) ? `tokens file not found: ${sw.tokensFile}` : "no tokens file and no colour custom properties found on the page",
  );
  if (steps.tokens.ran) steps.tokens.source = tokenSource;
  mark("tab-order", true);

  // Forced colours and reduced motion on the first variation.
  const base = variations[0];
  for (const mode of ["forcedColors", "reducedMotion"]) {
    const name = mode === "forcedColors" ? "forced-colours" : "reduced-motion";
    const where = `${base.label}/${primary.label}/${mode}`;
    await visit(name, where, { variation: base, viewport: primary, [mode]: true }, async ({ page }) => {
      const lay = await layoutChecks(page, cfg.root);
      if (!lay.rootSize || !lay.rootSize.width || !lay.rootSize.height) add("empty-render", where, "root missing or zero size");
      if (mode === "reducedMotion") {
        const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);
        if (running) add("reduced-motion", where, `${running} CSS animations still running`);
      }
    });
  }
  mark("forced-colours", true);
  mark("reduced-motion", true);

  // Pairwise parameter combinations (needs urlTemplate or the storybook adapter).
  const canParam = cfg.adapter === "storybook" || !!cfg.urlTemplate;
  if (sw.pairwise && Object.keys(sw.pairwise).length && canParam) {
    const combos = pairwise(sw.pairwise).slice(0, sw.maxPairwise ?? 12);
    for (const params of combos) {
      const where = `pairwise ${Object.entries(params).map(([k, v]) => `${k}:${v}`).join(";")}`;
      await visit("pairwise", where, { variation: { label: where, params }, viewport: primary }, async ({ page }) => {
        const lay = await layoutChecks(page, cfg.root);
        if (!lay.rootSize || !lay.rootSize.width || !lay.rootSize.height) add("empty-render", where, "root missing or zero size");
      });
    }
    mark("pairwise", true);
    steps.pairwise.combos = combos.length;
  } else mark("pairwise", false, !sw.pairwise ? "sweep.pairwise not set" : "pairwise needs urlTemplate or adapter storybook");

  // Component-explorer contract (Storybook adapter only).
  if (cfg.adapter === "storybook") {
    try {
      const baseUrl = cfg.storybook.baseUrl.replace(/\/$/, "");
      const storyId = cfg.storybook.storyId;
      const res = await context.request.get(`${baseUrl}/index.json`, { timeout: 15000 });
      if (!res.ok()) throw new Error(`index.json HTTP ${res.status()}`);
      const entries = Object.values((await res.json()).entries ?? {});
      const prefix = storyId.split("--")[0];
      const siblings = entries.filter((e) => e.id.startsWith(`${prefix}--`) && e.type !== "docs").map((e) => e.name);
      if (!entries.some((e) => e.id === storyId)) add("explorer-contract", "index", `story ${storyId} not in index`);
      const want = cfg.storybook.contract ?? { scrolling: "scroll", container: "modal|container", maxContent: "max|default" };
      for (const [need, pattern] of Object.entries(want))
        if (!siblings.some((n) => new RegExp(pattern, "i").test(n))) add("explorer-contract", "index", `no ${need} story (looked for /${pattern}/i in: ${siblings.join(", ")})`);
      mark("explorer-contract", true);
    } catch (e) {
      mark("explorer-contract", false, e.message);
    }
  }

  // Baseline diff and allowlist.
  const keyOf = (o) => `${o.category}|${o.where}|${o.detail.replace(/\d+(\.\d+)?ms/g, "Nms")}`;
  let baseline = null;
  if (sw.baselineFile) {
    if (existsSync(sw.baselineFile)) {
      const b = JSON.parse(readFileSync(sw.baselineFile, "utf8"));
      baseline = new Set(Array.isArray(b) ? b : b.keys ?? []);
    } else steps.baseline = { ran: false, reason: `baseline not found: ${sw.baselineFile}` };
  }
  const allow = (sw.allowlist ?? []).map((p) => new RegExp(p));
  for (const o of obs) {
    o.key = keyOf(o);
    o.state = allow.some((r) => r.test(o.key)) ? "allowlisted" : baseline?.has(o.key) ? "baseline" : "new";
  }
  for (const [name, list] of Object.entries(errs)) if (steps[name]) steps[name].errors = list;
  return { steps, observations: obs, tabOrders, baselineUsed: !!baseline };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const cfg = loadConfig();
  const req = resolvePlaywright(cfg);
  const browserInfo = resolveBrowser(req);
  const storage = checkStorageState(cfg);
  const { chromium } = req("playwright");

  const viewportList = cfg.viewports?.length ? cfg.viewports : DEFAULT_VIEWPORTS;
  const viewports = Object.fromEntries(viewportList.map((v) => [v.label, v]));
  const variationList = cfg.variations?.length ? cfg.variations : [{ label: "default" }];
  const variations = Object.fromEntries(variationList.map((v) => [v.label, v]));
  const defaultViewport = viewports.desktop ? "desktop" : viewportList.at(-1).label;
  const defaultVariation = variationList[0].label;
  const slowMs = cfg.sweep?.slowRequestMs ?? 3000;

  const manifest = {
    tool: "cdp-scan.mjs",
    component: cfg.component,
    build: cfg.build ?? "unknown",
    buildNote: "build is as declared in the config; the scan does not read the deployed commit",
    playwright: req("playwright/package.json").version,
    browser: null,
    browserRevision: browserInfo.revision,
    browsersPath: browserInfo.browsersPath,
    storageState: storage ? `${storage.file} (earliest required-cookie expiry ${storage.expiresAt})` : "none",
    authUrl: cfg.authUrl ?? null,
    authStatus: null,
    adapter: cfg.adapter ?? "url",
    target: targetUrl(cfg, variationList[0]),
    root: cfg.root,
    pages: [],
    startedAt: new Date().toISOString(),
    finishedAt: null,
    outcome: "running",
  };

  const groups = new Map();
  for (const c of cfg.checks ?? []) {
    const key = [c.variation ?? defaultVariation, c.viewport ?? defaultViewport, c.reducedMotion ? "rm" : ""].join("|");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(c);
  }

  const results = [];
  let sweep = null;
  let fatal = null;
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    manifest.browser = `chromium ${browser.version()}`;
    const context = await browser.newContext(storage ? { storageState: storage.file } : {});

    if (cfg.authUrl) {
      const auth = await context.newPage();
      const authResp = await auth.goto(cfg.authUrl, { waitUntil: "networkidle", timeout: 30000 });
      manifest.authStatus = authResp?.status() ?? null;
      await auth.close();
    }

    // Preflight: the target must load (2xx) and render the root, or nothing is measured.
    const pre = await openTarget(context, cfg, { variation: variationList[0], viewport: viewports[defaultViewport], slowMs, manifest, label: "preflight" });
    await pre.page.close();
    if (!ok2xx(pre.status)) throw new Error(`target unreachable: HTTP ${pre.status}${cfg.authUrl ? ` (auth page HTTP ${manifest.authStatus})` : ""}`);
    if (!pre.rootFound) throw new Error(`target loaded but root ${cfg.root} not found`);

    for (const [key, checks] of groups) {
      const [variationLabel, viewportLabel, rm] = key.split("|");
      const variation = variations[variationLabel];
      const viewport = viewports[viewportLabel];
      if (!variation) throw new Error(`unknown variation: ${variationLabel}`);
      if (!viewport) throw new Error(`unknown viewport: ${viewportLabel}`);

      const { page, cdp, events, status, rootFound } = await openTarget(context, cfg, { variation, viewport, reducedMotion: !!rm, slowMs, manifest, label: `checks ${key}` });
      const gate = !ok2xx(status) ? `target page HTTP ${status}` : !rootFound ? `root ${cfg.root} not found` : null;
      for (const c of checks) {
        const base = { id: c.id, type: c.type, variation: variationLabel, viewport: viewportLabel, reducedMotion: !!rm, chromeOnly: CHROME_ONLY_TYPES.has(c.type) || (c.type === "style" && c.state && c.state !== "rest") };
        if (gate) {
          results.push({ ...base, verdict: "NotExecuted", error: gate });
          continue;
        }
        try {
          const run = runners[c.type];
          if (!run) throw new Error(`unknown check type: ${c.type}`);
          const { actual, match } = await run({ page, cdp, cfg, events, req }, c);
          results.push({ ...base, expected: c.expect, actual, verdict: match === null ? "Pending" : match ? "Match" : "Mismatch", check: c });
        } catch (e) {
          results.push({ ...base, verdict: "Error", error: e.message });
        }
      }
      await page.close();
    }

    if (cfg.sweep?.enabled !== false) sweep = await runSweep(context, cfg, { viewports, req, slowMs, manifest });
    manifest.outcome = "completed";
  } catch (e) {
    fatal = e.message.split("\n")[0];
    manifest.outcome = `fatal: ${fatal}`;
  } finally {
    if (browser) await browser.close();
    manifest.finishedAt = new Date().toISOString();
  }

  for (const r of results.filter((x) => x.verdict === "Pending")) {
    if (!r.check.expect?.lessThanVariation) { r.verdict = "Info"; continue; }
    const ref = results.find((x) => x.type === "listeners" && x.variation === r.check.expect?.lessThanVariation && x.actual);
    if (!ref) { r.verdict = "Error"; r.error = "reference variation not scanned"; continue; }
    r.verdict = r.actual.total < ref.actual.total ? "Match" : "Mismatch";
    r.actual.reference = ref.actual.total;
  }
  for (const r of results) delete r.check;

  const plannedIds = (cfg.checks ?? []).map((c) => c.id);
  const executedIds = results.filter((r) => r.verdict !== "NotExecuted").map((r) => r.id);
  const notExecuted = plannedIds
    .filter((id) => !executedIds.includes(id))
    .map((id) => `${id}: ${results.find((r) => r.id === id)?.error ?? (fatal ? "run stopped: " + fatal : "not reached")}`);

  const ts = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const outDir = cfg.outputDir ?? tmpdir();
  const stem = join(outDir, `design-audit-${cfg.component}-${ts}`);
  const evidenceFile = `${stem}.json`;
  const summaryFile = `${stem}-summary.txt`;
  const obsFile = `${stem}-observations.json`;
  writeFileSync(evidenceFile, JSON.stringify({ manifest, results, notExecuted, sweep }, null, 2));
  if (sweep) writeFileSync(obsFile, JSON.stringify({ keys: sweep.observations.filter((o) => o.state !== "allowlisted").map((o) => o.key) }, null, 2));

  const count = (v) => results.filter((r) => r.verdict === v).length;
  const lines = [
    "RUN MANIFEST",
    `  outcome:       ${manifest.outcome}`,
    `  browser:       ${manifest.browser ?? "not launched"} (revision ${manifest.browserRevision}, Playwright ${manifest.playwright})`,
    `  browsersPath:  ${manifest.browsersPath}`,
    `  storageState:  ${manifest.storageState}`,
    ...(manifest.authUrl ? [`  auth:          ${manifest.authUrl} -> HTTP ${manifest.authStatus ?? "n/a"}`] : []),
    `  target:        ${manifest.target} (adapter ${manifest.adapter}, root ${manifest.root})`,
    `  pages loaded:  ${manifest.pages.length} (HTTP statuses: ${[...new Set(manifest.pages.map((p) => p.status))].join(", ") || "none"})`,
    `  build:         ${manifest.build} (${manifest.buildNote})`,
    `  started:       ${manifest.startedAt}`,
    `  finished:      ${manifest.finishedAt}`,
    "",
    "TIER 1 - PLANNED CHECKS",
    `  Planned ${plannedIds.length} | Executed ${executedIds.length} | Not executed ${notExecuted.length}`,
    ...notExecuted.map((n) => `  NOT EXECUTED ${n}`),
    `  Match ${count("Match")} | Mismatch ${count("Mismatch")} | Error ${count("Error")} | Info ${count("Info")}`,
    ...results
      .filter((r) => r.verdict !== "Match" && r.verdict !== "NotExecuted")
      .map((r) => `  ${r.id} [${r.verdict}] ${r.type} ${r.variation}/${r.viewport}${r.reducedMotion ? "/reduced-motion" : ""}${r.chromeOnly ? " (Chrome-only)" : ""}: ${r.error ?? `expected ${JSON.stringify(r.expected)} got ${JSON.stringify(r.actual)}`}`),
    `  Matched IDs: ${results.filter((r) => r.verdict === "Match").map((r) => r.id).join(", ") || "none"}`,
    "",
    "TIER 2 - SWEEP (observations only, no Pass/Fail)",
  ];
  if (!sweep) {
    lines.push(`  Not run: ${cfg.sweep?.enabled === false ? "disabled in config" : fatal ? "run stopped before sweep: " + fatal : "unknown"}`);
  } else {
    const byState = (s) => sweep.observations.filter((o) => o.state === s);
    lines.push(`  Steps: ${Object.entries(sweep.steps).map(([k, v]) => `${k}=${!v.ran ? "NOT RUN (" + v.reason + ")" : v.errors ? `ran with ${v.errors.length} errors` : "ran"}`).join("; ")}`);
    if (sweep.steps.tokens?.source) lines.push(`  Token source: ${sweep.steps.tokens.source}`);
    for (const [k, v] of Object.entries(sweep.steps)) if (v.errors) lines.push(`  ${k} errors: ${v.errors.slice(0, 3).join(" | ")}${v.errors.length > 3 ? " ..." : ""}`);
    lines.push(`  Baseline: ${sweep.baselineUsed ? "used" : "none - every observation counts as new"}`);
    lines.push(`  Observations: new ${byState("new").length} | in baseline ${byState("baseline").length} | allowlisted ${byState("allowlisted").length}`);
    const cats = {};
    for (const o of byState("new")) cats[o.category] = (cats[o.category] ?? 0) + 1;
    if (Object.keys(cats).length) lines.push(`  New by category: ${Object.entries(cats).map(([k, v]) => `${k} ${v}`).join(", ")}`);
    const limit = cfg.sweep?.summaryItems ?? 8;
    byState("new").slice(0, limit).forEach((o) => lines.push(`  - [${o.category}] ${o.where}: ${o.detail}`));
    if (byState("new").length > limit) lines.push(`  ... ${byState("new").length - limit} more in evidence file`);
    lines.push(`  Observation keys (next baseline): ${obsFile}`);
  }
  lines.push("", `Evidence: ${evidenceFile}`);
  writeFileSync(summaryFile, lines.join("\n"));
  console.log(lines.join("\n"));
  console.log(`Summary: ${summaryFile}`);
  process.exit(fatal || count("Error") || notExecuted.length ? 2 : count("Mismatch") ? 1 : 0);
}

main().catch((e) => {
  console.error(`[cdp-scan] fatal: ${e.message}`);
  process.exit(2);
});
