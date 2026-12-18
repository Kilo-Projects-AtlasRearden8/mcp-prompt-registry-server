# MCP Prompt Registry Server

An MCP server for discovering and sharing prompts across teams and chats, with a JSON API and configurable OpenAI-compatible / Ollama endpoints. Built and published by **Asdale Dynamics, LLC** — beginner-friendly AI tools for nurses, authors, small-business owners, and anyone learning AI "like a friend would."

Never lose a good prompt again: store prompts locally, tag them, search them, update them, and share them as portable JSON snippets across conversations.

## Features

- **Prompt registry** — add, list, get, update, delete, and search prompts stored in a local JSON file
- **MCP server** — stdio transport with `list_prompts`, `get_prompt`, `add_prompt`, `update_prompt`, `delete_prompt`, `search_prompts`, `share_prompt`, `get_config`, and `set_endpoint` tools, plus a `config://endpoints` resource
- **JSON API** — RESTful HTTP API at `:3333` for scripts, dashboards, and web chats
- **Configurable LLM endpoints** — Ollama and any OpenAI-compatible endpoint, configurable per prompt or globally
- **Local-first** — your prompts stay on your machine; no cloud account required
- **Tested** — 17 automated tests, run offline with `npm test`
- **MIT licensed** — Copyright (c) 2026 Asdale Dynamics, LLC

## Usage

Install and run the MCP server (stdio transport, for MCP clients such as Claude Desktop, VS Code, or Cursor):

```bash
npm install
npm start
```

Run the standalone JSON API (useful from web apps, scripts, or chat UIs):

```bash
npm run api
# API now listening on http://localhost:3333
```

Copy-paste API examples:

```bash
# List all prompts
curl http://localhost:3333/prompts

# Add a prompt
curl -X POST http://localhost:3333/prompts \
  -H 'Content-Type: application/json' \
  -d '{"title":"Patient education","content":"Explain stroke signs in plain English.","tags":["nursing","healthcare"]}'

# Search prompts
curl "http://localhost:3333/prompts/search?q=stroke"

# Configure an Ollama endpoint
curl -X POST http://localhost:3333/config/endpoints/ollama \
  -H 'Content-Type: application/json' \
  -d '{"baseUrl":"http://localhost:11434/v1","model":"llama3.2","type":"ollama"}'
```

Configure endpoints via `config.json` (copy `config.example.json` to `config.json` and edit) or at runtime with the `set_endpoint` MCP tool / API. API keys stored in `config.json` are masked in API responses; never commit real keys.

Environment variables:

- `PROMPT_REGISTRY_DATA_DIR` — directory for `prompts.json` (default: `./data`)
- `PROMPT_REGISTRY_CONFIG` — path to `config.json` (default: `./config.json`)
- `PORT` — JSON API port (default: `3333`)

## Tests

```bash
npm test
```

Runs 17 offline tests covering the prompt store, configuration, and JSON API with `node --test`. No network access required.

## MCP tools

| Tool | Purpose |
|------|---------|
| `list_prompts` | List all prompts (id, title, tags, updated at) |
| `get_prompt` | Get a prompt's full content by id |
| `add_prompt` | Add a new prompt to the registry |
| `update_prompt` | Update an existing prompt |
| `delete_prompt` | Delete a prompt by id |
| `search_prompts` | Search title, content, and tags |
| `share_prompt` | Export a prompt as a shareable JSON snippet |
| `get_config` | Show configured endpoints (keys masked) |
| `set_endpoint` | Configure an Ollama or OpenAI-compatible endpoint |

## Credits

Built by **Asdale Dynamics, LLC** (Dylan Asdale, Indiana — formed October 2026), publisher of *The Massive AI Manual* and dylanasdale.github.io. Plain-English, beginner-friendly AI education and tools.

## License

MIT License. Copyright (c) 2026 Asdale Dynamics, LLC. See [LICENSE](LICENSE).
