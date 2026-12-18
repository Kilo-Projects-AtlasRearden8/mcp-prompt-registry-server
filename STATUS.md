STATUS
======

What was built
--------------
MCP Prompt Registry Server — an MCP server (stdio transport) plus a standalone JSON API for discovering, storing, searching, updating, sharing, and importing prompts across teams and chats. Built for Asdale Dynamics, LLC (Dylan Asdale), MIT licensed.

Components:
- src/index.js — MCP server on stdio: list_prompts, get_prompt, add_prompt, update_prompt, delete_prompt, search_prompts, share_prompt, import_prompt, get_config, set_endpoint tools; config://endpoints resource
- src/api.js — Express JSON API: GET/POST/PUT/DELETE /prompts/:id, GET /prompts/search, GET/POST /config
- src/api-cli.js — starts the JSON API (default port 3333)
- src/store.js — local JSON-file prompt store (data/prompts.json), with add/import/update/delete/search
- src/config.js — endpoint configuration (config.json), defaults for Ollama and OpenAI-compatible endpoints
- data/prompts.json — four sample prompts (nursing education, KDP book blurb, budgeting, welcome)
- config.example.json — endpoint config template (no secrets)
- tests/ — 18 automated tests (store, config, API, MCP protocol), run offline with node --test
- package.json — npm start (MCP), npm run api (JSON API), npm test

How to run
----------
```bash
npm install
npm start          # MCP server on stdio (for MCP clients: Claude Desktop, Cursor, VS Code)
npm run api        # JSON API on http://localhost:3333
npm test           # offline test suite
```

Example API calls:
```bash
curl http://localhost:3333/prompts
curl -X POST http://localhost:3333/prompts -H 'Content-Type: application/json' -d '{"title":"X","content":"Y"}'
curl "http://localhost:3333/prompts/search?q=stroke"
curl http://localhost:3333/config
```

Environment variables:
- `PROMPT_REGISTRY_DATA_DIR` — folder for prompts.json (default: ./data)
- `PROMPT_REGISTRY_CONFIG` — path to config.json (default: ./config.json)
- `PORT` — JSON API port (default: 3333)

Verification results
--------------------
- `node --check` on all source files: OK
- `npm test`: 18/18 tests pass, 0 fail (offline, node --test)
  - PromptStore: 7 tests (add, get, update, delete, search, duplicates, empty)
  - PromptConfig: 4 tests (defaults, merge, set endpoint, list)
  - JSON API: 6 tests (list, create, reject missing fields, get/update/delete, search, masked config)
  - MCP protocol (stdio): 1 end-to-end test (initialize, tools/list, tools/call share_prompt + import_prompt, resources/read)
- JSON API smoke test: list, create, search, config endpoints all return expected responses (API keys masked)
- MCP server (`src/index.js`): initialize handshake, tools/list, tools/call, resources/read all verified over stdio
- No secrets, API keys, or personal data in any committed file (test fixtures use obviously-fake values like test-key-123)
- No .github/workflows directory; no stubs, TODOs, or placeholder content
- LICENSE: MIT, copyright line exactly "Copyright (c) 2026 Asdale Dynamics, LLC"
- README credits Asdale Dynamics, LLC and includes a Usage section with copy-paste commands
- Tone: warm, beginner-friendly, plain English ("explain like a friend would"), step-by-step usage

Known gaps
----------
- The MCP server stores and routes endpoint configuration; it does not itself make LLM completion calls — clients use the configured endpoints directly
- config.json is gitignored (runtime config may contain API keys); seed prompts live in committed data/prompts.json
- No end-to-end test against a live MCP client application (Claude Desktop, Cursor, VS Code) — verified via stdio protocol handshake instead
- Git initialized and committed locally; no remote repository created and nothing pushed
