## Why

When editing a YAML fragment configuration, scrolling down the editor content causes the underlying text input area (`<textarea>`) to scroll out of focus, leaving the lower part of the text non-editable. Users cannot click or edit the text near the bottom of the editor window.

## What Changes

- Adjust the CSS layout styling for the YAML editor to move overflow and maximum height constraints from the editor wrapper component (`.yaml-simple-editor`) to the parent container (`.yaml-editor-container`).
- Set the editor component (`.yaml-simple-editor`) height to `auto`, allowing the input `<textarea>` to dynamically stretch to match the full height of the text content so it remains interactive and editable at all scroll positions.

## Capabilities

### New Capabilities

### Modified Capabilities
- `config-fragments-manager`: Ensure the YAML editor remains fully interactive and editable when content is scrolled.

## Impact

- CSS rules inside `src/index.css` related to YAML editors.
- UI editing behavior in the configuration fragments manager.
