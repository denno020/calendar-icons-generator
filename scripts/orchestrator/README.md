# Migration orchestrator

This script runs the whole migration plan in `docs/migration/`. Every session runs on **Opus 5.5** through headless Claude Code
(`claude -p`), using your existing Claude Code login. It works through the phases in order, running workstreams in parallel in their
own git worktrees. The integrator reviews and merges every hand-over. The script **stops for you at every gate (G0–G3)** and whenever a
session needs a human answer.

It's plain TypeScript run by Node's type stripping, with no dependencies, so it works before WS0 has created a `package.json`.

## Quick start

```sh
node scripts/orchestrator/orchestrate.ts doctor   # check prerequisites; sends one tiny Opus probe
node scripts/orchestrator/orchestrate.ts plan     # phases, units, effort, worktrees (add --unit WS1 to see a prompt)
node scripts/orchestrator/orchestrate.ts          # run. Run the same command again to resume
```

Run it in a terminal you can leave open: a dedicated tab, or `tmux`/`screen`. It runs for a long time and asks you questions along the
way. You need Node 22.18+ (26 is installed here), git, the `claude` CLI logged in, and the legacy repo at
`/Users/denno/Developer/Code/calendar-icons-generator-nextjs` (or pass `--legacy`).

## What a run does

1. **Bootstrap (once, after you confirm):**
   - commits the entire working tree (the Astro WIP plus the docs) to a new branch `archive/astro-wip`, so nothing is lost;
   - cuts `migration/main` from `main`, commits `docs/`, `CONTEXT.md` and this folder onto it, and leaves the checkout on
     `migration/main`;
   - leaves `main` untouched until cutover.
2. **Phase 0:** the integrator runs WS0 in the main checkout and commits straight to `migration/main`.
3. **Phases 1–3:** for each phase:
   - Each workstream gets a lead session in its own worktree (`../cig-worktrees/<ws>`, branch `ws/<id>-<slug>`). Up to
     `--max-parallel` leads work at once.
   - A lead works in PR-sized chunks and hands each one over.
   - The integrator reviews hand-overs one at a time, in the merge order from 06 §4. It merges them into `migration/main` after
     running the gates, or sends feedback back to the lead's session.
   - Leads then continue in a fresh session that starts by merging `migration/main`.
4. **Gates:** when a phase is finished, the integrator audits that gate's checklist (05 §3) and prints PASS / FAIL / YOU for each item.
   You then **approve**, **fix** (the integrator fixes the FAIL items, then audits again) or **stop**.
5. **Phase 4 (cutover)** isn't automated. After G3, the script prints the command for an interactive session that walks the 08 §5
   runbook with you.

The script never trusts a session's own report. It checks git itself: the worktree is clean, the commits are ahead, the head commit
really is in `migration/main` after a "merged". Anything inconsistent goes back to the session to sort out.

## When it needs you

You get a terminal bell and a macOS notification whenever it needs you.

- **Questions from a session** ("blocked"), for example "log in to `cf`". Answer in one line. Pressing Enter on its own means "use your
  best judgment", and the session records its assumption under *Deviations*.
- **Gates.** Approve, fix or stop. You can add a note, which is recorded in the state file.
- **Safety stops:**
  - a unit has used `--max-iterations` sessions (default 40): you decide whether to allow more;
  - three failures in a row;
  - the main checkout isn't clean, or isn't on `migration/main`, when the integrator needs it.

## Stopping, resuming, inspecting

- **Ctrl-C once** stops cleanly. Running sessions are interrupted, and the next run resumes those exact sessions.
- **Ctrl-C twice** force-quits.
- **Re-run the same command** to carry on from where it stopped: interrupted sessions, open questions, pending reviews and usage-limit
  waits are all restored.
- **`status`** shows each unit's state, its session count, its last summary, and a `claude --resume <id>` command. Use that command to
  open any session interactively, but only while the orchestrator isn't running that unit.
- **Files:** state is in `.orchestrator/state.json`. Each session's full stream-json transcript is in `.orchestrator/logs/`, and a
  readable timeline is in `.orchestrator/events.log`. The folder is excluded from git through `.git/info/exclude`.
- **`--follow`** prints every tool call from every session. It's noisy with four streams running.

## Options

| Option | Default | |
|---|---|---|
| `--max-parallel <n>` | 4 | Lead sessions at once. Reviews add one more |
| `--max-iterations <n>` | 40 | Sessions per unit before it asks you |
| `--retry-minutes <n>` | 20 | Wait after a usage or rate limit, then resume the same session |
| `--permission-mode <m>` | `auto` | Passed to `claude`. In `auto`, a classifier approves safe actions, and anything that would need a prompt is denied (`--permission-prompts none`). The session sees the denial and adapts, or reports "blocked". `acceptEdits` is stricter. `bypassPermissions` is the loosest: only use it if you accept that |
| `--max-budget-usd <n>` | none | Per-session cap passed to `claude` |
| `--push` | off | Push `migration/main` to `origin` after merges, so you can watch on GitHub. Off by default because pushing is outward-facing |
| `--legacy <path>` | the plan's path | Or set `$LEGACY_REPO` |
| `--worktrees <path>` | `../cig-worktrees` | |

## What sessions are told never to do

Every session's system prompt says it must never:
- edit `scripts/orchestrator/`;
- push, force-push or delete branches;
- deploy to production, change DNS, or touch the legacy Netlify site;
- stop to ask for confirmation.

Each session must also leave its worktree clean. Leads never commit to `migration/main`. Staging and preview deploys happen only where
the brief says so (WS0-09, WS6d-01–03). The production cutover is interactive, with you.

## Usage and cost

Everything runs on Opus 5.5. The effort per unit is in `plan.ts`, following 10 §3:
- `xhigh` for WS0, and for reviews of WS1 and WS2;
- `medium` for the routine units: WS3, WS4, WS5a, WS5b and WS5c;
- `high` for the rest: WS1, WS2, WS6a, WS6b, WS6cd and the integrator's INT3 and gate audits.

Reviews stay at `high` (`xhigh` for WS1 and WS2) because they are the quality check on every merge.

On a subscription, parallel Opus sessions will reach usage limits. The script detects the limit, waits `--retry-minutes`, and resumes
the same session, so it just runs slower. Lower `--max-parallel` if you'd rather it went steadily. `status` shows a notional
list-price cost per unit.

## Changing the plan

`plan.ts` holds the units, the phases, the effort per unit, the merge priorities and the worktree names. `prompts.ts` holds every
prompt. Both are yours to edit, and agents are told not to touch this folder.

## How it was checked

- Type-checked with the project's strict settings: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`,
  `erasableSyntaxOnly`.
- `doctor` runs a real Opus probe with the same flags the orchestrator uses.
- The state machine was exercised end to end against a fake `claude` in a throwaway repo, covering:
  - bootstrap;
  - all four phases, with parallel worktrees, priority reviews and real merges;
  - every gate;
  - a blocked question;
  - requested changes;
  - a usage limit;
  - Ctrl-C, then resume.
