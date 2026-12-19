// Migration orchestrator. Runs the whole plan in docs/migration with Opus 5.5 sessions, pausing for you at every gate.
//
//   node scripts/orchestrator/orchestrate.ts            run (or resume) everything
//   node scripts/orchestrator/orchestrate.ts doctor     check prerequisites and the claude flags
//   node scripts/orchestrator/orchestrate.ts status     where every unit and gate is
//   node scripts/orchestrator/orchestrate.ts plan       the phases and units; --unit WS1 prints its first prompt
//
// See scripts/orchestrator/README.md.

import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, promisify } from 'node:util';
import { bootstrap } from './bootstrap.ts';
import { killAll, runClaude } from './claude.ts';
import { createEngine, runAll, stop } from './engine.ts';
import type { Engine, Options } from './engine.ts';
import { branchExists, currentBranch, excludeLocally, mainCheckout } from './git.ts';
import { INTEGRATION_BRANCH, MODEL, PHASES, UNITS, findUnit } from './plan.ts';
import { LEAD_SCHEMA, SYSTEM_PROMPT, asLeadReport, integratorPrompt, leadPrompt } from './prompts.ts';
import { openStore } from './state.ts';
import type { Store } from './state.ts';
import { createTerminal, log, setEventsFile } from './terminal.ts';

const exec = promisify(execFile);

const HELP = `Usage: node scripts/orchestrator/orchestrate.ts [run|doctor|status|plan] [options]

Options:
  --max-parallel <n>      sessions that work at the same time (default 4)
  --max-iterations <n>    sessions per unit before it asks you to allow more (default 40)
  --retry-minutes <n>     wait after a usage limit before resuming (default 20)
  --permission-mode <m>   claude permission mode: auto | acceptEdits | bypassPermissions (default auto)
  --max-budget-usd <n>    per-session spend cap passed to claude (default: none)
  --legacy <path>         the legacy Next.js repo (default $LEGACY_REPO or the path in the plan)
  --worktrees <path>      where workstream worktrees go (default ../cig-worktrees)
  --follow                print every tool call from every session
  --push                  push ${INTEGRATION_BRANCH} to origin after each merge (off by default)
  --unit <id>             with "plan": print that unit's first prompt
  -h, --help              this help`;

const DEFAULT_LEGACY = '/Users/denno/Developer/Code/calendar-icons-generator-nextjs';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    'max-parallel': { type: 'string', default: '4' },
    'max-iterations': { type: 'string', default: '40' },
    'retry-minutes': { type: 'string', default: '20' },
    'permission-mode': { type: 'string', default: 'auto' },
    'max-budget-usd': { type: 'string' },
    legacy: { type: 'string' },
    worktrees: { type: 'string' },
    follow: { type: 'boolean', default: false },
    push: { type: 'boolean', default: false },
    unit: { type: 'string' },
    help: { type: 'boolean', short: 'h', default: false },
  },
});

const positiveInt = (name: string, raw: string): number => {
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1) throw new Error(`--${name} must be a positive integer, got "${raw}"`);
  return value;
};

const buildOptions = async (): Promise<Options> => {
  const root = await mainCheckout(dirname(fileURLToPath(import.meta.url)));
  const budget = values['max-budget-usd'];
  return {
    root,
    worktreeRoot: resolve(root, values.worktrees ?? '../cig-worktrees'),
    legacyRepo: resolve(values.legacy ?? process.env['LEGACY_REPO'] ?? DEFAULT_LEGACY),
    stateDir: join(root, '.orchestrator'),
    maxParallel: positiveInt('max-parallel', values['max-parallel']),
    maxIterations: positiveInt('max-iterations', values['max-iterations']),
    retryMinutes: positiveInt('retry-minutes', values['retry-minutes']),
    permissionMode: values['permission-mode'],
    maxBudgetUsd: budget === undefined ? null : Number(budget),
    follow: values.follow,
    push: values.push,
  };
};

// ---------------------------------------------------------------- status

const cwdOf = (options: Options, unitId: string): string => {
  const unit = UNITS.find((candidate) => candidate.id === unitId);
  return unit?.worktree ? join(options.worktreeRoot, unit.worktree) : options.root;
};

