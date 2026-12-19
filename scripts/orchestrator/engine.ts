// The run loop: phases → units (in parallel) → hand-overs → integrator reviews → gates.

import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { runClaude } from './claude.ts';
import type { ClaudeOutcome } from './claude.ts';
import { commitsAhead, currentBranch, ensureWorktree, git, headOf, isAncestor } from './git.ts';
import { INTEGRATION_BRANCH, PARITY_SENSITIVE, PHASES, findUnit } from './plan.ts';
import type { Effort, GateId, Unit } from './plan.ts';
import {
  GATE_SCHEMA,
  INTERRUPTED_RESUME,
  LEAD_SCHEMA,
  LIMIT_RESUME,
  REVIEW_SCHEMA,
  SCHEMA_RETRY,
  SYSTEM_PROMPT,
  answersMessage,
  asGateReport,
  asLeadReport,
  asVerdict,
  changesRequested,
  dirtyResume,
  failedResume,
  gateFixScope,
  gatePrompt,
  integratorPrompt,
  leadPrompt,
  reviewPrompt,
} from './prompts.ts';
import type { GateReport, LeadReport, Situation, Verdict } from './prompts.ts';
import { touch } from './state.ts';
import type { ReviewWait, Store, UnitState } from './state.ts';
import { Interrupted, log } from './terminal.ts';
import type { Terminal } from './terminal.ts';

export type Options = {
  root: string;
  worktreeRoot: string;
  legacyRepo: string;
  stateDir: string;
  maxParallel: number;
  maxIterations: number;
  retryMinutes: number;
  permissionMode: string;
  maxBudgetUsd: number | null;
  follow: boolean;
  push: boolean;
};

type ReviewJob = { unit: Unit; head: string; ahead: number; wait: ReviewWait };

type ReviewQueue = {
  request: (job: ReviewJob) => Promise<Verdict | null>;
  cancelAll: () => void;
};

export type Engine = {
  options: Options;
  store: Store;
  terminal: Terminal;
  abort: AbortController;
  reviews: ReviewQueue;
};

type SessionSpec = {
  label: string;
  name: string;
  cwd: string;
  prompt: string;
  effort: Effort;
  schema: Record<string, unknown>;
  resumeSessionId: string | null;
  logName: string;
  onSessionId?: (sessionId: string) => void;
};

const short = (sha: string): string => sha.slice(0, 8);
const stamp = (): string => new Date().toISOString().replaceAll(':', '-').slice(0, 19);
const stopping = (engine: Engine): boolean => engine.abort.signal.aborted;

export const stop = (engine: Engine): void => {
  if (stopping(engine)) return;
  log('orchestrator', 'Stopping: running sessions finish (or exit on Ctrl-C), then state is saved. Re-run to resume.');
  engine.abort.abort();
  engine.reviews.cancelAll();
};

// ---------------------------------------------------------------- sessions

const session = (engine: Engine, spec: SessionSpec): Promise<ClaudeOutcome> =>
  runClaude({
    label: spec.label,
    name: spec.name,
    cwd: spec.cwd,
    prompt: spec.prompt,
    effort: spec.effort,
    schema: spec.schema,
    systemPrompt: SYSTEM_PROMPT,
    addDirs: [engine.options.legacyRepo],
    permissionMode: engine.options.permissionMode,
    resumeSessionId: spec.resumeSessionId,
    maxBudgetUsd: engine.options.maxBudgetUsd,
    logFile: join(engine.options.stateDir, 'logs', `${spec.logName}-${stamp()}.jsonl`),
    follow: engine.options.follow,
    onSessionId: spec.onSessionId ?? null,
  });

const waitForLimit = async (engine: Engine, label: string, message: string): Promise<void> => {
  log(label, `usage limit (${message.slice(0, 120)}). Waiting ${engine.options.retryMinutes} min, then resuming.`);
  try {
    await sleep(engine.options.retryMinutes * 60_000, undefined, { signal: engine.abort.signal });
  } catch {
    // Aborted: the caller sees `stopping` and winds down.
  }
};

