---
name: mihomo-manager
description: Edit mihomo-manager configuration (fragments, profiles, rule snippets) through the hosted `mihomo` MCP endpoint. Use when the user asks to change Clash/Mihomo proxy nodes, rules, DNS/general settings, compose a profile, generate a subscription URL, or manage 规则碎片 — and when a config edit should be validated and previewed before it takes effect.
---

# mihomo-manager

Operate the deployed mihomo-manager site through the hosted `mihomo` MCP endpoint (`https://<your-deployment>/mcp`). The endpoint is a thin, authenticated wrapper over the existing Pages Functions API, so every write goes through the same YAML validation and merge logic the UI uses.

## Prerequisites

The endpoint authenticates with a dedicated **`MCP_TOKEN`**, which is separate from the site's `ADMIN_TOKEN`. It is supplied by the client's environment and sent as a bearer header:

- `.pi/mcp.json` points at the `url` and sends `Authorization: Bearer ${MCP_TOKEN}`.
- Export `MCP_TOKEN` in the shell that launches the agent. If it is unset, pi cannot resolve the header and the connection fails; if it is wrong, the endpoint returns `401`.

Never print, echo, or commit the token value. Refer to it by variable name only.

## Tools

| Tool | Purpose |
| --- | --- |
| `list_fragments` | List all fragments (ids, names, types) |
| `get_fragment` | Read one fragment's YAML content |
| `save_fragment` | Create/update a fragment (`type`: `general`/`proxy`/`rule`) |
| `delete_fragment` | Delete a fragment by id |
| `list_profiles` | List profiles, including their subscription tokens |
| `save_profile` | Compose a profile from one general + optional proxy/rule fragment |
| `delete_profile` | Delete a profile and its token mapping |
| `list_snippets` | List plain-text rule snippets |
| `save_snippet` | Create/update a snippet (plain text, no YAML validation) |
| `delete_snippet` | Delete a snippet by id |
| `validate_yaml` | Parse YAML; returns `valid` plus the error message |
| `preview_subscription` | Fetch the merged YAML for a profile token (`/sub/<token>`) |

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

Follow this sequence; the endpoint deliberately does not enforce it so you can see the API's own errors.

1. **Discover before writing.** Call `list_fragments` / `list_profiles` and `get_fragment` to read current content. Never blind-write over an existing id.
2. **Validate before saving a fragment.** Call `validate_yaml` with the exact content, then `save_fragment`. If `valid` is false, fix the YAML and re-validate — do not attempt the save.
3. **Save in dependency order.** Fragments first, then `save_profile`, so the profile references ids that already exist.
4. **Preview after any change.** Call `preview_subscription` with the profile's token and check that the merged output contains the expected proxies, groups, and rules. This is the only way to confirm the merge result.
5. **List before delete.** Deleting a fragment that a profile still references silently breaks that profile's subscription. Check `list_profiles` first, and confirm with the user before deleting anything referenced.

## Reporting back

- Summarize what changed per id (created vs updated) and quote the resulting subscription URL form `/sub/<token>`.
- If the user wants the final config, prefer reporting the preview output or the token, not a copy of the whole YAML.

## Local development

The endpoint is a Pages Function, so it runs locally too. Start `wrangler pages dev dist` with `MCP_TOKEN` set (e.g. via `.dev.vars`), then point `.pi/mcp.json` at `http://127.0.0.1:8788/mcp` and export the same `MCP_TOKEN`.

## Non-goals

- The endpoint cannot deploy or build the site, and cannot read/write KV directly. Those steps stay manual.
- Snippets are plain text: do not YAML-validate them, and remember they are served standalone at `/snippet/<id>`, not merged into a subscription.
