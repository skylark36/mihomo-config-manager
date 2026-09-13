## Context

The Snippets page (`src/components/SnippetsPanel.tsx`) renders its create/edit dialog as:

```jsx
<div className="modal-content" style={{ maxWidth: "520px" }}> ... </div>
```

Base `.modal-content` (`src/index.css`) is `width: 100%; max-width: 800px; max-height: 90vh; overflow-y: auto`, and the modal's height is driven entirely by its content (an id/name grid plus a `rows={6}` textarea). The result is a short, narrow box that wastes the vertical space available on the page and makes editing multi-line rule snippets cramped.

For contrast, `FragmentsManager` uses the `.modal-content.modal-wide` modifier (`width: 80%; max-width: 1200px`), but that only widens — it does not make the dialog tall, and it does not make the editor grow.

This change is presentation-only: it resizes the snippet dialog and lets the text editor fill it. CRUD logic, validation, fields, and the download link are untouched.

## Goals / Non-Goals

**Goals:**
- Make the snippet editor modal **wide** (remove the 520px cap) and **near-full-height** so it visually matches the page height.
- Make the plain-text `content` textarea **grow to fill** the dialog's remaining height so the extra space is usable for editing.
- Express the sizing in `src/index.css` via a dedicated class instead of inline styles.

**Non-Goals:**
- No change to CRUD behavior, field validation, the create/edit flow, or the download link.
- No change to the Fragments or Profiles modals (they keep their current sizing).
- No change to the snippet API or storage.

## Decisions

### Decision 1 — Dedicated `.snippet-modal` modifier, not reuse of `.modal-wide`
**Choice:** Add a `.modal-content.snippet-modal` rule and apply it to the snippet dialog; remove the inline `maxWidth: "520px"`.
**Rationale:** `.modal-wide` only widens (80%/1200px) and would leave the dialog short. The snippet editor needs a different contract — wide *and* tall *and* with a flexible editor area — so a dedicated modifier is clearer than layering overrides on `.modal-wide`.
**Alternative considered:** Reuse `.modal-wide` + inline `height`. Rejected — inline sizing is what made this awkward in the first place, and it would not express the "editor fills the space" behavior.

### Decision 2 — Fixed near-full-height dialog with a filling editor
**Choice:** `.modal-content.snippet-modal { width: 90%; max-width: 1100px; height: 90vh; }`, and make the modal body a flex column (`min-height: 0`) with the textarea wrapper growing (`flex-grow: 1`) and the textarea filling it (`flex-grow: 1; min-height: 12rem`).
**Rationale:** `height: 90vh` makes the dialog track the viewport height (the "match page height" request); `min-height: 0` on the flex children is required for a nested flex item to shrink/scroll correctly; the growing textarea converts the new height into editing room rather than empty space.
**Alternative considered:** Only raising `max-height`. Rejected — with `flex-grow` content the dialog would still collapse to its content height, so it would not actually match the page height.

### Decision 3 — Keep a narrow-viewport fallback
**Choice:** Under `max-width: 768px`, keep the dialog at ~95% width and `90vh` height (mirroring the existing `.modal-wide` media query).
**Rationale:** The wide layout should not overflow small screens; the existing pattern already does this for `.modal-wide`.

### Decision 4 — Height stays capped and scrollable
**Choice:** Keep `max-height: 90vh` semantics (via `height: 90vh`) and leave `overflow-y: auto` on the dialog so a very short viewport scrolls rather than clipping the footer.
**Rationale:** Prevents the action buttons from being pushed off-screen on small/short displays.

## Risks / Trade-offs

- **[Very short viewports]** A `90vh` dialog leaves little room for the overlay padding. → Mitigation: overlay already has `padding: 1rem`; `max-height`/`overflow-y: auto` keep the footer reachable.
- **[Nested flex sizing pitfalls]** A `flex-grow` textarea inside a scrolling flex container is a classic source of zero-height bugs. → Mitigation: set `min-height: 0` on the flex ancestors and an explicit `min-height` on the textarea.
- **[Naming]** `.snippet-modal` is snippet-specific; if other editors later need the same treatment, the rule can be generalized. → Accepted; generalize when there is a second consumer.

## Migration Plan

- No data/schema migration. Pure CSS + a small markup/class change.
- Deploy: edit `src/components/SnippetsPanel.tsx` and `src/index.css`. Rollback = revert those two files.

## Open Questions

- Exact target width (`1100px`) and height (`90vh`) are reasonable defaults; confirm in the browser and tune if it feels too large or too small.
