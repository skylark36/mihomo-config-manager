## Context

mihomo-manager keeps all configuration in Cloudflare KV, addressed through Pages Functions endpoints: `/api/fragments`, `/api/profiles`, `/api/snippets` (all guarded by `ADMIN_TOKEN`) and the public `/sub/<token>` and `/snippet/<id>` readers. The frontend is only a view over that API. The fragment merge contract lives in `functions/sub/[token].ts`: a `general` fragment becomes the base object, `proxy` fragments concatenate `proxies`/`proxy-groups` and merge `proxy-providers`, and `rule` fragments concatenate `rules` and merge `rule-providers`.

An agent currently has two bad options for editing configuration: (a) call `curl` directly, which gives it no schema, no discoverability, and error-prone argument construction, or (b) use the Cloudflare MCP server to read/write KV, which bypasses the API's YAML validation and JSON record shape and can silently corrupt records. Neither is acceptable for routine config edits.

This change adds a local, purpose-built MCP server that speaks the existing API, plus a project skill that encodes the merge semantics and the safe change sequence. It targets the deployed Pages site, configured entirely from the environment.

## Goals / Non-Goals

**Goals:**

- Give any MCP-capable agent structured, discoverable tools for fragments, profiles, snippets, YAML validation, and subscription preview.
- Route every mutation through the existing API so validation and merge semantics stay the single source of truth.
- Keep credentials and deployment-specific values out of git: no literal domain, no literal token in any committed file.
- Add a skill that prevents the two most likely agent mistakes: saving invalid YAML, and forgetting to preview after a change.

**Non-Goals:**

- No change to the frontend, the Pages Functions, the KV key schema, or the auth middleware.
- No deployment automation (no `wrangler pages deploy`, no CI wiring) — deployment stays manual.
- No new API endpoints; the server is a thin, structured client over what already exists.
- Not attempting to support the Cloudflare KV-direct path as an alternative.

## Decisions

### Decision 1: Wrap the REST API instead of reading/writing KV

Use `fetch` against `/api/*` and `/sub/<token>` rather than the Cloudflare KV binding or the Cloudflare MCP server.

- **Why**: The API already enforces the record shape (`{id, name, type, content, lastModified}`), validates fragment YAML, and performs merges. Reusing it means the agent cannot produce a record the UI or `/sub` would choke on. KV-direct writes would need to re-implement every invariant and would drift.
- **Alternative considered**: Cloudflare MCP / direct KV. Rejected — bypasses validation, requires duplicating record-shape knowledge, and couples the tool to a specific account.

### Decision 2: stdio MCP server implemented with zero runtime dependencies

Implement the server as a single ESM file using only Node built-ins (`node:readline` or manual buffer framing for JSON-RPC over stdio) plus `fetch`, and a local YAML parse for `validate_yaml`.

- **Why**: The repo already standardizes on Node 22 (global `fetch`). Adding no dependencies keeps install friction at zero and avoids a supply-chain surface for a local dev tool. The MCP stdio protocol is small: `initialize`, `tools/list`, `tools/call` are enough.
- **Trade-off**: We hand-roll a few dozen lines of protocol framing instead of pulling `@modelcontextprotocol/sdk`. Acceptable because the surface is tiny and stable; the SDK can replace it later behind the same tool definitions if the protocol grows.
- **YAML parsing**: use the `yaml` package already in `dependencies` for `validate_yaml` (import from the repo's `node_modules`), so validation matches the API's parser exactly.

### Decision 3: Environment-only targeting

Read `MIHOMO_BASE_URL` and `MIHOMO_ADMIN_TOKEN` from `process.env` at call time.

- **Why**: The same server file then works against local Wrangler and any deployed site with no edit. Registration passes the variables through by name (`${MIHOMO_BASE_URL}`), so `.pi/mcp.json` is safe to commit.
- **Alternative considered**: Hard-code a default localhost URL. Rejected — the user targets a deployed Pages site; a silent localhost fallback would produce confusing "connection refused" or, worse, edit the wrong environment.
- **Failure mode**: If either variable is missing, tool calls return a structured error naming the missing variable, while `tools/list` still succeeds so the agent can explain the problem. (Local `validate_yaml` needs no credentials and keeps working.)

### Decision 4: One tool per user-facing operation, not one generic passthrough

Expose semantic tools (`list_fragments`, `get_fragment`, `save_fragment`, `delete_fragment`, `list_profiles`, `save_profile`, `delete_profile`, `list_snippets`, `save_snippet`, `delete_snippet`, `validate_yaml`, `preview_subscription`) with explicit JSON Schemas.

- **Why**: A generic `call_api(method, path, body)` tool would give the agent no parameter guidance and no guardrails. Semantic tools let the schema enforce required fields and let the skill reference stable tool names in the guardrail workflow.
- **Trade-off**: More definitions to maintain than a single passthrough. Worth it for correctness; the tool set mirrors the API 1:1 so it is unlikely to churn.

### Decision 5: Guardrails in the skill, not hard-coded in the server

The server stays a faithful client and does not silently pre-validate or auto-preview. The skill instructs the agent to validate before saving and preview after changes.

- **Why**: The API already rejects invalid fragment YAML with a clear message, so a server-side pre-check adds a second, potentially divergent validation path for `save_fragment`. Keeping the server honest means the agent sees exactly what the API said. `validate_yaml` exists so the agent can check locally and cheaply when it wants to.
- **Note**: `validate_yaml` reuses the same `yaml` package as the API, so the two agree in practice.

## Risks / Trade-offs

- **Token exposure through the MCP registration** → Register via environment-variable references only; the server never logs the token; error messages include the HTTP status and API body, not request headers.
- **Agent deletes a fragment/profile still referenced by a profile** → The API has no referential-integrity check, so this is pre-existing behavior. Mitigation: the skill documents list-before-delete and Preview-after-change; deletion is still possible, consistent with the UI.
- **Hand-rolled JSON-RPC framing diverges from the spec** → Keep to line-delimited JSON over stdio (the transport MCP clients use for stdio), handle only the methods the server advertises, and return proper JSON-RPC error codes for malformed input. Covered by an explicit scenario.
- **Node version drift (`fetch` missing on old Node)** → Document Node 22+ in the skill and readme; `fetch` is also the repo's existing assumption for tests/tooling.
- **Stale registration if the file moves** → Registration points at `mcp/mihomo-manager-server.mjs` relative to the repo root; the skill references the same path. Moving it is a one-line change.

## Migration Plan

1. Land the server file, skill, and `.pi/mcp.json` on the feature branch. Nothing auto-runs; existing API and UI are untouched.
2. Operator sets `MIHOMO_BASE_URL` and `MIHOMO_ADMIN_TOKEN` in the shell, then reloads pi so the project MCP server connects.
3. Verify with a read-only call (`list_fragments`) before any write.
4. Rollback: remove the `.pi/mcp.json` entry (or set `enabled: false`); the server file is inert on its own, and no API or data changes are involved.

## Open Questions

- Whether to also provide a thin CLI wrapper for humans/scripts. Deferred: not required by the proposal, and the MCP path is the chosen interface. Can be added later by importing the same request helpers from the server file.
