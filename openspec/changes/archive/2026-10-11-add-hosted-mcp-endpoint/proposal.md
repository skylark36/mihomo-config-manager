## Why

The stdio MCP server merged in the previous change requires every machine to run a local Node process and export `MIHOMO_BASE_URL` + `MIHOMO_ADMIN_TOKEN` before the agent can reach the deployed site. Because pi does not interpolate `${VAR}` inside a server's `url` (only `headers` and `env` go through value resolution), the target origin can never be supplied purely by environment in URL mode either. The result is per-machine setup for what is really a shared, hosted service. Since the site already runs the configuration API on Cloudflare Pages, the same tool surface can be served from the deployment as a stateless HTTP endpoint, giving clients a single URL.

## What Changes

- Add a **stateless streamable HTTP MCP endpoint** at `functions/mcp.ts` served from the deployed site (`POST /mcp`, `GET` → 405, `DELETE` → 204), exposing the same twelve tools as before.
- Authenticate `/mcp` with a **dedicated `MCP_TOKEN`** (separate from `ADMIN_TOKEN`), so an MCP credential leak does not grant full admin access. `/mcp` sits outside the `/api/*` matcher, so the endpoint MUST enforce this itself.
- Execute tool calls **in-process by importing the existing `/api/*` and `/sub/*` handlers**, so record-shape validation and merge semantics stay in one place and no self-fetch hop is introduced.
- **BREAKING (for local setups)**: remove `mcp/mihomo-manager-server.mjs` and repoint `.pi/mcp.json` at the hosted URL with an `Authorization: Bearer ${MCP_TOKEN}` header. The stdio transport is dropped in favour of the single hosted form.
- Update the `mihomo-manager` skill and README to document the hosted endpoint, `MCP_TOKEN`, and the local-development flow.

## Capabilities

### New Capabilities

<!-- None: this changes the transport of an existing capability rather than adding a capability. -->

### Modified Capabilities

- `agent-config-access`: the transport changes from a local stdio process to a hosted, stateless streamable HTTP endpoint; target configuration changes from environment-driven `MIHOMO_BASE_URL` to a literal endpoint URL plus a dedicated `MCP_TOKEN`; project-local registration changes from a `command` entry to a `url` entry.

## Impact

- **New file**: `functions/mcp.ts` (endpoint, tool registry, JSON-RPC handling, `MCP_TOKEN` auth).
- **Removed file**: `mcp/mihomo-manager-server.mjs` (stdio server from the previous change).
- **Changed files**: `.pi/mcp.json` (stdio → URL form), `.agents/skills/mihomo-manager/SKILL.md`, `README.md`.
- **New runtime requirement**: the `MCP_TOKEN` environment variable on the Pages deployment (and `.dev.vars` for local `wrangler pages dev`). No new dependencies; the endpoint reuses the repo's `yaml` package and the existing handlers.
- **Unaffected**: `/api/*` behavior and auth, `/sub/*`, the KV schema, and the frontend.
- **Security note**: `/mcp` is a public write endpoint. It is a thin, authenticated wrapper over the same operations the UI already performs, and it grants no capability beyond `ADMIN_TOKEN` except that it is separately revocable.
