import assert from 'node:assert/strict';
import { describe, it, afterEach } from 'node:test';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

describe('MCP protocol (stdio)', () => {
  let dir;
  let child;
  let buf = '';
  let lines = [];

  afterEach(() => {
    if (child) { child.kill(); child = null; }
    if (dir) { rmSync(dir, { recursive: true, force: true }); dir = null; }
    buf = ''; lines = [];
  });

  function startServer() {
    dir = mkdtempSync(join(tmpdir(), 'prompt-mcp-test-'));
    child = spawn('node', ['src/index.js'], {
      cwd: '/workspace/kilo-lab/mcp-prompt-registry-server',
      env: { ...process.env, PROMPT_REGISTRY_DATA_DIR: join(dir, 'data') }
    });
    child.stderr.on('data', () => {});
    child.stdout.on('data', (chunk) => { buf += chunk.toString(); drain(); });
  }

  function drain() {
    const parts = buf.split('\n');
    buf = parts.pop() || '';
    for (const p of parts) if (p.trim()) lines.push(p.trim());
  }

  function send(obj) {
    child.stdin.write(JSON.stringify(obj) + '\n');
  }

  function nextLine(timeoutMs = 5000) {
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('MCP timeout, lines: ' + JSON.stringify(lines))), timeoutMs);
      const iv = setInterval(() => {
        drain();
        if (lines.length > 0) {
          clearTimeout(t); clearInterval(iv);
          resolve(lines.shift());
        }
      }, 30);
    });
  }

  async function rpc(method, params = {}) {
    const id = Date.now();
    send({ jsonrpc: '2.0', id, method, params });
    const line = await nextLine();
    return JSON.parse(line);
  }

  async function notify(method, params = {}) {
    send({ jsonrpc: '2.0', method, params });
    await new Promise(r => setTimeout(r, 300));
  }

  it('initializes, lists tools, calls share_prompt and import_prompt', async () => {
    startServer();

    const init = await rpc('initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'test', version: '1' }
    });
    assert.strictEqual(init.result.serverInfo.name, '@asdale-dynamics/mcp-prompt-registry');

    await notify('initialized');

    const tools = await rpc('tools/list');
    const names = tools.result.tools.map(t => t.name);
    assert.ok(names.includes('share_prompt'));
    assert.ok(names.includes('import_prompt'));
    assert.ok(names.includes('list_prompts'));

    // add a prompt first so we can share it
    const added = await rpc('tools/call', {
      name: 'add_prompt',
      arguments: { title: 'Share me', content: 'Please share this', tags: ['demo'] }
    });
    assert.ok(added.result.content[0].text);
    const addedPrompt = JSON.parse(added.result.content[0].text);
    assert.ok(addedPrompt.id);

    // share it
    const shared = await rpc('tools/call', {
      name: 'share_prompt',
      arguments: { id: addedPrompt.id }
    });
    const shareText = shared.result.content[0].text;
    assert.ok(shareText.includes('Share me'));
    assert.ok(shareText.includes('Please share this'));
    const shareObj = JSON.parse(shareText);
    assert.strictEqual(shareObj.type, 'prompt-share');

    // import it into a fresh store (new data dir)
    // reuse same server but new prompt with different id
    const imported = await rpc('tools/call', {
      name: 'import_prompt',
      arguments: shareObj
    });
    const importedPrompt = JSON.parse(imported.result.content[0].text);
    assert.strictEqual(importedPrompt.title, 'Share me');
    assert.strictEqual(importedPrompt.content, 'Please share this');
    assert.deepStrictEqual(importedPrompt.tags, ['demo']);
    assert.notStrictEqual(importedPrompt.id, addedPrompt.id);

    // read config resource
    const res = await rpc('resources/read', { uri: 'config://endpoints' });
    assert.ok(res.result.contents[0].text.includes('ollama'));
  });
});
