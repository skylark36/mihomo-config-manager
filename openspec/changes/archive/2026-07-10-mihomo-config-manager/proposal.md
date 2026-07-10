## Why

Users who manage complex Mihomo (Clash Meta) configurations often need to modify individual parts (such as proxies, rules, or DNS settings) dynamically. Managing these inside a single massive YAML file or setting up a full VPS for subscription conversion is cumbersome. This tool provides a self-hosted, lightweight, and serverless solution on Cloudflare Pages/Functions to split configurations into modular general/proxy/rule fragments, merge them dynamically on-demand, and secure the output subscription link with a custom token.

## What Changes

- **Unified Cloudflare Pages Project**: Setup a monorepo containing a Vite + React + TypeScript frontend and Cloudflare Pages Functions backend.
- **Fragment Management UI**: A dashboard to create, update, and delete fragments of three types: `general` (DNS/ports), `proxy` (proxies/groups/providers), and `rule` (rules/providers), featuring simple syntax validation.
- **Profile Merging & Composition UI**: An interface to create profile configurations by selecting and ordering general, proxy, and rule fragments, complete with secure token generation.
- **Token-based Config Generation API**: A backend function `/sub/[token]` to parse, merge, and return the merged Mihomo configuration YAML file dynamically.
- **API Token Security**: Protect admin APIs using a shared secret `ADMIN_TOKEN`.

## Capabilities

### New Capabilities

- `config-fragments-manager`: UI and API functions to perform CRUD operations on configuration fragments (saved in KV) and profile associations (saved in KV).
- `config-generator-api`: Public API endpoint (`/sub/[token]`) that resolves a configuration profile, fetches its associated general/proxy/rule fragments from KV, performs a YAML-aware merge, and returns the unified YAML.

### Modified Capabilities

*None (new project initialization).*

## Impact

- **New Codebase**: Initializes `src/` directory for Vite + React client and `functions/` directory for Cloudflare Pages Functions.
- **Cloudflare Resources**: Requires configuring one KV Namespace (`MIHOMO_KV`), and an environment variable (`ADMIN_TOKEN`) on the Cloudflare dashboard.
- **Dependencies**: Introduces NPM packages for building UI (React, lucide-react) and merging YAML (`yaml`).
