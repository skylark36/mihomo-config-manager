import React, { useState, useEffect } from "react";
import { Layers, FileCode, ScrollText, LogOut, ShieldAlert, Check, Settings, Activity } from "lucide-react";
import { FragmentsManager } from "./components/FragmentsManager";
import type { FragmentData } from "./components/FragmentsManager";
import { ProfilesManager } from "./components/ProfilesManager";
import type { ProfileData } from "./components/ProfilesManager";
import { SnippetsPanel } from "./components/SnippetsPanel";
import type { SnippetData } from "./components/SnippetsPanel";
import { SetupInstructions } from "./components/SetupInstructions";

interface Toast {
  id: string;
  message: string;
  type: "success" | "error";
}

const App: React.FC = () => {
  // Authentication State
  const [authToken, setAuthToken] = useState<string>(() => {
    return localStorage.getItem("mihomo_admin_token") || "";
  });
  const [authInput, setAuthInput] = useState("");

  // Navigation State
  const [activeTab, setActiveTab] = useState<"profiles" | "fragments" | "snippets" | "setup">("profiles");

  // API Data State
  const [fragments, setFragments] = useState<FragmentData[]>([]);
  const [profiles, setProfiles] = useState<ProfileData[]>([]);
  const [snippets, setSnippets] = useState<SnippetData[]>([]);
  const [loading, setLoading] = useState(false);

  // Toast Queue
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = (message: string, type: "success" | "error") => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  // Fetch all database records
  const fetchData = async () => {
    if (!authToken) return;
    setLoading(true);
    try {
      // Fetch fragments
      const fragRes = await fetch("/api/fragments", {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (fragRes.status === 401) {
        handleLogout();
        showToast("Session expired. Please log in again.", "error");
        return;
      }
      if (!fragRes.ok) throw new Error("Failed to fetch fragments");
      const fragData = await fragRes.json() as FragmentData[];
      setFragments(fragData);

      // Fetch profiles
      const profRes = await fetch("/api/profiles", {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (profRes.status === 401) {
        handleLogout();
        showToast("Session expired. Please log in again.", "error");
        return;
      }
      if (!profRes.ok) throw new Error("Failed to fetch profiles");
      const profData = await profRes.json() as ProfileData[];
      setProfiles(profData);

      // Fetch snippets
      const snipRes = await fetch("/api/snippets", {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (snipRes.status === 401) {
        handleLogout();
        showToast("Session expired. Please log in again.", "error");
        return;
      }
      if (!snipRes.ok) throw new Error("Failed to fetch snippets");
      const snipData = await snipRes.json() as SnippetData[];
      setSnippets(snipData);
    } catch (err: any) {
      showToast(err.message || "Failed to load database values", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [authToken]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!authInput.trim()) {
      showToast("Token cannot be empty", "error");
      return;
    }
    localStorage.setItem("mihomo_admin_token", authInput);
    setAuthToken(authInput);
    showToast("Logged in successfully", "success");
  };

  const handleLogout = () => {
    localStorage.removeItem("mihomo_admin_token");
    setAuthToken("");
    setFragments([]);
    setProfiles([]);
    setSnippets([]);
  };

  // Auth Screen View
  if (!authToken) {
    return (
      <div className="auth-wrapper">
        <div className="auth-card">
          <div style={{ display: "flex", justifyContent: "center", marginBottom: "1rem" }}>
            <Activity size={40} className="brand-icon" />
          </div>
          <h1 className="auth-title">Mihomo Configs</h1>
          <p className="auth-subtitle">Enter your admin token to manage YAML fragments and composition profiles.</p>
          
          <form onSubmit={handleLogin}>
            <div className="input-group">
              <input
                type="password"
                className="input"
                value={authInput}
                onChange={(e) => setAuthInput(e.target.value)}
                placeholder="Enter MIHOMO_ADMIN_TOKEN"
                required
              />
            </div>
            <button type="submit" className="btn btn-primary w-full" style={{ marginTop: "1rem" }}>
              Sign In
            </button>
          </form>
        </div>

        {/* Toast Queue Overlay */}
        <div className="toast-container">
          {toasts.map((t) => (
            <div key={t.id} className={`toast toast-${t.type}`}>
              {t.type === "success" ? <Check size={16} /> : <ShieldAlert size={16} />}
              <span>{t.message}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Dashboard Dashboard View
  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div className="brand-section">
          <Activity size={24} className="brand-icon" />
          <span className="brand-name">Mihomo Manager</span>
        </div>

        <nav className="nav-links">
          <button
            onClick={() => setActiveTab("profiles")}
            className={`nav-item ${activeTab === "profiles" ? "active" : ""}`}
          >
            <Layers size={18} />
            <span>Profiles</span>
          </button>
          <button
            onClick={() => setActiveTab("fragments")}
            className={`nav-item ${activeTab === "fragments" ? "active" : ""}`}
          >
            <FileCode size={18} />
            <span>Fragments</span>
          </button>
          <button
            onClick={() => setActiveTab("snippets")}
            className={`nav-item ${activeTab === "snippets" ? "active" : ""}`}
          >
            <ScrollText size={18} />
            <span>Snippets</span>
          </button>
          <button
            onClick={() => setActiveTab("setup")}
            className={`nav-item ${activeTab === "setup" ? "active" : ""}`}
          >
            <Settings size={18} />
            <span>Setup Bindings</span>
          </button>
        </nav>

        <div className="sidebar-footer">
          <button onClick={handleLogout} className="logout-btn">
            <LogOut size={18} />
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      {/* Main Panel Content */}
      <main className="main-panel">
        {loading && (
          <div style={{ position: "fixed", top: "1rem", right: "1rem", background: "rgba(0,0,0,0.6)", padding: "0.5rem 1rem", borderRadius: "20px", fontSize: "0.8rem", color: "var(--text-secondary)", zIndex: 500 }}>
            Syncing database...
          </div>
        )}

        {activeTab === "profiles" && (
          <ProfilesManager
            profiles={profiles}
            fragments={fragments}
            authToken={authToken}
            onRefresh={fetchData}
            showToast={showToast}
          />
        )}

        {activeTab === "fragments" && (
          <FragmentsManager
            fragments={fragments}
            authToken={authToken}
            onRefresh={fetchData}
            showToast={showToast}
          />
        )}

        {activeTab === "snippets" && (
          <SnippetsPanel
            snippets={snippets}
            authToken={authToken}
            onRefresh={fetchData}
            showToast={showToast}
          />
        )}

        {activeTab === "setup" && <SetupInstructions />}
      </main>

      {/* Toast Queue Overlay */}
      <div className="toast-container">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.type}`}>
            {t.type === "success" ? <Check size={16} /> : <ShieldAlert size={16} />}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default App;
