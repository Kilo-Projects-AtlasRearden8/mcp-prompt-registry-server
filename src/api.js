import express from 'express';
import { defaultStore } from './store.js';
import { defaultConfig } from './config.js';

function maskKey(key) {
  return key ? '***set***' : null;
}

export function createApp({ store: appStore = defaultStore, config: appConfig = defaultConfig } = {}) {
  const app = express();
  app.use(express.json());

  app.get('/prompts', async (_req, res) => {
    res.json(await appStore.list());
  });

  app.get('/prompts/search', async (req, res) => {
    res.json(await appStore.search(req.query.q));
  });

  app.get('/prompts/:id', async (req, res) => {
    const prompt = await appStore.get(req.params.id);
    if (!prompt) return res.status(404).json({ error: 'prompt not found' });
    res.json(prompt);
  });

  app.post('/prompts', async (req, res) => {
    if (!req.body || !req.body.title || !req.body.content) {
      return res.status(400).json({ error: 'title and content are required' });
    }
    try {
      const prompt = await appStore.add(req.body);
      return res.status(201).json(prompt);
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
  });

  app.put('/prompts/:id', async (req, res) => {
    const prompt = await appStore.update(req.params.id, req.body);
    if (!prompt) return res.status(404).json({ error: 'prompt not found' });
    res.json(prompt);
  });

  app.delete('/prompts/:id', async (req, res) => {
    const deleted = await appStore.delete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'prompt not found' });
    res.status(204).end();
  });

  app.get('/prompts/search', async (req, res) => {
    res.json(await appStore.search(req.query.q));
  });

  app.get('/config', async (_req, res) => {
    const cfg = await appConfig.load();
    const safe = {
      defaultEndpoint: cfg.defaultEndpoint,
      endpoints: {}
    };
    for (const [name, ep] of Object.entries(cfg.endpoints || {})) {
      safe.endpoints[name] = {
        type: ep.type,
        baseUrl: ep.baseUrl,
        model: ep.model,
        apiKey: maskKey(ep.apiKey)
      };
    }
    res.json(safe);
  });

  app.post('/config/endpoints/:name', async (req, res) => {
    if (!req.body || !req.body.baseUrl) {
      return res.status(400).json({ error: 'baseUrl is required' });
    }
    try {
      const endpoint = await appConfig.setEndpoint(req.params.name, req.body);
      res.json({ ...endpoint, apiKey: maskKey(endpoint.apiKey) });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  return app;
}

export default createApp;
