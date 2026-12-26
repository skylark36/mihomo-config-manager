---
name: mihomo-manager
description: Edit mihomo-manager configuration (fragments, profiles, rule snippets) through the site's REST API with curl. Use when the user asks to change Clash/Mihomo proxy nodes, rules, DNS/general settings, compose a profile, generate a subscription URL, or manage 规则碎片 — and when a config edit should be validated and previewed before it takes effect.
disable-model-invocation: true
---

# mihomo-manager

Operate the mihomo-manager site through its existing Pages Functions REST API (`/api/*`), the same endpoints the UI uses. Every write therefore goes through the same YAML validation and merge logic as the dashboard.

## Prerequisites

The API authenticates with the site's **`MIHOMO_ADMIN_TOKEN`**, sent as a bearer header. It is supplied by the shell environment:

```bash
export MIHOMO_BASE_URL="https://<your-deployment>"   # required; no default
export MIHOMO_ADMIN_TOKEN="..."                              # never commit or print this
```

Never print, echo, or commit the token value. Refer to it by variable name only. A missing/wrong `Authorization` header returns `401`; if the server has no `MIHOMO_ADMIN_TOKEN` binding configured, the API fails closed and returns `500` rather than serving data.

## Endpoints

All `/api/*` requests need `Authorization: Bearer $MIHOMO_ADMIN_TOKEN`. Public reads need no token.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/fragments` | List fragments (full records, including `content`) |
| POST / PUT | `/api/fragments` | Create/update fragment: `{ id, name, type, content }`, `type` = `general` / `proxy` / `rule`; YAML is validated |
| DELETE | `/api/fragments?id=<id>` | Delete a fragment |
| GET | `/api/profiles` | List profiles, including their subscription `token` |
| POST / PUT | `/api/profiles` | Create/update profile: `{ id, name, token, generalFragmentId, proxyFragmentId?, ruleFragmentId? }` |
| DELETE | `/api/profiles?id=<id>` | Delete a profile and its token mapping |
| GET | `/api/snippets` | List plain-text rule snippets |
| POST / PUT | `/api/snippets` | Create/update snippet: `{ id, name, content }`; no YAML validation |
| DELETE | `/api/snippets?id=<id>` | Delete a snippet |
| GET | `/sub/<token>` | Public: merged Mihomo YAML for a profile |
| GET | `/snippet/<id>` | Public: snippet text as a `.txt` download |

Example calls:

```bash
# List
curl -sS -H "Authorization: Bearer $MIHOMO_ADMIN_TOKEN" "$MIHOMO_BASE_URL/api/fragments"

# Save a fragment
curl -sS -X POST "$MIHOMO_BASE_URL/api/fragments" \
  -H "Authorization: Bearer $MIHOMO_ADMIN_TOKEN" -H "Content-Type: application/json" \
  -d "$(jq -n --arg id my-proxy --arg name "My Proxy" --arg type proxy \
        --rawfile content ./proxy.yaml '{id:$id,name:$name,type:$type,content:$content}')"

# Save a profile
curl -sS -X POST "$MIHOMO_BASE_URL/api/profiles" \
  -H "Authorization: Bearer $MIHOMO_ADMIN_TOKEN" -H "Content-Type: application/json" \
  -d '{"id":"main","name":"Main","token":"<token>","generalFragmentId":"my-general","proxyFragmentId":"my-proxy","ruleFragmentId":"my-rule"}'

# Preview the merged subscription (public)
curl -sS "$MIHOMO_BASE_URL/sub/<token>"

# Delete
curl -sS -X DELETE -H "Authorization: Bearer $MIHOMO_ADMIN_TOKEN" "$MIHOMO_BASE_URL/api/fragments?id=my-proxy"
```

A non-2xx response carries `{ "error": "..." }`; surface that message instead of retrying blindly.

## Fragment types and merge semantics

The final subscription is assembled by `functions/sub/[token].ts`. Choose the type by what the content contributes:

- **`general`** — the base configuration map: `port`, `mode`, `dns`, `proxy-providers`, etc. Its top-level keys become the root of the output.
- **`proxy`** — contributes `proxies` and `proxy-groups`, which are **concatenated** onto whatever the general fragment already defined, plus a `proxy-providers` map that is **merged** key-by-key.
- **`rule`** — contributes `rules`, which are **concatenated**, plus a merged `rule-providers` map.

Practical consequences:

- Do not put `proxies`/`rules` in a `general` fragment expecting them to merge the same way — they would be taken as-is and can be overwritten by concatenation semantics.
- When two fragments define the same `proxy-providers`/`rule-providers` key, the later fragment (proxy, then rule) wins for that key.
- Rule order matters: rules concatenate in the order the profile links the fragments.

## Required workflow for edits

Follow this sequence; the API deliberately does not enforce all of it so you can see its own errors.

1. **Discover before writing.** `GET /api/fragments` and `GET /api/profiles` first. Never blind-write over an existing id.
2. **Validate before saving a fragment.** Check the YAML locally before the POST (the API also validates and returns `400 Invalid YAML content: ...`; fix and retry rather than reporting success).
   ```bash
   node -e 'require("yaml").parse(require("fs").readFileSync(process.argv[1],"utf8"))' ./proxy.yaml
   ```
3. **Save in dependency order.** Fragments first, then the profile, so the profile references ids that already exist.
4. **Preview after any change.** `GET /sub/<token>` and check that the merged output contains the expected proxies, groups, and rules. This is the only way to confirm the merge result.
5. **List before delete.** Deleting a fragment that a profile still references silently breaks that profile's subscription. Check `GET /api/profiles` first, and confirm with the user before deleting anything referenced.

## Reporting back

- Summarize what changed per id (created vs updated) and quote the resulting subscription URL form `/sub/<token>`.
- If the user wants the final config, prefer reporting the preview output or the token, not a copy of the whole YAML.

## Local development

The API is served by the same Pages Functions process:

```bash
npx wrangler pages dev dist --kv MIHOMO_KV --binding MIHOMO_ADMIN_TOKEN=testtoken --port 8788
```

Then set `MIHOMO_BASE_URL=http://127.0.0.1:8788` and `MIHOMO_ADMIN_TOKEN=testtoken`.

## Non-goals

- The API cannot deploy or build the site, and cannot read/write KV directly. Those steps stay manual.
- Snippets are plain text: do not YAML-validate them, and remember they are served standalone at `/snippet/<id>`, not merged into a subscription.