/** A one-off structured session (review, gate audit), retried on limits, errors and schema mismatches. */
const runStructured = async <T>(
  engine: Engine,
  spec: SessionSpec,
  guard: (value: unknown) => T | null,
): Promise<{ value: T; sessionId: string | null } | null> => {
  let resumeId = spec.resumeSessionId;
  let prompt = spec.prompt;
  let failures = 0;
  while (!stopping(engine)) {
    const outcome = await session(engine, { ...spec, prompt, resumeSessionId: resumeId });
    engine.store.state.otherCostUsd += outcome.costUsd;
    await engine.store.save();
    resumeId = outcome.sessionId ?? resumeId;
    if (stopping(engine) && outcome.kind !== 'ok') return null;
    if (outcome.kind === 'limited') {
      await waitForLimit(engine, spec.label, outcome.message);
      prompt = resumeId ? LIMIT_RESUME : spec.prompt;
      continue;
    }
    if (outcome.kind === 'ok') {
      const value = guard(outcome.output);
      if (value) return { value, sessionId: resumeId };
      log(spec.label, 'output did not match the schema; asking again');
      prompt = resumeId ? SCHEMA_RETRY : spec.prompt;
    } else {
      log(spec.label, `session failed: ${outcome.message}`);
      prompt = resumeId ? failedResume(outcome.message) : spec.prompt;
    }
    failures += 1;
    if (failures >= 3) {
      if (!(await engine.terminal.confirm(`${spec.label} has failed three times in a row. Try again?`))) {
        stop(engine);
        return null;
      }
      failures = 0;
    }
  }
  return null;
};

// ---------------------------------------------------------------- the main checkout

const ensureRootReady = async (engine: Engine, purpose: string): Promise<void> => {
  const { root } = engine.options;
  for (;;) {
    const branch = await currentBranch(root);
    const status = await git(root, 'status', '--porcelain');
    if (branch === INTEGRATION_BRANCH && !status) return;
    log('orchestrator', `The main checkout must be clean and on ${INTEGRATION_BRANCH} before ${purpose}. It is on ${branch}${status ? ', with uncommitted changes' : ''}.`);
    await engine.terminal.ask(`Fix ${root} (commit, stash or switch branch), then press Enter.`);
  }
};

const maybePush = async (engine: Engine): Promise<void> => {
  if (!engine.options.push) return;
  try {
    await git(engine.options.root, 'push', 'origin', INTEGRATION_BRANCH);
    log('orchestrator', `pushed ${INTEGRATION_BRANCH}`);
  } catch (error) {
    log('orchestrator', `push failed (continuing): ${String(error).slice(0, 200)}`);
  }
};

// ---------------------------------------------------------------- reviews (serialised: one merge at a time)

