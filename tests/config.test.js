import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PromptConfig } from '../src/config.js';

function tempConfig() {
  const dir = mkdtempSync(join(tmpdir(), 'prompt-config-test-'));
  const file = join(dir, 'config.json');
  return { config: new PromptConfig(file), dir, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

describe('PromptConfig', () => {
  it('returns defaults when no config file exists', async () => {
    const { config, cleanup } = tempConfig();
    try {
      const cfg = await config.load();
      assert.strictEqual(cfg.defaultEndpoint, 'ollama');
      assert.ok(cfg.endpoints.ollama);
      assert.ok(cfg.endpoints['openai-compatible']);
      assert.strictEqual(cfg.endpoints.ollama.apiKey, null);
    } finally { cleanup(); }
  });

  it('loads and merges an existing config file', async () => {
    const { config, cleanup } = tempConfig();
    try {
      writeFileSync(config.file, JSON.stringify({ defaultEndpoint: 'custom', endpoints: { custom: { type: 'openai-compatible', baseUrl: 'http://local/v1', model: 'm1', apiKey: 'test-key-456' } } }));
      const cfg = await config.load();
      assert.strictEqual(cfg.defaultEndpoint, 'custom');
      assert.strictEqual(cfg.endpoints.custom.apiKey, 'test-key-456');
      assert.ok(cfg.endpoints.ollama);
    } finally { cleanup(); }
  });

  it('sets an endpoint and persists it', async () => {
    const { config, cleanup } = tempConfig();
    try {
      const ep = await config.setEndpoint('test-ep', { type: 'ollama', baseUrl: 'http://localhost:11434/v1', model: 'llama3.2' });
      assert.strictEqual(ep.endpoints['test-ep'].model, 'llama3.2');
      const loaded = await config.load();
      assert.strictEqual(loaded.endpoints['test-ep'].baseUrl, 'http://localhost:11434/v1');
    } finally { cleanup(); }
  });

  it('lists endpoints', async () => {
    const { config, cleanup } = tempConfig();
    try {
      const eps = await config.listEndpoints();
      assert.ok(eps.ollama);
      assert.ok(eps['openai-compatible']);
    } finally { cleanup(); }
  });
});
