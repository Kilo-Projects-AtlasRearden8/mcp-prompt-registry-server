import assert from 'node:assert/strict';
import { describe, it, afterEach } from 'node:test';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PromptStore } from '../src/store.js';

function tempStore() {
  const dir = mkdtempSync(join(tmpdir(), 'prompt-registry-test-'));
  const file = join(dir, 'prompts.json');
  return { store: new PromptStore(file), dir, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

describe('PromptStore', () => {
  it('starts empty', async () => {
    const { store, cleanup } = tempStore();
    try {
      assert.deepStrictEqual(await store.list(), []);
    } finally { cleanup(); }
  });

  it('adds and lists prompts', async () => {
    const { store, cleanup } = tempStore();
    try {
      const added = await store.add({ title: 'Hello', content: 'Say hi', tags: ['greeting'] });
      assert.ok(added.id);
      assert.strictEqual(added.title, 'Hello');
      assert.strictEqual(added.updatedAt, added.createdAt);
      const list = await store.list();
      assert.strictEqual(list.length, 1);
      assert.strictEqual(list[0].id, added.id);
    } finally { cleanup(); }
  });

  it('gets a prompt by id', async () => {
    const { store, cleanup } = tempStore();
    try {
      const added = await store.add({ id: 'custom-1', title: 'T', content: 'C' });
      const got = await store.get('custom-1');
      assert.deepStrictEqual(got, added);
      assert.strictEqual(await store.get('missing'), null);
    } finally { cleanup(); }
  });

  it('rejects duplicate ids', async () => {
    const { store, cleanup } = tempStore();
    try {
      await store.add({ id: 'dup', title: 'A', content: 'B' });
      await assert.rejects(() => store.add({ id: 'dup', title: 'C', content: 'D' }), /already exists/);
    } finally { cleanup(); }
  });

  it('updates a prompt', async () => {
    const { store, cleanup } = tempStore();
    try {
      await store.add({ id: 'u1', title: 'A', content: 'B', tags: ['x'] });
      const updated = await store.update('u1', { title: 'Z', tags: ['y'] });
      assert.strictEqual(updated.title, 'Z');
      assert.deepStrictEqual(updated.tags, ['y']);
      assert.strictEqual(updated.content, 'B');
      assert.ok(updated.updatedAt >= updated.createdAt);
      assert.strictEqual(await store.update('missing', { title: 'Z' }), null);
    } finally { cleanup(); }
  });

  it('deletes a prompt', async () => {
    const { store, cleanup } = tempStore();
    try {
      await store.add({ id: 'd1', title: 'A', content: 'B' });
      assert.strictEqual(await store.delete('d1'), true);
      assert.strictEqual(await store.delete('d1'), false);
      assert.strictEqual((await store.list()).length, 0);
    } finally { cleanup(); }
  });

  it('searches by title, content, and tags', async () => {
    const { store, cleanup } = tempStore();
    try {
      await store.add({ id: 'a', title: 'Stroke education', content: 'Call 911', tags: ['nursing'] });
      await store.add({ id: 'b', title: 'Budget', content: 'Weekly check-in', tags: ['adhd'] });
      const byTitle = await store.search('stroke');
      assert.strictEqual(byTitle.length, 1);
      assert.strictEqual(byTitle[0].id, 'a');
      const byContent = await store.search('check-in');
      assert.strictEqual(byContent.length, 1);
      assert.strictEqual(byContent[0].id, 'b');
      const byTag = await store.search('adhd');
      assert.strictEqual(byTag.length, 1);
      assert.deepStrictEqual(await store.search('zzz'), []);
    } finally { cleanup(); }
  });
});
