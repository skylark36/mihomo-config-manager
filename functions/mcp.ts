/**
 * Hosted MCP endpoint (stateless streamable HTTP) served from the deployed site.
 *
 * Purpose
 * -------
 * Exposes the mihomo-manager configuration API as MCP tools over a single URL
 * (`/mcp`), so an MCP-capable client needs no local process and no per-machine
 * base URL. Tool calls are executed by importing the existing `/api/*` and
 * `/sub/*` handlers in-process, so record-shape validation and merge semantics
 * stay defined in exactly one place.
 *
 * Protocol contract (what MCP clients, including pi, require)
 * ----------------------------------------------------------
 * - `POST /mcp` must answer with `application/json` (or SSE). Answering a
 *   reply-bearing request with 202/204 is an error for the client.
 * - Notifications (e.g. `notifications/initialized`) are POSTed too and also
 *   require a non-202/204 response, even though the client discards the body.
 * - `GET /mcp` returning 405 tells the client there is no server-to-client
 *   stream and is treated as normal, not as a failure.
 * - `DELETE /mcp` ends the (stateless) session with 204.
 *
 * This file lives outside the `/api/*` matcher, so `functions/api/_middleware.ts`
 * does not guard it and CORS is handled here.
 */

import { onRequest as fragmentsHandler } from "./api/fragments";
import { onRequest as profilesHandler } from "./api/profiles";
import { onRequest as snippetsHandler } from "./api/snippets";
import { onRequest as subscriptionHandler } from "./sub/[token]";
import { parse } from "yaml";

interface Env {
  MIHOMO_KV: KVNamespace;
  /** Dedicated credential for this endpoint, separate from ADMIN_TOKEN. */
  MCP_TOKEN: string;
}

const SERVER_NAME = "mihomo-manager";
const SERVER_VERSION = "2.0.0";

const SUPPORTED_PROTOCOL_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];
const DEFAULT_PROTOCOL_VERSION = SUPPORTED_PROTOCOL_VERSIONS[0];

const JSONRPC_PARSE_ERROR = -32700;
const JSONRPC_INVALID_REQUEST = -32600;
const JSONRPC_METHOD_NOT_FOUND = -32601;
const JSONRPC_INVALID_PARAMS = -32602;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
  "Access-Control-Max-Age": "86400",
};

/** Content type used for every JSON-RPC reply, including notifications. */
const JSON_HEADERS = { "Content-Type": "application/json", ...CORS_HEADERS };

// ---------------------------------------------------------------------------
// Authentication
// ---------------------------------------------------------------------------

/**
 * Validates the request's bearer token against `MCP_TOKEN`.
 *
 * Fails closed: when `MCP_TOKEN` is not configured, every request is rejected.
 * This deliberately differs from `functions/api/_middleware.ts`, which skips
 * auth when `ADMIN_TOKEN` is unset — doing that here would expose an
 * unauthenticated public write endpoint.
 */
function isAuthorized(request: Request, env: Env): boolean {
  const expected = env.MCP_TOKEN;
  if (!expected) return false;
  const header = request.headers.get("Authorization");
  if (!header || !header.startsWith("Bearer ")) return false;
  return header.slice(7) === expected;
}

// ---------------------------------------------------------------------------
// In-process invocation of the existing API handlers
// ---------------------------------------------------------------------------

/**
 * Calls an existing Pages Function handler in-process.
 *
 * The middleware that normally guards `/api/*` is intentionally not invoked:
 * this endpoint authenticates with `MCP_TOKEN` instead of `ADMIN_TOKEN`.
 */
async function invokeHandler(
  handler: PagesFunction<any>,
  env: Env,
  path: string,
  init: RequestInit = {},
  params: Record<string, string> = {},
): Promise<Response> {
  // Use a fixed internal origin: handlers only read the path and query string.
  const request = new Request(`https://mcp.internal${path}`, init);
  const context = {
    request,
    env,
    params,
    data: {},
    next: async () => new Response("Not Found", { status: 404 }),
    waitUntil: () => {},
    passThroughRequest: () => {},
  } as unknown as EventContext<any, any, any>;
  return handler(context);
}

