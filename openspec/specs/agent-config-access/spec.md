# Capability: agent-config-access

## Purpose
Agent-facing integration that exposes the mihomo-manager configuration API as structured MCP tools from a hosted, authenticated endpoint, so an MCP-capable agent can read and mutate fragments, profiles, and rule snippets with the same validation and merge semantics the UI uses.

## Requirements

### Requirement: Hosted MCP Endpoint
The system SHALL expose a stateless streamable HTTP MCP endpoint at `/mcp` from the deployed site, so an MCP-capable client can reach the tool surface with a single URL and no local process.

#### Scenario: Handling a JSON-RPC request
- **WHEN** a client sends `POST /mcp` with `Content-Type: application/json`
- **THEN** the endpoint SHALL parse the JSON-RPC message and respond with `Content-Type: application/json` containing the JSON-RPC result or error

#### Scenario: Acknowledging notifications with JSON
- **WHEN** the client sends a JSON-RPC notification such as `notifications/initialized`
- **THEN** the endpoint SHALL respond with an `application/json` body, and SHALL NOT respond with a `202` or `204` status

#### Scenario: Declining the server-to-client stream
- **WHEN** the client sends `GET /mcp`
- **THEN** the endpoint SHALL respond `405 Method Not Allowed`, which clients treat as "no server-to-client stream"

#### Scenario: Ending a session
- **WHEN** the client sends `DELETE /mcp`
- **THEN** the endpoint SHALL respond `204 No Content`

#### Scenario: Rejecting an invalid JSON-RPC request
- **WHEN** `POST /mcp` receives a body that is not valid JSON, or a message that is not JSON-RPC 2.0
- **THEN** the endpoint SHALL respond with a JSON-RPC error object using the corresponding error code (`-32700` for parse errors, `-32600` for invalid requests, `-32601` for unknown methods, `-32602` for unknown tools)

### Requirement: Dedicated MCP Token Authentication
The `/mcp` endpoint SHALL require a dedicated `MCP_TOKEN` credential, separate from `ADMIN_TOKEN`, so that an MCP credential leak does not grant full site admin access, and so the credential can be rotated independently.

#### Scenario: Rejecting an unauthenticated request
- **WHEN** a client sends `POST /mcp` without a valid `Authorization: Bearer <MCP_TOKEN>` header
- **THEN** the endpoint SHALL respond `401 Unauthorized` and SHALL NOT invoke any tool

#### Scenario: Rejecting the admin token
- **WHEN** a client sends `POST /mcp` with a valid `ADMIN_TOKEN` value but not the `MCP_TOKEN` value
- **THEN** the endpoint SHALL respond `401 Unauthorized`, so the two credentials remain distinct

#### Scenario: Accepting the MCP token
- **WHEN** a client sends `POST /mcp` with a valid `Authorization: Bearer <MCP_TOKEN>` header
- **THEN** the endpoint SHALL process the JSON-RPC message and return the tool result

#### Scenario: Failing closed when unconfigured
- **WHEN** `MCP_TOKEN` is not set in the deployment environment
- **THEN** the endpoint SHALL reject every request with `401 Unauthorized` rather than allowing unauthenticated access

### Requirement: Fragment Tools
The endpoint SHALL expose tools to list, read, create/update, and delete configuration fragments, mapping onto the existing `/api/fragments` API.

#### Scenario: Listing fragments
- **WHEN** the agent calls the list-fragments tool
- **THEN** the server SHALL return the JSON array from `GET /api/fragments`, including each fragment's `id`, `name`, `type`, `content`, and `lastModified`

#### Scenario: Creating a fragment
- **WHEN** the agent calls the save-fragment tool with an `id`, `name`, a `type` of `general`, `proxy`, or `rule`, and YAML `content`
- **THEN** the server SHALL POST to `/api/fragments` and return a success result containing the saved fragment metadata

#### Scenario: Rejecting invalid fragment YAML
- **WHEN** the agent calls the save-fragment tool with `content` that is not valid YAML, or with a `type` other than `general`, `proxy`, or `rule`
- **THEN** the server SHALL surface the API's `400` error message as a tool error and SHALL NOT report success

#### Scenario: Deleting a fragment
- **WHEN** the agent calls the delete-fragment tool with an `id`
- **THEN** the server SHALL send `DELETE /api/fragments?id=<id>` and return a success result, and SHALL report an error if the API responds with a failure status