const reviewOnce = async (engine: Engine, job: ReviewJob): Promise<Verdict | null> => {
  const { root } = engine.options;
  await ensureRootReady(engine, `the review of ${job.unit.id}`);
  const label = `review:${job.unit.id}`;
  log(label, `reviewing ${short(job.head)} (${job.ahead} commits)`);

  let prompt = reviewPrompt({ root, unit: job.unit, head: job.head, ahead: job.ahead, summary: job.wait.summary, tasks: job.wait.tasks, final: job.wait.final });
  let resumeId: string | null = null;
  for (let attempt = 0; attempt < 3 && !stopping(engine); attempt += 1) {
    const result: { value: Verdict; sessionId: string | null } | null = await runStructured(
      engine,
      { label, name: `${job.unit.id} review ${short(job.head)}`, cwd: root, prompt, effort: PARITY_SENSITIVE.includes(job.unit.id) ? 'xhigh' : 'high', schema: REVIEW_SCHEMA, resumeSessionId: resumeId, logName: `review-${job.unit.id}` },
      asVerdict,
    );
    if (!result) return null;
    resumeId = result.sessionId;

    // Trust git, not the report.
    const merged = await isAncestor(root, job.head, INTEGRATION_BRANCH);
    const status = await git(root, 'status', '--porcelain');
    const branch = await currentBranch(root);
    let problem = '';
    if (result.value.decision === 'merged' && !merged) problem = `You reported "merged", but ${job.head} is not in ${INTEGRATION_BRANCH}. Finish the merge, or request changes.`;
    else if (status) problem = `The main checkout has uncommitted changes:\n${status}\nCommit or clean them up.`;
    else if (branch !== INTEGRATION_BRANCH) problem = `The main checkout is on ${branch}. Switch back to ${INTEGRATION_BRANCH}.`;

    if (!problem) {
      const verdict: Verdict = merged ? { ...result.value, decision: 'merged' } : result.value;
      engine.store.state.reviews.push({ unit: job.unit.id, head: job.head, decision: verdict.decision, sessionId: resumeId, at: new Date().toISOString() });
      await engine.store.save();
      log(label, `${verdict.decision}: ${verdict.summary}`);
      await maybePush(engine);
      return verdict;
    }
    prompt = `${problem} Then finish with your decision again.`;
  }
  if (stopping(engine)) return null;
  const choice = await engine.terminal.choose(`The review of ${job.unit.id} didn't finish cleanly. Retry it, or stop?`, ['retry', 'stop'] as const);
  if (choice === 'retry') return reviewOnce(engine, job);
  stop(engine);
  return null;
};

const createReviewQueue = (engine: Engine): ReviewQueue => {
  const pending: { job: ReviewJob; resolve: (verdict: Verdict | null) => void }[] = [];
  let busy = false;

  const pump = async (): Promise<void> => {
    if (busy) return;
    busy = true;
    try {
      while (pending.length && !stopping(engine)) {
        pending.sort((a, b) => a.job.unit.mergePriority - b.job.unit.mergePriority);
        const next = pending.shift();
        if (!next) break;
        try {
          next.resolve(await reviewOnce(engine, next.job));
        } catch (error) {
          if (!(error instanceof Interrupted)) log('orchestrator', `review crashed: ${String(error)}`);
          stop(engine);
          next.resolve(null);
        }
      }
    } finally {
      busy = false;
    }
  };

  return {
    request: (job) =>
      new Promise((resolve) => {
        if (stopping(engine)) return resolve(null);
        pending.push({ job, resolve });
        void pump();
      }),
    cancelAll: () => {
      for (const item of pending.splice(0)) item.resolve(null);
    },
  };
};

export const createEngine = (options: Options, store: Store, terminal: Terminal): Engine => {
  const engine: Engine = {
    options,
    store,
    terminal,
    abort: new AbortController(),
    reviews: { request: () => Promise.resolve(null), cancelAll: () => undefined },
  };
  engine.reviews = createReviewQueue(engine);
  return engine;
};

// ---------------------------------------------------------------- units

const promptFor = (engine: Engine, unit: Unit, cwd: string, situation: Situation): string =>
  unit.kind === 'lead'
    ? leadPrompt(unit, situation, { cwd, legacyRepo: engine.options.legacyRepo })
    : integratorPrompt(unit, situation, { root: engine.options.root });

const prepareCwd = async (engine: Engine, unit: Unit): Promise<string> => {
  if (unit.kind === 'integrator' || !unit.worktree || !unit.branch) {
    await ensureRootReady(engine, unit.id);
    return engine.options.root;
  }
  const path = join(engine.options.worktreeRoot, unit.worktree);
  await ensureWorktree(engine.options.root, path, unit.branch, INTEGRATION_BRANCH);
  return path;
};

