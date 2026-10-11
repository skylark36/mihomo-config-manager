#!/usr/bin/env node
/**
 * mihomo-manager MCP server (stdio).
 *
 * Purpose
 * -------
 * Exposes the mihomo-manager Pages Functions API as structured MCP tools so an
 * MCP-capable agent can read and mutate config fragments, profiles, and rule
 * snippets without hand-writing curl calls or touching Cloudflare KV directly.
 *
 * Design notes
 * ------------
 * - Wraps the existing REST API (`/api/fragments`, `/api/profiles`,
 *   `/api/snippets`) and the public `/sub/<token>` reader, so the API remains
 *   the single source of truth for record shape, YAML validation, and merging.
 * - Zero runtime dependencies beyond Node built-ins plus the repo's existing
 *   `yaml` package (used only for the local `validate_yaml` tool).
 * - Target deployment and credentials come from the environment
 *   (`MIHOMO_BASE_URL`, `MIHOMO_ADMIN_TOKEN`); nothing is hard-coded.
 * - Protocol: line-delimited JSON-RPC 2.0 over stdin/stdout. Nothing else may
 *   be written to stdout, or it would corrupt the protocol stream.
 */

import { createInterface } from "node:readline";
import { parse as parseYaml } from "yaml";

/** Name/version reported to the client during the MCP handshake. */
const SERVER_NAME = "mihomo-manager";
const SERVER_VERSION = "1.0.0";

/** MCP protocol revisions this server understands, newest first. */
const SUPPORTED_PROTOCOL_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];
const DEFAULT_PROTOCOL_VERSION = SUPPORTED_PROTOCOL_VERSIONS[0];

const JSONRPC_PARSE_ERROR = -32700;
const JSONRPC_INVALID_REQUEST = -32600;
const JSONRPC_METHOD_NOT_FOUND = -32601;
const JSONRPC_INVALID_PARAMS = -32602;
const JSONRPC_INTERNAL_ERROR = -32603;

// ---------------------------------------------------------------------------
// Environment resolution
// ---------------------------------------------------------------------------

/**
 * Reads the target origin and admin token from the environment.
 * Values are read per call so the process can be restarted with new env vars
 * without any code change.
 *
 * @returns {{ baseUrl: string, token: string, missing: string[] }}
 */
function readEnv() {
  const baseUrl = (process.env.MIHOMO_BASE_URL || "").trim().replace(/\/+$/, "");
  const token = (process.env.MIHOMO_ADMIN_TOKEN || "").trim();
  const missing = [];
  if (!baseUrl) missing.push("MIHOMO_BASE_URL");
  if (!token) missing.push("MIHOMO_ADMIN_TOKEN");
  return { baseUrl, token, missing };
}

/**
 * Builds the structured error used when the environment is not configured.
 * `validate_yaml` does not need credentials, so only API-backed tools call this.
 */
function missingEnvError() {
  const { missing } = readEnv();
  return new Error(
    `Missing environment variable(s): ${missing.join(", ")}. ` +
      "Set MIHOMO_BASE_URL (e.g. https://your-site.pages.dev) and " +
      "MIHOMO_ADMIN_TOKEN before starting the mihomo MCP server.",
  );
}

// ---------------------------------------------------------------------------
// API client
// ---------------------------------------------------------------------------

/**
 * Performs an authenticated request against the mihomo-manager API.
 *
 * @param {string} path   Path beginning with `/`, e.g. `/api/fragments`.
 * @param {{ method?: string, body?: unknown, auth?: boolean }} [options]
 * @returns {Promise<{ status: number, ok: boolean, text: string, json: any }>}
 */
async function apiRequest(path, options = {}) {
  const { baseUrl, token, missing } = readEnv();
  if (missing.length > 0) throw missingEnvError();

  const { method = "GET", body, auth = true } = options;
  const headers = {};
  if (auth) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const text = await response.text();
  let json;
  try {
    json = text ? JSON.parse(text) : undefined;
  } catch {
    // Non-JSON bodies (e.g. /sub YAML) stay available as `text`.
    json = undefined;
  }
  return { status: response.status, ok: response.ok, text, json };
}

