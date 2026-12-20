import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { readNight } from '../src/digest/reader.js';

test('summarizes the sample night even with a malformed line', () => {
  const runsDir = fileURLToPath(new URL('../runs/', import.meta.url));
  const digest = readNight(runsDir, '2026-10-28');

  expect(digest?.badLines).toBe(1);
  expect(digest?.counts).toEqual({ ok: 10, retry: 4, fail: 1 });
  expect(digest?.rows.map((row) => row.job)).toEqual([
    'digest/render',
    'fixtures/refresh',
    'lane/sync',
    'notes/backup',
    'rig/rotate-logs',
  ]);
  expect(digest?.rows[0]?.owner).toBeNull();
  expect(digest?.rows[1]).toMatchObject({
    runs: 4,
    retries: 3,
    lastStatus: 'ok',
    lastError: 'upstream 503',
    firstAt: '2026-10-29T01:30:00+01:00',
    lastAt: '2026-10-29T01:37:00+01:00',
  });
  expect(digest?.rows[3]).toMatchObject({ failed: true, lastStatus: 'fail' });
});
