## Context

We are building a Mihomo (Clash Meta) configuration manager that splits configurations into three types of fragments (general, proxy, and rule) and compiles them into a unified YAML file dynamically. The entire app will run serverlessly on Cloudflare Pages and Pages Functions.

---

## Goals / Non-Goals

**Goals:**
- Provide a clean, dark-themed UI to create/manage fragments and combine them into profiles.
- Generate valid, merged Mihomo YAML configurations on-demand when a profile's token is accessed.
- Protect admin API routes with a simple token-based shared secret (`ADMIN_TOKEN`).
- Handle errors gracefully (e.g. invalid YAML syntax in fragments should block saving).

**Non-Goals:**
- Do not build a subscription converter that parses external sub links (e.g., converting shadowrocket to clash meta).
- Do not support user account management (single admin token only).
- Do not support traffic usage tracking or billing.

---

## Decisions

### 1. Storage & Schema on Cloudflare KV
- **KV Namespace (`MIHOMO_KV`)**: Stores all structured metadata, fragment YAML contents, and token mapping for fast lookups.
  - `fragment:<id>` -> JSON object:
    ```json
    {
      "id": "string",
      "name": "string",
      "type": "general" | "proxy" | "rule",
      "content": "string",
      "lastModified": "ISO-string"
    }
    ```
  - `profile:<id>` -> JSON object:
    ```json
    {
      "id": "string",
      "name": "string",
      "generalFragmentId": "string",
      "proxyFragmentId": "string",
      "ruleFragmentId": "string",
      "token": "string"
    }
    ```
  - `token:<token>` -> String containing profile ID. Allows $O(1)$ token-to-profile translation.

*Alternatives considered:* Storing fragment contents in R2 object storage. This was rejected because using only KV simplifies the Cloudflare setup to a single service binding, although it is subject to KV's eventual consistency and free-tier write quotas (1,000/day).

### 2. YAML-Aware Merging Engine on Functions Backend
When generating configuration at `/sub/[token]`:
- The backend parses the general YAML fragment as the base object.
- It fetches and parses the selected `proxyFragmentId` and:
  - Concatenates the lists under `proxies` and `proxy-groups`.
  - Merges key-value mappings under `proxy-providers`.
- It fetches and parses the selected `ruleFragmentId` and:
  - Concatenates the lists under `rules`.
  - Merges key-value mappings under `rule-providers`.
- The merged JS object is stringified back to YAML using the NPM `yaml` package and served.

*Alternatives considered:* Text concatenation. This was rejected because duplicate keys (like `proxies:`, `rules:`) in a single text file would make the YAML invalid for Mihomo.

### 3. Client UI and Admin Authentication
- Built with **React, TypeScript, and Vite** in the root workspace folder, compiling to `dist/`.
- Admin Auth: The admin sets an `ADMIN_TOKEN` environment variable on Pages. The UI prompts for this token, saves it to `localStorage`, and includes it in the `Authorization: Bearer <TOKEN>` header for API routes under `/api/*`.
- The dynamic subscription endpoint `/sub/[token]` is public and does not check for the admin token.

---

## Risks / Trade-offs

- **Cold Starts & External Imports**: Parsing YAML on every client request could add latency on cold starts.
  - *Mitigation*: The `yaml` npm package is extremely small and fast. Cloudflare Workers have sub-millisecond execution overhead.
- **Concurrent DB writes in KV**: KV is eventually consistent.
  - *Mitigation*: This is a single-user tool, so concurrent updates to metadata are highly unlikely.
- **YAML syntax errors in fragments**: An invalid YAML fragment will break the subscription endpoint.
  - *Mitigation*: The UI runs `yaml.parse()` on the content before saving. If it fails, it alerts the user and prevents the save.
