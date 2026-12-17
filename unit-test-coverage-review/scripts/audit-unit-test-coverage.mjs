#!/usr/bin/env node
/**
 * Local snapshot of unit tests for a set of modules. NOT the source of truth for posture:
 * posture always comes from the change-set diff. Output is labelled "local snapshot".
 *
 * Read-only. No network. No dependencies.
 *
 * Usage:
 *   node audit-unit-test-coverage.mjs --repo <path> --modules <a,b> \
 *     --test-pattern "\.(test|spec)\.[jt]sx?$" --decl "it(,test(" [--test-root <dir>]
 *
 *   --modules       Comma-separated module paths relative to --repo (folders or files).
 *   --test-pattern  Regex matched against file names to identify test files.
 *   --decl          Comma-separated literal strings that declare a test (counted per file).
 *   --test-root     Mirror layout only: folder holding tests, searched for files named after each module.
 *
 * Values come from .qa-skills/unit-test-coverage-review.yaml. There are no defaults.
 */

import fs from "fs";
import path from "path";

const USAGE = "Usage: node audit-unit-test-coverage.mjs --repo <path> --modules <a,b> --test-pattern <regex> --decl <a,b> [--test-root <dir>]";
const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "build", "out", "target", ".venv", "venv", "__pycache__"]);

function parseArgs(argv) {
  const out = {};
  for (let i = 2; i < argv.length; i++) {
    const key = argv[i];
    const val = argv[i + 1];
    if (!key.startsWith("--") || val === undefined) continue;
    out[key.slice(2)] = val;
    i++;
  }
  return out;
}

function walk(dir, files = []) {
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(path.join(dir, entry.name), files);
    } else {
      files.push(path.join(dir, entry.name));
    }
  }
  return files;
}

function countDeclarations(file, decls) {
  const text = fs.readFileSync(file, "utf8");
  return decls.reduce((sum, d) => sum + text.split(d).length - 1, 0);
}

function auditModule(repo, mod, testRe, decls, testRoot) {
  const full = path.join(repo, mod);
  const exists = fs.existsSync(full);
  const result = { module: mod, exists, testFiles: [], testCount: 0 };
  if (!exists) return result;

  let candidates;
  if (testRoot) {
    const stem = path.basename(mod).replace(/\.[^.]+$/, "").toLowerCase();
    candidates = walk(path.join(repo, testRoot)).filter((f) => path.basename(f).toLowerCase().includes(stem));
  } else {
    const dir = fs.statSync(full).isDirectory() ? full : path.dirname(full);
    candidates = walk(dir);
  }

  result.testFiles = candidates.filter((f) => testRe.test(path.basename(f))).map((f) => path.relative(repo, f));
  result.testCount = result.testFiles.reduce((sum, f) => sum + countDeclarations(path.join(repo, f), decls), 0);
  return result;
}

const args = parseArgs(process.argv);
const missing = ["repo", "modules", "test-pattern", "decl"].filter((k) => !args[k]);
if (missing.length) {
  console.error(`Missing: ${missing.map((k) => "--" + k).join(", ")}`);
  console.error(USAGE);
  process.exit(1);
}

const repo = path.resolve(args.repo);
const modules = args.modules.split(",").map((m) => m.trim()).filter(Boolean);
const decls = args.decl.split(",").map((d) => d.trim()).filter(Boolean);
let testRe;
try {
  testRe = new RegExp(args["test-pattern"]);
} catch (e) {
  console.error(`Invalid --test-pattern: ${e.message}`);
  process.exit(1);
}

console.log(JSON.stringify({
  label: "local snapshot - not used for posture",
  repo,
  auditedAt: new Date().toISOString(),
  modules: modules.map((m) => auditModule(repo, m, testRe, decls, args["test-root"])),
}, null, 2));
