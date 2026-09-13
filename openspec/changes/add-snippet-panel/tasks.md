## 1. Backend: Snippets API

- [x] 1.1 Create `functions/api/snippets.ts` mirroring `fragments.ts` with `GET` (list via `MIHOMO_KV.list({ prefix: "snippet:" })`), `POST`/`PUT` (upsert `snippet:<id>` with `{ id, name, content, lastModified }`), and `DELETE` (`?id=`).
- [x] 1.2 Enforce `ADMIN_TOKEN` auth on all methods; return `401` on missing/invalid `Authorization: Bearer` header.
- [x] 1.3 Validate required fields (`id`, `name`, `content`) and return `400` with a descriptive message when any are missing. Store `content` verbatim (no YAML parsing).
- [x] 1.4 Create `functions/snippet/[id].ts` exposing a public `GET /snippet/<id>` that reads `snippet:<id>` from KV, returns `404` if missing, otherwise returns the `content` as `text/plain; charset=utf-8` with `Content-Disposition: attachment; filename="<name>.txt"` (mirrors the Profiles `/sub/<token>` public-link model; no `ADMIN_TOKEN` required).

## 2. Frontend: Snippets Panel Component

- [x] 2.1 Create `src/components/SnippetsPanel.tsx` exporting a `SnippetData` interface (`{ id, name, content, lastModified? }`) and a panel that lists snippets (name + id) with create/edit/delete controls.
- [x] 2.2 Implement a CRUD modal (reusing `.modal-overlay`/`.modal-content`/`.btn` styles) for creating and editing a snippet's `id`, `name`, and plain-text `content`.
- [x] 2.3 Wire delete with a `confirm()` prompt and a success/error toast via the `showToast` prop.
- [x] 2.4 For each snippet in the column, render a read-only link input showing `<origin>/snippet/<id>` plus a Copy button (mirroring the Profiles subscription-URL UI); opening the link downloads the snippet as a file via the new endpoint.
- [x] 2.4 Add `id` format validation (alphanumeric, hyphens, underscores) and disable the ID field when editing, consistent with `FragmentsManager`.

## 3. Frontend: Integrate into Dashboard Layout

- [x] 3.1 In `src/App.tsx`, add `snippets` state and fetch `GET /api/snippets` inside the existing `fetchData`, handling `401` (logout + toast) and errors.
- [x] 3.2 Render `<SnippetsPanel />` as a new docked flex child (`.snippets-panel`) between `.sidebar` and `.main-panel`, always visible when authenticated.
- [x] 3.3 Add CSS for `.snippets-panel` (fixed ~260px width, scrollable, visually consistent with the sidebar) in `src/index.css`.

## 4. Verification

- [x] 4.1 Run `pnpm build` (or `npm run build`) and confirm it compiles without type errors.
- [ ] 4.2 Manually verify in the browser: log in, confirm the "规则碎片 / Snippets" column appears; create, edit, view, delete, and **copy/open the download link** for a snippet; confirm the link downloads the text file and that `401` still triggers logout.
