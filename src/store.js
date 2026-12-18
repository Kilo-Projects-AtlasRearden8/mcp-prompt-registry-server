import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const DATA_DIR = process.env.PROMPT_REGISTRY_DATA_DIR || join(process.cwd(), 'data');
const PROMPTS_FILE = join(DATA_DIR, 'prompts.json');

export class PromptStore {
  constructor(file = PROMPTS_FILE) {
    this.file = file;
    this._ready = null;
  }

  async _init() {
    if (this._ready) return this._ready;
    this._ready = (async () => {
      await mkdir(dirname(this.file), { recursive: true });
      try {
        await readFile(this.file, 'utf8');
      } catch (err) {
        if (err.code === 'ENOENT') {
          await writeFile(this.file, JSON.stringify([], null, 2));
        } else {
          throw err;
        }
      }
    })();
    return this._ready;
  }

  async _read() {
    await this._init();
    const text = await readFile(this.file, 'utf8');
    return JSON.parse(text || '[]');
  }

  async _write(prompts) {
    await this._init();
    await writeFile(this.file, JSON.stringify(prompts, null, 2));
  }

  async list() {
    const prompts = await this._read();
    return prompts.map(({ id, title, tags, updatedAt, endpoint }) => ({
      id, title, tags, updatedAt, endpoint
    }));
  }

  async get(id) {
    const prompts = await this._read();
    return prompts.find(p => p.id === id) || null;
  }

  async add(prompt) {
    const prompts = await this._read();
    const id = prompt.id || crypto.randomUUID();
    if (prompts.some(p => p.id === id)) {
      throw new Error(`Prompt ${id} already exists`);
    }
    const now = new Date().toISOString();
    const entry = {
      id,
      title: prompt.title || '',
      content: prompt.content || '',
      tags: Array.isArray(prompt.tags) ? prompt.tags : [],
      endpoint: prompt.endpoint || null,
      createdAt: now,
      updatedAt: now
    };
    prompts.push(entry);
    await this._write(prompts);
    return entry;
  }

  async import(shared) {
    if (!shared || !shared.title || !shared.content) {
      throw new Error('Shared prompt must include title and content');
    }
    const id = shared.id || crypto.randomUUID();
    const now = new Date().toISOString();
    const entry = {
      id,
      title: shared.title,
      content: shared.content,
      tags: Array.isArray(shared.tags) ? shared.tags : [],
      endpoint: shared.endpoint || null,
      createdAt: now,
      updatedAt: now
    };
    const prompts = await this._read();
    if (prompts.some(p => p.id === id)) {
      throw new Error(`Prompt ${id} already exists`);
    }
    prompts.push(entry);
    await this._write(prompts);
    return entry;
  }

  async update(id, changes) {
    const prompts = await this._read();
    const idx = prompts.findIndex(p => p.id === id);
    if (idx === -1) return null;
    const entry = {
      ...prompts[idx],
      ...changes,
      id,
      updatedAt: new Date().toISOString()
    };
    prompts[idx] = entry;
    await this._write(prompts);
    return entry;
  }

  async delete(id) {
    const prompts = await this._read();
    const filtered = prompts.filter(p => p.id !== id);
    if (filtered.length === prompts.length) return false;
    await this._write(filtered);
    return true;
  }

  async search(q) {
    const prompts = await this._read();
    const term = (q || '').toLowerCase();
    if (!term) return prompts;
    return prompts.filter(p =>
      p.title.toLowerCase().includes(term) ||
      p.content.toLowerCase().includes(term) ||
      (p.tags || []).some(t => t.toLowerCase().includes(term))
    );
  }
}

export const defaultStore = new PromptStore();
export default defaultStore;
