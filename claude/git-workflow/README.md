# git-workflow

PR lifecycle automation: autopilot PRs, branch and PR review, diff-only blind reviews, backlog triage, unattended approval sweeps, Dependabot batches, GitHub issue planning and security alerts, file uploads.

## Install

### Claude Code

```bash
claude plugin install git-workflow@gordon-skills
```

### Codex

```bash
codex plugin add git-workflow@gordon-codex-skills
```

## Skills

- **github-security-alerts** — Review and remediate GitHub security alerts (Dependabot, code scanning, secret scanning). Only invoke explicitly with /github-security-alerts. Analyzes open alerts, categorizes as fix or dismiss with reasoning, groups fixes into issues sized for independent agent work, and handles public repo safety.
- **github-upload-file** — Put a local image or video into a GitHub issue, PR body, or comment from the CLI with `gh --attach`. Use when a bug report, PR, or comment needs a screenshot, a before/after pair, or a recording that was made locally. Never ask User to drag files in and never upload through a browser. Not for non-media files (logs, PDFs): see `references/release-bucket.md`.
