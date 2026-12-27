import { Hono } from 'hono';
import { ENGINE_SCHEMA_VERSION } from '@mochiflow/skill-engine';

export function createApp() {
  const app = new Hono();

  app.get('/health', (c) => {
    return c.json({
      status: 'ok',
      service: 'mochiflow-api',
      engineSchemaVersion: ENGINE_SCHEMA_VERSION,
    });
  });

  return app;
}
