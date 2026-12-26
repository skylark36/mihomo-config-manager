# Mihomo Config Manager

A web dashboard for managing Mihomo (Clash) configuration fragments and subscription profiles, built with React + Vite (frontend) and Cloudflare Pages Functions + KV (backend).

## Features

- **Config Fragments** — manage reusable General / Proxy / Rule YAML blocks.
- **Profiles** — compose profiles by linking one of each fragment type and generate a subscription URL.
- **Snippets** — a dedicated page in the sidebar (parallel to Fragments) for CRUD on plain-text rule snippets, each with a public download link (`/snippet/<id>`).

## Local Development / Debugging

The app runs as **two processes**: Vite serves the frontend (port 5173) and proxies API/subscription/snippet requests to a local Cloudflare Pages Functions server (Wrangler, port 8788).

### 1. Start the Functions server (Terminal 1)

```bash
npx wrangler pages dev dist --kv MIHOMO_KV --binding MIHOMO_ADMIN_TOKEN=testtoken --port 8788
```

- `dist` — the static assets directory to serve (produced by `npm run build`); the `functions/` directory is auto-detected alongside it. Run `npm run build` first if `dist` is missing or stale. Omitting this argument fails with *"Must specify a directory of static assets to serve..."*.
- `--kv MIHOMO_KV` — creates a local KV namespace for the `MIHOMO_KV` binding used by the functions.
- `--binding MIHOMO_ADMIN_TOKEN=testtoken` — supplies the admin token (also defined in `.dev.vars`). **Required**: without it the middleware fails closed and every `/api/*` request returns `500`.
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
| GET / POST / PUT / DELETE | `/api/snippets` | `MIHOMO_ADMIN_TOKEN` | CRUD for snippets (KV key `snippet:<id>`) |
| GET | `/snippet/<id>` | public | Download a snippet's text as a `.txt` file |
| GET / POST / PUT / DELETE | `/api/fragments` | `MIHOMO_ADMIN_TOKEN` | CRUD for config fragments |
| GET / POST / PUT / DELETE | `/api/profiles` | `MIHOMO_ADMIN_TOKEN` | CRUD for profiles |
| GET | `/sub/<token>` | public | Compiled subscription config |

## Build

```bash
npm run build   # tsc -b && vite build
```

## Agent access (skill)

An agent can edit fragments, profiles, and snippets through the existing REST API (`/api/*`) with curl. The [`mihomo-manager`](skills/mihomo-manager/SKILL.md) skill documents the endpoints, request shapes, fragment merge semantics, and the required validate → save → preview workflow.

Set the base URL and admin token in the shell that launches the agent:

```bash
export MIHOMO_BASE_URL="https://<your-deployment>"   # required; no default (or http://127.0.0.1:8788 locally)
export MIHOMO_ADMIN_TOKEN="your-admin-token"                # never commit this
```

There is no separate agent credential or MCP endpoint: agent writes authenticate with `MIHOMO_ADMIN_TOKEN` like the UI.

## License

[MIT](LICENSE)