const printStatus = (options: Options, store: Store): void => {
  const { state } = store;
  console.log('\nGates');
  for (const phase of PHASES) {
    const approval = state.gates[phase.gate];
    console.log(`  ${phase.gate}  ${approval ? `approved ${approval.approvedAt.slice(0, 16)}${approval.note ? `: ${approval.note}` : ''}` : 'not approved'}`);
  }
  console.log('\nUnits');
  const ids = [...UNITS.map((unit) => unit.id), ...Object.keys(state.units).filter((id) => !UNITS.some((unit) => unit.id === id))];
  let total = state.otherCostUsd;
  for (const id of ids) {
    const unit = state.units[id];
    if (!unit) {
      console.log(`  ${id.padEnd(9)} pending`);
      continue;
    }
    total += unit.costUsd;
    const extra = unit.awaitingReview ? ' (in review)' : unit.pendingQuestions.length ? ' (has questions for you)' : '';
    console.log(`  ${id.padEnd(9)} ${`${unit.status}${extra}`.padEnd(28)} ${String(unit.iterations).padStart(3)} sessions  $${unit.costUsd.toFixed(2).padStart(8)}  ${unit.lastSummary.slice(0, 70)}`);
    if (unit.sessionId && unit.status !== 'done') console.log(`  ${''.padEnd(9)} inspect: cd ${cwdOf(options, id)} && claude --resume ${unit.sessionId}`);
  }
  console.log(`\nReviews: ${state.reviews.length}   Notional API cost so far: $${total.toFixed(2)} (list prices; a subscription bills usage instead)\n`);
};

// ---------------------------------------------------------------- doctor

const version = async (command: string, args: string[] = ['--version']): Promise<string | null> => {
  try {
    const { stdout } = await exec(command, args);
    return stdout.trim().split('\n')[0] ?? '';
  } catch {
    return null;
  }
};

const doctor = async (options: Options): Promise<boolean> => {
  let ok = true;
  const check = (label: string, pass: boolean, detail: string, required = true): void => {
    console.log(`${pass ? 'ok  ' : required ? 'FAIL' : 'warn'}  ${label}: ${detail}`);
    if (!pass && required) ok = false;
  };

  const [major = 0, minor = 0] = process.versions.node.split('.').map(Number);
  check('node', major > 22 || (major === 22 && minor >= 18), `${process.versions.node} (needs 22.18+ for type stripping)`);
  const claude = await version('claude');
  check('claude', claude !== null, claude ?? 'not on PATH');
  check('git', (await version('git')) !== null, (await version('git')) ?? 'not on PATH');
  const pnpm = await version('pnpm');
  check('pnpm', pnpm !== null, pnpm ?? 'not on PATH (WS0 sets the project up with pnpm)', false);
  const cf = await version('cf');
  check('cf', cf !== null, cf ?? 'not on PATH yet (WS0-09 installs and pins it; you log in when asked)', false);
  check('legacy repo', existsSync(join(options.legacyRepo, 'package.json')), options.legacyRepo);
  const onIntegration = await branchExists(options.root, INTEGRATION_BRANCH);
  check('git state', true, onIntegration ? `${INTEGRATION_BRANCH} exists (bootstrap done); checkout is on ${await currentBranch(options.root)}` : `bootstrap pending; checkout is on ${await currentBranch(options.root)}`);

  if (claude !== null) {
    log('doctor', `probing a short ${MODEL} session with --permission-mode ${options.permissionMode} and a JSON schema…`);
    const outcome = await runClaude({
      label: 'doctor',
      name: 'orchestrator doctor',
      cwd: tmpdir(),
      prompt: 'This is a connectivity probe. Do not use any tools. Reply with status "done", summary "probe ok", and empty arrays.',
      effort: 'low',
      schema: LEAD_SCHEMA,
      systemPrompt: SYSTEM_PROMPT,
      addDirs: [],
      permissionMode: options.permissionMode,
      resumeSessionId: null,
      maxBudgetUsd: null,
      logFile: join(options.stateDir, 'logs', 'doctor.jsonl'),
      follow: false,
      onSessionId: null,
    });
    const passed = outcome.kind === 'ok' && asLeadReport(outcome.output)?.status === 'done';
    check('claude session', passed, outcome.kind === 'ok' ? (passed ? 'structured output works' : `unexpected output: ${JSON.stringify(outcome.output)}`) : outcome.message);
  }
  return ok;
};