/** Parses a JSON body, tolerating an empty body. */
async function readJson(response: Response): Promise<any> {
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/** Raises the upstream API's own error message as a tool failure. */
async function ensureOk(label: string, response: Response): Promise<Response> {
  if (response.ok) return response;
  const body = await readJson(response);
  const detail =
    (body && (body.error || body.message)) ||
    (typeof body === "string" && body) ||
    "request failed";
  throw new Error(`${label} responded ${response.status}: ${detail}`);
}

// ---------------------------------------------------------------------------
// Tool implementations
// ---------------------------------------------------------------------------

/** Lists all configuration fragments. */
async function listFragments(env: Env) {
  const res = await invokeHandler(fragmentsHandler, env, "/api/fragments");
  await ensureOk("/api/fragments", res);
  return (await readJson(res)) ?? [];
}

/** Reads a single fragment (the API exposes no by-id GET, so filter the list). */
async function getFragment(env: Env, args: any) {
  const fragments = await listFragments(env);
  const found = fragments.find((frag: any) => frag.id === args.id);
  if (!found) throw new Error(`Fragment "${args.id}" not found`);
  return found;
}

/** Creates or updates a fragment. The existing handler validates the YAML. */
async function saveFragment(env: Env, args: any) {
  const res = await invokeHandler(fragmentsHandler, env, "/api/fragments", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      id: args.id,
      name: args.name,
      type: args.type,
      content: args.content,
    }),
  });
  await ensureOk("/api/fragments", res);
  return (await readJson(res)) ?? { success: true };
}

/** Deletes a fragment by id. */
async function deleteFragment(env: Env, args: any) {
  const res = await invokeHandler(
    fragmentsHandler,
    env,
    `/api/fragments?id=${encodeURIComponent(args.id)}`,
    { method: "DELETE" },
  );
  await ensureOk("/api/fragments", res);
  return (await readJson(res)) ?? { success: true };
}

/** Lists all profiles, including subscription tokens. */
async function listProfiles(env: Env) {
  const res = await invokeHandler(profilesHandler, env, "/api/profiles");
  await ensureOk("/api/profiles", res);
  return (await readJson(res)) ?? [];
}

/** Creates or updates a profile composition. */
async function saveProfile(env: Env, args: any) {
  const res = await invokeHandler(profilesHandler, env, "/api/profiles", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      id: args.id,
      name: args.name,
      token: args.token,
      generalFragmentId: args.generalFragmentId,
      proxyFragmentId: args.proxyFragmentId || "",
      ruleFragmentId: args.ruleFragmentId || "",
    }),
  });
  await ensureOk("/api/profiles", res);
  return (await readJson(res)) ?? { success: true };
}

/** Deletes a profile and its token mapping. */
async function deleteProfile(env: Env, args: any) {
  const res = await invokeHandler(
    profilesHandler,
    env,
    `/api/profiles?id=${encodeURIComponent(args.id)}`,
    { method: "DELETE" },
  );
  await ensureOk("/api/profiles", res);
  return (await readJson(res)) ?? { success: true };
}

/** Lists all plain-text rule snippets. */
async function listSnippets(env: Env) {
  const res = await invokeHandler(snippetsHandler, env, "/api/snippets");
  await ensureOk("/api/snippets", res);
  return (await readJson(res)) ?? [];
}

/** Creates or updates a snippet. Content is plain text, not YAML-validated. */
async function saveSnippet(env: Env, args: any) {
  const res = await invokeHandler(snippetsHandler, env, "/api/snippets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: args.id, name: args.name, content: args.content }),
  });
  await ensureOk("/api/snippets", res);
  return (await readJson(res)) ?? { success: true };
}

/** Deletes a snippet by id. */
async function deleteSnippet(env: Env, args: any) {
  const res = await invokeHandler(
    snippetsHandler,
    env,
    `/api/snippets?id=${encodeURIComponent(args.id)}`,
    { method: "DELETE" },
  );
  await ensureOk("/api/snippets", res);
  return (await readJson(res)) ?? { success: true };
}

/**
 * Validates YAML locally with the same parser the fragments handler uses.
 * Parsing here (rather than attempting a throwaway save) keeps the tool
 * side-effect free.
 */
async function validateYaml(env: Env, args: any) {
  void env;
  try {
    parse(args.content);
    return { valid: true, message: "YAML parsed successfully" };
  } catch (error: any) {
    return { valid: false, message: error.message };
  }
}

/** Fetches the compiled subscription YAML for a profile token. */
async function previewSubscription(env: Env, args: any) {
  const res = await invokeHandler(
    subscriptionHandler,
    env,
    `/sub/${encodeURIComponent(args.token)}`,
    {},
    { token: args.token },
  );
  await ensureOk(`/sub/${args.token}`, res);
  return res.text();
}

