# 06 — Parallel Execution: how multiple agents work this plan

## 1. Can this be parallelised?

**Yes, but not from the start.** The shape is *sequential foundation → wide fan-out → narrower fan-out → sequential finish*:

```
Phase 0  ████████                                   1 agent   (everything depends on scaffold + contracts)
Phase 1          ████████████████                   4 agents  (WS1 · WS2 · WS3 · WS4) + WS6a
Phase 2                  ░░░░████████████           3 agents  (WS5a · WS5b · WS5c) + WS6b   ░ = soft start on stubs
Phase 3                              ██████         1 integrator + parallel audits
Phase 4                                    ████     sequential, human-gated
```

Why Phase 0 can't be parallel: every workstream needs the toolchain, the folder layout, the types it consumes, and the installed dependencies.
If several agents scaffold at once, they produce conflicting `package.json`, `vite.config.ts` and `tsconfig` files, and they each invent their own version of `Design`.

Why Phase 1 can be parallel: the four streams touch **disjoint folders**. They depend on each other **only through contracts**
that Phase 0 freezes. Rendering needs `Design` and `PainterOptions` types; it doesn't need the store or the UI.

Why Phase 2 narrows: feature assembly composes everything. Splitting it three ways works because each part owns
different `src/features/*` folders, and the integrator owns the composition root.

Peak concurrency is **4 workstream agents + 1 integrator**. More agents than that would start fighting over shared seams.

## 2. Roles

| Role | Who | Responsibilities |
|---|---|---|
| **Integrator** | One long-lived agent session (or you) | Runs WS0. Owns shared files (§6) and `migration/main`. Reviews and merges PRs in order (§4). Rules on contract changes (§5). Keeps the status board (§8) |
| **Workstream lead** | One **Opus 5.5** session per WS brief, at the effort in 10 §3 | Works **only** in its owned paths, in its own git worktree and branch. Does its tasks itself; it may hand independent, repeated pieces to Opus subagents and review their diffs (10 §2). Delivers PRs that meet the DoD (§7). Fills in its brief's *Handoff* section |
| **Reviewer** | Integrator, or a fresh agent running a code review | Reviews each PR against the spec (02), the contracts (04 §3) and the DoD |
| **You** | Human | Answer the open questions (03). Approve gates G0–G4. Own the production cutover (08) |

## 3. Ownership map

An agent may create or modify files **only** in its paths. If it needs to change anything else, it raises a request (§5/§6).

| Path | Owner |
|---|---|
| `package.json`, lockfile, `vite.config.ts`, `tsconfig*.json`, `components.json`, `.github/` or CI, `cloudflare.config.ts`, `src/styles/globals.css` (imports + Tailwind setup + `@font-face` only) | **Integrator** |
| `src/domain/**/types.ts`, `src/store/**/types.ts`, `src/platform/**/types.ts`, `src/render/**/types.ts` (including `src/render/types.ts`), `src/marketing/types.ts` (04 §3.7), `tests/contracts/**` | **Integrator** (contracts) |
| `src/config/**` (app constants, env typing), `src/utils/yield-to-main.ts` | **Integrator** |
| `src/domain/calendar/**`, `src/domain/format/**`, `src/render/**`, `tests/legacy-oracle/**` | **WS1** |
| `src/domain/design/**` (except types), `src/store/**`, `src/platform/**` | **WS2** |
| `src/components/ui/**`, `src/components/kokonutui/**`, `src/components/shared/**`, `src/lib/**`, `src/styles/theme.css` (tokens, light/dark), `dev/playground.html` + `src/entries/playground.client.tsx` | **WS3** |
| `src/marketing/**`, `content/**`, `index.html`, `updates/index.html`, `build/**`, `src/entries/landing.client.tsx`, `src/entries/static.server.tsx`, `public/**` | **WS4** |
| `src/features/designer-shell/**`, `src/features/design-canvas/**`, `src/features/theme/**`, `use/index.html`, `src/entries/designer.client.tsx` | **WS5a** |
| `src/features/customize/**` | **WS5b** |
| `src/features/generate/**`, `src/features/share/**`, `src/features/fonts/**`, `src/features/locale/**` | **WS5c** |
| `tests/e2e/**`, `tests/fixtures/**`, `tests/resemblance/**` (except the rows below), `playwright.config.ts`, `docs/migration/08-*` checklists | **WS6** |
| `tests/resemblance/recipes/new/<S>.ts`, `tests/resemblance/accepted/<S>.json` | **Per state:** the owning stream in 11 §3.4 |
| `src/hooks/<file>`, `src/utils/<file>` | **Per file:** whoever creates it (WS0 seeds `utils/yield-to-main.ts`; WS5a creates `hooks/useFormatter.ts`). Changing another stream's file goes through §5 |
| `docs/migration/workstreams/WSx-*.md` → *Status & Handoff* section | that WS |
| `CLAUDE.md`, `.claude/**` | **Integrator** |
| `scripts/orchestrator/**` | **You.** Agents never edit it (10 §7) |
| Everything else in `docs/migration/**` | Integrator |

