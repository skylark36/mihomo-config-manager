## 1. MCP Server Core

- [x] 1.1 Create `mcp/mihomo-manager-server.mjs` as an ESM Node script with a line-delimited JSON-RPC reader over stdin and writer over stdout (no stdout logging).
- [x] 1.2 Implement the `initialize` handshake (protocol version, `capabilities.tools`, `serverInfo`) and the `notifications/initialized` no-op.
- [x] 1.3 Implement `tools/list` returning all tool definitions with JSON Schemas, and `tools/call` dispatch with JSON-RPC error codes for unknown methods/tools and malformed JSON.
- [x] 1.4 Add a small API client helper that reads `MIHOMO_BASE_URL` (trailing slash trimmed) and `MIHOMO_ADMIN_TOKEN`, sends `Authorization: Bearer <token>`, and returns `{ ok, status, data }` for JSON endpoints or raw text for `/sub`.

## 2. Tools

- [x] 2.1 Fragment tools: `list_fragments`, `get_fragment(id)`, `save_fragment(id, name, type, content)`, `delete_fragment(id)` against `/api/fragments`.
- [x] 2.2 Profile tools: `list_profiles`, `save_profile(id, name, token, generalFragmentId, proxyFragmentId?, ruleFragmentId?)`, `delete_profile(id)` against `/api/profiles`.
- [x] 2.3 Snippet tools: `list_snippets`, `save_snippet(id, name, content)`, `delete_snippet(id)` against `/api/snippets` (no YAML validation).
- [x] 2.4 `validate_yaml(content)` parsing locally with the repo's `yaml` package; return validity plus the parser error message when invalid.
- [x] 2.5 `preview_subscription(token)` fetching `/sub/<token>` and returning the merged YAML text; return a tool error on non-2xx.
- [x] 2.6 Return a structured error naming the missing environment variable when `MIHOMO_BASE_URL` / `MIHOMO_ADMIN_TOKEN` is unset, for every tool that needs the API.

## 3. Skill

- [x] 3.1 Create `.agents/skills/mihomo-manager/SKILL.md` with frontmatter (`name`, `description` stating what it does and when it applies).
- [x] 3.2 Document the tool list, the fragment merge semantics (general = base map; proxy = concatenated `proxies`/`proxy-groups` + merged `proxy-providers`; rule = concatenated `rules` + merged `rule-providers`), and the required env vars.
- [x] 3.3 Document the guardrail sequence: `validate_yaml` → `save_fragment` → `preview_subscription`, and list-before-delete for profiles/fragments.

## 4. Registration and Docs

- [x] 4.1 Create `.pi/mcp.json` registering the `mihomo` stdio server (`node mcp/mihomo-manager-server.mjs`) with `MIHOMO_BASE_URL` and `MIHOMO_ADMIN_TOKEN` passed through as `${...}` references.
- [x] 4.2 Add comments to the server code (file header, tool handlers, env resolution) per project convention.
- [x] 4.3 Update `README.md` with a short "Agent access (MCP)" section: required env vars, reload/registration step, and a sample read-only tool call.

## 5. Verification

- [x] 5.1 Run `node --check mcp/mihomo-manager-server.mjs` (or `node -e` import) to confirm the script parses and the tool list builds.
- [x] 5.2 Send a scripted `initialize` + `tools/list` + a credential-missing `list_fragments` over stdin and confirm a valid handshake plus a structured missing-env error.
- [x] 5.3 Confirm `.pi/mcp.json` and the skill contain no literal domain or token; confirm no leftover stdout noise breaks the protocol.
