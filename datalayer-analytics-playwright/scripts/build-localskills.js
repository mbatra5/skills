#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "dist");
const OUT_FILE = path.join(OUT_DIR, "SKILL.md");

const refFiles = [
  "references/workflow.md",
  "references/discovery-and-capture.md",
  "references/locator-rules.md",
  "references/assertion-strategy.md",
  "references/event-patterns.md",
  "references/extraction-workflow.md",
];

const assetFiles = [
  "assets/datalayer-util.ts",
  "assets/analytics-logger.ts",
  "assets/analytics-helpers.ts",
  "assets/analytics-common-step.ts",
  "assets/analytics.standard.config.ts",
  "assets/analytics.playwright.config.ts",
];

const scriptFiles = ["scripts/dom-inspect.js"];

const exampleSets = [
  {
    label: "BDD Example — Button",
    files: [
      "examples/button/button.json",
      "examples/button/button-analytics.feature",
      "examples/button/button-analytics-step.ts",
      "examples/button/button-pageobject.ts",
    ],
  },
  {
    label: "Standard Playwright Example — Button",
    files: [
      "examples/button-standard/button.json",
      "examples/button-standard/button-analytics.spec.ts",
      "examples/button-standard/button-pageobject.ts",
    ],
  },
];

function read(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), "utf-8");
}

function langFromExt(filePath) {
  const ext = path.extname(filePath);
  return { ".ts": "typescript", ".js": "javascript", ".json": "json", ".feature": "gherkin" }[ext] || "";
}

let skill = read("SKILL.md");

// Replace the "## References" section with inlined reference content
const referencesHeader = "## References";
const referencesIdx = skill.indexOf(referencesHeader);

if (referencesIdx === -1) {
  console.error("Could not find '## References' section in SKILL.md");
  process.exit(1);
}

const afterReferences = skill.indexOf(
  "\n## ",
  referencesIdx + referencesHeader.length
);
const endOfReferences = afterReferences === -1 ? skill.length : afterReferences;

let inlinedRefs = "## References\n\n";
inlinedRefs += "Full implementation details are inlined below.\n";

for (const refFile of refFiles) {
  const content = read(refFile).trim();
  const bumped = content.replace(
    /^(#{1,5}) /gm,
    (_, hashes) => "#" + hashes + " "
  );
  inlinedRefs += "\n---\n\n" + bumped + "\n";
}

skill = skill.slice(0, referencesIdx) + inlinedRefs + skill.slice(endOfReferences);

// Append asset files as fenced code blocks
skill += "\n\n---\n\n## Asset Files\n\n";
skill += "Copy these into your project during first-time setup (see workflow above).\n";

for (const assetFile of assetFiles) {
  const content = read(assetFile).trim();
  const filename = path.basename(assetFile);
  const lang = langFromExt(assetFile);
  skill += `\n### \`${filename}\`\n\n\`\`\`${lang}\n${content}\n\`\`\`\n`;
}

// Append helper scripts
skill += "\n---\n\n## Scripts\n\n";
skill += "Save these locally and run them from your project root.\n";

for (const scriptFile of scriptFiles) {
  const content = read(scriptFile).trim();
  skill += `\n### \`${scriptFile}\`\n\n\`\`\`${langFromExt(scriptFile)}\n${content}\n\`\`\`\n`;
}

// Append examples
skill += "\n---\n\n## Examples\n\n";

for (const set of exampleSets) {
  skill += `### ${set.label}\n\n`;
  for (const exFile of set.files) {
    const content = read(exFile).trim();
    const filename = path.basename(exFile);
    const lang = langFromExt(exFile);
    skill += `**\`${filename}\`**\n\n\`\`\`${lang}\n${content}\n\`\`\`\n\n`;
  }
}

// Write output
if (!fs.existsSync(OUT_DIR)) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
}
fs.writeFileSync(OUT_FILE, skill, "utf-8");

const sizeKB = (Buffer.byteLength(skill, "utf-8") / 1024).toFixed(1);
console.log(`Built: ${OUT_FILE}`);
console.log(`Size:  ${sizeKB} KB (limit: 512 KB)`);

if (Buffer.byteLength(skill, "utf-8") > 512 * 1024) {
  console.error("WARNING: Output exceeds 512 KB localskills.sh limit!");
  process.exit(1);
}
