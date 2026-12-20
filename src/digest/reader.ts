import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { DigestRow, ReadNight, RunStatus } from './types.js';

type Run = {
  at: string;
  job: string;
  owner: string | null;
  status: RunStatus;
  error?: string;
};

function isRun(value: unknown): value is Run {
  if (typeof value !== 'object' || value === null) return false;

  const run = value as Record<string, unknown>;
  return (
    typeof run.at === 'string' &&
    typeof run.job === 'string' &&
    (run.owner === null || typeof run.owner === 'string') &&
    (run.status === 'ok' || run.status === 'retry' || run.status === 'fail') &&
    (run.error === undefined || typeof run.error === 'string')
  );
}

function parseRun(line: string): Run | null {
  try {
    const value: unknown = JSON.parse(line);
    return isRun(value) ? value : null;
  } catch {
    return null;
  }
}

export const readNight: ReadNight = (runsDir, night) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(night)) return null;

  let log: string;
  try {
    log = readFileSync(join(runsDir, night + '.jsonl'), 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }

  const jobs = new Map<string, DigestRow>();
  const counts = { ok: 0, retry: 0, fail: 0 };
  let badLines = 0;
  const lines = log.split(/\r?\n/);
  if (lines.at(-1) === '') lines.pop();

  for (const line of lines) {
    const run = parseRun(line);
    if (!run) {
      badLines++;
      continue;
    }

    counts[run.status]++;
    const previous = jobs.get(run.job);
    jobs.set(run.job, {
      job: run.job,
      owner: run.owner,
      runs: (previous?.runs ?? 0) + 1,
      retries: (previous?.retries ?? 0) + Number(run.status === 'retry'),
      lastStatus: run.status,
      lastError: run.error ?? previous?.lastError ?? null,
      firstAt: previous?.firstAt ?? run.at,
      lastAt: run.at,
      failed: run.status === 'fail' || (previous?.failed ?? false),
    });
  }

  const rows = [...jobs.values()].sort((a, b) => a.job.localeCompare(b.job));
  return { rows, badLines, counts };
};
