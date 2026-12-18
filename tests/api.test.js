import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import supertest from 'supertest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/api.js';
import { PromptStore } from '../src/store.js';
import { PromptConfig } from '../src/config.js';

function tempApp() {
  const dir = mkdtempSync(join(tmpdir(), 'prompt-api-test-'));
  const appStore = new PromptStore(join(dir, 'prompts.json'));
  const appConfig = new PromptConfig(join(dir, 'config.json'));
  return { app: createApp({ store: appStore, config: appConfig }), dir, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

describe('JSON API', () => {
  it('lists prompts', async () => {
    const { app, cleanup } = tempApp();
    try {
      await appPost(app, { title: 'One', content: 'C1' });
      const res = await supertest(app).get('/prompts').expect(200);
      assert.strictEqual(res.body.length, 1);
    } finally { cleanup(); }
  });

  it('creates a prompt', async () => {
    const { app, cleanup } = tempApp();
    try {
      const res = await supertest(app).post('/prompts').send({ title: 'T', content: 'C', tags: ['a'] }).expect(201);
      assert.ok(res.body.id);
      assert.strictEqual(res.body.tags[0], 'a');
    } finally { cleanup(); }
  });

  it('rejects missing fields', async () => {
    const { app, cleanup } = tempApp();
    try {
      await supertest(app).post('/prompts').send({ title: 'T' }).expect(400);
    } finally { cleanup(); }
  });

  it('gets, updates, and deletes a prompt', async () => {
    const { app, cleanup } = tempApp();
    try {
      const created = await appPost(app, { title: 'T', content: 'C' });
      let res = await supertest(app).get(`/prompts/${created.body.id}`).expect(200);
      assert.strictEqual(res.body.title, 'T');

      res = await supertest(app).put(`/prompts/${created.body.id}`).send({ content: 'C2' }).expect(200);
      assert.strictEqual(res.body.content, 'C2');
      assert.strictEqual(res.body.title, 'T');

      await supertest(app).delete(`/prompts/${created.body.id}`).expect(204);
      await supertest(app).get(`/prompts/${created.body.id}`).expect(404);
      await supertest(app).delete(`/prompts/${created.body.id}`).expect(404);
    } finally { cleanup(); }
  });

  it('searches prompts', async () => {
    const { app, cleanup } = tempApp();
    try {
      await appPost(app, { title: 'Stroke education', content: 'Call 911', tags: ['nursing'] });
      await appPost(app, { title: 'Budget', content: 'Weekly check-in', tags: ['adhd'] });
      const res = await supertest(app).get('/prompts/search?q=stroke').expect(200);
      assert.strictEqual(res.body.length, 1);
      assert.strictEqual(res.body[0].title, 'Stroke education');
    } finally { cleanup(); }
  });

  it('exposes config with masked keys', async () => {
    const { app, cleanup } = tempApp();
    try {
      await appConfigSet(app, 'test-ep', { type: 'ollama', baseUrl: 'http://localhost:11434/v1', apiKey: 'test-key-123' });
      const res = await supertest(app).get('/config').expect(200);
      assert.strictEqual(res.body.endpoints['test-ep'].apiKey, '***set***');
      assert.strictEqual(res.body.endpoints['test-ep'].baseUrl, 'http://localhost:11434/v1');
    } finally { cleanup(); }
  });
});

async function appPost(app, body) {
  return supertest(app).post('/prompts').send(body);
}

async function appConfigSet(app, name, body) {
  return supertest(app).post(`/config/endpoints/${name}`).send(body);
}
