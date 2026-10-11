# Mihomo Config Manager

A web dashboard for managing Mihomo (Clash) configuration fragments and subscription profiles, built with React + Vite (frontend) and Cloudflare Pages Functions + KV (backend).

## Features

- **Config Fragments** — manage reusable General / Proxy / Rule YAML blocks.
- **Profiles** — compose profiles by linking one of each fragment type and generate a subscription URL.
- **规则碎片 (Snippets)** — a dedicated page in the sidebar (parallel to Fragments) for CRUD on plain-text rule snippets, each with a public download link (`/snippet/<id>`).

## Local Development / Debugging

The app runs as **two processes**: Vite serves the frontend (port 5173) and proxies API/subscription/snippet requests to a local Cloudflare Pages Functions server (Wrangler, port 8788).

### 1. Start the Functions server (Terminal 1)

```bash
npx wrangler pages dev dist --kv MIHOMO_KV --binding ADMIN_TOKEN=testtoken --port 8788
```

- `dist` — the static assets directory to serve (produced by `npm run build`); the `functions/` directory is auto-detected alongside it. Run `npm run build` first if `dist` is missing or stale. Omitting this argument fails with *"Must specify a directory of static assets to serve..."*.
- `--kv MIHOMO_KV` — creates a local KV namespace for the `MIHOMO_KV` binding used by the functions.
- `--binding ADMIN_TOKEN=testtoken` — supplies the admin token (also defined in `.dev.vars`). **Required**: without it the auth middleware is skipped and the API is open.
- Local KV data persists under `.wrangler/state` (gitignored), so snippets/fragments survive restarts.

> Note: this repo has no `wrangler.toml`, so the assets directory must be passed on the CLI as shown above. The installed Wrangler 3.x caps the Workers runtime compatibility date at `2025-07-18`; without a pinned date it warns and falls back to that value (harmless for local dev).

### 2. Start the Frontend (Terminal 2)

```bash
npm install   # first time only
npm run dev
```

Open **http://localhost:5173** and log in with token **`testtoken`**.

> Note: `vite.config.ts` proxies `/api`, `/sub`, and `/snippet` to `127.0.0.1:8788` so the snippet download links work through the frontend origin during local dev. In production Cloudflare Pages serves both the static assets and the functions, so no proxy is needed.

## Backend API Checks (no browser needed)

```bash
# List snippets (requires token)
curl -H "Authorization: Bearer testtoken" http://127.0.0.1:8788/api/snippets

# Create a snippet
curl -X POST -H "Authorization: Bearer testtoken" -H "Content-Type: application/json" \
  -d '{"id":"my-rule","name":"My Rule","content":"DOMAIN-SUFFIX,google.com,Proxy"}' \
  http://127.0.0.1:8788/api/snippets

# Download a snippet (public, no token) — also reachable at http://localhost:5173/snippet/my-rule
curl -i http://127.0.0.1:8788/snippet/my-rule
```

### Endpoints

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET / POST / PUT / DELETE | `/api/snippets` | `ADMIN_TOKEN` | CRUD for snippets (KV key `snippet:<id>`) |
| GET | `/snippet/<id>` | public | Download a snippet's text as a `.txt` file |
| GET / POST / PUT / DELETE | `/api/fragments` | `ADMIN_TOKEN` | CRUD for config fragments |
| GET / POST / PUT / DELETE | `/api/profiles` | `ADMIN_TOKEN` | CRUD for profiles |
| GET | `/sub/<token>` | public | Compiled subscription config |

## Build

```bash
npm run build   # tsc -b && vite build
```

## Agent access (MCP)

An MCP-capable agent can edit fragments, profiles, and snippets through a hosted endpoint on the deployment: `POST https://<site>/mcp`. There is no local process and no per-machine base URL — the client only needs the URL and a token.

The endpoint authenticates with a dedicated `MCP_TOKEN`, separate from `ADMIN_TOKEN`, so it can be rotated or revoked without affecting the UI. Set it as an environment variable in the shell that launches the agent:

```bash
export MCP_TOKEN="your-mcp-token"   # never commit this
```

The token is sent via the `.pi/mcp.json` header (`Authorization: Bearer ${MCP_TOKEN}`). Note that pi does not expand environment variables inside a server's `url`, so the endpoint address is written literally in that file; only the token is an environment reference.

For local development the endpoint is served by the same Pages Functions process:

```bash
echo 'MCP_TOKEN=testmcp' >> .dev.vars
npx wrangler pages dev dist --kv MIHOMO_KV --binding ADMIN_TOKEN=testtoken --port 8788
```

Then point `.pi/mcp.json` at `http://127.0.0.1:8788/mcp` and export the same `MCP_TOKEN`. The endpoint is stateless: `POST /mcp` carries JSON-RPC, `GET /mcp` returns `405` (no server-to-client stream), and `DELETE /mcp` returns `204`.

The [`mihomo-manager`](.agents/skills/mihomo-manager/SKILL.md) skill documents the tool set, the fragment merge semantics, and the required `validate_yaml` → `save_fragment` → `preview_subscription` workflow.

