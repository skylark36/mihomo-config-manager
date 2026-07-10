import React, { useState } from "react";
import { Plus, Edit2, Trash2, Code, ShieldAlert, Check } from "lucide-react";
import { parse } from "yaml";

export interface FragmentData {
  id: string;
  name: string;
  type: "general" | "proxy" | "rule";
  content: string;
  lastModified?: string;
}

interface FragmentsManagerProps {
  fragments: FragmentData[];
  authToken: string;
  onRefresh: () => void;
  showToast: (message: string, type: "success" | "error") => void;
}

export const FragmentsManager: React.FC<FragmentsManagerProps> = ({
  fragments,
  authToken,
  onRefresh,
  showToast,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingFragment, setEditingFragment] = useState<FragmentData | null>(null);

  // Form Fields
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [type, setType] = useState<"general" | "proxy" | "rule">("proxy");
  const [content, setContent] = useState("");
  
  // Syntax check state
  const [yamlError, setYamlError] = useState<string | null>(null);

  const openCreateModal = () => {
    setEditingFragment(null);
    setId("");
    setName("");
    setType("proxy");
    setContent("");
    setYamlError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (frag: FragmentData) => {
    setEditingFragment(frag);
    setId(frag.id);
    setName(frag.name);
    setType(frag.type);
    setContent(frag.content);
    setYamlError(null);
    setIsModalOpen(true);
  };

  const handleContentChange = (val: string) => {
    setContent(val);
    if (!val.trim()) {
      setYamlError(null);
      return;
    }
    // Perform real-time validation check
    try {
      parse(val);
      setYamlError(null);
    } catch (err: any) {
      setYamlError(err.message || "Invalid YAML syntax");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!id.trim() || !name.trim()) {
      showToast("ID and Name are required", "error");
      return;
    }

    // Validate ID format (alphanumeric, hyphens, underscores)
    const idRegex = /^[a-zA-Z0-9-_]+$/;
    if (!idRegex.test(id)) {
      showToast("ID must contain only letters, numbers, hyphens, and underscores", "error");
      return;
    }

    // Double check YAML syntax
    try {
      parse(content);
    } catch (err: any) {
      showToast(`Invalid YAML format: ${err.message}`, "error");
      setYamlError(err.message);
      return;
    }

    try {
      const response = await fetch("/api/fragments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${authToken}`,
        },
        body: JSON.stringify({ id, name, type, content }),
      });

      const data = await response.json() as any;

      if (!response.ok) {
        throw new Error(data.error || "Failed to save fragment");
      }

      showToast("Fragment saved successfully!", "success");
      setIsModalOpen(false);
      onRefresh();
    } catch (err: any) {
      showToast(err.message || "Failed to save fragment", "error");
    }
  };

  const handleDelete = async (fragId: string) => {
    if (!confirm("Are you sure you want to delete this fragment? Profiles using it will fail to compile.")) {
      return;
    }

    try {
      const response = await fetch(`/api/fragments?id=${fragId}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${authToken}`,
        },
      });

      const data = await response.json() as any;

      if (!response.ok) {
        throw new Error(data.error || "Failed to delete fragment");
      }

      showToast("Fragment deleted successfully", "success");
      onRefresh();
    } catch (err: any) {
      showToast(err.message || "Failed to delete fragment", "error");
    }
  };

  // Group fragments by type
  const grouped = {
    general: fragments.filter((f) => f.type === "general"),
    proxy: fragments.filter((f) => f.type === "proxy"),
    rule: fragments.filter((f) => f.type === "rule"),
  };

  const renderFragmentSection = (title: string, frags: FragmentData[], typeName: "general" | "proxy" | "rule") => {
    const badgeClass = `badge badge-${typeName}`;
    return (
      <div style={{ marginBottom: "2.5rem" }}>
        <h3 style={{ fontSize: "1.2rem", fontWeight: 600, marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <span className={badgeClass}>{typeName}</span>
          <span>{title} ({frags.length})</span>
        </h3>
        {frags.length === 0 ? (
          <div className="card" style={{ padding: "1.5rem", color: "var(--text-muted)", fontSize: "0.9rem" }}>
            No {typeName} fragments created yet.
          </div>
        ) : (
          <div className="dashboard-grid">
            {frags.map((frag) => (
              <div key={frag.id} className="card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.75rem" }}>
                  <h4 style={{ fontSize: "1.05rem", fontWeight: 600 }}>{frag.name}</h4>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button onClick={() => openEditModal(frag)} className="btn btn-secondary btn-icon" title="Edit">
                      <Edit2 size={14} />
                    </button>
                    <button onClick={() => handleDelete(frag.id)} className="btn btn-danger btn-icon" title="Delete">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", fontFamily: "var(--font-mono)", marginBottom: "0.75rem" }}>
                  ID: {frag.id}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                  <Code size={14} />
                  <span>{(frag.content || "").split("\n").length} lines of YAML</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Config Fragments</h2>
          <p className="page-subtitle">Manage reusable General, Proxy, and Rule YAML configuration blocks.</p>
        </div>
        <button onClick={openCreateModal} className="btn btn-primary">
          <Plus size={16} />
          <span>Create Fragment</span>
        </button>
      </div>

      {renderFragmentSection("General Settings", grouped.general, "general")}
      {renderFragmentSection("Proxy Layouts", grouped.proxy, "proxy")}
      {renderFragmentSection("Routing Rules", grouped.rule, "rule")}

      {/* Create/Edit Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 style={{ fontSize: "1.25rem", fontWeight: 700 }}>
                {editingFragment ? `Edit Fragment: ${editingFragment.name}` : "Create New Fragment"}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="btn btn-secondary btn-icon" style={{ padding: "0.25rem" }}>
                &times;
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                  <div className="input-group">
                    <label className="label">Fragment ID (kebab-case)</label>
                    <input
                      type="text"
                      className="input"
                      value={id}
                      onChange={(e) => setId(e.target.value.toLowerCase())}
                      placeholder="e.g. dns-config"
                      disabled={!!editingFragment}
                      required
                    />
                  </div>
                  <div className="input-group">
                    <label className="label">Friendly Name</label>
                    <input
                      type="text"
                      className="input"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Standard DNS Settings"
                      required
                    />
                  </div>
                </div>

                <div className="input-group">
                  <label className="label">Fragment Category</label>
                  <select
                    className="select"
                    value={type}
                    onChange={(e) => setType(e.target.value as any)}
                    disabled={!!editingFragment}
                  >
                    <option value="general">General (DNS, Ports, Controller, etc.)</option>
                    <option value="proxy">Proxy (Proxies, Groups, Providers)</option>
                    <option value="rule">Rule (Rules, Rule Providers)</option>
                  </select>
                </div>

                <div className="input-group">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <label className="label">YAML Content</label>
                    {yamlError ? (
                      <span style={{ color: "var(--color-error)", fontSize: "0.75rem", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                        <ShieldAlert size={12} />
                        <span>Syntax Error</span>
                      </span>
                    ) : content.trim() ? (
                      <span style={{ color: "var(--color-success)", fontSize: "0.75rem", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                        <Check size={12} />
                        <span>Valid YAML</span>
                      </span>
                    ) : null}
                  </div>
                  <div className="code-editor-container">
                    <textarea
                      className="editor-textarea"
                      value={content}
                      onChange={(e) => handleContentChange(e.target.value)}
                      placeholder={
                        type === "general"
                          ? "port: 7890\nsocks-port: 7891\nmixed-port: 7892\nmode: rule\ndns:\n  enable: true\n  nameserver:\n    - 8.8.8.8"
                          : type === "proxy"
                          ? "proxies:\n  - name: NodeA\n    type: ss\n    server: ss.example.com\n    port: 443\n    cipher: aes-128-gcm\n    password: pwd"
                          : "rules:\n  - DOMAIN-SUFFIX,google.com,Proxy\n  - MATCH,DIRECT"
                      }
                      required
                    />
                  </div>
                  {yamlError && (
                    <div style={{ color: "var(--color-error)", fontSize: "0.8rem", marginTop: "0.5rem", background: "rgba(244, 63, 94, 0.05)", border: "1px solid rgba(244, 63, 94, 0.15)", padding: "0.5rem", borderRadius: "4px", fontFamily: "var(--font-mono)", whiteSpace: "pre-wrap" }}>
                      {yamlError}
                    </div>
                  )}
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={!!yamlError}>
                  Save Fragment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
