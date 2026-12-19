// Prompts and output schemas for every kind of session the orchestrator starts.
// The lead prompt follows the kick-off template in docs/migration/06-parallel-execution.md §9.

import { INTEGRATION_BRANCH } from './plan.ts';
import type { GateId, Unit } from './plan.ts';

export type Situation = 'start' | 'continue' | 'after_merge';

// ---------------------------------------------------------------- output schemas

const LEAD_STATUSES = ['ready_for_review', 'done', 'blocked', 'continue'] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];
export type LeadReport = { status: LeadStatus; summary: string; tasksCompleted: string[]; questions: string[] };

export const LEAD_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  required: ['status', 'summary', 'tasksCompleted', 'questions'],
  properties: {
    status: { type: 'string', enum: [...LEAD_STATUSES] },
    summary: { type: 'string', description: 'What this session did, in one to three sentences.' },
    tasksCompleted: { type: 'array', items: { type: 'string' }, description: 'Task IDs finished in this session.' },
    questions: {
      type: 'array',
      items: { type: 'string' },
      description: 'Only when blocked: one question per item, each answerable in one line. Otherwise empty.',
    },
  },
};

const DECISIONS = ['merged', 'changes_requested'] as const;
export type Verdict = { decision: (typeof DECISIONS)[number]; summary: string; feedback: string };

export const REVIEW_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  required: ['decision', 'summary', 'feedback'],
  properties: {
    decision: { type: 'string', enum: [...DECISIONS] },
    summary: { type: 'string', description: 'What was reviewed and what was merged or not, in one to three sentences.' },
    feedback: { type: 'string', description: 'For changes_requested: exactly what the lead must change. Otherwise notes for the lead, or empty.' },
  },
};

const GATE_STATUSES = ['pass', 'fail', 'needs_human'] as const;
export type GateItem = { item: string; status: (typeof GATE_STATUSES)[number]; evidence: string };
export type GateReport = { summary: string; items: GateItem[] };

export const GATE_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  required: ['summary', 'items'],
  properties: {
    summary: { type: 'string' },
    items: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['item', 'status', 'evidence'],
        properties: {
          item: { type: 'string', description: 'The checklist item, shortened.' },
          status: { type: 'string', enum: [...GATE_STATUSES] },
          evidence: { type: 'string', description: 'The command output, file or reason. For needs_human: what the human must do.' },
        },
      },
    },
  },
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const isStringArray = (value: unknown): value is string[] => Array.isArray(value) && value.every((item) => typeof item === 'string');

export const asLeadReport = (value: unknown): LeadReport | null =>
  isRecord(value) &&
  typeof value['status'] === 'string' &&
  (LEAD_STATUSES as readonly string[]).includes(value['status']) &&
  typeof value['summary'] === 'string' &&
  isStringArray(value['tasksCompleted']) &&
  isStringArray(value['questions'])
    ? (value as LeadReport)
    : null;

export const asVerdict = (value: unknown): Verdict | null =>
  isRecord(value) &&
  typeof value['decision'] === 'string' &&
  (DECISIONS as readonly string[]).includes(value['decision']) &&
  typeof value['summary'] === 'string' &&
  typeof value['feedback'] === 'string'
    ? (value as Verdict)
    : null;

export const asGateReport = (value: unknown): GateReport | null =>
  isRecord(value) &&
  typeof value['summary'] === 'string' &&
  Array.isArray(value['items']) &&
  value['items'].every(
    (item) =>
      isRecord(item) &&
      typeof item['item'] === 'string' &&
      typeof item['evidence'] === 'string' &&
      (GATE_STATUSES as readonly string[]).includes(String(item['status'])),
  )
    ? (value as GateReport)
    : null;

// ---------------------------------------------------------------- shared text