### Requirement: Profile Tools
The MCP server SHALL expose tools to list, create/update, and delete profiles, mapping onto the existing `/api/profiles` API, so an agent can compose a subscription from fragments.

#### Scenario: Composing a profile
- **WHEN** the agent calls the save-profile tool with `id`, `name`, `token`, and a `generalFragmentId`, and optionally a `proxyFragmentId` and `ruleFragmentId`
- **THEN** the server SHALL POST to `/api/profiles` and return a success result containing the saved profile, including its `token`

#### Scenario: Listing profiles for discovery
- **WHEN** the agent calls the list-profiles tool
- **THEN** the server SHALL return the JSON array from `GET /api/profiles` so the agent can find existing tokens before previewing a subscription

#### Scenario: Deleting a profile
- **WHEN** the agent calls the delete-profile tool with an `id`
- **THEN** the server SHALL send `DELETE /api/profiles?id=<id>` and return a success result, and the associated token mapping SHALL be removed by the API

### Requirement: Snippet Tools
The MCP server SHALL expose tools to list, create/update, and delete plain-text rule snippets, mapping onto the existing `/api/snippets` API, and SHALL NOT apply YAML validation to snippet content.

#### Scenario: Saving a snippet with non-YAML content
- **WHEN** the agent calls the save-snippet tool with an `id`, `name`, and arbitrary plain-text `content`
- **THEN** the server SHALL POST to `/api/snippets` and return a success result, and the API SHALL accept the content without YAML validation

#### Scenario: Deleting a snippet
- **WHEN** the agent calls the delete-snippet tool with an `id`
- **THEN** the server SHALL send `DELETE /api/snippets?id=<id>` and return a success result

### Requirement: YAML Validation Tool
The MCP server SHALL expose a `validate_yaml` tool that parses YAML content locally and reports whether it is valid, so an agent can check fragment content before attempting to save it.

#### Scenario: Valid YAML
- **WHEN** the agent calls `validate_yaml` with content that parses successfully
- **THEN** the server SHALL return a success result indicating the content is valid

#### Scenario: Invalid YAML
- **WHEN** the agent calls `validate_yaml` with content that fails to parse
- **THEN** the server SHALL return a result that includes the parser's error message and identifies the content as invalid

### Requirement: Subscription Preview Tool
The MCP server SHALL expose a tool that fetches the compiled subscription for a profile token via the public `/sub/<token>` endpoint, so an agent can verify the merged output after changing fragments or profiles.

#### Scenario: Previewing a valid token
- **WHEN** the agent calls the preview tool with a valid profile `token`
- **THEN** the server SHALL return the merged YAML text from `GET /sub/<token>`

#### Scenario: Previewing an unknown token
- **WHEN** the agent calls the preview tool with a token that does not resolve to a profile
- **THEN** the server SHALL return a tool error containing the API's `404` message and SHALL NOT report success

### Requirement: Guardrail Workflow Guidance
The system SHALL provide a project skill that instructs an agent to validate YAML before saving fragments and to preview the compiled subscription after profile or fragment changes, and that documents the fragment merge semantics.

#### Scenario: Documenting merge semantics
- **WHEN** the skill is read
- **THEN** it SHALL state that `general` fragments become the base map, `proxy` fragments contribute concatenated `proxies` and `proxy-groups` arrays plus a merged `proxy-providers` map, and `rule` fragments contribute concatenated `rules` plus a merged `rule-providers` map

#### Scenario: Instructing the safe change sequence
- **WHEN** the skill is read
- **THEN** it SHALL instruct the agent to call `validate_yaml` before `save_fragment`, and to call `preview_subscription` after changing a profile or any of its fragments

### Requirement: Project-Local MCP Registration
The system SHALL register the hosted endpoint project-locally in `.pi/mcp.json` as an HTTP server with the token supplied by environment reference, so the registration contains no secrets.

#### Scenario: Registering the hosted endpoint
- **WHEN** `.pi/mcp.json` is read
- **THEN** it SHALL declare a `mihomo` server with a `url` pointing at the deployed `/mcp` endpoint and a `headers` entry sending `Authorization: Bearer ${MCP_TOKEN}`

#### Scenario: Preventing committed credentials
- **WHEN** `.pi/mcp.json` and the skill are inspected
- **THEN** `MCP_TOKEN` SHALL appear only as an environment-variable reference and no literal token value SHALL be present