`tests/fixtures/**` is owned by WS6, but WS0 seeds it and WS1/WS2 may **add** files. They may not edit files they didn't create.

## 4. Branching, worktrees, merging

- **Integration branch:** `migration/main`, cut from `main` by the orchestrator's bootstrap (10 §7) before WS0 starts. The uncommitted Astro WIP is kept on `archive/astro-wip`. `main` stays untouched until cutover.
- **Per-workstream branches:** `ws/<id>-<slug>` (e.g. `ws/1-rendering`), each in its **own git worktree**
  (`../cig-worktrees/ws1` and so on; the orchestrator creates them).
- **Small PRs into `migration/main`.** Aim for ≤ ~400 changed lines (excluding vendored files and fixtures). Merge `migration/main` into your branch before handing over.
- **CI gate on every PR:** `vp check` (format, lint, types) → `vp test` (unit + browser) → `node scripts/check-architecture.ts`
  → `vp build` → build-output assertions (WS4) → E2E smoke (once WS6a lands).
- **Merge order** keeps conflicts minimal:
  1. WS0 (all)
  2. WS3 early PR: `theme.css` tokens and restyled shadcn primitives (no API change), so everyone builds on the final look
  3. WS2: design defaults/codec, then stores, then platform
  4. WS1: formatter, then painter, then generate-pack
  5. WS4 (independent, can merge any time after G0)
  6. WS5a → WS5b / WS5c (either order) → WS6b
- The integrator **merges**. Workstream agents never push to `migration/main`.

## 5. Contracts and the change protocol

- **Contracts** are the `types.ts` files and composite `Props` interfaces committed at G0 (04 §3, §5). They're frozen.
- Need a change? The agent stops at the boundary and adds an entry to the **Contract Change Log** below. It fills in what,
  why, consumers affected, and a proposed diff. It then continues with other tasks or codes against the current contract.
- The integrator decides. If approved, the integrator lands the type change **plus stub updates** in a standalone PR, then
  notifies the affected workstreams via their brief's *Inbox* line.
- **Additive changes** (a new optional field, a new exported helper type) are fast-tracked. **Breaking changes** need the consuming owners to acknowledge.

### Contract Change Log

| # | Date | Requested by | Contract | Change | Decision |
|---|---|---|---|---|---|
| — | — | — | — | — | — |

## 6. Shared-file policy (the main source of merge pain)

- **WS0 pre-installs everything in 09 §3 and §6**, plus these shadcn components: `button dialog slider switch toggle-group radio-group
  popover command input label card separator tooltip scroll-area sonner sheet skeleton progress checkbox`. Workstreams should rarely need `package.json`.
