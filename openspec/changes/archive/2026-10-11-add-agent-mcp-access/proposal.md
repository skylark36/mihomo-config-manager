## Why

Today the only way to edit MIHOMO configuration is through the browser UI or hand-rolled `curl` calls against the Pages Functions API. An AI agent working in this repository has no structured, safe way to read or mutate fragments, profiles, and snippets, so it cannot reliably help compose a subscription config. Since the existing `/api/*` endpoints are already the single source of truth and already validate YAML, the smallest safe step is to expose them to agents as first-class tools instead of teaching agents to poke at KV or parse CLI output.

## What Changes

- Add a local **stdio MCP server** that wraps the existing Cloudflare Pages Functions API (`/api/fragments`, `/api/profiles`, `/api/snippets`, `/sub/<token>`) and exposes structured tools: list/get/save/delete fragments, list/save/delete profiles, list/save/delete snippets, validate YAML, and preview a compiled subscription.
- Add a **project skill** that documents when and how to use those tools, including the fragment merge semantics (general = base map, proxy/rule = array concatenation and map merge) and the "validate → save → preview" workflow.
- Register the server **project-locally** in `.pi/mcp.json`; read the production base URL and admin token from environment variables (`MIHOMO_BASE_URL`, `MIHOMO_ADMIN_TOKEN`) so no credentials or deployment-specific values are committed.
- No changes to the existing runtime API, KV schema, or frontend.

## Capabilities

### New Capabilities

- `agent-config-access`: A local agent-facing integration that exposes the mihomo-manager configuration API as structured MCP tools, with environment-driven targeting of the deployed site and a guardrail workflow (validate before save, preview after profile changes).

### Modified Capabilities

<!-- None: the existing API, auth, merge engine, and UI behavior are unchanged. -->

## Impact

- **New files**: `mcp/mihomo-manager-server.mjs` (server), `.pi/mcp.json` (project registration), `.agents/skills/mihomo-manager/SKILL.md` (usage guidance).
- **New runtime requirement**: Node.js with `fetch` (already the project baseline, Node 22) and environment variables `MIHOMO_BASE_URL` and `MIHOMO_ADMIN_TOKEN` for the operator.
- **Unaffected**: `functions/**`, `src/**`, KV key schema, `ADMIN_TOKEN` auth middleware, `/sub/<token>` merge behavior.
- **Security note**: the MCP server is local-only and holds no credentials itself; the token is supplied by the operator's environment.
