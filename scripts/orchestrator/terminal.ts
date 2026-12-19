// Terminal output and questions for the human. Questions are asked one at a time, and log lines from
// parallel sessions are held back while a question is open, so the prompt stays readable.

import { execFile } from 'node:child_process';
import { appendFile } from 'node:fs/promises';
import { createInterface } from 'node:readline/promises';

let held: string[] | null = null;
let eventsFile: string | null = null;

const clock = (): string => new Date().toTimeString().slice(0, 8);

export const setEventsFile = (path: string): void => {
  eventsFile = path;
};

export const log = (label: string, message: string): void => {
  const line = `${clock()} [${label}] ${message}`;
  if (held) held.push(line);
  else console.log(line);
  if (eventsFile) {
    appendFile(eventsFile, `${new Date().toISOString()} [${label}] ${message}\n`).catch(() => undefined);
  }
};

const hold = (): void => {
  held ??= [];
};

const release = (): void => {
  const lines = held ?? [];
  held = null;
  for (const line of lines) console.log(line);
};

const notify = (): void => {
  process.stdout.write('\u0007');
  if (process.platform === 'darwin') {
    execFile('osascript', ['-e', 'display notification "Input needed" with title "Migration orchestrator"'], () => undefined);
  }
};

export class Interrupted extends Error {
  constructor() {
    super('Interrupted');
    this.name = 'Interrupted';
  }
}

export type Terminal = {
  ask: (question: string) => Promise<string>;
  confirm: (question: string) => Promise<boolean>;
  choose: <T extends string>(question: string, options: readonly T[]) => Promise<T>;
};

export const createTerminal = (onInterrupt: () => void): Terminal => {
  let queue: Promise<unknown> = Promise.resolve();

  const serial = <T>(task: () => Promise<T>): Promise<T> => {
    const next = queue.then(task, task);
    queue = next.catch(() => undefined);
    return next;
  };

  const ask = (question: string): Promise<string> =>
    serial(async () => {
      notify();
      hold();
      const controller = new AbortController();
      const rl = createInterface({ input: process.stdin, output: process.stdout });
      rl.on('SIGINT', () => {
        controller.abort();
        onInterrupt();
      });
      try {
        return (await rl.question(`\n${question}\n> `, { signal: controller.signal })).trim();
      } catch (error) {
        if (controller.signal.aborted) throw new Interrupted();
        throw error;
      } finally {
        rl.close();
        release();
      }
    });

  const choose = async <T extends string>(question: string, options: readonly T[]): Promise<T> => {
    const labels = options.join(' / ');
    for (;;) {
      const answer = (await ask(`${question} [${labels}]`)).toLowerCase();
      const match = options.find((option) => option === answer || option.startsWith(answer));
      if (answer && match) return match;
    }
  };

  const confirm = async (question: string): Promise<boolean> => (await choose(question, ['yes', 'no'] as const)) === 'yes';

  return { ask, confirm, choose };
};
