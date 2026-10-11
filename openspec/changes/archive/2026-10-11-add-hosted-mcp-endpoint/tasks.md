## 1. Hosted Endpoint

- [x] 1.1 Create `functions/mcp.ts` with a `PagesFunction<Env>` handler for `POST`/`GET`/`DELETE`/`OPTIONS` and an `Env` type adding `MCP_TOKEN`.
- [x] 1.2 Implement `MCP_TOKEN` bearer auth: 401 for missing/wrong token, and 401 for every request when `MCP_TOKEN` is unset (fail closed).
- [x] 1.3 Handle `OPTIONS` with CORS preflight headers (the endpoint is outside the `/api/*` middleware).
- [x] 1.4 Respond `405` to `GET /mcp` and `204` to `DELETE /mcp`.
- [x] 1.5 Parse the `POST` body as JSON-RPC 2.0; return `application/json` for every message including notifications (never 202/204 on a reply-bearing request).

## 2. Tools

- [x] 2.1 Add a tool registry mirroring the previous server's twelve tools (names, descriptions, JSON Schemas unchanged): `list_fragments`, `get_fragment`, `save_fragment`, `delete_fragment`, `list_profiles`, `save_profile`, `delete_profile`, `list_snippets`, `save_snippet`, `delete_snippet`, `validate_yaml`, `preview_subscription`.
- [x] 2.2 Implement tool handlers by importing the existing `functions/api/*` and `functions/sub/[token].ts` handlers and invoking them in-process with a synthesized `Request` and context (no self-fetch).
- [x] 2.3 Implement `validate_yaml` locally with the repo's `yaml` package.
- [x] 2.4 Map non-2xx handler responses to MCP tool errors (`isError: true`) carrying the API's message, and return JSON-RPC errors for unknown methods (`-32601`) and unknown tools (`-32602`).

## 3. Client Configuration

- [x] 3.1 Delete `mcp/mihomo-manager-server.mjs`.
- [x] 3.2 Rewrite `.pi/mcp.json` to the `url` form: `https://<your-deployment>/mcp` with `headers.Authorization` = `Bearer ${MCP_TOKEN}` (origin literal; token by env reference, since pi does not interpolate `url`).
- [x] 3.3 Update `.agents/skills/mihomo-manager/SKILL.md`: hosted endpoint, `MCP_TOKEN` prerequisite, unchanged tool table/merge semantics/workflow.
- [x] 3.4 Update `README.md`: replace the stdio/`MIHOMO_BASE_URL` instructions with the hosted endpoint, required `MCP_TOKEN`, and how to set it in `.dev.vars` and the Pages project.
- [x] 3.5 Add comments to `functions/mcp.ts` (file header, auth helper, tool handlers) per project convention.

## 4. Verification

- [x] 4.1 Run `npm run build` and `npx oxlint` to confirm nothing regresses.
- [x] 4.2 Start `wrangler pages dev dist` with `MCP_TOKEN`; scripted JSON-RPC checks: `initialize`, `tools/list`, a `validate_yaml` call, and an unknown tool → assert `application/json`, non-202 for notifications, and correct error codes.
- [x] 4.3 Assert auth: unauthenticated `POST /mcp` → 401; `ADMIN_TOKEN` value → 401; correct `MCP_TOKEN` → 200.
- [x] 4.4 Assert `GET /mcp` → 405 and `DELETE /mcp` → 204.
- [x] 4.5 Confirm `.pi/mcp.json` contains no literal token value.

## 5. OpenSpec

- [x] 5.1 Sync the delta spec into `openspec/specs/agent-config-access/spec.md` (transport, auth, and registration requirements).
- [x] 5.2 Run `openspec validate --specs` and archive the change.