export const SYSTEM_PROMPT = `You are running unattended under the migration orchestrator (scripts/orchestrator/). No human reads your messages while you work, and nobody can answer a question mid-session.
- Never stop to ask for confirmation. Make reasonable decisions within the plan in docs/migration/, and record any assumption in your brief's Status & Handoff under "Deviations".
- If you truly need the human (a login, a credential, a decision the plan leaves to them, a sign-off), commit your work, then finish with status "blocked" and list each question so it can be answered in one line.
- Your final message is the JSON object that the output schema describes.
- Never edit scripts/orchestrator/. Never push to a remote, force-push, rewrite history that other branches use, or delete branches. Never deploy to production, change DNS, or touch the legacy Netlify site.
- End every session with everything committed and a clean worktree (git status shows nothing).`;

const readingList = (unit: Unit): string => {
  const docs = [
    'docs/migration/README.md',
    'docs/migration/02-legacy-behaviour-spec.md (the behaviour you must preserve)',
    'docs/migration/04-target-architecture.md (layout, contracts, conventions)',
    'docs/migration/06-parallel-execution.md (ownership, DoD, change protocol)',
    `${unit.brief} (your tasks)`,
    'docs/migration/10-orchestration-and-models.md (effort, optional subagents, context discipline)',
    'docs/migration/07-testing-and-parity.md (if your brief references it)',
    `docs/migration/11-feature-parity-and-resemblance.md (${unit.ui ? 'required: you build or verify UI' : 'if your brief references it'})`,
    'CLAUDE.md at the repo root (once WS0 has created it)',
  ];
  return docs.map((doc, index) => `  ${index + 1}. ${doc}`).join('\n');
};

const notes = (unit: Unit): string => (unit.notes.length ? `\nNotes for this run:\n${unit.notes.map((note) => `  - ${note}`).join('\n')}\n` : '');

// ---------------------------------------------------------------- lead sessions

export type LeadContext = { cwd: string; legacyRepo: string };

const leadOpening = (unit: Unit, situation: Situation): string => {
  const update = `Start by bringing your branch up to date: run "git merge ${INTEGRATION_BRANCH}" and resolve any conflicts in paths you own. If a conflict is in a path you don't own, run "git merge --abort" and finish "blocked", explaining the conflict.`;
  if (situation === 'start') {
    return `${update} Then install dependencies if node_modules is missing ("pnpm install --frozen-lockfile"; if that fails, add it to Requests instead of changing the lockfile). Read your brief's Status & Handoff: if it shows earlier progress, carry on from there; otherwise start with ${unit.firstTask}.`;
  }
  if (situation === 'after_merge') {
    return `The integrator merged your last chunk into ${INTEGRATION_BRANCH}. ${update} Then check your brief's Inbox and continue with the next unfinished task in your scope.`;
  }
  return `This is a fresh session continuing your work. ${update} Then read your brief's Status & Handoff, including the Inbox, and carry on with the next unfinished task in your scope.`;
};