// ---------------------------------------------------------------- plan

const printPlan = (options: Options): void => {
  for (const phase of PHASES) {
    console.log(`\nPhase ${phase.id}: ${phase.title} → gate ${phase.gate}`);
    phase.steps.forEach((step, index) => {
      if (phase.steps.length > 1) console.log(`  step ${index + 1}`);
      for (const id of step) {
        const unit = findUnit(id);
        const where = unit.worktree ? `${unit.branch} in ${join(options.worktreeRoot, unit.worktree)}` : `${INTEGRATION_BRANCH} in the main checkout`;
        console.log(`  ${unit.id.padEnd(6)} ${unit.kind.padEnd(10)} effort ${unit.effort.padEnd(6)} ${where}`);
      }
    });
  }
  console.log('\nPhase 4 (cutover) runs interactively with you after G3.\n');
};

const printPrompt = (options: Options, id: string): void => {
  const unit = findUnit(id);
  const cwd = unit.worktree ? join(options.worktreeRoot, unit.worktree) : options.root;
  console.log(unit.kind === 'lead' ? leadPrompt(unit, 'start', { cwd, legacyRepo: options.legacyRepo }) : integratorPrompt(unit, 'start', { root: options.root }));
};

// ---------------------------------------------------------------- run

const run = async (options: Options): Promise<number> => {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    console.error('Run this in an interactive terminal: it asks you questions and pauses at every gate.');
    return 1;
  }
  if (!existsSync(join(options.legacyRepo, 'package.json'))) {
    console.error(`Legacy repo not found at ${options.legacyRepo}. Pass --legacy <path> or set LEGACY_REPO.`);
    return 1;
  }

  const store = await openStore(options.stateDir);
  setEventsFile(join(options.stateDir, 'events.log'));

  let engine: Engine | null = null;
  let interrupts = 0;
  const onInterrupt = (): void => {
    interrupts += 1;
    if (interrupts > 1 || !engine) {
      log('orchestrator', 'Force quit.');
      killAll();
      process.exit(130);
    }
    log('orchestrator', 'Ctrl-C again to force quit.');
    stop(engine);
  };
  process.on('SIGINT', onInterrupt);

  const terminal = createTerminal(onInterrupt);
  if ((await bootstrap(options.root, terminal)) === 'declined') {
    log('orchestrator', 'Bootstrap declined; nothing changed.');
    return 0;
  }

  engine = createEngine(options, store, terminal);
  log('orchestrator', `${MODEL}, up to ${options.maxParallel} sessions at once, permission mode ${options.permissionMode}. Logs: ${join(options.stateDir, 'logs')}`);
  await runAll(engine);
  await store.save();
  printStatus(options, store);
  return 0;
};

const main = async (): Promise<number> => {
  if (values.help) {
    console.log(HELP);
    return 0;
  }
  const options = await buildOptions();
  // Keep orchestrator state out of git in every worktree, before anything writes to it or the bootstrap stages files.
  await excludeLocally(options.root, '/.orchestrator/');
  const command = positionals[0] ?? 'run';
  switch (command) {
    case 'run':
      return run(options);
    case 'status':
      printStatus(options, await openStore(options.stateDir));
      return 0;
    case 'doctor':
      return (await doctor(options)) ? 0 : 1;
    case 'plan':
      if (values.unit) printPrompt(options, values.unit);
      else printPlan(options);
      return 0;
    default:
      console.error(`Unknown command "${command}".\n\n${HELP}`);
      return 1;
  }
};

main().then(
  (code) => process.exit(code),
  (error: unknown) => {
    console.error(error instanceof Error ? (error.stack ?? error.message) : error);
    process.exit(1);
  },
);
