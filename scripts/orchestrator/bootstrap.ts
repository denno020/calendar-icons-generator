// One-off git setup before WS0, after the human confirms:
// 1. archive the whole working tree (Astro WIP + planning docs) on archive/astro-wip, so nothing is lost;
// 2. cut migration/main from main and commit the docs, CONTEXT.md and this orchestrator onto it.
// The integrator then removes the committed Astro starter as part of WS0-01.

import { ARCHIVE_BRANCH, INTEGRATION_BRANCH } from './plan.ts';
import { branchExists, currentBranch, git, isClean, pathExistsAt } from './git.ts';
import { log } from './terminal.ts';
import type { Terminal } from './terminal.ts';

const KEEP_PATHS = ['docs', 'CONTEXT.md', 'scripts/orchestrator'];

const ARCHIVE_MESSAGE = `Archive the Astro WIP before the Vite+ migration

The Astro rewrite is replaced by a Vite+ and Cloudflare app (ADR-001).
This commit keeps the uncommitted WIP and the planning docs exactly as
they were, so nothing is lost when migration/main starts clean.`;

const MIGRATION_MESSAGE = `Add the migration plan, domain context and orchestrator

docs/migration is the plan the agents work from, CONTEXT.md is the
domain glossary, and scripts/orchestrator runs the phases and gates.
Copied from ${ARCHIVE_BRANCH}; the Astro WIP itself stays there.`;

export type BootstrapResult = 'ready' | 'declined';

export const bootstrap = async (root: string, terminal: Terminal): Promise<BootstrapResult> => {
  if (await branchExists(root, INTEGRATION_BRANCH)) return 'ready';

  const branch = await currentBranch(root);
  if (branch !== 'main') throw new Error(`Bootstrap expects the main checkout to be on main, but it is on ${branch}.`);
  if (await branchExists(root, ARCHIVE_BRANCH)) {
    throw new Error(`${ARCHIVE_BRANCH} already exists but ${INTEGRATION_BRANCH} doesn't. Sort this out by hand, then re-run.`);
  }

  const status = await git(root, 'status', '--short');
  log('bootstrap', 'Working tree to archive:');
  console.log(status || '  (clean)');
  log('bootstrap', `1. Commit everything above to a new branch ${ARCHIVE_BRANCH}. Nothing is deleted.`);
  log('bootstrap', `2. Create ${INTEGRATION_BRANCH} from main and commit ${KEEP_PATHS.join(', ')} onto it.`);
  log('bootstrap', `3. Leave this checkout on ${INTEGRATION_BRANCH}, where WS0 starts.`);

  if (!(await terminal.confirm('Go ahead with the bootstrap?'))) return 'declined';

  await git(root, 'switch', '-c', ARCHIVE_BRANCH);
  await git(root, 'add', '-A');
  if (!(await isClean(root))) await git(root, 'commit', '-m', ARCHIVE_MESSAGE);

  await git(root, 'switch', '-c', INTEGRATION_BRANCH, 'main');
  const keep: string[] = [];
  for (const path of KEEP_PATHS) if (await pathExistsAt(root, ARCHIVE_BRANCH, path)) keep.push(path);
  await git(root, 'checkout', ARCHIVE_BRANCH, '--', ...keep);
  await git(root, 'commit', '-m', MIGRATION_MESSAGE);

  log('bootstrap', `Done. ${INTEGRATION_BRANCH} is checked out; the WIP is safe on ${ARCHIVE_BRANCH}.`);
  return 'ready';
};
