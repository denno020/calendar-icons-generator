// Thin, typed wrappers over the git CLI.

import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { appendFile, mkdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';

const exec = promisify(execFile);

export const git = async (cwd: string, ...args: string[]): Promise<string> => {
  const { stdout } = await exec('git', args, { cwd, maxBuffer: 64 * 1024 * 1024 });
  return stdout.trim();
};

export const gitSucceeds = async (cwd: string, ...args: string[]): Promise<boolean> => {
  try {
    await git(cwd, ...args);
    return true;
  } catch {
    return false;
  }
};

const commonDir = (cwd: string): Promise<string> => git(cwd, 'rev-parse', '--path-format=absolute', '--git-common-dir');

/** The main checkout, even when called from inside a linked worktree. */
export const mainCheckout = async (cwd: string): Promise<string> => dirname(await commonDir(cwd));

export const branchExists = (cwd: string, branch: string): Promise<boolean> =>
  gitSucceeds(cwd, 'show-ref', '--verify', '--quiet', `refs/heads/${branch}`);

export const currentBranch = (cwd: string): Promise<string> => git(cwd, 'rev-parse', '--abbrev-ref', 'HEAD');

export const isClean = async (cwd: string): Promise<boolean> => (await git(cwd, 'status', '--porcelain')) === '';

export const headOf = (cwd: string, ref = 'HEAD'): Promise<string> => git(cwd, 'rev-parse', ref);

export const commitsAhead = async (cwd: string, base: string, head: string): Promise<number> =>
  Number(await git(cwd, 'rev-list', '--count', `${base}..${head}`));

export const isAncestor = (cwd: string, ancestor: string, descendant: string): Promise<boolean> =>
  gitSucceeds(cwd, 'merge-base', '--is-ancestor', ancestor, descendant);

export const pathExistsAt = (cwd: string, ref: string, path: string): Promise<boolean> =>
  gitSucceeds(cwd, 'cat-file', '-e', `${ref}:${path}`);

/** Adds a worktree for `branch`, creating the branch from `base` if it doesn't exist yet. */
export const ensureWorktree = async (root: string, path: string, branch: string, base: string): Promise<void> => {
  if (existsSync(path)) return;
  await mkdir(dirname(path), { recursive: true });
  if (await branchExists(root, branch)) await git(root, 'worktree', 'add', path, branch);
  else await git(root, 'worktree', 'add', '-b', branch, path, base);
};

/** Ignores a path in every worktree without touching .gitignore (uses .git/info/exclude). */
export const excludeLocally = async (root: string, pattern: string): Promise<void> => {
  const file = join(await commonDir(root), 'info', 'exclude');
  await mkdir(dirname(file), { recursive: true });
  const current = existsSync(file) ? await readFile(file, 'utf8') : '';
  if (current.split('\n').includes(pattern)) return;
  await appendFile(file, `${current.endsWith('\n') || current === '' ? '' : '\n'}${pattern}\n`);
};
