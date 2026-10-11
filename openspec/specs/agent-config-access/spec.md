# Capability: agent-config-access

## Purpose
Local, agent-facing integration that exposes the mihomo-manager configuration API as structured MCP tools, so an MCP-capable agent can read and mutate fragments, profiles, and rule snippets with the same validation and merge semantics the UI uses.

## Requirements

### Requirement: Local MCP Server Exposing Configuration API
The system SHALL provide a local stdio MCP server (`mcp/mihomo-manager-server.mjs`) that exposes the mihomo-manager configuration API as structured tools, so an MCP-capable agent can read and mutate fragments, profiles, and snippets without parsing CLI output or touching KV directly.

#### Scenario: Server starts without credentials
- **WHEN** the MCP server process is started with no `MIHOMO_BASE_URL` or `MIHOMO_ADMIN_TOKEN` in its environment
- **THEN** it SHALL still complete the MCP handshake and list its tools, and any tool call that requires the API SHALL return a structured error explaining that `MIHOMO_BASE_URL` and `MIHOMO_ADMIN_TOKEN` must be set

#### Scenario: Server reports an invalid JSON-RPC request
- **WHEN** the server receives a JSON-RPC request that is not valid JSON or is missing a required field
- **THEN** it SHALL return a JSON-RPC error object with the corresponding error code and SHALL NOT terminate the process

### Requirement: Environment-Driven Target Configuration
The MCP server SHALL resolve the target deployment and credentials from the environment rather than from committed files, so the same server works against any deployed site without code changes.

#### Scenario: Targeting a deployed site
- **WHEN** the server performs an API request
- **THEN** it SHALL use the value of `MIHOMO_BASE_URL` (without a trailing slash) as the origin and SHALL send the value of `MIHOMO_ADMIN_TOKEN` as an `Authorization: Bearer <token>` header

#### Scenario: Preventing committed credentials
- **WHEN** the server's configuration and skill files are inspected
- **THEN** they SHALL reference `MIHOMO_BASE_URL` and `MIHOMO_ADMIN_TOKEN` by name and SHALL NOT contain a literal domain or token value

### Requirement: Fragment Tools
The MCP server SHALL expose tools to list, read, create/update, and delete configuration fragments, mapping onto the existing `/api/fragments` API.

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
The MCP server SHALL be registered project-locally in `.pi/mcp.json` with the environment variables passed through by name, so the registration is portable and contains no secrets.

#### Scenario: Registering the server
- **WHEN** `.pi/mcp.json` is read
- **THEN** it SHALL declare a `mihomo` stdio server whose command runs the local server file and whose `env` passes `MIHOMO_BASE_URL` and `MIHOMO_ADMIN_TOKEN` through as `${...}` references
