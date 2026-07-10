## 1. Core Component Implementation

- [x] 1.1 Install dependencies: `react-simple-code-editor`, `prismjs`, and devDependency `@types/prismjs`.
- [x] 1.2 Implement the `YamlEditor` component in `src/components/YamlEditor.tsx` using `react-simple-code-editor` and `prismjs`.
- [x] 1.3 Configure PrismJS for YAML syntax loading.

## 2. Integration and Styling

- [x] 2.1 Update `src/index.css` to style `react-simple-code-editor` and add dark theme syntax colors matching Prism's output tokens.
- [x] 2.2 Verify and adjust `YamlEditor` usage inside `src/components/FragmentsManager.tsx`.
- [x] 2.3 Integrate syntax highlighting into the preview composition modal in `src/components/ProfilesManager.tsx` using PrismJS.

## 3. Verification

- [x] 3.1 Build the application using `npm run build` to verify there are no TypeScript or compilation errors.
- [x] 3.2 Verify the final editor and preview modal behavior manually in the browser.
