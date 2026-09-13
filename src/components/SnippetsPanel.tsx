import React, { useState } from "react";
import { Plus, Edit2, Trash2, Copy, FileText } from "lucide-react";

export interface SnippetData {
  id: string;
  name: string;
  content: string;
  lastModified?: string;
}

interface SnippetsPanelProps {
  snippets: SnippetData[];
  authToken: string;
  onRefresh: () => void;
  showToast: (message: string, type: "success" | "error") => void;
}

/**
 * Snippets page — a sibling of the Fragments page, reached from the sidebar
 * navigation. Manages plain-text rule snippets (CRUD) and exposes a public
 * download link (`/snippet/<id>`) for each one.
 */
export const SnippetsPanel: React.FC<SnippetsPanelProps> = ({
  snippets,
  authToken,
  onRefresh,
  showToast,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSnippet, setEditingSnippet] = useState<SnippetData | null>(null);

  // Form Fields
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [content, setContent] = useState("");

  const openCreateModal = () => {
    setEditingSnippet(null);
    setId("");
    setName("");
    setContent("");
    setIsModalOpen(true);
  };

  const openEditModal = (snip: SnippetData) => {
    setEditingSnippet(snip);
    setId(snip.id);
    setName(snip.name);
    setContent(snip.content);
    setIsModalOpen(true);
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

    try {
      const response = await fetch("/api/snippets", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${authToken}`,
        },
        // content is plain text; empty string is allowed
        body: JSON.stringify({ id, name, content }),
      });

      const data = await response.json() as any;

      if (!response.ok) {
        throw new Error(data.error || "Failed to save snippet");
      }

      showToast("Snippet saved successfully!", "success");
      setIsModalOpen(false);
      onRefresh();
    } catch (err: any) {
      showToast(err.message || "Failed to save snippet", "error");
    }
  };

  const handleDelete = async (snippetId: string) => {
    if (!confirm("Are you sure you want to delete this snippet?")) {
      return;
    }

    try {
      const response = await fetch(`/api/snippets?id=${snippetId}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${authToken}`,
        },
      });

      const data = await response.json() as any;

      if (!response.ok) {
        throw new Error(data.error || "Failed to delete snippet");
      }

      showToast("Snippet deleted successfully", "success");
      onRefresh();
    } catch (err: any) {
      showToast(err.message || "Failed to delete snippet", "error");
    }
  };

  const copyLink = (link: string) => {
    navigator.clipboard.writeText(link);
    showToast("Download link copied to clipboard!", "success");
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">规则碎片 / Snippets</h2>
          <p className="page-subtitle">Manage reusable plain-text rule snippets with public download links.</p>
        </div>
        <button onClick={openCreateModal} className="btn btn-primary">
          <Plus size={16} />
          <span>Create Snippet</span>
        </button>
      </div>

      {snippets.length === 0 ? (
        <div className="card" style={{ padding: "1.5rem", color: "var(--text-muted)", fontSize: "0.9rem" }}>
          No snippets created yet.
        </div>
      ) : (
        <div className="dashboard-grid">
          {snippets.map((snip) => {
            const link = `${window.location.origin}/snippet/${snip.id}`;
            return (
              <div key={snip.id} className="card">
                <div className="snippet-card-head" style={{ marginBottom: "0.75rem" }}>
                  <h4 style={{ fontSize: "1.05rem", fontWeight: 600 }} title={snip.name}>{snip.name}</h4>
                  <div className="snippet-actions">
                    <button onClick={() => openEditModal(snip)} className="btn btn-secondary btn-icon" title="Edit">
                      <Edit2 size={14} />
                    </button>
                    <button onClick={() => handleDelete(snip.id)} className="btn btn-danger btn-icon" title="Delete">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="snippet-id" style={{ marginBottom: "0.75rem" }}>ID: {snip.id}</div>

                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: "0.75rem" }}>
                  <FileText size={14} />
                  <span>{(snip.content || "").split("\n").length} lines of text</span>
                </div>

                <div className="snippet-link">
                  <input
                    type="text"
                    className="input"
                    value={link}
                    readOnly
                    style={{ fontSize: "0.7rem", fontFamily: "var(--font-mono)", background: "#090d16" }}
                  />
                  <button onClick={() => copyLink(link)} className="btn btn-secondary btn-icon" title="Copy download link">
                    <Copy size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create/Edit Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: "520px" }}>
            <div className="modal-header">
              <h3 style={{ fontSize: "1.25rem", fontWeight: 700 }}>
                {editingSnippet ? `Edit Snippet: ${editingSnippet.name}` : "Create New Snippet"}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="btn btn-secondary btn-icon" style={{ padding: "0.25rem" }}>
                &times;
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                  <div className="input-group">
                    <label className="label">Snippet ID (kebab-case)</label>
                    <input
                      type="text"
                      className="input"
                      value={id}
                      onChange={(e) => setId(e.target.value.toLowerCase())}
                      placeholder="e.g. google-rules"
                      disabled={!!editingSnippet}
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
                      placeholder="e.g. Google Domains"
                      required
                    />
                  </div>
                </div>

                <div className="input-group">
                  <label className="label">Plain Text Content</label>
                  <textarea
                    className="input snippet-textarea"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder={"DOMAIN-SUFFIX,google.com,Proxy\nDOMAIN-SUFFIX,youtube.com,Proxy"}
                    rows={6}
                    style={{ fontFamily: "var(--font-mono)", fontSize: "0.85rem", resize: "vertical" }}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Snippet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