export const leadPrompt = (unit: Unit, situation: Situation, context: LeadContext): string => `You are the ${unit.id} lead (${unit.title}) for the Calendar Icons Generator migration, running on Opus 5.5 at effort ${unit.effort}.
Your scope for this run: ${unit.scope}.
You work in ${context.cwd}, a git worktree on branch ${unit.branch ?? '(none)'}. The integration branch is ${INTEGRATION_BRANCH}. Only the integrator merges into it, after reviewing what you hand over.

Read, in order (skip anything you've already read in this session):
${readingList(unit)}

Rules:
  - Work only in your owned paths (06 §3), on your branch, in this worktree. Never commit to ${INTEGRATION_BRANCH}.
  - Contracts in */types.ts are frozen. Need a change? Log it in 06 §5 and continue with other tasks.
  - Need a dependency or config change? Add it under "Requests" in your brief's Handoff section.
  - Legacy source (read-only reference, and the ONLY source for content): ${context.legacyRepo}
  - Conventions: default-exported arrow-function components, one per folder with an index.ts barrel, a 1:1 CSS module imported as \`classes\`. Hooks, utils and all other modules: named exports, no barrels, imported by file path. Import anything outside the current folder via \`@/\` (never \`../\`). No Tailwind classes in our components, no moment or other banned packages (09 §5).
  - Don't "fix" legacy behaviour unless 02 §15 marks it [FIX].
  - Effort and subagents: see 10 §2–§3. If you use subagents for repeated pieces, build the first instance yourself, give each subagent its own worktree, and read every diff before merging it.${unit.ui ? '\n  - UI work: before building, view the legacy captures for your states (tests/resemblance/legacy/). While building, run `pnpm shots <S…>` and compare. Before each hand-over, run `pnpm resemblance -- <S…>` (11 §6).' : ''}
${notes(unit)}
How this run works:
  - ${leadOpening(unit, situation)}
  - Work in PR-sized chunks: about 400 changed lines or fewer, not counting vendored files and fixtures. A chunk is ready when the gates pass (vp check && vp test && node scripts/check-architecture.ts && vp build, plus any E2E your change affects), it meets the DoD in 06 §7, everything is committed on your branch, and your brief's Status & Handoff is updated. Then finish with status "ready_for_review". The integrator reviews and merges it, and you continue in a fresh session.
  - If the integrator requests changes, the feedback arrives in this session. Fix it, commit, re-run the gates, and finish with "ready_for_review" again.
  - When every task in your scope is finished, finish with status "done". Anything not yet merged is reviewed first.
  - If your context is getting long before a chunk is ready, commit what you have as work in progress, write exactly where you are in Status & Handoff, and finish with status "continue". A fresh session picks it up.
  - If you need the human, finish with status "blocked" (see the system prompt).`;

// ---------------------------------------------------------------- integrator sessions

export type IntegratorContext = { root: string };

export const integratorPrompt = (unit: Unit, situation: Situation, context: IntegratorContext): string => `You are the Integrator for the Calendar Icons Generator migration, running on Opus 5.5 at effort ${unit.effort}. You work in the main checkout ${context.root}, on branch ${INTEGRATION_BRANCH}, which you own and commit to directly.
Your scope for this run: ${unit.scope}.

Read what you need of: docs/migration/README.md, 03-decisions.md, 05-roadmap.md, 06-parallel-execution.md, ${unit.brief}, 10-orchestration-and-models.md, and anything your scope references. Also CLAUDE.md, once it exists.
${notes(unit)}
How this run works:
  - ${situation === 'start' ? `Read the brief's Status & Handoff: if it shows earlier progress, carry on from there; otherwise start with ${unit.firstTask}.` : 'This is a fresh session continuing that work. Read the Status & Handoff section and the status board (06 §8), then carry on.'}
  - Commit each finished task separately on ${INTEGRATION_BRANCH}, with a clear message. Keep the status board (06 §8) and the brief's Status & Handoff current.
  - Finish with status "continue" after every three to five tasks, or sooner if your context is getting long, with Status & Handoff saying exactly where you are. A fresh session picks it up.
  - Finish with status "done" when everything in your scope is complete. Don't use "ready_for_review".
  - If you need the human, finish with status "blocked" (see the system prompt).`;

export type ReviewContext = { root: string; unit: Unit; head: string; ahead: number; summary: string; tasks: string[]; final: boolean };

export const reviewPrompt = (context: ReviewContext): string => `You are the Integrator for the Calendar Icons Generator migration, running on Opus 5.5. You work in the main checkout ${context.root}, on branch ${INTEGRATION_BRANCH}.

Merge request: ${context.unit.id} (${context.unit.title}, brief ${context.unit.brief}) asks you to merge branch ${context.unit.branch ?? '?'} at commit ${context.head}, which is ${context.ahead} commit(s) ahead of ${INTEGRATION_BRANCH}.${context.final ? ' The lead reports that its whole scope is finished.' : ''}
Lead's summary: ${context.summary}
Tasks completed: ${context.tasks.join(', ') || '(none listed)'}

