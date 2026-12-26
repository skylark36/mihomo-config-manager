## Why

The hosted `/mcp` endpoint duplicates the `/api/*` surface and adds a second credential (`MCP_TOKEN`) and a project-local registration (`.pi/mcp.json`) to maintain. Agents already have the `mihomo-manager` skill, which can drive the existing REST API directly with curl. Dropping MCP removes one public write surface, one credential to rotate, and one code path to keep in sync with the API handlers.

## What Changes

- **BREAKING**: remove the hosted MCP endpoint (`functions/mcp.ts`) and its `MCP_TOKEN` credential.
- Remove the project-local MCP registration (`.pi/mcp.json`).
- Rewrite the `mihomo-manager` skill to operate through the existing `/api/*` REST endpoints with curl and `MIHOMO_ADMIN_TOKEN`, keeping the validate → save → preview workflow and merge semantics.
- Update `README.md` and `AGENTS.md` to drop MCP instructions and describe REST-based agent access.
- Sync the `agent-config-access` spec: replace MCP endpoint/tool/registration requirements with REST-surface and skill-guidance requirements.

## Capabilities

### Modified Capabilities

- `agent-config-access`: agent access now runs over the existing authenticated REST API guided by the project skill, with no `/mcp` endpoint, no `MCP_TOKEN`, and no `.pi/mcp.json` registration.

## Impact

- **Removed files**: `functions/mcp.ts`, `.pi/mcp.json`.
- **Changed files**: `.agents/skills/mihomo-manager/SKILL.md`, `README.md`, `AGENTS.md`, `openspec/specs/agent-config-access/spec.md`.
- **Runtime requirement removed**: `MCP_TOKEN` no longer needs to be set on the Pages deployment or in `.dev.vars`.
- **Unaffected**: `/api/*` behavior and auth, `/sub/*`, `/snippet/*`, the KV schema, and the frontend.
