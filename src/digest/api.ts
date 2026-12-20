import { Hono } from 'hono';
import { readNight } from './reader.js';

export function digestApi(runsDir: string) {
  const api = new Hono();

  api.get('/:night', (c) => {
    const digest = readNight(runsDir, c.req.param('night'));
    if (!digest) return c.notFound();

    return c.json(digest.rows);
  });

  return api;
}
