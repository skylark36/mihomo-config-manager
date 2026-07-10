## Context

The mihomo-manager dashboard includes a configuration editor for three categories of YAML fragments: General, Proxy, and Rule. Currently, this editor is a basic HTML `<textarea>` with no syntax highlighting, making it difficult for administrators to edit complex configurations without errors.

## Goals / Non-Goals

**Goals:**
- Implement real-time YAML syntax highlighting in the fragment editing interface.
- Highlight YAML elements such as keys, string values, booleans, numbers, comments, and list indicators.
- Retain standard editing behaviors: typing, copy/paste, undo/redo, text selection, and resize.
- Utilize the lightweight, open-source overlay editor `react-simple-code-editor` and the `prismjs` tokenizer for robust syntax highlighting.

**Non-Goals:**
- Fully featured IDE capabilities like autocompletion, hover documentation, or formatting.
- Syntax highlighting for other languages (JSON, INI, etc.).

## Decisions

### 1. Overlay Editor using `react-simple-code-editor`
Instead of writing a custom ref-based scroll-syncing component, we will use `react-simple-code-editor` to overlay a transparent textarea on top of a syntax-highlighted block.
- **Alternatives Considered:**
  - *Custom layered overlay component*: Built in the initial version, but `react-simple-code-editor` provides a more mature cursor/indentation control and more reliable caret alignment.
  - *Monaco Editor*: Too heavy, complex worker configuration.
- **Rationale:**
  - `react-simple-code-editor` is extremely lightweight (< 2KB gzipped) and preserves native browser undo/redo history and text selection.

### 2. Tokenization using `prismjs`
We will use `prismjs` with the YAML language definition to tokenize code inputs.
- **Rationale:**
  - `prismjs` is the standard library used with `react-simple-code-editor`. It offers comprehensive, spec-compliant YAML highlighting (correctly parsing complex strings, nested maps, and blocks) and has minimal package overhead.

### 3. Styling Integration
We will configure the theme and layout styling in `src/index.css`.
- The editor will use a custom-tailored dark theme matching the dashboard's design system.
- Styling is applied to the editor's container, textarea, and Prism token classes (e.g. `.token.key`, `.token.string`, `.token.comment`).

### 4. Preview Dialog Syntax Highlighting
We will use `prismjs` directly in `ProfilesManager.tsx` to highlight the read-only YAML configuration preview. Because this interface does not need editing capability, it will use a standard `<pre>` block styled with the `.yaml-editor-highlight` class to reuse all token colors defined in `src/index.css`.

## Risks / Trade-offs

- **[Risk] Styling Jitter/Mismatch:** Overriding `react-simple-code-editor` container rules could break caret alignment if font rules are not perfectly matched.
  - **Mitigation:** Rely on `react-simple-code-editor` default alignment styles and apply custom colors to the generated Prism tokens instead of restructuring the container dimensions.