/**
 * Turns a failed API response into an Error carrying the API's own message,
 * so tool callers see the upstream reason rather than a generic failure.
 */
function apiError(path, status, payload) {
  const detail =
    (payload && (payload.error || payload.message)) ||
    (typeof payload === "string" ? payload : JSON.stringify(payload));
  return new Error(`${path} responded ${status}: ${detail || "request failed"}`);
}

// ---------------------------------------------------------------------------
// Tool implementations
// ---------------------------------------------------------------------------

/** Lists all configuration fragments. */
async function listFragments() {
  const res = await apiRequest("/api/fragments");
  if (!res.ok) throw apiError("/api/fragments", res.status, res.json);
  return res.json ?? [];
}

/** Reads a single fragment by listing and filtering (the API has no by-id GET). */
async function getFragment({ id }) {
  const fragments = await listFragments();
  const found = fragments.find((frag) => frag.id === id);
  if (!found) throw new Error(`Fragment "${id}" not found`);
  return found;
}

/** Creates or updates a fragment. The API validates the YAML content. */
async function saveFragment({ id, name, type, content }) {
  const res = await apiRequest("/api/fragments", {
    method: "POST",
    body: { id, name, type, content },
  });
  if (!res.ok) throw apiError("/api/fragments", res.status, res.json);
  return res.json;
}

