import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const CONFIG_FILE = process.env.PROMPT_REGISTRY_CONFIG || join(process.cwd(), 'config.json');

const DEFAULTS = {
  defaultEndpoint: 'ollama',
  endpoints: {
    ollama: {
      type: 'ollama',
      baseUrl: 'http://localhost:11434/v1',
      model: 'llama3.2',
      apiKey: null
    },
    'openai-compatible': {
      type: 'openai-compatible',
      baseUrl: 'https://api.openai.com/v1',
      model: 'gpt-4o-mini',
      apiKey: null
    }
  }
};

export class PromptConfig {
  constructor(file = CONFIG_FILE) {
    this.file = file;
  }

  async load() {
    try {
      const text = await readFile(this.file, 'utf8');
      const parsed = JSON.parse(text || '{}');
      return { ...DEFAULTS, ...parsed, endpoints: { ...DEFAULTS.endpoints, ...(parsed.endpoints || {}) } };
    } catch (err) {
      if (err.code === 'ENOENT') return { ...DEFAULTS };
      throw err;
    }
  }

  async save(cfg) {
    await writeFile(this.file, JSON.stringify(cfg, null, 2));
    return cfg;
  }

  async getEndpoint(name) {
    const cfg = await this.load();
    return cfg.endpoints && cfg.endpoints[name] ? cfg.endpoints[name] : null;
  }

  async setEndpoint(name, endpoint) {
    const cfg = await this.load();
    cfg.endpoints = { ...cfg.endpoints, [name]: { ...(cfg.endpoints[name] || {}), ...endpoint } };
    return this.save(cfg);
  }

  async listEndpoints() {
    const cfg = await this.load();
    return cfg.endpoints || {};
  }
}

export const defaultConfig = new PromptConfig();
export default defaultConfig;
