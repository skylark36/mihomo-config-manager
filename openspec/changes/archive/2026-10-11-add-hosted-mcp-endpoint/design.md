## Context

The previous change added an stdio MCP server (`mcp/mihomo-manager-server.mjs`) that talks to the deployed Pages API over HTTP. It works, but every machine must run a local Node process and export `MIHOMO_BASE_URL`/`MIHOMO_ADMIN_TOKEN`. Two facts constrain any URL-based alternative:

1. **pi does not interpolate `${VAR}` in a server `url`.** `dist/extensions/mcp/runtime.js` passes `config.url` to the transport unchanged; only `headers` and `env` go through `resolveConfigValue`. So a hosted endpoint's origin must be a literal value in `.pi/mcp.json`, even though the token can stay an environment reference.
2. **`/mcp` is not under the `/api/*` matcher.** `functions/api/_middleware.ts` only guards `/api/*`, so a top-level `functions/mcp.ts` receives no auth from the existing middleware and must enforce its own.

The site already deploys `functions/` alongside static assets, so a new top-level function is reachable at `https://<site>/mcp` with no routing configuration.

## Goals / Non-Goals

**Goals:**

- One client config shape: a literal URL plus an environment-referenced token; no local process, no per-machine base URL.
- A credential that is separately revocable from `ADMIN_TOKEN`.
- Reuse of existing record-shape validation and merge logic; no duplicated invariants.
- Correct behavior against pi's streamable-HTTP client, including its notification and GET-stream expectations.

**Non-Goals:**

- No Durable Objects, sessions, or server-initiated streaming. The endpoint is stateless; pi tolerates this via the 405-on-GET contract.
- No OAuth. A static bearer token is the chosen model.
- No change to `/api/*`, `/sub/*`, the KV schema, or the frontend.

## Decisions

### Decision 1: Stateless streamable HTTP, JSON responses only

Implement `POST /mcp` returning `application/json`, `GET /mcp` returning 405, and `DELETE /mcp` returning 204.

- **Why**: This is the minimal contract pi's transport accepts. Reading `pi-mcp/dist/transports/streamable-http.js`: a request expecting a reply must get `application/json` or `text/event-stream` (202/204 raises `McpHttpError`), `GET` returning 405 is explicitly treated as "no server-to-client stream" and is not an error, and `Mcp-Session-Id` is optional.
- **Critical detail**: notifications (e.g. `notifications/initialized`) are *also* POSTed, and the client discards their body but still requires a non-202/204 response. So notifications must return `application/json`. This is the single most likely implementation mistake.
- **Alternative considered**: SSE responses. Rejected — adds streaming complexity for no benefit, since every tool is a short request/response and the endpoint has no server-initiated messages.

### Decision 2: Reuse handlers in-process instead of self-fetching `/api/*`

`functions/mcp.ts` imports the existing handler modules and invokes them with a synthesized `Request`/`context`, rather than issuing `fetch()` back to its own origin.

- **Why**: The user-facing requirement was "route through `/api/*` semantics", which importing achieves exactly — same code, same validation, same errors. A network self-fetch would add latency, a second auth path, and a failure mode where the deployment cannot reach itself. Importing keeps one implementation of each invariant.
- **Trade-off**: The endpoint depends on the handlers' `PagesFunction` signature, so a future signature change touches both. Acceptable: they live in the same repo and the coupling is explicit.
- **Note on `parse`**: fragment YAML validation stays inside `functions/api/fragments.ts`; the endpoint does not re-validate, so there is still exactly one validator.

### Decision 3: Dedicated `MCP_TOKEN`, fail closed

Compare `Authorization: Bearer <token>` against `env.MCP_TOKEN`; reject with 401 when it is missing or wrong, and reject everything when `MCP_TOKEN` is unset.

