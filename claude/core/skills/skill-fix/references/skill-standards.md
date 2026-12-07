# Skill standards (v2)

Every skill in `skills` follows these. `/skill-fix` checks a proposed edit against this list
before showing it; a new skill is written from it. When a standard changes, it changes here first.

## Shape

1. **Menu first, then work.** Step 0 is one `AskUserQuestion` call carrying every switch the skill
   has. Flags on the command skip their question. Unattended callers (routines, `claude -p`,
   teammates) must pass flags or the skill stops at step 0 with one line. No hidden defaults.
2. **Fixed, numbered steps.** Each step names its input and its output file. No optional prose
   between steps. Gates (`plan`, `review`, `test`, `pr`) are the only places a run waits, plus the
   few named exceptions a skill declares (an issue the profile requires, template fields only User
   knows, the closing-comment choice).
3. **Run manifest.** `${AI_RUNS_DIR:-$HOME/Developer/ai-runs}/<yyyymmdd>-<slug>/run.json`, one
   status per step. The done report is generated from it: three summary lines, one line per step
   (`done`, `skipped (reason)`, `failed (reason)`), then outputs. Nothing else.
4. **Caps stated** (teammates, rounds, minutes). A cap hit is a reported stop, never a workaround.
5. **Spine ≤ 300 lines**; long procedure in `references/*.md`; every pointer resolves.
6. **One trigger per skill.** Big skills are explicit-slash only; descriptions say what they're not for.
7. **Coverage then filter** for anything that reviews: report everything, rank in a separate pass.
   Never "only report high severity".
8. **Profiles carry per-org switches** (`~/.claude/profiles/<org>.json`, schema in
   `work/references/profile-schema.md`). Skills read `profile.sh`; prose never carries params. A new
   switch is a schema key first, then code.
9. **Both harnesses.** Every general skill, script, and hook works in Claude and in Codex. Skills
   have a hand-translated twin under `codex/plugins/<set>` (`$name` triggers, `request_user_input`,
   `${PLUGIN_ROOT}`, `${CODEX_HOME}`, Codex model tiers); edit both. Hook scripts stay identical in
   both trees; Codex runs them from `~/.codex/hooks.json` through `codex-hook.sh <script>`, which
   translates the input and the deny. Something Claude-only (or Codex-only) carries the reason it
   can't be both next to it, in the set README.
10. **Ship it.** Bump the set's `plugin.json` version, `claude plugin update <set>@gordon-skills`,
    update the set README when a skill is added or removed, keep `publish.json` pointing only at
    paths that exist.

## Content

- **No self-improve text.** A running skill never edits a skill or writes lessons. Lessons come from
  the nightly `skill-dream` and land through `/skill-fix`.
- **No incidents.** Rules, not stories: no dates, ticket numbers, or "on <day> X broke".
- **Availability is tested, not inferred.** Whether a skill, tool, or command can be used is found
  by calling it once and reading the answer, never by grepping the filesystem for a file. Some
  skills are harness-provided (no file at all) and some are user-invocation only (present in the
  list and refused to the model). A skill that tells the lead to invoke something names the exact
  call and what to do when it refuses.
- **No retired tools.** No shunt, sidings, `shunt-dev`, GitButler, `but`, `worktree-<slug>` as a
  branch to commit on. Branches are `gb/<category>/<slug>` (git-usage owns the category list).
- **No em-dashes**, no "not X but Y", no closers, no staged openers. Plain sentences.
- **Written as User.** Anything posted to GitHub is User in first person. Never name him as a
  third party, never name an agent as reviewer, pair, or author. Unknown template fields are asked.
- **No AI attribution** in commits or PRs, whatever the harness suggests.

## Git and environment

- Plain git on a sprig worktree (made by the launchers or `sprig-worktree.sh create`;
  `~/Developer/worktrees/<org>/<repo>/<slug>`), branch off the default
  branch, never commit on the default branch.
- **Git never prompts.** The 1Password AI key, headless, everywhere; `GIT_TERMINAL_PROMPT=0`; the
  `op-ssh-agent.sh` wrapper outside `~/Developer/github`; `github.com` pinned to the AI agent socket
  in `~/.ssh/config`. Any prompt is treated as an attack: stop, don't retry, report the command.
- **Every PR starts as a draft**; ready only after the bot rounds. One forced request per bot in
  `pr.botReview`, then only bots that re-review on their own; three rounds at most.
- **Closing comment on linked issues** after merge: `pr.closingComment` = ask (default), auto,
  review (plan mode), skip; `--closing` flag wins.
- **Env lock** before launching an app: `envlock acquire <env.lock> --wait`; the PreToolUse hook
  blocks `env.launch` commands without it; teardown runs on handover and on a first acquire.
- **Evidence** for UI work: `--evidence screenshots|video`, before capture at research time, after
  capture at test time, driver from `profile.evidence.driver`, first viewport 1920×1080 for video. The session drives the take itself in the `playwright-demo`
  browser and types the repo's seeded dev credentials like any form value; Codex drives only on
  `evidence.driver: codex`. Never a Playwright script around a login; missing access is asked for,
  never faked.

## Models

- Sonnet default for teammates; anything above needs a `Justification:` line.
- Routines: Haiku only for mechanical file work; anything reading untrusted content (email, web,
  third-party PRs) runs on Fable.

## Where things live

- Rules: `~/.claude/CLAUDE.md` + `rules/{code-quality,content,artifacts}.md`, under 2,000 words total.
- Skills: decided by what the skill is about. One repo: that repo's `.agents/skills/<name>/` (with
  `.claude/skills` symlinked to it), through its own PR. One client across repos: a skills set
  enabled per repo. Any repo: a skills user-scope set. A skill naming one repo's paths,
  resources, or deploy target is a repo skill. `~/.claude/skills` holds vendored third-party skills only.
- Profiles, personas, output styles, hooks: under `~/.claude`, backed up by `backup.json` into
  `skills/backup/home`, never symlinked from dotfiles.
