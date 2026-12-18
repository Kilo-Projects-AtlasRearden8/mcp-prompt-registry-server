#!/usr/bin/env node
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  ListToolsRequestSchema,
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema
} from '@modelcontextprotocol/sdk/types.js';
import store from './store.js';
import config from './config.js';

const server = new Server(
  {
    name: '@asdale-dynamics/mcp-prompt-registry',
    version: '1.0.0'
  },
  {
    capabilities: {
      tools: {},
      resources: {}
    }
  }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'list_prompts',
      description: 'List all stored prompts with their ids, titles, and tags.',
      inputSchema: { type: 'object', properties: {} }
    },
    {
      name: 'get_prompt',
      description: 'Get the full content of a stored prompt by id.',
      inputSchema: {
        type: 'object',
        properties: { id: { type: 'string', description: 'Prompt id' } },
        required: ['id']
      }
    },
    {
      name: 'add_prompt',
      description: 'Add a new prompt to the registry.',
      inputSchema: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Optional custom id (auto-generated if omitted)' },
          title: { type: 'string', description: 'Prompt title' },
          content: { type: 'string', description: 'Prompt content' },
          tags: { type: 'array', items: { type: 'string' }, description: 'Tags for discovery' },
          endpoint: { type: 'string', description: 'Preferred endpoint name (e.g. ollama, openai-compatible)' }
        },
        required: ['title', 'content']
      }
    },
    {
      name: 'update_prompt',
      description: 'Update an existing prompt by id.',
      inputSchema: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Prompt id' },
          title: { type: 'string' },
          content: { type: 'string' },
          tags: { type: 'array', items: { type: 'string' } },
          endpoint: { type: 'string' }
        },
        required: ['id']
      }
    },
    {
      name: 'delete_prompt',
      description: 'Delete a prompt by id.',
      inputSchema: {
        type: 'object',
        properties: { id: { type: 'string', description: 'Prompt id' } },
        required: ['id']
      }
    },
    {
      name: 'search_prompts',
      description: 'Search prompts by title, content, or tags.',
      inputSchema: {
        type: 'object',
        properties: { q: { type: 'string', description: 'Search query' } },
        required: ['q']
      }
    },
    {
      name: 'share_prompt',
      description: 'Export a prompt as a shareable JSON snippet.',
      inputSchema: {
        type: 'object',
        properties: { id: { type: 'string', description: 'Prompt id' } },
        required: ['id']
      }
    },
    {
      name: 'import_prompt',
      description: 'Import a shared prompt JSON into your registry.',
      inputSchema: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Prompt title' },
          content: { type: 'string', description: 'Prompt content' },
          tags: { type: 'array', items: { type: 'string' }, description: 'Tags for discovery' },
          endpoint: { type: 'string', description: 'Preferred endpoint name (e.g. ollama, openai-compatible)' },
          id: { type: 'string', description: 'Optional id from the shared prompt' }
        },
        required: ['title', 'content']
      }
    },
    {
      name: 'get_config',
      description: 'Show configured LLM endpoints (keys masked).',
      inputSchema: { type: 'object', properties: {} }
    },
    {
      name: 'set_endpoint',
      description: 'Configure or override an LLM endpoint (OpenAI-compatible or Ollama).',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Endpoint name (e.g. ollama, local-llm)' },
          baseUrl: { type: 'string', description: 'Endpoint base URL' },
          model: { type: 'string', description: 'Default model' },
          type: { type: 'string', description: 'ollama or openai-compatible' },
          apiKey: { type: 'string', description: 'API key if required' }
        },
        required: ['name', 'baseUrl']
      }
    }
  ]
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'list_prompts':
        return { content: [{ type: 'text', text: JSON.stringify(await store.list(), null, 2) }] };
      case 'get_prompt': {
        const prompt = await store.get(args.id);
        if (!prompt) throw new Error(`Prompt ${args.id} not found`);
        return { content: [{ type: 'text', text: JSON.stringify(prompt, null, 2) }] };
      }
      case 'add_prompt':
        return { content: [{ type: 'text', text: JSON.stringify(await store.add(args), null, 2) }] };
      case 'update_prompt': {
        const prompt = await store.update(args.id, args);
        if (!prompt) throw new Error(`Prompt ${args.id} not found`);
        return { content: [{ type: 'text', text: JSON.stringify(prompt, null, 2) }] };
      }
      case 'delete_prompt': {
        const deleted = await store.delete(args.id);
        if (!deleted) throw new Error(`Prompt ${args.id} not found`);
        return { content: [{ type: 'text', text: JSON.stringify({ ok: true, id: args.id }) }] };
      }
      case 'search_prompts':
        return { content: [{ type: 'text', text: JSON.stringify(await store.search(args.q), null, 2) }] };
      case 'share_prompt': {
        const prompt = await store.get(args.id);
        if (!prompt) throw new Error(`Prompt ${args.id} not found`);
        return {
          content: [{
            type: 'text',
            text: JSON.stringify({
              type: 'prompt-share',
              title: prompt.title,
              content: prompt.content,
              tags: prompt.tags,
              endpoint: prompt.endpoint,
              sharedAt: new Date().toISOString()
            }, null, 2)
          }]
        };
      }
      case 'import_prompt': {
        const imported = await store.import(args);
        return { content: [{ type: 'text', text: JSON.stringify(imported, null, 2) }] };
      }
      case 'get_config':
        return { content: [{ type: 'text', text: JSON.stringify(await config.load(), null, 2) }] };
      case 'set_endpoint': {
        const endpoint = await config.setEndpoint(args.name, args);
        return { content: [{ type: 'text', text: JSON.stringify(endpoint, null, 2) }] };
      }
      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (err) {
    return {
      content: [{ type: 'text', text: `Error: ${err.message}` }],
      isError: true
    };
  }
});

server.setRequestHandler(ListResourcesRequestSchema, async () => ({
  resources: [
    {
      uri: 'config://endpoints',
      name: 'LLM Endpoints',
      description: 'Configured OpenAI-compatible and Ollama endpoints',
      mimeType: 'application/json'
    }
  ]
}));

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const { uri } = request.params;
  if (uri === 'config://endpoints') {
    const cfg = await config.load();
    return {
      contents: [{
        uri,
        mimeType: 'application/json',
        text: JSON.stringify({
          defaultEndpoint: cfg.defaultEndpoint,
          endpoints: cfg.endpoints
        }, null, 2)
      }]
    };
  }
  throw new Error(`Unknown resource: ${uri}`);
});

const transport = new StdioServerTransport();
await server.connect(transport);

process.on('SIGINT', () => process.exit(0));
process.on('SIGTERM', () => process.exit(0));