Do this:
  1. Check that this checkout is clean and on ${INTEGRATION_BRANCH}.
  2. Review "git log ${INTEGRATION_BRANCH}..${context.head}" and "git diff ${INTEGRATION_BRANCH}...${context.head}" against: the behaviour spec (02), the contracts (04 §3), the ownership map (06 §3), the Definition of Done (06 §7), the decisions (03)${context.unit.ui ? ', and for UI the resemblance loop (11 §6)' : ''}. Read the code; don't just skim the summary.
  3. If it's acceptable, run "git merge --no-ff --no-commit ${context.head}" and run the CI gate from 06 §4 on the result. If it's green, commit with the message "Merge ${context.unit.branch ?? ''} (${context.unit.id}): <one-line summary>". If the gate fails, or there are conflicts you can't resolve trivially and correctly, run "git merge --abort" and request changes.
  4. Process the stream's Handoff "Requests" and any new Contract Change Log entries (06 §5): land approved changes as separate commits on ${INTEGRATION_BRANCH}, and note each decision in the affected briefs' Inbox lines.
  5. Update the status board (06 §8) and commit it.
  6. Leave this checkout clean, on ${INTEGRATION_BRANCH}.

Finish with decision "merged" only if ${context.head} is now in ${INTEGRATION_BRANCH}. Otherwise finish with "changes_requested", and give feedback that's specific enough to act on without asking.`;

export type GateContext = { root: string; gate: GateId };

export const gatePrompt = (context: GateContext): string => `You are the Integrator for the Calendar Icons Generator migration, running on Opus 5.5. You work in the main checkout ${context.root}, on branch ${INTEGRATION_BRANCH}.

Audit gate ${context.gate}. Read its checklist in docs/migration/05-roadmap.md §3, and everything the checklist references. For every checklist item, decide "pass" or "fail" from evidence. Run the commands (vp check, vp test, node scripts/check-architecture.ts, vp build, and the E2E or resemblance projects where relevant), read the files, and check the branches. Mark an item "needs_human" when it needs the human's judgment or action: a sign-off, manual QA, or an account. Say exactly what they need to do.

Don't fix anything in this session, and don't commit. Leave the checkout clean.`;

export const gateFixScope = (gate: GateId, items: readonly GateItem[]): string =>
  `fix the items below, which failed the ${gate} audit, directly on ${INTEGRATION_BRANCH}. For each one, either fix it or explain why it can't be fixed without the human (then finish "blocked"). Re-run the relevant checks before you finish "done". Items: ${items
    .map((item) => `[${item.item}: ${item.evidence}]`)
    .join(' ')}`;

// ---------------------------------------------------------------- follow-up messages

export const LIMIT_RESUME = 'The previous run stopped at a usage limit. Continue exactly where you left off.';

export const INTERRUPTED_RESUME =
  'The orchestrator was interrupted while you were working. Check git status and your Status & Handoff, then continue exactly where you left off.';

export const SCHEMA_RETRY =
  'Your final message did not match the required output schema. Make sure your work is committed, then reply with only the JSON object for your current status.';

export const failedResume = (message: string): string =>
  `The previous run ended with an error (${message}). Check git status, then continue where you left off.`;

export const dirtyResume = (status: string): string =>
  `Your worktree has uncommitted changes:\n${status}\nCommit them (or discard anything that shouldn't be kept), make sure the gates pass, and finish with your status again.`;

export const changesRequested = (feedback: string, branch: string): string =>
  `The integrator requested changes before merging:\n${feedback}\n\nFix them on ${branch}, commit, re-run the gates, and finish with "ready_for_review" again.`;

export const answersMessage = (pairs: readonly { question: string; answer: string }[]): string =>
  `The human answered your questions:\n${pairs
    .map((pair, index) => `${index + 1}. ${pair.question}\n   → ${pair.answer || '(no answer: use your best judgment and record the assumption under Deviations)'}`)
    .join('\n')}\n\nContinue with this information.`;