- **Why**: The endpoint is publicly reachable. A dedicated token means an MCP credential can be rotated or revoked without touching the admin token used by the UI, and leaking it does not silently equal full admin access.
- **Fail-closed matters**: the existing middleware in this repo has the opposite behavior — it skips auth entirely when `ADMIN_TOKEN` is unset (`if (expectedToken) { ... }`). Repeating that here would expose an unauthenticated public write endpoint, so the endpoint must reject when unconfigured.
- **Alternative considered**: reuse `ADMIN_TOKEN`. Rejected by explicit choice: fewer secrets, but no isolation or independent rotation.

### Decision 4: `/mcp` bypasses the `/api/*` middleware, and needs CORS of its own

The endpoint handles `OPTIONS` by returning the CORS preflight response itself.

- **Why**: Because it is outside the middleware matcher, it gets none of the middleware's CORS headers. MCP clients that call from a browser origin would otherwise fail preflight. Non-browser clients (pi included) are unaffected, but the headers are cheap and prevent a confusing class of failures.
- **Trade-off**: This duplicates a few header constants. Kept minimal and local to the file.

### Decision 5: Remove the stdio server rather than keep both

Delete `mcp/mihomo-manager-server.mjs` and repoint `.pi/mcp.json` at the URL.

- **Why**: Chosen explicitly by the operator to keep a single client configuration shape. Keeping both would leave two entry points that drift and two things to document.
- **Trade-off / risk**: This is a revert of already-merged, working code (master `c8623f7`). Anyone relying on the stdio server loses it. Mitigated by keeping the tool names, schemas, descriptions, and skill workflow identical, so only the transport line in `.pi/mcp.json` changes for a user. The file remains recoverable from git history if needed.

### Decision 6: Literal URL in `.pi/mcp.json`

The `url` is written literally as `https://<your-deployment>/mcp`; only the token uses `${MCP_TOKEN}`.

- **Why**: Forced by fact 1 above — pi does not resolve environment variables in `url`. There is no configuration-only way to keep the origin out of the file.
- **Consequence**: The repository now hard-codes the deployment hostname. This is a public hostname, not a secret, and the previous spec requirement that forbade a literal domain is replaced by one that forbids a literal *token*. Anyone deploying their own fork edits one line.

## Risks / Trade-offs

- **Public write endpoint** → Authenticated by `MCP_TOKEN`, fail-closed when unset, and limited to the same operations the UI already exposes. Worst case is equivalent to a leaked admin token, which is why the token is dedicated and separable.
- **204/401 status mistakes breaking the client** → Covered by explicit scenarios and verified locally by exercising the endpoint with `wrangler pages dev` and a scripted JSON-RPC client, asserting non-202 responses for notifications.
- **Local dev divergence** (`wrangler pages dev` vs deployment) → Document setting `MCP_TOKEN` in `.dev.vars`; the same code path runs locally, so the local check is meaningful.
- **`erasableSyntaxOnly` / no type-checking of `functions/`** → `tsconfig.app.json` only includes `src`, and `tsconfig.node.json` only `vite.config.ts`, so `functions/**` is not type-checked by `npm run build`. Mitigation: mirror the existing `functions/api/*.ts` import style exactly and add a runtime smoke test through `wrangler pages dev` so defects surface without relying on a type-checker.
- **Unused `MIHOMO_BASE_URL`/`MIHOMO_ADMIN_TOKEN` in `.pi/mcp.json`** → Only `MCP_TOKEN` and the literal URL remain; the README states which variables are actually required.

## Migration Plan

1. Add `functions/mcp.ts`, rewrite `.pi/mcp.json` to the URL form, update the skill and README, delete the stdio server — all in one PR so clients never see an inconsistent state.
2. Operator adds `MCP_TOKEN` to the Pages project environment (Production and Preview) and to `.dev.vars` for local runs, then redeploys.
3. Verify against the deployment with a read-only `list_fragments` call before any write.
4. Rollback: revert the PR; the previous stdio server returns from git history and `.pi/mcp.json` reverts to the `command` form. No KV or API state is involved, so rollback is code-only.

## Open Questions

- Whether to additionally accept `ADMIN_TOKEN` as a fallback for existing users. Deferred: the operator chose strict separation, and a fallback would weaken the isolation that motivated the dedicated token.
