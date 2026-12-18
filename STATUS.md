STATUS
======

What was built
--------------
MCP Prompt Registry Server — an MCP server (stdio transport) plus a standalone JSON API for discovering, storing, searching, updating, and sharing prompts across teams and chats. Built for Asdale Dynamics, LLC (Dylan Asdale), MIT licensed.

Components:
- src/index.js — MCP server: list_prompts, get_prompt, add_prompt, update_prompt, delete_prompt, search_prompts, share_prompt, get_config, set_endpoint tools; config://endpoints resource
- src/api.js — Express JSON API: GET/POST/PUT/DELETE /prompts/:id, GET /prompts/search, GET/POST /config
- src/api-cli.js — starts the JSON API (default port 3333)
- src/store.js — local JSON-file prompt store (data/prompts.json)
- src/config.js — endpoint configuration (config.json), defaults for Ollama and OpenAI-compatible endpoints
- data/prompts.json — four sample prompts (nursing education, KDP book blurb, budgeting, welcome)
- config.example.json — endpoint config template (no secrets)
- tests/ — 17 automated tests (store, config, API), run offline with node --test
- package.json — npm start (MCP), npm run api (JSON API), npm test

How to run
----------
```bash
npm install
npm start          # MCP server on stdio (for MCP clients)
npm run api        # JSON API on http://localhost:3333
npm test           # offline test suite
```

Example API calls:
```bash
curl http://localhost:3333/prompts
curl -X POST http://localhost:3333/prompts -H 'Content-Type: application/json' -d '{"title":"X","content":"Y"}'
curl "http://localhost:3333/prompts/search?q=stroke"
```

Verification results
--------------------
- `node --check` on all source files: OK
- `npm test`: 17/17 tests pass, 0 fail (offline, node --test)
- JSON API smoke test: list, create, search, config endpoints all return expected responses (keys masked)
- MCP server (`src/index.js`): loads and runs on stdio without errors
- No secrets, API keys, or personal data in any committed file
- No .github/workflows directory; no stubs, TODOs, or placeholder content
- LICENSE: MIT, copyright line exactly "Copyright (c) 2026 Asdale Dynamics, LLC"
- README credits Asdale Dynamics, LLC and includes a Usage section with copy-paste commands

Known gaps
----------
- The MCP server was started and exercised on stdio, but no full end-to-end handshake against a live MCP client (Claude Desktop, Cursor, etc.) was performed in this session
- This server stores and routes endpoint configuration; it does not itself make LLM completion calls — clients use the configured endpoints directly
- config.json is gitignored (runtime config may contain API keys); seed prompts live in committed data/prompts.json
- Git initialized and committed locally; no remote repository created and nothing pushed
