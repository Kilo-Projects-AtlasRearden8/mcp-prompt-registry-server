# MCP Prompt Registry Server

Keep track of the prompts that actually work — and share them across your chats and team.

You found a great prompt last week. It explained a health topic in plain English, or wrote a warm book blurb, or helped you build a budget. But now it's buried in a chat thread, a random text file, or a Notion page you can't find. You end up rewriting it from scratch every time.

This is a small, local-first tool that fixes that. Store your prompts in one place, tag them, search them, update them, and share them as portable JSON snippets you can drop into any chat. It's built and published by **Asdale Dynamics, LLC** — plain-English, beginner-friendly AI tools for nurses, authors, small-business owners, and anyone learning AI "like a friend would."

## What it does

- **Store prompts** — give each one a title, content, tags, and a preferred LLM endpoint
- **Search prompts** — find by title, content, or tags
- **Update and delete** — keep your prompts current as you learn what works
- **Share prompts** — export any prompt as a JSON snippet you can paste into another chat or send to a teammate
- **Import prompts** — bring a shared prompt JSON into your own registry
- **MCP server** — works with MCP clients (Claude Desktop, Cursor, VS Code) over stdio
- **JSON API** — a regular HTTP API for scripts, dashboards, or web chats
- **Configurable LLM endpoints** — Ollama and any OpenAI-compatible endpoint, set per prompt or globally
- **Local-first** — your prompts live in a JSON file on your machine. No cloud account, no tracking

## Quick start

### 1. Install

```bash
npm install
```

### 2. Run the MCP server (for MCP clients)

```bash
npm start
```

This starts the server on stdio, ready to connect to an MCP client like Claude Desktop, Cursor, or VS Code.

### 3. Run the JSON API (for scripts and web apps)

```bash
npm run api
```

The API listens at `http://localhost:3333`. Try it:

```bash
# List all your prompts
curl http://localhost:3333/prompts

# Add a new prompt
curl -X POST http://localhost:3333/prompts \
  -H 'Content-Type: application/json' \
  -d '{"title":"Stroke patient education","content":"Explain stroke warning signs (FAST) in plain English, warm tone, call 911. Education only, not medical advice.","tags":["nursing","healthcare"],"endpoint":"ollama"}'

# Search your prompts
curl "http://localhost:3333/prompts/search?q=stroke"

# Configure your Ollama endpoint
curl -X POST http://localhost:3333/config/endpoints/ollama \
  -H 'Content-Type: application/json' \
  -d '{"baseUrl":"http://localhost:11434/v1","model":"llama3.2","type":"ollama"}'

# See your configured endpoints (API keys are masked)
curl http://localhost:3333/config
```

### Environment variables

| Variable | What it does | Default |
|----------|--------------|---------|
| `PROMPT_REGISTRY_DATA_DIR` | Folder for `prompts.json` | `./data` |
| `PROMPT_REGISTRY_CONFIG` | Path to `config.json` | `./config.json` |
| `PORT` | JSON API port | `3333` |

Copy `config.example.json` to `config.json` and edit it to set your default endpoint and LLM endpoints. Never commit real API keys — they're masked in API responses and `config.json` is gitignored.

## MCP tools

| Tool | What it does |
|------|--------------|
| `list_prompts` | List all prompts (id, title, tags, updated at) |
| `get_prompt` | Get a prompt's full content by id |
| `add_prompt` | Add a new prompt |
| `update_prompt` | Update an existing prompt |
| `delete_prompt` | Delete a prompt by id |
| `search_prompts` | Search title, content, and tags |
| `share_prompt` | Export a prompt as shareable JSON |
| `import_prompt` | Import a shared prompt JSON into your registry |
| `get_config` | Show configured endpoints (keys masked) |
| `set_endpoint` | Configure an Ollama or OpenAI-compatible endpoint |

Plus one resource: `config://endpoints` — your configured LLM endpoints as JSON.

## Sample prompts included

The registry starts with four example prompts to show you what's possible:

- **Welcome to the Prompt Registry** — a plain-English style prompt ("explain like a friend would")
- **Stroke patient education handout** — nursing/healthcare, education only
- **KDP book blurb for AI beginner manual** — publishing/marketing
- **Low-energy weekly budget check-in** — ADHD-friendly productivity

## Tests

```bash
npm test
```

Runs 17 offline tests covering the prompt store, configuration, JSON API, and MCP protocol. No network access required.

## Credits

Built by **Asdale Dynamics, LLC** (Dylan Asdale, Indiana — formed October 2026), publisher of *The Massive AI Manual* and dylanasdale.github.io. Plain-English, beginner-friendly AI education and tools you can actually use.

## License

MIT License. Copyright (c) 2026 Asdale Dynamics, LLC. See [LICENSE](LICENSE).