/** Deletes a fragment by id. */
async function deleteFragment({ id }) {
  const res = await apiRequest(`/api/fragments?id=${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  if (!res.ok) throw apiError("/api/fragments", res.status, res.json);
  return res.json ?? { success: true };
}

/** Lists all profiles (used to discover subscription tokens). */
async function listProfiles() {
  const res = await apiRequest("/api/profiles");
  if (!res.ok) throw apiError("/api/profiles", res.status, res.json);
  return res.json ?? [];
}

/** Creates or updates a profile composition. */
async function saveProfile({
  id,
  name,
  token,
  generalFragmentId,
  proxyFragmentId,
  ruleFragmentId,
}) {
  const res = await apiRequest("/api/profiles", {
    method: "POST",
    body: {
      id,
      name,
      token,
      generalFragmentId,
      proxyFragmentId: proxyFragmentId || "",
      ruleFragmentId: ruleFragmentId || "",
    },
  });
  if (!res.ok) throw apiError("/api/profiles", res.status, res.json);
  return res.json;
}

/** Deletes a profile and its token mapping. */
async function deleteProfile({ id }) {
  const res = await apiRequest(`/api/profiles?id=${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  if (!res.ok) throw apiError("/api/profiles", res.status, res.json);
  return res.json ?? { success: true };
}

/** Lists all plain-text rule snippets. */
async function listSnippets() {
  const res = await apiRequest("/api/snippets");
  if (!res.ok) throw apiError("/api/snippets", res.status, res.json);
  return res.json ?? [];
}

/** Creates or updates a snippet. Content is plain text and is NOT YAML-validated. */
async function saveSnippet({ id, name, content }) {
  const res = await apiRequest("/api/snippets", {
    method: "POST",
    body: { id, name, content },
  });
  if (!res.ok) throw apiError("/api/snippets", res.status, res.json);
  return res.json;
}

/** Deletes a snippet by id. */
async function deleteSnippet({ id }) {
  const res = await apiRequest(`/api/snippets?id=${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  if (!res.ok) throw apiError("/api/snippets", res.status, res.json);
  return res.json ?? { success: true };
}

/**
 * Validates YAML locally using the same `yaml` parser the API uses, so an agent
 * can check fragment content cheaply before attempting a save.
 * Needs no credentials and therefore never fails on missing env vars.
 */
async function validateYaml({ content }) {
  try {
    parseYaml(content);
    return { valid: true, message: "YAML parsed successfully" };
  } catch (error) {
    return { valid: false, message: error.message };
  }
}

/** Fetches the compiled subscription YAML for a profile token (public endpoint). */
async function previewSubscription({ token }) {
  // /sub/<token> is public but is served by the same origin; the bearer header
  // is harmless and keeps a single request helper.
  const res = await apiRequest(`/sub/${encodeURIComponent(token)}`);
  if (!res.ok) throw apiError(`/sub/${token}`, res.status, res.text);
  return res.text;
}

// ---------------------------------------------------------------------------
// Tool registry
// ---------------------------------------------------------------------------

/**
 * Each entry maps an MCP tool name to its JSON Schema and handler. Schemas are
 * explicit (rather than a generic passthrough) so parameter requirements are
 * enforced and the skill can reference stable tool names.
 */
const TOOLS = {
  list_fragments: {
    description:
      "List all mihomo configuration fragments (general/proxy/rule). Use before editing to discover ids.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    handler: listFragments,
  },
  get_fragment: {
    description: "Read one configuration fragment by id.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string", description: "Fragment id" } },
      required: ["id"],
      additionalProperties: false,
    },
    handler: getFragment,
  },
  save_fragment: {
    description:
      "Create or update a configuration fragment. Content MUST be valid YAML; run validate_yaml first. " +
      "type=general becomes the base config map; type=proxy contributes proxies/proxy-groups; " +
      "type=rule contributes rules/rule-providers.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Fragment id (KV key suffix)" },
        name: { type: "string", description: "Human-readable name" },
        type: {
          type: "string",
          enum: ["general", "proxy", "rule"],
          description: "Fragment category",
        },
        content: { type: "string", description: "YAML fragment content" },
      },
      required: ["id", "name", "type", "content"],
      additionalProperties: false,
    },
    handler: saveFragment,
  },
  delete_fragment: {
    description: "Delete a configuration fragment by id.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string", description: "Fragment id" } },
      required: ["id"],
      additionalProperties: false,
    },
    handler: deleteFragment,
  },
  list_profiles: {
    description: "List all profiles, including their subscription tokens.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    handler: listProfiles,
  },
  save_profile: {
    description:
      "Create or update a profile that composes one general, one proxy, and one rule fragment. " +
      "Returns the profile including its subscription token.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Profile id" },
        name: { type: "string", description: "Human-readable name" },
        token: { type: "string", description: "Unique subscription token" },
        generalFragmentId: { type: "string", description: "Fragment id (general)" },
        proxyFragmentId: { type: "string", description: "Fragment id (proxy), optional" },
        ruleFragmentId: { type: "string", description: "Fragment id (rule), optional" },
      },
      required: ["id", "name", "token", "generalFragmentId"],
      additionalProperties: false,
    },
    handler: saveProfile,
  },
  delete_profile: {
    description: "Delete a profile by id, removing its subscription token mapping.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string", description: "Profile id" } },
      required: ["id"],
      additionalProperties: false,
    },
    handler: deleteProfile,
  },
  list_snippets: {
    description: "List all plain-text rule snippets.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    handler: listSnippets,
  },
  save_snippet: {
    description:
      "Create or update a plain-text rule snippet. Content is NOT YAML-validated.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Snippet id" },
        name: { type: "string", description: "Human-readable name" },
        content: { type: "string", description: "Plain-text content" },
      },
      required: ["id", "name", "content"],
      additionalProperties: false,
    },
    handler: saveSnippet,
  },
  delete_snippet: {
    description: "Delete a rule snippet by id.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string", description: "Snippet id" } },
      required: ["id"],
      additionalProperties: false,
    },
    handler: deleteSnippet,
  },
  validate_yaml: {
    description:
      "Validate YAML content locally before saving a fragment. Returns valid=true/false and, when invalid, the parser message.",
    inputSchema: {
      type: "object",
      properties: { content: { type: "string", description: "YAML to validate" } },
      required: ["content"],
      additionalProperties: false,
    },
    handler: validateYaml,
  },
  preview_subscription: {
    description:
      "Fetch the merged subscription YAML for a profile token via /sub/<token>. Use after changing a profile or its fragments.",
    inputSchema: {
      type: "object",
      properties: { token: { type: "string", description: "Profile subscription token" } },
      required: ["token"],
      additionalProperties: false,
    },
    handler: previewSubscription,
  },
};

// ---------------------------------------------------------------------------
// JSON-RPC / MCP plumbing
// ---------------------------------------------------------------------------

/** Writes one JSON-RPC message as a single line on stdout. */
function send(message) {
  process.stdout.write(`${JSON.stringify(message)}\n`);
}

function sendResult(id, result) {
  send({ jsonrpc: "2.0", id, result });
}

function sendError(id, code, message, data) {
  const error = { code, message };
  if (data !== undefined) error.data = data;
  send({ jsonrpc: "2.0", id: id === undefined ? null : id, error });
}

/** Wraps a tool's JSON result as an MCP text content block. */
function toolResult(value) {
  const text = typeof value === "string" ? value : JSON.stringify(value, null, 2);
  return { content: [{ type: "text", text }] };
}

/** Wraps a tool failure as an MCP error result (isError, not a protocol error). */
function toolError(error) {
  return {
    content: [{ type: "text", text: error instanceof Error ? error.message : String(error) }],
    isError: true,
  };
}

/** Negotiates the protocol version with the client's requested revision. */
function negotiateProtocolVersion(requested) {
  if (typeof requested === "string" && SUPPORTED_PROTOCOL_VERSIONS.includes(requested)) {
    return requested;
  }
  return DEFAULT_PROTOCOL_VERSION;
}

async function handleInitialize(id, params) {
  const protocolVersion = negotiateProtocolVersion(params && params.protocolVersion);
  sendResult(id, {
    protocolVersion,
    capabilities: { tools: { listChanged: false } },
    serverInfo: { name: SERVER_NAME, version: SERVER_VERSION },
  });
}

function handleToolsList(id) {
  const tools = Object.entries(TOOLS).map(([name, def]) => ({
    name,
    description: def.description,
    inputSchema: def.inputSchema,
  }));
  sendResult(id, { tools });
}

async function handleToolsCall(id, params) {
  const name = params && params.name;
  const args = (params && params.arguments) || {};

  if (typeof name !== "string" || !TOOLS[name]) {
    sendError(id, JSONRPC_INVALID_PARAMS, `Unknown tool: ${name}`);
    return;
  }

  try {
    const result = await TOOLS[name].handler(args);
    sendResult(id, toolResult(result));
  } catch (error) {
    // Tool-level failures are reported in-band so the agent can read and react
    // to them without the client treating the whole call as a transport error.
    sendResult(id, toolError(error));
  }
}

/** Routes one parsed JSON-RPC message. Notifications (no id) produce no reply. */
async function handleMessage(message) {
  if (!message || typeof message !== "object" || message.jsonrpc !== "2.0") {
    sendError(message && message.id, JSONRPC_INVALID_REQUEST, "Invalid JSON-RPC 2.0 request");
    return;
  }

  const { id, method, params } = message;
  const isNotification = id === undefined || id === null;

  switch (method) {
    case "initialize":
      await handleInitialize(id, params);
      return;
    case "notifications/initialized":
    case "notifications/cancelled":
      return; // notifications need no response
    case "ping":
      if (!isNotification) sendResult(id, {});
      return;
    case "tools/list":
      handleToolsList(id);
      return;
    case "tools/call":
      await handleToolsCall(id, params);
      return;
    default:
      if (!isNotification) {
        sendError(id, JSONRPC_METHOD_NOT_FOUND, `Method not found: ${method}`);
      }
  }
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

function main() {
  // The client can close stdout at any time (e.g. shutdown). Without a handler
  // that would surface as an unhandled EPIPE; exit quietly instead.
  process.stdout.on("error", (error) => {
    if (error && error.code === "EPIPE") process.exit(0);
    throw error;
  });

  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });

  rl.on("line", (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;

    let message;
    try {
      message = JSON.parse(trimmed);
    } catch (error) {
      // Malformed JSON must not kill the process; report and keep reading.
      sendError(null, JSONRPC_PARSE_ERROR, `Parse error: ${error.message}`);
      return;
    }

    handleMessage(message).catch((error) => {
      sendError(message && message.id, JSONRPC_INTERNAL_ERROR, error.message);
    });
  });

  rl.on("close", () => process.exit(0));
}

main();
