// What the orchestrator runs, in what order. Mirrors docs/migration/05-roadmap.md §1 and 06 §4.

export const MODEL = 'claude-opus-5-5';
export const INTEGRATION_BRANCH = 'migration/main';
export const ARCHIVE_BRANCH = 'archive/astro-wip';

/** Reviews of these streams run at xhigh (10 §3: parity-sensitive PR reviews). */
export const PARITY_SENSITIVE: readonly string[] = ['WS1', 'WS2'];

export type Effort = 'low' | 'medium' | 'high' | 'xhigh' | 'max';
export type GateId = 'G0' | 'G1' | 'G2' | 'G3';

export type Unit = {
  id: string;
  kind: 'integrator' | 'lead';
  title: string;
  /** Repo-relative path of the brief the unit works from. */
  brief: string;
  /** What this unit has to finish before it reports done. */
  scope: string;
  effort: Effort;
  /** Lower merges first when several reviews are queued (06 §4 merge order). */
  mergePriority: number;
  firstTask: string;
  /** Lead units only. */
  branch: string | null;
  /** Lead units only: folder name under the worktree root. */
  worktree: string | null;
  /** Builds UI, so doc 11 (resemblance) is required reading. */
  ui: boolean;
  notes: readonly string[];
};

export type Phase = {
  id: number;
  title: string;
  /** Sequential steps. The units inside one step run in parallel. */
  steps: readonly (readonly string[])[];
  gate: GateId;
};

const brief = (file: string): string => `docs/migration/workstreams/${file}`;

const lead = (
  unit: Omit<Unit, 'kind' | 'notes' | 'ui'> & Partial<Pick<Unit, 'notes' | 'ui'>>,
): Unit => ({ kind: 'lead', notes: [], ui: false, ...unit });