- An agent that needs a new dependency or config change writes it under **Requests** in its brief's *Handoff* section
  (`dep: <name>@<range>`, the reason, and **why the platform can't do it**, per 09 §1). The integrator batches requests into one PR, usually the same day.
- **Kokonut components** are pulled by WS3 only (`shadcn add @kokonutui/<name>`). If WS4 or WS5 want one, they request it from WS3.
- Styles: `globals.css` (integrator) only imports Tailwind and `theme.css`, plus `@font-face`. All tokens live in `theme.css` (WS3).
  Nobody else adds global CSS. **Every component's styling lives in its own `X.module.css`**, owned by whoever owns the component.
  Because CSS modules are 1:1, two agents never edit the same stylesheet.
- **No shared barrels:** hooks, utils, stores and features are imported by file path, so there's no `index.ts` that every stream appends to.

## 7. Definition of Done (every PR)

- [ ] Only files inside the owned paths changed (or an approved request).
- [ ] `vp check` clean, with no `// @ts-ignore`, `any` or `as unknown as` (unless justified in a comment and approved).
- [ ] Conventions (ADR-008, 04 §2.1):
  - one component per folder, as `const X = () => {}` + `export default X`;
  - `index.ts` only in component folders, re-exports only (`export { default } from './X'`);
  - hooks, utils and every other module use **named** exports and have **no barrel**;
  - imports from outside the current folder use `@/…`; **no `../`**.
- [ ] Styling (ADR-014):
  - a component's styles live in its own `X.module.css`, imported as `classes`;
  - no shared modules and no new global CSS;
  - **no Tailwind utility classes outside `src/components/{ui,kokonutui}`**;
  - only typed class names.
- [ ] No banned packages (09 §5). New dependencies only through an approved request.
- [ ] Tests added for new behaviour. Parity-sensitive code needs oracle or fixture tests (07).
- [ ] **UI PRs:**
  - the lead has viewed the new screenshots next to the legacy captures for every state it touched (11 §6);
  - `pnpm resemblance` passes for those states;
  - every new accepted UI diff has a `reason` and a `ref`;
  - the feature matrix rows it delivers name their checks (11 §2).
- [ ] No behaviour change against 02 unless it's a listed [FIX] or a localisation improvement L1–L5 (ADR-005). Any new deviation is raised as a question to the integrator, **not** silently "improved".
- [ ] Brief's *Status & Handoff* updated: done, deviations, follow-ups, requests.

## 8. Status board (maintained by the integrator after each merge)

| WS | Lead session | Branch | Phase | State | Last merged PR | Blockers |
|---|---|---|---|---|---|---|
| WS0 | Integrator | `migration/main` | 0 | in progress (WS0-01…14 done) | — | — (OQ-1/2/4/6/11/12 answered) |
| WS1 | — | `ws/1-rendering` | 1 | not started | — | G0 |
| WS2 | — | `ws/2-state-platform` | 1 | not started | — | G0 |
| WS3 | — | `ws/3-design-system` | 1 | not started | — | G0 |
| WS4 | — | `ws/4-marketing` | 1 | not started | — | G0 |
| WS5a | — | `ws/5a-shell-canvas` | 2 | not started | — | G0 (soft), G1 (hard) |
| WS5b | — | `ws/5b-customize` | 2 | not started | — | G0 (soft), G1 (hard) |
| WS5c | — | `ws/5c-flows` | 2 | not started | — | G0 (soft), G1 (hard) |
| WS6 | — | `ws/6-quality` | 1–4 | not started | — | G0 |

## 9. Kick-off prompt template (copy, fill in, give to each agent)

```text
You are the <WSx — Name> agent for the Calendar Icons Generator migration.

Read, in order:
  1. docs/migration/README.md
  2. docs/migration/02-legacy-behaviour-spec.md   (the behaviour you must preserve)
  3. docs/migration/04-target-architecture.md     (layout, contracts, conventions)
  4. docs/migration/06-parallel-execution.md      (ownership, DoD, change protocol)
  5. docs/migration/workstreams/<WSx>.md          (your tasks)
  5a. docs/migration/10-orchestration-and-models.md (effort levels, optional subagents, context discipline)
  6. docs/migration/07-testing-and-parity.md      (if your brief references it)
  7. docs/migration/11-feature-parity-and-resemblance.md (UI streams: WS3, WS4, WS5a–c, WS6)

Rules:
  - Work only in your owned paths (06 §3), on branch ws/<id>-<slug> in your own worktree.
  - Contracts in */types.ts are frozen. Need a change? Log it in 06 §5 and continue with other tasks.
  - Need a dependency or config change? Add it under "Requests" in your brief's Handoff section.
  - Legacy source (read-only reference, and the ONLY source for content): /Users/denno/Developer/Code/calendar-icons-generator-nextjs
  - Conventions: default-exported arrow-function components, one per folder with an index.ts barrel, a 1:1 CSS module
    imported as `classes`. Hooks, utils and all other modules: named exports, no barrels, imported by file path.
    Import anything outside the current folder via `@/` (never `../`). No Tailwind classes in our components, no moment
    or other banned packages (09 §5).
  - Do not "fix" legacy behaviour unless 02 §15 marks it [FIX].
  - Before each PR: vp check && vp test && node scripts/check-architecture.ts && vp build.
  - Use effort `high` for exactness-critical tasks and `medium` for routine ones (10 §3). If you use subagents for repeated
    pieces, build the first instance yourself, give each subagent its own worktree, and read every diff before merging it (10 §2).
  - UI work: before building, view the legacy captures for your states (tests/resemblance/legacy/). While building, run
    `pnpm shots <S…>` and compare the output with them. Before each PR, run `pnpm resemblance -- <S…>` (11 §6).
  - Finish by updating the "Status & Handoff" section of your brief.

Start with task <first task id>.
```

## 10. Failure modes and responses

| Symptom | Response |
|---|---|
| Two agents need the same file | That file is a seam. The integrator takes ownership, or the file is split (e.g. per-section token files) |
| An agent is blocked on another stream | Build against the stub. Write an adapter test that will light up when the real implementation merges |
| A contract keeps changing | Phase 0 under-specified it. Pause the affected streams for one integrator PR that settles it |
| Parity test fails after a merge | The PR is reverted, not patched forward. The owning stream fixes it on its branch |
| An agent "improves" UX beyond the spec | Reject in review. Log it as a post-launch idea in README §6 |
