## Context

The dashboard (`src/App.tsx`) renders a flex `.app-container` containing a fixed `.sidebar` nav (Profiles / Fragments / Setup Bindings) and a `.main-panel`. Fragments and profiles are persisted in the `MIHOMO_KV` Cloudflare KV namespace via `functions/api/fragments.ts` and `profiles.ts`, both guarded by `ADMIN_TOKEN` and returning `401` on missing/invalid tokens.

There is currently no lightweight, always-available place to store small reusable **text rule snippets** (e.g. `DOMAIN-SUFFIX,google.com,Proxy`). This change adds a docked left column to fill that gap, reusing the existing auth + KV patterns so behavior stays consistent.

## Goals / Non-Goals

**Goals:**
- Add a docked, always-visible left column titled "规则碎片 / Snippets" between the sidebar nav and the main panel.
- Provide full CRUD for plain-text snippets, persisted in KV under `snippet:<id>`.
- Reuse the existing `ADMIN_TOKEN` auth and `401`→logout flow.

**Non-Goals:**
- Snippets are NOT YAML-validated (they are free text), unlike fragments.
- No merging/compilation of snippets into profiles (snippets are reference assets, not part of the config pipeline).
- No "insert snippet into fragment editor" integration in this change (noted as a possible future enhancement).
- No changes to the existing fragments/profiles APIs.

## Decisions

### Decision 1 — Docked column, not a new nav tab
**Choice:** Render a third flex child (`.snippets-panel`) inside `.app-container`, between `.sidebar` and `.main-panel`.
**Rationale:** "snippet" implies a reusable asset you keep open while editing rule fragments; an always-visible column matches "左边加一栏" literally and keeps snippets available across all tabs.
**Alternative considered:** A new sidebar nav entry ("规则碎片") that swaps the main panel to a SnippetsManager view. Rejected because it hides snippets when you switch to the Fragments tab where they are most useful. (Can be revisited if the user prefers the tab model.)

### Decision 2 — Mirror the fragments backend
**Choice:** New file `functions/api/snippets.ts` with `GET` (list), `POST`/`PUT` (upsert), `DELETE` (`?id=`), reading/writing `MIHOMO_KV` keys `snippet:<id>`. Same `Authorization: Bearer` check and `401` handling as `fragments.ts`.
**Rationale:** Consistency; zero new infra/bindings (reuses `MIHOMO_KV`); low risk.
**Data model stored per snippet:**
```ts
{ id: string; name: string; content: string; lastModified: string }
```

### Decision 3 — Plain text, no schema validation
**Choice:** `content` is stored verbatim; the API does not `parse()` YAML and the editor does not enforce YAML/syntax highlighting.
**Rationale:** Requirement is "文本的规则碎片" (text snippets); forcing YAML validation would defeat the purpose of a quick reusable text store.

### Decision 4 — Frontend structure
**Choice:** New component `src/components/SnippetsPanel.tsx` receiving `snippets`, `authToken`, `onRefresh`, `showToast` props (same shape as `FragmentsManager`). `App.tsx` adds `snippets` state, fetches `/api/snippets` inside the existing `fetchData`, and renders `<SnippetsPanel />` as the new flex child. CRUD modal reuses existing `.modal-overlay` / `.modal-content` / `.btn` styles.

### Decision 5 — Snippet download mirrors the Profiles subscription link
**Choice:** Add a public `GET /snippet/<id>` endpoint (`functions/snippet/[id].ts`) that returns the snippet's `content` as `text/plain` with `Content-Disposition: attachment; filename="<name>.txt"`. The UI shows a read-only link input (`${origin}/snippet/<id>`) plus a Copy button, exactly like Profiles' subscription-URL UI.
**Rationale:** Matches the requested pattern — a simple openable/copyable link rather than a client-side Blob — and reuses the existing public-by-link model of `/sub/<token>`. Snippets are non-sensitive text, so public-by-id access is acceptable.
**Alternative considered:** Client-side `Blob` download (no new endpoint). Rejected per the user's instruction to mirror the Profiles link approach.

## Risks / Trade-offs

- **[Layout width]** A third permanent column narrows the main panel. → Mitigation: keep the column a fixed, modest width (e.g. `260px`) and allow its content to scroll; it does not grow with viewport.
- **[Global visibility vs. relevance]** The column shows on Setup/Profiles tabs where snippets are less relevant. → Mitigation: acceptable for a reusable-asset panel; can be scoped to the Fragments tab later if desired.
- **[KV list prefix]** Listing uses `MIHOMO_KV.list({ prefix: "snippet:" })` exactly like fragments, so it scales with the same constraints (KV list pagination) — fine for snippet-sized data.

## Migration Plan

- No schema/migration needed; snippets introduce a new `snippet:` key prefix in the existing KV namespace.
- Deploy is additive: new `functions/api/snippets.ts` + new frontend component + `App.tsx` edit. Rollback = revert these files; existing `fragment:`/`profile:` data is untouched.

## Open Questions

- Confirm the docked-column interpretation vs. a sidebar nav tab (Decision 1).
- Should deleting/creating snippets also be reflected immediately in a future "insert into fragment" action? Deferred to a later change.
