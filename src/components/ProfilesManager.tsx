import React, { useState } from "react";
import { Plus, Edit2, Trash2, Link, Copy, RefreshCw, Layers, Eye } from "lucide-react";
import type { FragmentData } from "./FragmentsManager";
import Prism from "prismjs";
import "prismjs/components/prism-yaml";

export interface ProfileData {
  id: string;
  name: string;
  generalFragmentId: string;
  proxyFragmentId: string;
  ruleFragmentId: string;
  token: string;
}

interface ProfilesManagerProps {
  profiles: ProfileData[];
  fragments: FragmentData[];
  authToken: string;
  onRefresh: () => void;
  showToast: (message: string, type: "success" | "error") => void;
}

// Simple UUID generator
const generateUUID = () => {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

export const ProfilesManager: React.FC<ProfilesManagerProps> = ({
  profiles,
  fragments,
  authToken,
  onRefresh,
  showToast,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<ProfileData | null>(null);

  // Form Fields
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [generalId, setGeneralId] = useState("");
  const [proxyId, setProxyId] = useState("");
  const [ruleId, setRuleId] = useState("");
  const [token, setToken] = useState("");

  // Recompile / Preview States
  const [previewConfig, setPreviewConfig] = useState<string | null>(null);
  const [previewName, setPreviewName] = useState<string>("");
  const [compilingProfileId, setCompilingProfileId] = useState<string | null>(null);
  const [previewingProfileId, setPreviewingProfileId] = useState<string | null>(null);

  const handleRecompile = async (profile: ProfileData) => {
    setCompilingProfileId(profile.id);
    try {
      const response = await fetch(`/sub/${profile.token}`);
      const text = await response.text();
      if (!response.ok) {
        throw new Error(text || "Failed to compile configuration");
      }
      showToast("Config compiled successfully!", "success");
    } catch (err: any) {
      showToast(err.message || "Failed to compile config", "error");
    } finally {
      setCompilingProfileId(null);
    }
  };

  const handlePreview = async (profile: ProfileData) => {
    setPreviewingProfileId(profile.id);
    try {
      const response = await fetch(`/sub/${profile.token}`);
      const text = await response.text();
      if (!response.ok) {
        throw new Error(text || "Failed to fetch preview configuration");
      }
      setPreviewConfig(text);
      setPreviewName(profile.name);
    } catch (err: any) {
      showToast(err.message || "Failed to fetch preview config", "error");
    } finally {
      setPreviewingProfileId(null);
    }
  };

  const availableGenerals = fragments.filter((f) => f.type === "general");
  const availableProxies = fragments.filter((f) => f.type === "proxy");
  const availableRules = fragments.filter((f) => f.type === "rule");

  const openCreateModal = () => {
    setEditingProfile(null);
    setId("");
    setName("");
    setGeneralId(availableGenerals[0]?.id || "");
    setProxyId(availableProxies[0]?.id || "");
    setRuleId(availableRules[0]?.id || "");
    setToken(generateUUID());
    setIsModalOpen(true);
  };

  const openEditModal = (profile: ProfileData) => {
    setEditingProfile(profile);
    setId(profile.id);
    setName(profile.name);
    setGeneralId(profile.generalFragmentId);
    setProxyId(profile.proxyFragmentId || "");
    setRuleId(profile.ruleFragmentId || "");
    setToken(profile.token);
    setIsModalOpen(true);
  };

  const regenerateToken = () => {
    setToken(generateUUID());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!id.trim() || !name.trim() || !token.trim()) {
      showToast("ID, Name, and Token are required", "error");
      return;
    }

    if (!generalId || !proxyId || !ruleId) {
      showToast("All three fragments (General, Proxy, Rule) must be selected", "error");
      return;
    }

    const idRegex = /^[a-zA-Z0-9-_]+$/;
    if (!idRegex.test(id)) {
      showToast("ID must contain only letters, numbers, hyphens, and underscores", "error");
      return;
    }

    try {
      const response = await fetch("/api/profiles", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          id,
          name,
          generalFragmentId: generalId,
          proxyFragmentId: proxyId,
          ruleFragmentId: ruleId,
          token,
        }),
      });

      const data = await response.json() as any;

      if (!response.ok) {
        throw new Error(data.error || "Failed to save profile");
      }

      showToast("Profile saved successfully!", "success");
      setIsModalOpen(false);
      onRefresh();
    } catch (err: any) {
      showToast(err.message || "Failed to save profile", "error");
    }
  };

  const handleDelete = async (profileId: string) => {
    if (!confirm("Are you sure you want to delete this profile? Associated token mapping will be removed.")) {
      return;
    }

    try {
      const response = await fetch(`/api/profiles?id=${profileId}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${authToken}`,
        },
      });

      const data = await response.json() as any;

      if (!response.ok) {
        throw new Error(data.error || "Failed to delete profile");
      }

      showToast("Profile deleted successfully", "success");
      onRefresh();
    } catch (err: any) {
      showToast(err.message || "Failed to delete profile", "error");
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    showToast("Subscription link copied to clipboard!", "success");
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Config Profiles</h2>
          <p className="page-subtitle">Compose complete Mihomo configurations by joining general, proxy, and rule fragments.</p>
        </div>
        <button onClick={openCreateModal} className="btn btn-primary">
          <Plus size={16} />
          <span>Compose Profile</span>
        </button>
      </div>

      {profiles.length === 0 ? (
        <div className="card" style={{ padding: "3rem", textAlign: "center", color: "var(--text-secondary)" }}>
          <Layers size={40} style={{ color: "var(--text-muted)", marginBottom: "1rem" }} />
          <h3>No profiles composed yet</h3>
          <p style={{ fontSize: "0.875rem", color: "var(--text-muted)", marginTop: "0.25rem", marginBottom: "1.5rem" }}>
            Get started by composing your first Mihomo configuration profile.
          </p>
          <button onClick={openCreateModal} className="btn btn-primary">
            Compose Profile
          </button>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          {profiles.map((profile) => {
            const subUrl = `${window.location.origin}/sub/${profile.token}`;
            const linkedGeneral = fragments.find((f) => f.id === profile.generalFragmentId);
            const linkedProxy = fragments.find((f) => f.id === profile.proxyFragmentId);
            const linkedRule = fragments.find((f) => f.id === profile.ruleFragmentId);

            return (
              <div key={profile.id} className="card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1rem" }}>
                  <div>
                    <h3 style={{ fontSize: "1.25rem", fontWeight: 700, marginBottom: "0.25rem" }}>{profile.name}</h3>
                    <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", fontSize: "0.8rem" }}>
                      <span className="badge badge-general">General: {linkedGeneral?.name || "None"}</span>
                      <span className="badge badge-proxy">Proxy: {linkedProxy?.name || "None"}</span>
                      <span className="badge badge-rule">Rule: {linkedRule?.name || "None"}</span>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button onClick={() => openEditModal(profile)} className="btn btn-secondary btn-icon" title="Edit Composition">
                      <Edit2 size={16} />
                    </button>
                    <button onClick={() => handleDelete(profile.id)} className="btn btn-danger btn-icon" title="Delete Profile">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                <div className="info-box" style={{ background: "rgba(15, 23, 42, 0.4)", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                    <Link size={12} />
                    <span>Mihomo Subscription URL</span>
                  </div>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <input
                      type="text"
                      className="input"
                      value={subUrl}
                      readOnly
                      style={{ fontSize: "0.85rem", fontFamily: "var(--font-mono)", background: "#090d16" }}
                    />
                    <button onClick={() => copyToClipboard(subUrl)} className="btn btn-secondary" style={{ padding: "0.5rem 1rem" }}>
                      <Copy size={16} />
                      <span>Copy</span>
                    </button>
                    <button 
                      type="button"
                      onClick={() => handleRecompile(profile)} 
                      className="btn btn-secondary" 
                      style={{ padding: "0.5rem 1rem" }}
                      disabled={compilingProfileId === profile.id || previewingProfileId === profile.id}
                    >
                      <RefreshCw size={16} className={compilingProfileId === profile.id ? "spin" : ""} />
                      <span>{compilingProfileId === profile.id ? "Compiling..." : "Recompile"}</span>
                    </button>
                    <button 
                      type="button"
                      onClick={() => handlePreview(profile)} 
                      className="btn btn-secondary" 
                      style={{ padding: "0.5rem 1rem" }}
                      disabled={compilingProfileId === profile.id || previewingProfileId === profile.id}
                    >
                      <Eye size={16} className={previewingProfileId === profile.id ? "spin" : ""} />
                      <span>{previewingProfileId === profile.id ? "Loading..." : "Preview"}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Composition Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: "600px" }}>
            <div className="modal-header">
              <h3 style={{ fontSize: "1.25rem", fontWeight: 700 }}>
                {editingProfile ? `Edit Profile: ${editingProfile.name}` : "Compose Profile"}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="btn btn-secondary btn-icon" style={{ padding: "0.25rem" }}>
                &times;
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body" style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                
                {/* Basic Fields */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr", gap: "1rem" }}>
                  <div className="input-group">
                    <label className="label">Profile ID (kebab-case)</label>
                    <input
                      type="text"
                      className="input"
                      value={id}
                      onChange={(e) => setId(e.target.value.toLowerCase())}
                      placeholder="e.g. home-profile"
                      disabled={!!editingProfile}
                      required
                    />
                  </div>
                  <div className="input-group">
                    <label className="label">Profile Name</label>
                    <input
                      type="text"
                      className="input"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Home Wi-Fi Config"
                      required
                    />
                  </div>
                </div>

                {/* Token Block */}
                <div className="input-group">
                  <label className="label">Access Token (UUID)</label>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <input
                      type="text"
                      className="input"
                      value={token}
                      onChange={(e) => setToken(e.target.value)}
                      placeholder="Security token"
                      required
                      style={{ fontFamily: "var(--font-mono)" }}
                    />
                    <button type="button" onClick={regenerateToken} className="btn btn-secondary" title="Regenerate Token">
                      <RefreshCw size={16} />
                      <span>Generate</span>
                    </button>
                  </div>
                </div>

                {/* General Fragment selection */}
                <div className="input-group">
                  <label className="label">General Settings Fragment (DNS & Ports)</label>
                  {availableGenerals.length === 0 ? (
                    <div style={{ fontSize: "0.85rem", color: "var(--color-error)" }}>
                      No General fragments found. Create one in the Fragments tab first.
                    </div>
                  ) : (
                    <select className="select" value={generalId} onChange={(e) => setGeneralId(e.target.value)} required>
                      <option value="">Select a general settings fragment...</option>
                      {availableGenerals.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name} ({g.id})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Proxy Fragment selection */}
                <div className="input-group">
                  <label className="label">Proxy Settings Fragment (Proxies & Groups)</label>
                  {availableProxies.length === 0 ? (
                    <div style={{ fontSize: "0.85rem", color: "var(--color-error)" }}>
                      No Proxy fragments found. Create one in the Fragments tab first.
                    </div>
                  ) : (
                    <select className="select" value={proxyId} onChange={(e) => setProxyId(e.target.value)} required>
                      <option value="">Select a proxy settings fragment...</option>
                      {availableProxies.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.id})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Rule Fragment selection */}
                <div className="input-group">
                  <label className="label">Routing Rules Fragment (Rules & Providers)</label>
                  {availableRules.length === 0 ? (
                    <div style={{ fontSize: "0.85rem", color: "var(--color-error)" }}>
                      No Rule fragments found. Create one in the Fragments tab first.
                    </div>
                  ) : (
                    <select className="select" value={ruleId} onChange={(e) => setRuleId(e.target.value)} required>
                      <option value="">Select a rules fragment...</option>
                      {availableRules.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name} ({r.id})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Composition
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Preview Compiled Config Modal */}
      {previewConfig && (
        <div className="modal-overlay">
          <div className="modal-content modal-wide">
            <div className="modal-header">
              <h3 style={{ fontSize: "1.25rem", fontWeight: 700 }}>
                Compiled Preview: {previewName}
              </h3>
              <button onClick={() => setPreviewConfig(null)} className="btn btn-secondary btn-icon" style={{ padding: "0.25rem" }}>
                &times;
              </button>
            </div>
            <div className="modal-body" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div className="info-box">
                Below is the compiled YAML configuration merged dynamically from your fragments.
              </div>
              <div className="code-editor-container" style={{ background: "#090d16" }}>
                <pre 
                  className="yaml-editor-highlight"
                  style={{
                    padding: "1rem",
                    margin: 0,
                    maxHeight: "450px",
                    overflowY: "auto",
                    color: "#e2e8f0",
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.85rem",
                    lineHeight: "1.5",
                    whiteSpace: "pre-wrap"
                  }}
                  dangerouslySetInnerHTML={{
                    __html: Prism.highlight(previewConfig, Prism.languages.yaml, "yaml")
                  }}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button 
                type="button" 
                onClick={() => {
                  navigator.clipboard.writeText(previewConfig);
                  showToast("YAML config copied to clipboard!", "success");
                }} 
                className="btn btn-primary"
                style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
              >
                <Copy size={16} />
                <span>Copy YAML</span>
              </button>
              <button type="button" onClick={() => setPreviewConfig(null)} className="btn btn-secondary">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
