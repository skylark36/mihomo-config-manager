## Why

Editing complex YAML configurations inside a plain textarea is error-prone and lacks visual clarity. Adding syntax highlighting to the YAML editor within the Fragments Manager will significantly improve readability, reduce formatting mistakes, and enhance the overall developer experience.

## What Changes

- Add custom syntax highlighting for YAML keys, values, comments, strings, and boolean values within the configuration editor in `FragmentsManager`.
- Update the code editor UI to support a overlaid/layered textarea approach where syntax-highlighted code is rendered behind a transparent caret-tracking textarea.
- Adjust the layout and spacing to keep text rendering identical between the textarea and syntax-highlighted display to avoid text misalignment.

## Capabilities

### New Capabilities

*(None)*

### Modified Capabilities

- `config-fragments-manager`: Modify the fragment editor interface requirement to specify that it must provide live YAML syntax highlighting to make editing config fragments more readable and reliable.

## Impact

- **Frontend Components**: `FragmentsManager.tsx` will be modified to replace/augment the plain textarea with a syntax-highlighting component.
- **Styling**: `src/index.css` will be updated with syntax highlighting styles and styles for aligning the text and overlay editor.
- **Dependencies**: No additional high-overhead libraries; custom lightweight tokenization/highlighting will be implemented to keep the bundle footprint small and avoid React 19 compatibility issues.