export const UNITS: readonly Unit[] = [
  {
    id: 'WS0',
    kind: 'integrator',
    title: 'Foundation',
    brief: brief('WS0-foundation.md'),
    scope: 'every WS0 task, WS0-01 to WS0-20',
    effort: 'xhigh',
    mergePriority: 0,
    firstTask: 'WS0-01',
    branch: null,
    worktree: null,
    ui: false,
    notes: [
      'The orchestrator has already done the git part of WS0-01, with the human\'s confirmation: the uncommitted Astro WIP and the planning docs are preserved on branch archive/astro-wip, and migration/main was cut from main with docs/, CONTEXT.md and scripts/orchestrator/ committed. Finish WS0-01 by removing the committed Astro starter.',
      'scripts/orchestrator/ belongs to the human: never edit it, but keep it passing the toolchain. It runs on Node\'s type stripping and imports sibling files with ".ts" specifiers, so the TypeScript config that covers scripts/ needs "allowImportingTsExtensions": true (with noEmit). It has no React components, so check-architecture must accept its named exports. CLAUDE.md (WS0-20) must say that agents never edit it.',
      'OQ-5, OQ-7, OQ-8, OQ-9, OQ-10 and the GA4 measurement ID don\'t block WS0. Use the defaults recorded in 03 and leave the GA4 ID unset.',
      'WS0-09 (the cf spike) needs a Cloudflare login. If cf isn\'t authenticated, do the tasks that don\'t depend on it first, then finish "blocked" and ask the human to log in.',
    ],
  },
  lead({
    id: 'WS1',
    title: 'Rendering engine',
    brief: brief('WS1-rendering-engine.md'),
    scope: 'every WS1 task',
    effort: 'high',
    mergePriority: 4,
    firstTask: 'WS1-01',
    branch: 'ws/1-rendering',
    worktree: 'ws1',
  }),
  lead({
    id: 'WS2',
    title: 'State, URL codec, platform',
    brief: brief('WS2-state-url-platform.md'),
    scope: 'every WS2 task',
    effort: 'high',
    mergePriority: 3,
    firstTask: 'WS2-01',
    branch: 'ws/2-state-platform',
    worktree: 'ws2',
  }),
  lead({
    id: 'WS3',
    title: 'Design system',
    brief: brief('WS3-design-system.md'),
    scope: 'every WS3 task. Hand over the theme tokens and restyled primitives as your first chunk, because everyone builds on them (06 §4)',
    effort: 'medium',
    mergePriority: 2,
    firstTask: 'WS3-01',
    branch: 'ws/3-design-system',
    worktree: 'ws3',
    ui: true,
  }),
  lead({
    id: 'WS4',
    title: 'Marketing and static build',
    brief: brief('WS4-marketing-static-build.md'),
    scope: 'every WS4 task',
    effort: 'medium',
    mergePriority: 5,
    firstTask: 'WS4-01',
    branch: 'ws/4-marketing',
    worktree: 'ws4',
    ui: true,
  }),
  lead({
    id: 'WS6a',
    title: 'Quality: test harness and legacy captures',
    brief: brief('WS6-quality-release.md'),
    scope: 'only the WS6a tasks, WS6a-01 to WS6a-07. Do WS6a-02 and then WS6a-06 first, and hand them over as early chunks, so WS4 gets the legacy captures before it ports the landing page. Legacy captures come from production (https://calendariconsgenerator.app), as the human confirmed',
    effort: 'high',
    mergePriority: 2,
    firstTask: 'WS6a-02',
    branch: 'ws/6-quality',
    worktree: 'ws6',
    ui: true,
  }),
  lead({
    id: 'WS5a',
    title: 'Designer shell and canvas',
    brief: brief('WS5a-designer-shell-canvas.md'),
    scope: 'every WS5a task',
    effort: 'medium',
    mergePriority: 6,
    firstTask: 'WS5a-01',
    branch: 'ws/5a-shell-canvas',
    worktree: 'ws5a',
    ui: true,
  }),
  lead({
    id: 'WS5b',
    title: 'Customisation panels',
    brief: brief('WS5b-customize-panels.md'),
    scope: 'every WS5b task',
    effort: 'medium',
    mergePriority: 7,
    firstTask: 'WS5b-01',
    branch: 'ws/5b-customize',
    worktree: 'ws5b',
    ui: true,
  }),
  lead({
    id: 'WS5c',
    title: 'Flows and dialogs',
    brief: brief('WS5c-flows-dialogs.md'),
    scope: 'every WS5c task',
    effort: 'medium',
    mergePriority: 7,
    firstTask: 'WS5c-01',
    branch: 'ws/5c-flows',
    worktree: 'ws5c',
    ui: true,
  }),
  lead({
    id: 'WS6b',
    title: 'Quality: E2E suites and G2 sign-off',
    brief: brief('WS6-quality-release.md'),
    scope: 'only the WS6b work: E1–E23 (07 §8), WS6b-01 and WS6b-02. For the G2 sign-off in WS6b-02, prepare the side-by-side report and finish "blocked", asking the human to review it',
    effort: 'high',
    mergePriority: 8,
    firstTask: 'E1 (the WS6b suites)',
    branch: 'ws/6-quality',
    worktree: 'ws6',
    ui: true,
  }),
  {
    id: 'INT3',
    kind: 'integrator',
    title: 'Integration and hardening',
    brief: 'docs/migration/05-roadmap.md',
    scope:
      'Phase 3 integration on migration/main. Run every suite: vp check, vp test, check-architecture, vp build, the full E2E set E1–E23, resemblance for every state, and the budgets in 07 §10. Fix integration defects directly on migration/main in small, separate commits, noting each fix in the owning brief\'s Handoff. Close every Contract Change Log entry, Request and Follow-up that blocks G3. You\'re done when every automated G3 item passes, apart from staging and the manual QA, which WS6 handles next',
    effort: 'high',
    mergePriority: 0,
    firstTask: 'the full suite run',
    branch: null,
    worktree: null,
    ui: true,
    notes: [],
  },
  lead({
    id: 'WS6cd',
    title: 'Quality: audits and staging',
    brief: brief('WS6-quality-release.md'),
    scope:
      'WS6c-01 to WS6c-03, then WS6d-01 to WS6d-03 (preview and staging deploys with cf, the final _headers and _redirects, the pre-cutover checklist). Prepare WS6c-04 (manual QA) for the human: the checklist and the staging URL. The human does it at G3. Never deploy to production or touch DNS: that is the cutover (WS6d-04), which runs interactively with the human',
    effort: 'high',
    mergePriority: 8,
    firstTask: 'WS6c-01',
    branch: 'ws/6-quality',
    worktree: 'ws6',
    ui: true,
  }),
];

export const PHASES: readonly Phase[] = [
  { id: 0, title: 'Foundation', steps: [['WS0']], gate: 'G0' },
  { id: 1, title: 'Core build-out', steps: [['WS1', 'WS2', 'WS3', 'WS6a', 'WS4']], gate: 'G1' },
  { id: 2, title: 'Designer assembly', steps: [['WS5a', 'WS5b', 'WS5c', 'WS6b']], gate: 'G2' },
  { id: 3, title: 'Integration and hardening', steps: [['INT3'], ['WS6cd']], gate: 'G3' },
];

export const findUnit = (id: string): Unit => {
  const unit = UNITS.find((candidate) => candidate.id === id);
  if (!unit) throw new Error(`Unknown unit ${id}`);
  return unit;
};
