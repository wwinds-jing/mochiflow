import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

describe('@mochiflow/api health endpoint', () => {
  it('returns status ok and engine schema version', async () => {
    const app = createApp();
    const res = await app.request('/health');

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({
      status: 'ok',
      service: 'mochiflow-api',
      engineSchemaVersion: 1,
    });
  });
});
