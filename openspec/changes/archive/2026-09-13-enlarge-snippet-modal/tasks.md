## 1. Styles

- [x] 1.1 Add a `.modal-content.snippet-modal` rule in `src/index.css` for a wide, near-full-height dialog (`width: 90%; max-width: 1100px; height: 90vh;`).
- [x] 1.2 Make the dialog body a flex column with `min-height: 0`, and give the content textarea wrapper `flex-grow: 1; min-height: 0` and the textarea `flex-grow: 1; min-height: 12rem` so the editor fills the available height.
- [x] 1.3 Add a `@media (max-width: 768px)` fallback keeping the dialog at ~95% width and near-full height.

## 2. Component

- [x] 2.1 In `src/components/SnippetsPanel.tsx`, replace the inline `style={{ maxWidth: "520px" }}` on the dialog with the `snippet-modal` class (`className="modal-content snippet-modal"`).
- [x] 2.2 Move the modal body's inline flex styles to the class-based layout and add the wrapper class around the content textarea so it participates in the height fill (no logic/behavior changes).

## 3. Verification

- [x] 3.1 Run `npm run build` and confirm it compiles without type errors.
- [x] 3.2 Manually verify in the browser: the snippet create/edit dialog is noticeably wider and fills most of the viewport height, the textarea expands to fill the space, the header/footer stay visible, and on a narrow/short window the dialog stays within the viewport and remains scrollable.
