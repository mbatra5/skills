# Agent Skills by Madhur Batra

Reusable AI agent skills for testing, analytics, and automation. Install with a single command to enhance your coding agent.

## Available Skills

Each skill is independent: install only the ones you need. None depends on another, and none shares files with another.

| Skill | Description | Install |
|-------|-------------|---------|
| [datalayer-analytics-playwright](./datalayer-analytics-playwright/) | Automated `window.dataLayer` event validation using Playwright (standard + BDD) | `npx skills add mbatra5/skills --skill datalayer-analytics-playwright` |
| [spec-vs-code-review](./spec-vs-code-review/) | Read-only check that a code change implements its ticket and design; produces a compliance brief with gaps and concerns | `npx skills add mbatra5/skills --skill spec-vs-code-review` |
| [unit-test-coverage-review](./unit-test-coverage-review/) | Read-only review of the unit tests in a change-set: Aligned / Partial / Gap per module, with optional suggestions | `npx skills add mbatra5/skills --skill unit-test-coverage-review` |
| [test-impact-analyzer](./test-impact-analyzer/) | Maps a diff to your existing automated tests and proposes prioritised scenarios by quality lens; implements only approved IDs | `npx skills add mbatra5/skills --skill test-impact-analyzer` |
| [test-case-designer](./test-case-designer/) | Designs manual and automation-ready test cases (CSV, optional XLSX) and records execution results | `npx skills add mbatra5/skills --skill test-case-designer` |
| [design-spec-audit](./design-spec-audit/) | Layered audit of a UI component against its design, code and live render, with a verdict per check | `npx skills add mbatra5/skills --skill design-spec-audit` |

The QA skills work with any ticket tool, code host, design tool and test framework. Skills that need to know your project's layout discover it once, ask about anything unclear, and save their own settings file under `.qa-skills/` after you approve.

## Install

```bash
npx skills add mbatra5/skills --skill <skill-name>
```

Or use SkillKit:
```bash
npx skillkit install mbatra5/skills
```

Works with **44+ agents** including: Cursor, Claude Code, GitHub Copilot, Cline, Windsurf, OpenAI Codex, Gemini CLI, Goose, Roo Code, and any agent supporting the [Agent Skills standard](https://agentskills.io/specification).

## License

Apache-2.0
