## Context

The YAML code editor (leveraging `react-simple-code-editor`) is implemented via the `YamlEditor` component and styled in `src/index.css`.
Currently, the editor wrapper element (`.yaml-simple-editor`) has a fixed height of `350px` and `overflow-y: auto !important`.
In `react-simple-code-editor`, the component container positions a transparent input `<textarea>` absolutely over a highlighted `<pre>` element. Since the wrapper has a fixed height, the `<textarea>` inherits `height: 100%` (capped at 350px).
When the YAML text size exceeds 350px, scrolling down causes the 350px-high `<textarea>` to scroll upwards out of view, while the `<pre>` element continues to render the text. Consequently, clicking or trying to edit the lower half of the editor window fails because the `<textarea>` input is no longer present there.

## Goals / Non-Goals

**Goals:**
- Enable click-to-edit and keyboard focus throughout the entire length of the scrolled YAML content in the editor.
- Retain the maximum height of `350px` on the visual editor layout within the modal.
- Maintain syntax highlighting and real-time syntax checking.

**Non-Goals:**
- Replacing `react-simple-code-editor` with another editor library.

## Decisions

### Decision 1: Shift height & scrolling to parent container
- **Approach**: Adjust the CSS rules in `src/index.css` by:
  - Setting `overflow-y: auto` and `max-height: 350px` on `.yaml-editor-container`.
  - Setting `height: auto` on `.yaml-simple-editor` so it expands dynamically to fit the full height of the text content.
  - This ensures that the `<textarea>` (with its `height: 100%` relative to the editor component) expands to match the full height of the code. The outer container handles scroll viewport movement, causing both `<textarea>` and `<pre>` to scroll together, preserving click interaction at all points.

## Risks / Trade-offs

- [Risk]: Changing scroll containers might affect other CSS declarations inside the page layout or modals.
  - [Mitigation]: Verify and test editing within the fragment creation/edit modal and check scroll boundaries.
