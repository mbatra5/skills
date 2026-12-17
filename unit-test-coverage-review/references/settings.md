# Project settings

File: `.qa-skills/unit-test-coverage-review.yaml` in the repository root. Only this skill reads it. Safe to edit by hand.

## Keys

| Key | Meaning | How it is found |
|-----|---------|-----------------|
| `schemaVersion` | Always `1` | Fixed |
| `productionRoots` | Folders holding production code | Tree listing; ask if more than one candidate |
| `testGlobs` | Patterns for unit test files | Sampled from existing test files |
| `productionExclude` | Patterns excluded from production (tests, stories, fixtures, generated code) | Derived from `testGlobs` plus common generated folders; confirm with the user |
| `testDeclarationPatterns` | Line patterns that declare a test | Read from 1-2 sample test files |
| `moduleToTest` | How a module maps to its test file: `colocated` (same folder), `mirror` (parallel tree under a test root) or `custom` with an example | Sampled test file locations |
| `testRoot` | Test root, only for `mirror` | Tree listing |
| `runCommand` | Command that runs unit tests (informational) | Manifest scripts |
| `excludeFromChangeSet` | Paths to ignore in diffs (lockfiles, snapshots, generated) | Defaults below; user may extend |

## Discovery (budget)

Run once, when the file is missing or a listed path no longer exists.

1. **One tree listing** of the repository, two or three levels deep, skipping `node_modules`, `.git`, build output and virtual environments.
2. **One manifest read:** the first of `package.json`, `pyproject.toml`, `pom.xml`, `build.gradle`, `go.mod`, `Cargo.toml`, or a workspace file. Note the test framework and test script.
3. **At most 3 sample files:** pick existing test files from the listing to confirm naming, location and declaration syntax.

Anything still unresolved: **ask the user.** Never fill a key with a guess.

Show the full values to the user, then write the file only after approval.

## Common patterns (for recognising, not assuming)

| Stack | testGlobs | testDeclarationPatterns |
|-------|-----------|-------------------------|
| JS / TS (Jest, Vitest, Mocha) | `**/*.test.*`, `**/*.spec.*` | `it(`, `test(`, `describe(` |
| Python (pytest, unittest) | `**/test_*.py`, `**/*_test.py` | `def test_`, `class Test` |
| Java / Kotlin (JUnit) | `**/*Test.java`, `**/*Test.kt` | `@Test` |
| Go | `**/*_test.go` | `func Test` |
| C# (xUnit, NUnit) | `**/*Tests.cs` | `[Fact]`, `[Test]` |

## Example

```yaml
schemaVersion: 1
productionRoots:
  - src
testGlobs:
  - "**/*.test.ts"
  - "**/*.test.tsx"
productionExclude:
  - "**/*.test.*"
  - "**/*.stories.*"
  - "**/__fixtures__/**"
testDeclarationPatterns: ["it(", "test(", "describe("]
moduleToTest: colocated
runCommand: "npm test"
excludeFromChangeSet:
  - package-lock.json
  - yarn.lock
  - pnpm-lock.yaml
  - "**/*.snap"
  - "dist/**"
```
