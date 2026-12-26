import React from "react";
import { Terminal, Shield, Database, Cloud } from "lucide-react";

export const SetupInstructions: React.FC = () => {
  return (
    <div style={{ maxWidth: "900px" }}>
      <div className="page-header">
        <div>
          <h2 className="page-title">Cloudflare Binding Setup</h2>
          <p className="page-subtitle">Configure your serverless KV and environmental resources.</p>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
        
        {/* Step 1 */}
        <div className="card">
          <h3 style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "1.1rem", fontWeight: 600, marginBottom: "1rem" }}>
            <Terminal size={18} style={{ color: "var(--accent)" }} />
            <span>1. Create Cloudflare Resources</span>
          </h3>
          <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)", marginBottom: "1rem" }}>
            Run the following command using Wrangler CLI to initialize your KV namespace:
          </p>
          <div className="code-block">
            # Create KV Namespace for configuration and fragments storage<br />
            npx wrangler kv:namespace create MIHOMO_KV
          </div>
        </div>

        {/* Step 2 */}
        <div className="card">
          <h3 style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "1.1rem", fontWeight: 600, marginBottom: "1rem" }}>
            <Database size={18} style={{ color: "var(--color-proxy)" }} />
            <span>2. Bind Resources in Cloudflare Dashboard</span>
          </h3>
          <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)", marginBottom: "0.75rem" }}>
            Go to your Cloudflare Dashboard &rarr; <b>Workers & Pages</b> &rarr; <b>Your Project</b> &rarr; <b>Settings</b> &rarr; <b>Functions</b> (or Bindings) and add:
          </p>
          <ul style={{ paddingLeft: "1.5rem", fontSize: "0.9rem", color: "var(--text-secondary)", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            <li>
              <b>KV Namespace Binding</b>:
              <br />
              Variable name: <code style={{ fontFamily: "var(--font-mono)", color: "var(--color-general)" }}>MIHOMO_KV</code> &rarr; select your created KV namespace.
            </li>
          </ul>
        </div>

        {/* Step 3 */}
        <div className="card">
          <h3 style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "1.1rem", fontWeight: 600, marginBottom: "1rem" }}>
            <Shield size={18} style={{ color: "var(--color-rule)" }} />
            <span>3. Set Admin Secret Variable</span>
          </h3>
          <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)", marginBottom: "0.75rem" }}>
            To secure your CRUD APIs, define the admin secret token (required — without it every `/api/*` request fails with `500`):
          </p>
          <ul style={{ paddingLeft: "1.5rem", fontSize: "0.9rem", color: "var(--text-secondary)", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            <li>
              Go to <b>Settings</b> &rarr; <b>Environment Variables</b>.
            </li>
            <li>
              Add variable name: <code style={{ fontFamily: "var(--font-mono)", color: "var(--color-general)" }}>MIHOMO_ADMIN_TOKEN</code> with your secret value.
            </li>
          </ul>
        </div>

        {/* Step 4 */}
        <div className="card">
          <h3 style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "1.1rem", fontWeight: 600, marginBottom: "1rem" }}>
            <Cloud size={18} style={{ color: "var(--accent)" }} />
            <span>4. Local Testing command</span>
          </h3>
          <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)", marginBottom: "1rem" }}>
            To run and emulate pages functions locally with KV, run wrangler with the appropriate binding flag:
          </p>
          <div className="code-block">
            npx wrangler pages dev --kv MIHOMO_KV
          </div>
        </div>

      </div>
    </div>
  );
};
