import React from "react";
import Editor from "react-simple-code-editor";
import Prism from "prismjs";

// Import the YAML component for Prism
import "prismjs/components/prism-yaml";

// Handle CommonJS vs ES Module import compatibility for react-simple-code-editor
const CodeEditor = (Editor as any).default || Editor;

interface YamlEditorProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  required?: boolean;
}

export const YamlEditor: React.FC<YamlEditorProps> = ({
  value,
  onChange,
  placeholder,
}) => {
  const highlight = (code: string) => {
    return Prism.highlight(code, Prism.languages.yaml, "yaml");
  };

  return (
    <div className="yaml-editor-container">
      <CodeEditor
        value={value}
        onValueChange={onChange}
        highlight={highlight}
        padding={16}
        className="yaml-simple-editor"
        placeholder={placeholder}
        textareaClassName="yaml-editor-textarea"
        preClassName="yaml-editor-highlight"
        textareaId="yaml-editor-input"
      />
    </div>
  );
};
