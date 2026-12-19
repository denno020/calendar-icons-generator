# 10 — Orchestration and Model Selection

**Decision (2026-12-19, revised the same day):** **Opus 5.5 does all of the agent work:** the integrator, every workstream lead, and
every task. There is no Haiku tier (ADR-016).

---

## 1. Why Opus only

We considered handing the mechanical tasks to Haiku 5.5 through tightly written task cards, and dropped the idea:

- **The overhead eats the savings.** Each card needs Opus to write an exhaustive spec and then review the diff. For a project of about 105
  tasks, that cost is close to the cost of Opus just doing the task.
- **Rework is the real cost.** A task that fails twice and then gets redone by Opus costs more than Opus doing it once.
- **The toolchain is new** (`cf` beta, Vite+ 1.x, Tailwind v4, React 19). Smaller models are more likely to fall back on older habits.
- **It's simpler.** There are no card files, agent definitions, scope-check scripts, calibration runs or pass-rate tracking to maintain.

The main cost lever is now **effort** (§3), not the model.

## 2. Topology

```mermaid
graph TD
  you[You: gates G0–G4, cutover]
  int[Integrator · Opus 5.5 · top-level session on migration/main]
  l1[WS lead · Opus 5.5 · top-level session · own worktree]
  l2[WS lead · Opus 5.5 · ...]
  you --> int
  int --> l1 & l2
```

- **Leads are top-level Claude Code sessions**, one per active workstream, each in its own worktree and branch (06 §4). They aren't
  subagents of the integrator, so the design never depends on subagents spawning further subagents.
- **The integration rules in 06 apply as written:** leads open PRs and the **integrator merges**.
- **Optional parallelism within a stream.** A lead may hand **independent, repeated pieces** to Opus subagents with worktree isolation,
  then merge their branches into the workstream branch. Examples are the remaining locale files after `en`/`fr` (WS1-03), and the landing
  sections after `Hero` (WS4-04).
  - The layout is designed so these pieces never touch the same file. For example, each locale is its own file and is pre-registered.
  - The lead builds the first instance itself, as the pattern, and reviews every subagent diff.
  - This is a speed option, not a requirement. A lead doing its tasks in sequence is fine.

## 3. Roles and effort

All roles run on Opus 5.5. Effort is set per session, or per subagent when one is used.

| Role | Effort | Notes |
|---|---|---|
| **Integrator** | `high`; `xhigh` for the WS0 spikes, contract changes, parity-sensitive PR reviews and the cutover | Runs WS0 and the contracts. Merges PRs, keeps the status board, runs the cutover with you |
| **WS lead, exactness-critical work** | `high` | The painter, codec, formatter, legacy oracle, differential suite, prerender plugin, `cf` deploy config |
| **WS lead, routine work** | `medium` (the default) | Content and post ports, CSS module ports, fixtures, tests from case tables, config from a known snippet |
| **Review** | `high` | For parity-sensitive PRs, the integrator also runs `/code-review` or a fresh Opus reviewer |

If a routine task comes back wrong at `medium`, redo it at `high`. Don't adjust a test to fit the output.

## 4. Shared guidance in `CLAUDE.md` (WS0-20)

Every session reads `CLAUDE.md` at the repo root. It holds the commands, links to these docs, and the following:

- **Conventions (ADR-008/014):**
  - components are `const X = () => {}` + `export default X`, one per folder, with an `index.ts` that only re-exports;
  - everything else uses named exports and no barrels;
  - anything outside the current folder is imported via `@/`, never `../`;
  - styles live in `X.module.css`, imported as `classes`;
  - no Tailwind classes outside `src/components/{ui,kokonutui}`;
  - `import type` for types; no `any`.
- **Known traps:** habits from older stacks. The gates catch them, but only after a wasted cycle.
  - Vitest imports come from **`vite-plus/test`**, not `vitest`.
  - No `moment`, `jszip`, `file-saver`, `zod`, `classnames` or `react-bootstrap` (09 §5). moment is allowed only in `tests/legacy-oracle/`.
  - React 19: `ref` is a normal prop. No `forwardRef`, no `React.FC`, no `defaultProps`.
  - Tailwind v4 has no `tailwind.config.js`. We don't use PostCSS config, Sass, ESLint or Prettier.
  - Deploys use `cf`, never `wrangler`.
  - Dates are `CalendarDate` with UTC maths, never `new Date(y, m, d)` in local time.
- **UI work:** follow the loop in 11 §6: legacy captures → `pnpm shots` → rubric → `pnpm resemblance`.
- **Honesty:**
  - If the spec is ambiguous, ask the integrator rather than guess.
  - Never weaken, skip or delete a test to get a green run.

## 5. Context discipline

Long sessions drift and cost more, so:

- Point at **line ranges** of large legacy files, never at the whole legacy repo.
- Start a **fresh session** (or `/clear`) between unrelated task groups. The brief's *Status & Handoff* section carries state across sessions.
- Keep each subagent's prompt self-contained: the files it may change, the pattern to follow, and the commands that prove it's done.

## 6. To verify in WS0 (WS0-20)

- [ ] `CLAUDE.md` exists, with the §4 content and the gate commands from 06.
- [ ] How effort is set per session and per subagent in the Claude Code version in use.
- [ ] If leads will use subagents: a subagent runs with worktree isolation, `pnpm install` in a new worktree is fast, and the lead can merge
      its branch back.

## 7. The orchestrator script (`scripts/orchestrator/`)

`node scripts/orchestrator/orchestrate.ts` runs the whole plan. Its README explains how to use it. In short:

- **Bootstrap, once, after you confirm:** it archives the working tree on `archive/astro-wip`, then cuts `migration/main` with the docs,
  `CONTEXT.md` and the script.
- **Phases 0–3** follow 05 §1. Each lead is a headless Opus 5.5 session (`claude -p`) in its own worktree, at the effort set in
  `plan.ts`.
- **Hand-overs:** leads hand over PR-sized chunks. The integrator reviews them one at a time, in the 06 §4 merge order, and merges them
  after the gates pass. Leads continue in fresh sessions.
- **Gates:** the integrator audits each gate checklist. You approve it, have the failures fixed, or stop.
- **Phase 4, the cutover,** stays interactive with you.
- **Interruptions:** questions from sessions come to your terminal. Usage limits and Ctrl-C pause the run, and re-running resumes the same
  sessions.
- **It checks git, not self-reports.** It never pushes unless you pass `--push`. Agents never edit it.

