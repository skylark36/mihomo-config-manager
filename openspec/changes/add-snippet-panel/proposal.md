## Why

The dashboard currently lets admins manage full **fragments** (general/proxy/rule YAML blocks) and compose **profiles**, but there is no place to keep small, reusable **text rule snippets** (e.g. `DOMAIN-SUFFIX,google.com,Proxy` lines) that you frequently paste into rule fragments. Admins currently retype or copy these from elsewhere. We want a dedicated, always-visible left column — **规则碎片 (Snippets)** — to create, read, update, and delete these plain-text snippets so they are reusable assets managed inside the tool itself.

> **Design assumption (please confirm during review):** "左边加一栏" is interpreted as a **docked, always-visible left column** placed between the existing sidebar nav and the main panel, titled "规则碎片 / Snippets". The alternative interpretation — adding "规则碎片" as a new entry in the existing sidebar nav (tab-based, like Profiles/Fragments) — is also viable; this proposal goes with the docked-column interpretation because "snippet" implies a reusable asset you keep open while editing rule fragments. The column is global (visible across all tabs) for simplicity.

## What Changes

- Add a new **docked left column** in the dashboard layout, titled "规则碎片 / Snippets", visible alongside the existing sidebar nav and main panel.
- Provide full **CRUD** for text snippets inside this column:
  - **Create**: add a snippet with an `id`, a friendly `name`, and free-text `content`.
  - **Read**: list snippets (name + id) and view/expand their text content.
  - **Update**: edit an existing snippet's name/content.
  - **Delete**: remove a snippet (with confirmation).
- Snippet `content` is **plain text** (no YAML validation required — unlike fragments), matching the "文本的规则碎片" requirement.
- Provide a **download link** for each snippet, mirroring the Profiles subscription-URL pattern: a read-only input showing `<origin>/snippet/<id>` with a **Copy** button, and opening the link downloads the snippet text as a file. This requires a new public `GET /snippet/<id>` endpoint returning the snippet `content` as `text/plain` with `Content-Disposition: attachment` (same public-by-link model as `/sub/<token>`).
- Add a new backend API `GET/POST/PUT/DELETE /api/snippets` (mirroring `functions/api/fragments.ts`) that stores snippets in KV under `snippet:<id>`, protected by the existing `ADMIN_TOKEN` auth.
- Fetch snippets on dashboard load, alongside fragments/profiles, so the column is populated after login.

## Capabilities

### New Capabilities
- `rule-snippets`: Management interface (UI column + API) for creating, listing, editing, and deleting plain-text rule snippets. Covers the docked left column, its CRUD modal, and the `/api/snippets` endpoints including `ADMIN_TOKEN` protection and KV persistence.

### Modified Capabilities
<!-- No existing capability requirement changes. Snippets are a new, independent entity; the existing config-fragments-manager behavior is unchanged. -->

## Impact

- **New backend file**: `functions/api/snippets.ts` (mirrors `functions/api/fragments.ts`; uses `MIHOMO_KV` with `snippet:<id>` keys; same `Authorization: Bearer <ADMIN_TOKEN>` auth).
- **New frontend component**: `src/components/SnippetsPanel.tsx` (docked column UI with inline list + CRUD modal).
- **Modified frontend**: `src/App.tsx` — add `snippets` state, fetch `/api/snippets` in `fetchData`, handle 401 logout, and render the new left column in the dashboard layout.
- **No changes** to existing fragments/profiles APIs, the merging engine, or the subscription endpoint.
- **Storage**: KV namespace `MIHOMO_KV` (new key prefix `snippet:`); no new infrastructure/bindings required.
