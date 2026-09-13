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
    <aside className="snippets-panel">
      <div className="snippets-header">
        <div className="snippets-title">
          <FileText size={16} />
          <span>规则碎片</span>
        </div>
        <button onClick={openCreateModal} className="btn btn-primary btn-icon" title="New Snippet">
          <Plus size={16} />
        </button>
      </div>
      <div className="snippets-subtitle">Snippets</div>

      <div className="snippets-list">
        {snippets.length === 0 ? (
          <div className="snippets-empty">No snippets yet.</div>
        ) : (
          snippets.map((snip) => {
            const link = `${window.location.origin}/snippet/${snip.id}`;
            return (
              <div key={snip.id} className="snippet-card">
                <div className="snippet-card-head">
                  <span className="snippet-name" title={snip.name}>{snip.name}</span>
                  <div className="snippet-actions">
                    <button onClick={() => openEditModal(snip)} className="btn btn-secondary btn-icon" title="Edit">
                      <Edit2 size={13} />
                    </button>
                    <button onClick={() => handleDelete(snip.id)} className="btn btn-danger btn-icon" title="Delete">
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
                <div className="snippet-id">ID: {snip.id}</div>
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
          })
        )}
      </div>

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
    </aside>
  );
};
