// Persistent orchestrator state in .orchestrator/state.json, so a run can stop and resume at any point.

import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { GateId } from './plan.ts';

export type UnitStatus = 'pending' | 'running' | 'waiting' | 'done';

/** What the next session for a unit should be: a fresh one, or a resume of the current one. */
export type NextStep = { mode: 'new' | 'resume'; message: string };

export type ReviewWait = { head: string; summary: string; tasks: string[]; final: boolean };

export type UnitState = {
  status: UnitStatus;
  sessionId: string | null;
  sessions: string[];
  iterations: number;
  iterationLimit: number;
  failures: number;
  costUsd: number;
  lastSummary: string;
  next: NextStep | null;
  pendingQuestions: string[];
  awaitingReview: ReviewWait | null;
  updatedAt: string;
};

export type ReviewRecord = {
  unit: string;
  head: string;
  decision: string;
  sessionId: string | null;
  at: string;
};

export type GateApproval = { approvedAt: string; note: string };

export type State = {
  version: 1;
  gates: Partial<Record<GateId, GateApproval>>;
  units: Record<string, UnitState>;
  reviews: ReviewRecord[];
  otherCostUsd: number;
};

export type Store = {
  state: State;
  unit: (id: string, iterationLimit: number) => UnitState;
  save: () => Promise<void>;
};

const emptyState = (): State => ({ version: 1, gates: {}, units: {}, reviews: [], otherCostUsd: 0 });

const emptyUnit = (iterationLimit: number): UnitState => ({
  status: 'pending',
  sessionId: null,
  sessions: [],
  iterations: 0,
  iterationLimit,
  failures: 0,
  costUsd: 0,
  lastSummary: '',
  next: null,
  pendingQuestions: [],
  awaitingReview: null,
  updatedAt: new Date().toISOString(),
});

const isMissingFile = (error: unknown): boolean =>
  error instanceof Error && 'code' in error && error.code === 'ENOENT';

export const openStore = async (dir: string): Promise<Store> => {
  await mkdir(dir, { recursive: true });
  const file = join(dir, 'state.json');
  let state: State;
  try {
    state = JSON.parse(await readFile(file, 'utf8')) as State;
  } catch (error) {
    // A corrupt state file is never silently reset: it records which sessions to resume.
    if (!isMissingFile(error)) throw new Error(`Can't read ${file}: ${String(error)}`);
    state = emptyState();
  }

  let writing: Promise<void> = Promise.resolve();
  const save = (): Promise<void> => {
    // A failed write doesn't poison later saves.
    writing = writing.catch(() => undefined).then(async () => {
      const temp = `${file}.tmp`;
      await writeFile(temp, `${JSON.stringify(state, null, 2)}\n`);
      await rename(temp, file);
    });
    return writing;
  };

  const unit = (id: string, iterationLimit: number): UnitState => {
    const existing = state.units[id];
    if (existing) return existing;
    const created = emptyUnit(iterationLimit);
    state.units[id] = created;
    return created;
  };

  return { state, unit, save };
};

export const touch = (unit: UnitState): void => {
  unit.updatedAt = new Date().toISOString();
};
