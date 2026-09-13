## Why

The dashboard lets admins manage full **fragments** (general/proxy/rule YAML blocks) and compose **profiles**, but there is no place to keep small, reusable **text rule snippets** (e.g. `DOMAIN-SUFFIX,google.com,Proxy` lines) that you frequently paste into rule fragments. Admins currently retype or copy these from elsewhere. Snippets deserve a first-class page in the dashboard — a sibling of the existing **Fragments** page — so they can be created, viewed, edited, and deleted like any other managed asset.

> **Revision note:** An earlier iteration of this change implemented snippets as a *docked, always-visible left column*. That interpretation is superseded. The requested design is a **Snippets page reached from the sidebar nav, directly below Fragments and parallel to it** (a mutually-exclusive tab, like Profiles/Fragments/Setup Bindings). The docked column is removed.

## What Changes

- Add a **Snippets** entry to the sidebar nav, positioned **directly below Fragments** (order: Profiles → Fragments → Snippets → Setup Bindings), behaving as a peer tab.
- Add `"snippets"` to the `activeTab` union in `src/App.tsx` and render the Snippets page in the main panel when selected.
- **Remove the docked left column**: delete the `<SnippetsPanel />` flex child currently rendered between `.sidebar` and `.main-panel`, and drop the `.main-panel` width offset that reserved space for it.
- Convert `src/components/SnippetsPanel.tsx` from an `<aside class="snippets-panel">` docked column into a **full page** that mirrors `FragmentsManager`'s layout: a `.page-header` with title/subtitle and a "Create Snippet" button, a responsive `.dashboard-grid` of snippet cards (name, id, download link + copy, edit/delete), and the existing create/edit modal.
- Snippet `content` remains **plain text** (no YAML validation), and the download-link pattern (`<origin>/snippet/<id>`) is preserved.
- **Keep the existing snippet backend unchanged**: `functions/api/snippets.ts` (CRUD, `ADMIN_TOKEN`-protected, KV key `snippet:<id>`) and `functions/snippet/[id].ts` (public `GET /snippet/<id>` download) are already implemented and continue to serve both the page and the download links.
- Replace the docked-column CSS (`.snippets-panel` fixed 260px dock) with page-layout styles; update the README feature description accordingly.

## Capabilities

### New Capabilities
- `rule-snippets`: Management interface (page UI + API) for creating, listing, editing, and deleting plain-text rule snippets. Covers the Snippets page in the sidebar navigation, its CRUD modal, the `/api/snippets` endpoints (with `ADMIN_TOKEN` protection and KV persistence), and the public `/snippet/<id>` download link.

### Modified Capabilities
<!-- No existing capability requirement changes. The Snippets page is a new, independent entity; config-fragments-manager behavior is unchanged. -->

## Impact

- **Backend (unchanged)**: `functions/api/snippets.ts` and `functions/snippet/[id].ts` already exist and serve this capability as-is. No edits.
- **Frontend — modified**: `src/App.tsx` — add the `snippets` nav button below Fragments, extend `activeTab` with `"snippets"`, render `<SnippetsPanel />` in `.main-panel` for that tab, and remove the docked column flex child.
- **Frontend — modified**: `src/components/SnippetsPanel.tsx` — restructure JSX/CSS classes from a docked `<aside>` to a page; props (`snippets`, `authToken`, `onRefresh`, `showToast`) stay the same.
- **Styles — modified**: `src/index.css` — remove/replace `.snippets-panel` dock styling and the `calc(100% - 520px)` `.main-panel` width offset; reuse existing `.page-header` / `.dashboard-grid` / `.card` styles.
- **Docs**: `README.md` — describe Snippets as a sidebar page rather than a docked column.
- **No changes** to fragments/profiles APIs, the merging engine, or the subscription endpoint.
- **Storage**: KV namespace `MIHOMO_KV`, key prefix `snippet:` — unchanged from the current implementation; no data migration required.
