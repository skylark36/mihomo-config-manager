## Context

The dashboard (`src/App.tsx`) renders a flex `.app-container` containing a fixed `.sidebar` nav — currently **Profiles / Fragments / Setup Bindings** — and a `.main-panel` that swaps content based on an `activeTab` state (`"profiles" | "fragments" | "setup"`). Fragments, profiles, and snippets are persisted in the `MIHOMO_KV` Cloudflare KV namespace via `functions/api/*.ts`, all guarded by `ADMIN_TOKEN` and returning `401` on missing/invalid tokens.

An earlier iteration of this change added a **docked snippets column**: a third flex child (`.snippets-panel`, fixed 260px) rendered between `.sidebar` and `.main-panel`, with `.main-panel` widened to `calc(100% - 520px)` to reserve space. That layout consumes screen width on every tab and treats snippets as a side accessory rather than a managed asset.

The requested design is a **Snippets page** that is a sibling of the Fragments page: a sidebar nav entry directly below Fragments that swaps `.main-panel` to a full snippets manager. This design doc covers that revision. The snippet backend (`functions/api/snippets.ts`, `functions/snippet/[id].ts`) is already implemented and unchanged.

## Goals / Non-Goals

**Goals:**
- Make Snippets a first-class, mutually-exclusive page reachable from the sidebar nav, ordered **below Fragments** (Profiles → Fragments → Snippets → Setup Bindings).
- Give the page the same visual/structural language as `FragmentsManager` (page header + grid of cards + create modal).
- Remove the docked column and reclaim the main panel's width.
- Preserve all existing snippet behavior: plain-text content, `ADMIN_TOKEN` CRUD, public `/snippet/<id>` download link, `401`→logout.

**Non-Goals:**
- Snippets are NOT YAML-validated (free text), unlike fragments.
- No merging/compilation of snippets into profiles (snippets are reference assets, not part of the config pipeline).
- No "insert snippet into fragment editor" integration in this change.
- No changes to the snippet API, KV schema, or the `/snippet/<id>` endpoint.
- No changes to fragments/profiles behavior.

## Decisions

### Decision 1 — Nav tab page, not a docked column
**Choice:** Add a `snippets` nav button immediately after `fragments` in `.nav-links`, extend `activeTab` to `"profiles" | "fragments" | "snippets" | "setup"`, and render `<SnippetsPanel />` inside `.main-panel` only when `activeTab === "snippets"`.
**Rationale:** Matches the explicit request — a Snippets **page** parallel to Fragments. The nav-tab model gives snippets the same standing as fragments/profiles, uses the full width of the main panel, and avoids permanently narrowing every other page.
**Alternative considered:** The existing docked column (always visible). Rejected by the user; it steals horizontal space from all tabs and frames snippets as an accessory instead of a managed page.

### Decision 2 — Reuse the component file, restructure its layout
**Choice:** Keep `src/components/SnippetsPanel.tsx` and its props contract (`snippets`, `authToken`, `onRefresh`, `showToast`) and `SnippetData` export. Change only the markup/classes: replace the outer `<aside className="snippets-panel">` with a plain page container, add a `.page-header` (title "规则碎片 / Snippets", subtitle, "Create Snippet" button), and render snippets in a `.dashboard-grid` of `.card` elements mirroring `FragmentsManager`.
**Rationale:** Minimal churn: `App.tsx`'s state, `fetchData`, and the modal/CRUD logic are unaffected. The existing `.page-header`, `.dashboard-grid`, `.card`, and `.btn` styles already exist and are reused, so no component architecture change is needed.
**Alternative considered:** A brand-new `SnippetsManager` component. Rejected as unnecessary duplication; renaming/rewriting the existing file adds no value.

### Decision 3 — Remove the docked column and its layout reservation
**Choice:** Delete the `<SnippetsPanel />` flex child in `App.tsx` between `.sidebar` and `.main-panel`, and change `.main-panel`'s width from `calc(100% - 520px)` back to `calc(100% - 260px)` (sidebar only). Remove the docked `.snippets-panel` / `.snippets-header` / `.snippets-subtitle` styling and the dock-only sizing rules.
**Rationale:** The dock no longer exists, so its width reservation would leave a phantom gap. Leaving dead CSS would also mislead future readers.
**Alternative considered:** Keep the CSS for possible reuse. Rejected — unused dock styles are dead code; the card/list/textarea/link classes that the page still needs are kept.

### Decision 4 — Backend unchanged
**Choice:** Do not touch `functions/api/snippets.ts` or `functions/snippet/[id].ts`.
**Rationale:** The API contract (list/upsert/delete under `snippet:<id>`, public download) is orthogonal to whether the UI is a column or a page. It already satisfies the spec's auth, CRUD, and download requirements.

## Risks / Trade-offs

- **[Screen width change]** Widening `.main-panel` back to `calc(100% - 260px)` alters existing profiles/fragments layouts. → Mitigation: those pages are max-width constrained (`max-width: 1400px`, centered), so they simply get more usable room; verify visually in the browser.
- **[Snippets no longer visible while editing fragments]** A page, unlike the dock, is hidden on other tabs. → Accepted: the user explicitly chose the parallel-page model; snippets can be opened as a tab when needed.
- **[Reusing the component name]** `SnippetsPanel` now renders a page, so "Panel" is a slight misnomer. → Mitigation: keep the name to avoid an unnecessary rename across imports; the export and props are stable. (Rename only if it causes confusion later.)
- **[Nav ordering]** Inserting Snippets below Fragments shifts Setup Bindings down. → Expected per the request; confirm in the browser.

## Migration Plan

- No schema/storage migration: KV keys remain `snippet:<id>`, same as the current implementation.
- Deploy is additive on the backend and a frontend-only layout rework: edit `App.tsx`, `SnippetsPanel.tsx`, `index.css`, and `README.md`.
- Rollback = revert those four frontend/doc files; snippet data and the API are untouched.

## Open Questions

- Should the "Panel" component be renamed to `SnippetsManager` for consistency with `FragmentsManager`/`ProfilesManager`? Deferred — not required for behavior.
- Confirm the exact nav order (Snippets immediately after Fragments, before Setup Bindings) in the browser during verification.