/** Hands the unit's branch to the integrator. Returns true when the unit's whole scope is merged. */
const handOver = async (engine: Engine, unit: Unit, state: UnitState, cwd: string, wait: ReviewWait): Promise<boolean> => {
  const ahead = await commitsAhead(cwd, INTEGRATION_BRANCH, wait.head);
  if (ahead === 0) {
    state.awaitingReview = null;
    if (wait.final) return true;
    state.next = { mode: 'new', message: promptFor(engine, unit, cwd, 'after_merge') };
    return false;
  }
  state.status = 'waiting';
  touch(state);
  await engine.store.save();
  log(unit.id, `handed over ${short(wait.head)} (${ahead} commits), waiting for review`);

  const verdict = await engine.reviews.request({ unit, head: wait.head, ahead, wait });
  if (!verdict) return false; // Stopping: awaitingReview stays, so the next run re-requests the review.
  state.awaitingReview = null;
  if (verdict.decision === 'merged') {
    if (wait.final && (await commitsAhead(cwd, INTEGRATION_BRANCH, 'HEAD')) === 0) return true;
    state.next = { mode: 'new', message: promptFor(engine, unit, cwd, 'after_merge') };
    return false;
  }
  state.next = { mode: 'resume', message: changesRequested(verdict.feedback, unit.branch ?? 'your branch') };
  return false;
};

/** Turns a finished session's report into the unit's next step. Returns true when the unit is done. */
const applyReport = async (engine: Engine, unit: Unit, state: UnitState, cwd: string, report: LeadReport): Promise<boolean> => {
  const dirty = await git(cwd, 'status', '--porcelain');
  if (dirty && report.status !== 'blocked') {
    state.next = { mode: 'resume', message: dirtyResume(dirty) };
    return false;
  }
  switch (report.status) {
    case 'continue':
      state.next = { mode: 'new', message: promptFor(engine, unit, cwd, 'continue') };
      return false;
    case 'blocked':
      state.pendingQuestions = report.questions.length ? report.questions : [report.summary];
      state.status = 'waiting';
      return false;
    case 'ready_for_review':
      if (unit.kind === 'integrator') {
        state.next = { mode: 'new', message: promptFor(engine, unit, cwd, 'continue') };
        return false;
      }
      state.awaitingReview = { head: await headOf(cwd), summary: report.summary, tasks: report.tasksCompleted, final: false };
      return false;
    case 'done':
      if (unit.kind === 'integrator') return true;
      if ((await commitsAhead(cwd, INTEGRATION_BRANCH, 'HEAD')) === 0) return true;
      state.awaitingReview = { head: await headOf(cwd), summary: report.summary, tasks: report.tasksCompleted, final: true };
      return false;
  }
};

