# global

General-purpose skills not tied to one project: secret management, plan review, and other cross-cutting helpers.

## Install

### Codex

```bash
codex plugin add global@gordon-codex-skills
```

## Skills

- **browser** — Drive a web browser for any task through Browser.app's `browser` CLI - open pages, read them, click and type, run JavaScript, take screenshots, record video, check a page at exact sizes. Use whenever a task needs a browser - evidence screenshots, a demo take, visual QA of an HTML artifact, signing in to a web app, filling a form, reading a page that needs a session. Not for writing Playwright test files (playwright-cli) and not for simulator browsers (ios-simulator-browser).
- **skillspector-scan** — Scan an AI agent skill for security vulnerabilities with the `skillspector` CLI, using the Anthropic provider (key pulled from 1Password). Only invoke when the user explicitly types /skillspector-scan — never trigger on a general request to "scan", "audit", or "check" a skill, because each run spends real Anthropic API money. Accepts a path, Git URL, zip, .md file, or directory and returns the scanner's report.
