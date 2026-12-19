// Runs one headless Claude Code session (`claude -p`) and returns its structured output.
// Every stream-json line is written to the session's log file; `--follow` also prints tool calls.

import { spawn } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import { createWriteStream } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { createInterface } from 'node:readline';
import { MODEL } from './plan.ts';
import type { Effort } from './plan.ts';
import { log } from './terminal.ts';

export type ClaudeRequest = {
  label: string;
  name: string;
  cwd: string;
  prompt: string;
  effort: Effort;
  schema: Record<string, unknown>;
  systemPrompt: string;
  addDirs: readonly string[];
  permissionMode: string;
  resumeSessionId: string | null;
  maxBudgetUsd: number | null;
  logFile: string;
  follow: boolean;
  /** Called as soon as the session id is known, so a crash mid-session can still be resumed. */
  onSessionId: ((sessionId: string) => void) | null;
};

export type ClaudeOutcome =
  | { kind: 'ok'; sessionId: string | null; output: unknown; costUsd: number; denials: string[] }
  | { kind: 'limited'; sessionId: string | null; message: string; costUsd: number }
  | { kind: 'failed'; sessionId: string | null; message: string; costUsd: number };

type StreamMessage = Record<string, unknown>;

type ResultMessage = {
  type: 'result';
  subtype?: string;
  is_error?: boolean;
  session_id?: string;
  total_cost_usd?: number;
  result?: string;
  structured_output?: unknown;
  api_error_status?: number | null;
  permission_denials?: unknown[];
};

const LIMIT_PATTERN = /usage limit|rate.?limit|limit reached|too many requests|overloaded|resets? at/i;

const children = new Set<ChildProcess>();

export const runningSessions = (): number => children.size;

/** Force-quit: stop every running session. */
export const killAll = (): void => {
  for (const child of children) child.kill('SIGTERM');
};

export const buildArgs = (request: ClaudeRequest): string[] => {
  // The prompt is the positional argument, so it goes before the variadic --add-dir option.
  const args = [
    '-p',
    request.prompt,
    '--model',
    MODEL,
    '--effort',
    request.effort,
    '--output-format',
    'stream-json',
    '--verbose',
    '--json-schema',
    JSON.stringify(request.schema),
    '--permission-mode',
    request.permissionMode,
    '--permission-prompts',
    'none',
    '--append-system-prompt',
    request.systemPrompt,
  ];
  if (request.resumeSessionId) args.push('--resume', request.resumeSessionId);
  else args.push('--name', request.name);
  if (request.maxBudgetUsd !== null) args.push('--max-budget-usd', String(request.maxBudgetUsd));
  for (const dir of request.addDirs) args.push('--add-dir', dir);
  return args;
};

const parseLine = (line: string): StreamMessage | null => {
  try {
    const value: unknown = JSON.parse(line);
    return typeof value === 'object' && value !== null ? (value as StreamMessage) : null;
  } catch {
    return null;
  }
};

const describeInput = (input: unknown): string => {
  if (typeof input !== 'object' || input === null) return '';
  const record = input as Record<string, unknown>;
  const value = record['command'] ?? record['file_path'] ?? record['pattern'] ?? record['description'] ?? '';
  return String(value).replaceAll('\n', ' ').slice(0, 100);
};

const printToolCalls = (label: string, message: StreamMessage): void => {
  const inner = message['message'];
  if (typeof inner !== 'object' || inner === null) return;
  const content = (inner as Record<string, unknown>)['content'];
  if (!Array.isArray(content)) return;
  for (const block of content) {
    if (typeof block !== 'object' || block === null) continue;
    const item = block as Record<string, unknown>;
    if (item['type'] === 'tool_use') log(label, `${String(item['name'])} ${describeInput(item['input'])}`);
  }
};

const parseOutput = (result: ResultMessage): unknown => {
  if (result.structured_output !== undefined && result.structured_output !== null) return result.structured_output;
  try {
    return JSON.parse(result.result ?? '');
  } catch {
    return undefined;
  }
};

const denialNames = (denials: unknown[] | undefined): string[] =>
  (denials ?? []).map((denial) => {
    if (typeof denial !== 'object' || denial === null) return String(denial);
    const record = denial as Record<string, unknown>;
    return `${String(record['tool_name'] ?? 'tool')} ${describeInput(record['tool_input'])}`.trim();
  });

export const runClaude = async (request: ClaudeRequest): Promise<ClaudeOutcome> => {
  await mkdir(dirname(request.logFile), { recursive: true });
  const out = createWriteStream(request.logFile, { flags: 'a' });
  const seen: { sessionId: string | null; result: ResultMessage | null; stderr: string } = {
    sessionId: request.resumeSessionId,
    result: null,
    stderr: '',
  };

  const child = spawn('claude', buildArgs(request), { cwd: request.cwd, stdio: ['ignore', 'pipe', 'pipe'] });
  children.add(child);

  child.stderr.on('data', (chunk: Buffer) => {
    seen.stderr = (seen.stderr + chunk.toString()).slice(-4000);
  });

  const lines = createInterface({ input: child.stdout });
  lines.on('line', (line) => {
    out.write(`${line}\n`);
    const message = parseLine(line);
    if (!message) return;
    const id = message['session_id'];
    if (typeof id === 'string' && id !== seen.sessionId) {
      seen.sessionId = id;
      request.onSessionId?.(id);
    }
    if (message['type'] === 'result') seen.result = message as unknown as ResultMessage;
    else if (request.follow && message['type'] === 'assistant') printToolCalls(request.label, message);
  });

  const exitCode = await new Promise<number | null>((resolve) => {
    child.on('error', (error) => {
      seen.stderr += `\n${error.message}`;
      resolve(null);
    });
    child.on('close', (code) => resolve(code));
  });
  children.delete(child);
  await new Promise<void>((resolve) => out.end(resolve));

  const { result, sessionId, stderr } = seen;
  const costUsd = result?.total_cost_usd ?? 0;

  if (!result) {
    const message = `claude exited with code ${String(exitCode)}${stderr ? `: ${stderr.trim().slice(-500)}` : ''}`;
    return LIMIT_PATTERN.test(stderr)
      ? { kind: 'limited', sessionId, message, costUsd }
      : { kind: 'failed', sessionId, message, costUsd };
  }

  if (result.is_error || result.subtype !== 'success') {
    const message = `${result.subtype ?? 'error'}: ${(result.result ?? stderr).trim().slice(0, 500)}`;
    const limited =
      result.api_error_status === 429 ||
      result.api_error_status === 529 ||
      LIMIT_PATTERN.test(result.result ?? '') ||
      LIMIT_PATTERN.test(stderr);
    return limited ? { kind: 'limited', sessionId, message, costUsd } : { kind: 'failed', sessionId, message, costUsd };
  }

  return { kind: 'ok', sessionId, output: parseOutput(result), costUsd, denials: denialNames(result.permission_denials) };
};