export const runUnit = async (engine: Engine, unit: Unit): Promise<void> => {
  const { store, options, terminal } = engine;
  const state = store.unit(unit.id, options.maxIterations);
  if (state.status === 'done') return;
  const cwd = await prepareCwd(engine, unit);
  let finished = false;

  while (!stopping(engine)) {
    if (state.pendingQuestions.length) {
      const pairs: { question: string; answer: string }[] = [];
      for (const question of state.pendingQuestions) pairs.push({ question, answer: await terminal.ask(`[${unit.id}] ${question}`) });
      state.pendingQuestions = [];
      state.next = { mode: 'resume', message: answersMessage(pairs) };
      await store.save();
    }

    if (state.awaitingReview) {
      finished = await handOver(engine, unit, state, cwd, state.awaitingReview);
      await store.save();
      if (finished) break;
      continue;
    }

    if (state.iterations >= state.iterationLimit) {
      if (!(await terminal.confirm(`${unit.id} has used ${state.iterations} sessions. Allow ${options.maxIterations} more?`))) {
        stop(engine);
        return;
      }
      state.iterationLimit += options.maxIterations;
    }

    if (unit.kind === 'integrator') await ensureRootReady(engine, unit.id);
    const step = state.next ?? { mode: 'new' as const, message: promptFor(engine, unit, cwd, 'start') };
    const resumeId = step.mode === 'resume' ? state.sessionId : null;
    const prompt = step.mode === 'resume' && !resumeId ? `${promptFor(engine, unit, cwd, 'continue')}\n\n${step.message}` : step.message;

    state.status = 'running';
    touch(state);
    await store.save();
    log(unit.id, resumeId ? `resuming session ${short(resumeId)}` : 'starting a new session');

    const outcome = await session(engine, {
      label: unit.id,
      name: `${unit.id} ${unit.title} #${state.iterations + 1}`,
      cwd,
      prompt,
      effort: unit.effort,
      schema: LEAD_SCHEMA,
      resumeSessionId: resumeId,
      logName: unit.id,
      onSessionId: (sessionId) => {
        if (sessionId !== state.sessionId) {
          state.sessionId = sessionId;
          state.sessions.push(sessionId);
        }
        // If the orchestrator dies mid-session, the next run resumes this session.
        state.next = { mode: 'resume', message: INTERRUPTED_RESUME };
        void store.save();
      },
    });

    state.iterations += 1;
    state.costUsd += outcome.costUsd;
    if (outcome.sessionId && outcome.sessionId !== state.sessionId) {
      state.sessionId = outcome.sessionId;
      state.sessions.push(outcome.sessionId);
    }
    touch(state);

    if (outcome.kind !== 'ok' && stopping(engine)) {
      state.status = 'waiting';
      state.next = state.sessionId ? { mode: 'resume', message: INTERRUPTED_RESUME } : step;
      await store.save();
      return;
    }

    if (outcome.kind === 'limited') {
      state.status = 'waiting';
      state.next = state.sessionId ? { mode: 'resume', message: LIMIT_RESUME } : step;
      await store.save();
      await waitForLimit(engine, unit.id, outcome.message);
      continue;
    }

    if (outcome.kind === 'failed') {
      state.failures += 1;
      log(unit.id, `session failed: ${outcome.message}`);
      state.next = state.sessionId ? { mode: 'resume', message: failedResume(outcome.message) } : step;
      await store.save();
      if (state.failures >= 3) {
        if (!(await terminal.confirm(`${unit.id} has failed three sessions in a row. Try again?`))) {
          stop(engine);
          return;
        }
        state.failures = 0;
      }
      continue;
    }

    state.failures = 0;
    if (outcome.denials.length) log(unit.id, `permission denials: ${outcome.denials.slice(0, 5).join('; ')}`);
    const report = asLeadReport(outcome.output);
    if (!report) {
      log(unit.id, 'output did not match the schema; asking again');
      state.next = { mode: 'resume', message: SCHEMA_RETRY };
      await store.save();
      continue;
    }

    state.lastSummary = report.summary;
    state.next = null;
    log(unit.id, `${report.status}: ${report.summary}`);
    if (unit.kind === 'integrator') await maybePush(engine);
    finished = await applyReport(engine, unit, state, cwd, report);
    await store.save();
    if (finished) break;
  }

  if (!finished) {
    await store.save();
    return;
  }
  state.status = 'done';
  state.next = null;
  touch(state);
  await store.save();
  log(unit.id, 'done');
};

const runUnitSafely = async (engine: Engine, unit: Unit): Promise<void> => {
  try {
    await runUnit(engine, unit);
  } catch (error) {
    if (!(error instanceof Interrupted)) log(unit.id, `crashed: ${error instanceof Error ? (error.stack ?? error.message) : String(error)}`);
    stop(engine);
  }
};

// ---------------------------------------------------------------- gates

const printGateReport = (gate: GateId, report: GateReport): void => {
  const mark = { pass: 'PASS ', fail: 'FAIL ', needs_human: 'YOU  ' } as const;
  console.log(`\n── ${gate} audit ─────────────────────────────────────────`);
  for (const item of report.items) console.log(`${mark[item.status]} ${item.item}\n       ${item.evidence.replaceAll('\n', '\n       ')}`);
  console.log(`\n${report.summary}\n`);
};