// ---------------------------------------------------------------------------
// Tool registry (names, schemas, and descriptions match the previous server)
// ---------------------------------------------------------------------------

type ToolHandler = (env: Env, args: any) => Promise<unknown>;

const TOOLS: Record<
  string,
  { description: string; inputSchema: unknown; handler: ToolHandler }
> = {
  list_fragments: {
    description:
      "List all mihomo configuration fragments (general/proxy/rule). Use before editing to discover ids.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    handler: (env) => listFragments(env),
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
    handler: (env) => listProfiles(env),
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
    handler: (env) => listSnippets(env),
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

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), { status, headers: JSON_HEADERS });
}

function rpcResult(id: any, result: unknown): Response {
  return jsonResponse({ jsonrpc: "2.0", id, result });
}

function rpcError(id: any, code: number, message: string): Response {
  return jsonResponse({
    jsonrpc: "2.0",
    id: id === undefined ? null : id,
    error: { code, message },
  });
}

/** Negotiates the protocol version with the client's requested revision. */
function negotiateProtocolVersion(requested: unknown): string {
  if (typeof requested === "string" && SUPPORTED_PROTOCOL_VERSIONS.includes(requested)) {
    return requested;
  }
  return DEFAULT_PROTOCOL_VERSION;
}

/** Routes one parsed JSON-RPC message and returns the HTTP response. */
async function handleMessage(env: Env, message: any): Promise<Response> {
  if (!message || typeof message !== "object" || message.jsonrpc !== "2.0") {
    return rpcError(message && message.id, JSONRPC_INVALID_REQUEST, "Invalid JSON-RPC 2.0 request");
  }

  const { id, method, params } = message;
  const isNotification = id === undefined || id === null;

  switch (method) {
    case "initialize":
      return rpcResult(id, {
        protocolVersion: negotiateProtocolVersion(params && params.protocolVersion),
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: SERVER_NAME, version: SERVER_VERSION },
      });

    case "notifications/initialized":
    case "notifications/cancelled":
      // Notifications expect a non-202/204 reply; the body is discarded.
      return jsonResponse({ jsonrpc: "2.0" });

    case "ping":
      return rpcResult(id, {});

    case "tools/list":
      return rpcResult(id, {
        tools: Object.entries(TOOLS).map(([name, def]) => ({
          name,
          description: def.description,
          inputSchema: def.inputSchema,
        })),
      });

    case "tools/call": {
      const name = params && params.name;
      const args = (params && params.arguments) || {};
      if (typeof name !== "string" || !TOOLS[name]) {
        return rpcError(id, JSONRPC_INVALID_PARAMS, `Unknown tool: ${name}`);
      }
      try {
        const value = await TOOLS[name].handler(env, args);
        const text = typeof value === "string" ? value : JSON.stringify(value, null, 2);
        return rpcResult(id, { content: [{ type: "text", text }] });
      } catch (error: any) {
        // Tool-level failures are reported in-band so the agent can read and
        // react to them without the whole call becoming a transport error.
        return rpcResult(id, {
          content: [{ type: "text", text: error?.message || String(error) }],
          isError: true,
        });
      }
    }

    default:
      if (isNotification) return jsonResponse({ jsonrpc: "2.0" });
      return rpcError(id, JSONRPC_METHOD_NOT_FOUND, `Method not found: ${method}`);
  }
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

export const onRequest: PagesFunction<Env> = async (context) => {
  const { request, env } = context;

  // Preflight is answered before auth: browsers send it without credentials.
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (!isAuthorized(request, env)) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...JSON_HEADERS, "WWW-Authenticate": "Bearer" },
    });
  }

  if (request.method === "GET") {
    // Signals "no server-to-client stream"; clients treat this as normal.
    return new Response("Method Not Allowed", { status: 405, headers: CORS_HEADERS });
  }

  if (request.method === "DELETE") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (request.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405, headers: CORS_HEADERS });
  }

  const raw = await request.text();
  let message: any;
  try {
    message = JSON.parse(raw);
  } catch (error: any) {
    return rpcError(null, JSONRPC_PARSE_ERROR, `Parse error: ${error.message}`);
  }

  try {
    return await handleMessage(env, message);
  } catch (error: any) {
    return rpcError(message && message.id, -32603, error?.message || "Internal error");
  }
};
