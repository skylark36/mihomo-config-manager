## Why

The Snippets page edit/create dialog is capped at `max-width: 520px` (an inline style) and its height is driven by content, so it stays short. Editing multi-line rule snippets in a cramped textarea is awkward — there is plenty of vertical space on the page that goes unused. The dialog should be wider and fill most of the viewport height so the plain-text editor is comfortable to work in.

## What Changes

- Enlarge the snippet create/edit modal so it **matches the page (viewport) height**: the dialog becomes a fixed, near-full-height panel (e.g. `height: 90vh`) instead of sizing to its content.
- **Widen** the dialog: drop the `520px` inline cap and apply a wide layout (e.g. `width: 90%`, `max-width: 1100px`), keeping a sensible narrow-screen fallback.
- Make the plain-text `content` textarea **grow to fill the available height** inside the enlarged dialog, so the extra space is actually usable for editing.
- Add a dedicated CSS modifier class (e.g. `.modal-content.snippet-modal`) for this dialog and remove the inline `maxWidth` override, so the sizing is defined in `src/index.css` rather than inline styles.
- No behavioral change to CRUD, validation, the modal fields, or the download link.

## Capabilities

### New Capabilities
<!-- None. This modifies the existing rule-snippets capability. -->

### Modified Capabilities
- `rule-snippets`: Add a requirement that the snippet editor modal is a large, wide, near-full-height dialog whose content textarea fills the available space (a presentation/UX contract for the existing editor modal).

## Impact

- **Frontend — modified**: `src/components/SnippetsPanel.tsx` — swap the inline `style={{ maxWidth: "520px" }}` for a `snippet-modal` CSS class and let the textarea/body participate in the height fill (no logic changes).
- **Styles — modified**: `src/index.css` — add `.modal-content.snippet-modal` sizing rules (wide + near-full-height) and make the modal body/text-area flex so the editor expands.
- **Docs/spec**: `openspec/specs/rule-snippets/spec.md` gains one requirement via the change delta.
- **No changes** to the snippet API, KV storage, the download endpoint, or the rest of the dashboard.
