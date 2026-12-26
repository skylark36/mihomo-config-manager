## Constraints

- When using openspec/opsx, all changes need to be synchronized to the spec-related files, and the archive needs to be executed with explicit instructions.
- Add necessary comments to the code.
- After executing the /opsx-archive, output the git message, noting that the git message only includes changes to the code, not changes to the openspec-related documentation.
- I will verify the changes in the browser myself manually.

## Project overview

Mihomo Config Manager: a web dashboard for composing Mihomo (Clash) subscriptions from reusable YAML fragments plus plain-text rule snippets. Two runtimes in one repo:

- **Frontend** — React 19 + TypeScript + Vite (`src/`).
- **Backend** — Cloudflare Pages Functions (`functions/`) backed by a KV namespace `MIHOMO_KV`.

## Commands

```bash
npm run dev      # Vite dev server on :5173, proxies /api /sub /snippet to :8788
npm run build    # tsc -b && vite build → dist/
npm run lint     # oxlint
```

Backend local run (needs `dist/` and an `MIHOMO_ADMIN_TOKEN`):

```bash
npx wrangler pages dev dist --kv MIHOMO_KV --binding MIHOMO_ADMIN_TOKEN=testtoken --port 8788
```

No `wrangler.toml` exists; pass the assets dir and bindings on the CLI. Local KV state lives in `.wrangler/state` (gitignored).

## Layout

| Path | Role |
| --- | --- |
| `src/App.tsx` | Shell: token login (`localStorage` `mihomo_admin_token`), tab nav, shared data fetch/toasts |
| `src/components/FragmentsManager.tsx` | CRUD for general/proxy/rule YAML fragments |
| `src/components/ProfilesManager.tsx` | CRUD for profiles + subscription URL display |
| `src/components/SnippetsPanel.tsx` | CRUD for plain-text rule snippets |
| `src/components/YamlEditor.tsx` | Small editor wrapper over `react-simple-code-editor` + Prism |
| `src/components/SetupInstructions.tsx` | Client setup help page |
| `functions/api/_middleware.ts` | Bearer `MIHOMO_ADMIN_TOKEN` check (fails closed with `500` if unset) + CORS |
| `functions/api/fragments.ts` | `/api/fragments` CRUD, KV keys `fragment:<id>` |
| `functions/api/profiles.ts` | `/api/profiles` CRUD, KV keys `profile:<id>` and `token:<token>` → profile id |
| `functions/api/snippets.ts` | `/api/snippets` CRUD, KV keys `snippet:<id>` |
| `functions/sub/[token].ts` | Public `/sub/<token>`: merges linked fragments into one Mihomo config |
| `functions/snippet/[id].ts` | Public `/snippet/<id>`: serves snippet text as `.txt` |
| `openspec/` | Spec-driven records: `specs/` (current capabilities) and `changes/` |

## Subscription merge semantics (`functions/sub/[token].ts`)

- `general` fragment supplies the root config map.
- `proxy` fragment: `proxies` / `proxy-groups` are concatenated; `proxy-providers` is merged key-by-key.
- `rule` fragment: `rules` are concatenated; `rule-providers` merged key-by-key.
- Later fragments win on provider-key collisions; rule order follows the order of concatenation.

## Conventions

- Auth: `MIHOMO_ADMIN_TOKEN` for `/api/*`; `/sub/<token>` and `/snippet/<id>` are public. Never commit token values or print them in logs; refer to env var names only.
- Snippets are plain text — do not YAML-validate them. Fragments are YAML and validated with the `yaml` package before save.
- Agents operate through the REST API using the `mihomo-manager` skill; there is no MCP endpoint or dedicated agent token.
- OpenSpec skills live in `.agents/skills/` alongside the `mihomo-manager` skill. Specs live in `openspec/specs/<capability>/spec.md`; active changes in `openspec/changes/`, archived under `changes/archive/`.
- Agent skill for config edits: `skills/mihomo-manager/SKILL.md`.
