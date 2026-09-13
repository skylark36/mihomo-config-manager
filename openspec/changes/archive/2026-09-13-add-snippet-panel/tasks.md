## 1. Backend: Snippets API (already implemented — unchanged)

- [x] 1.1 `functions/api/snippets.ts` with `GET` (list via `MIHOMO_KV.list({ prefix: "snippet:" })`), `POST`/`PUT` (upsert `snippet:<id>` with `{ id, name, content, lastModified }`), and `DELETE` (`?id=`).
- [x] 1.2 Enforce `ADMIN_TOKEN` auth on all methods; return `401` on missing/invalid `Authorization: Bearer` header.
- [x] 1.3 Validate required fields (`id`, `name`, `content`) and return `400` with a descriptive message; store `content` verbatim (no YAML parsing).
- [x] 1.4 `functions/snippet/[id].ts` exposes a public `GET /snippet/<id>` returning `404` if missing, otherwise the content as `text/plain; charset=utf-8` with `Content-Disposition: attachment; filename="<name>.txt"`.

## 2. Frontend: Convert SnippetsPanel to a page

- [x] 2.1 Keep the `SnippetData` interface and props contract (`snippets`, `authToken`, `onRefresh`, `showToast`).
- [x] 2.2 Replace the outer `<aside className="snippets-panel">` dock with a page container: `.page-header` (title "规则碎片 / Snippets", subtitle, "Create Snippet" button) mirroring `FragmentsManager`.
- [x] 2.3 Render snippets in a `.dashboard-grid` of `.card` elements showing name, `ID: <id>`, the download-link input plus Copy button, and edit/delete actions.
- [x] 2.4 Keep the create/edit modal (reusing `.modal-overlay`/`.modal-content`/`.btn`), the plain-text `content` textarea, ID-format validation, and disabling the ID field when editing.
- [x] 2.5 Keep delete confirmation and success/error toasts via `showToast`, refreshing through `onRefresh`.

## 3. Frontend: Integrate the Snippets page into navigation

- [x] 3.1 In `src/App.tsx`, extend `activeTab` to include `"snippets"`.
- [x] 3.2 Add a "Snippets" nav button (with a suitable lucide icon) immediately below the "Fragments" nav button.
- [x] 3.3 Render `<SnippetsPanel />` inside `.main-panel` when `activeTab === "snippets"`.
- [x] 3.4 Remove the docked `<SnippetsPanel />` flex child rendered between `.sidebar` and `.main-panel`.

## 4. Styles

- [x] 4.1 Remove the docked `.snippets-panel` / `.snippets-header` / `.snippets-subtitle` rules and restore `.main-panel` width to `calc(100% - 260px)` (sidebar only).
- [x] 4.2 Keep the page-relevant styles (`.snippets-list`, `.snippet-card`, `.snippet-actions`, `.snippet-link`, `.snippet-textarea`), adjusting as needed so cards render correctly in `.dashboard-grid`.

## 5. Docs

- [x] 5.1 Update `README.md` so Snippets is described as a sidebar page parallel to Fragments (not a docked left column).

## 6. Verification

- [x] 6.1 Run `pnpm build` (or `npm run build`) and confirm it compiles without type errors.
- [ ] 6.2 Manually verify in the browser: log in, confirm "Snippets" appears directly below "Fragments", that switching to it shows the page and hides other tabs, that no docked column remains, and that create/edit/delete plus the download link work and `401` still triggers logout.