const runGate = async (engine: Engine, gate: GateId): Promise<boolean> => {
  const { store, terminal, options } = engine;
  if (store.state.gates[gate]) return true;
  while (!stopping(engine)) {
    await ensureRootReady(engine, `the ${gate} audit`);
    log('gate', `auditing ${gate}`);
    const result = await runStructured(
      engine,
      { label: `gate:${gate}`, name: `${gate} audit`, cwd: options.root, prompt: gatePrompt({ root: options.root, gate }), effort: 'high', schema: GATE_SCHEMA, resumeSessionId: null, logName: `gate-${gate}` },
      asGateReport,
    );
    if (!result) return false;
    printGateReport(gate, result.value);

    const choice = await terminal.choose(`Gate ${gate}: approve it, have the integrator fix what's failing, or stop here?`, ['approve', 'fix', 'stop'] as const);
    if (choice === 'stop') {
      stop(engine);
      return false;
    }
    if (choice === 'approve') {
      const note = await terminal.ask('Optional note for the record (Enter to skip):');
      store.state.gates[gate] = { approvedAt: new Date().toISOString(), note };
      await store.save();
      log('gate', `${gate} approved`);
      return true;
    }

    const failing = result.value.items.filter((item) => item.status === 'fail');
    if (!failing.length) {
      log('gate', 'Nothing is marked "fail". The "YOU" items are yours to do; re-auditing.');
      continue;
    }
    const round = Object.keys(store.state.units).filter((id) => id.startsWith(`FIX-${gate}-`)).length + 1;
    await runUnitSafely(engine, {
      id: `FIX-${gate}-${round}`,
      kind: 'integrator',
      title: `Fix ${gate} failures`,
      brief: 'docs/migration/05-roadmap.md',
      scope: gateFixScope(gate, failing),
      effort: 'high',
      mergePriority: 0,
      firstTask: 'the first failing item',
      branch: null,
      worktree: null,
      ui: true,
      notes: [],
    });
  }
  return false;
};

// ---------------------------------------------------------------- phases

const pool = async <T>(engine: Engine, items: readonly T[], limit: number, run: (item: T) => Promise<void>): Promise<void> => {
  const queue = [...items];
  const worker = async (): Promise<void> => {
    for (let item = queue.shift(); item !== undefined && !stopping(engine); item = queue.shift()) await run(item);
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(limit, queue.length)) }, worker));
};

const printCutover = (engine: Engine): void => {
  log('orchestrator', 'G3 is approved. Phase 4, the production cutover, is human-gated and runs interactively, not from this script:');
  console.log(`
  cd ${engine.options.root}
  claude --model claude-opus-5-5 --effort xhigh

  Then ask: "Run WS6d-04 with me: the cutover runbook in docs/migration/08-release-and-cutover.md §5, then the monitoring in §7."
`);
};

export const runAll = async (engine: Engine): Promise<void> => {
  for (const phase of PHASES) {
    if (stopping(engine)) return;
    if (engine.store.state.gates[phase.gate]) continue;
    log('orchestrator', `Phase ${phase.id}: ${phase.title}`);
    for (const step of phase.steps) {
      await pool(engine, step.map(findUnit), engine.options.maxParallel, (unit) => runUnitSafely(engine, unit));
      if (stopping(engine)) return;
      const unfinished = step.filter((id) => engine.store.unit(id, engine.options.maxIterations).status !== 'done');
      if (unfinished.length) {
        log('orchestrator', `Not finished: ${unfinished.join(', ')}. Re-run to continue.`);
        return;
      }
    }
    if (!(await runGate(engine, phase.gate))) return;
  }
  printCutover(engine);
};
