## RENAMED Requirements

- FROM: `### Requirement: Local MCP Server Exposing Configuration API`
- TO: `### Requirement: Hosted MCP Endpoint`

- FROM: `### Requirement: Environment-Driven Target Configuration`
- TO: `### Requirement: Dedicated MCP Token Authentication`

## MODIFIED Requirements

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

### Requirement: Project-Local MCP Registration
The system SHALL register the hosted endpoint project-locally in `.pi/mcp.json` as an HTTP server with the token supplied by environment reference, so the registration contains no secrets.

#### Scenario: Registering the hosted endpoint
- **WHEN** `.pi/mcp.json` is read
- **THEN** it SHALL declare a `mihomo` server with a `url` pointing at the deployed `/mcp` endpoint and a `headers` entry sending `Authorization: Bearer ${MCP_TOKEN}`

#### Scenario: Preventing committed credentials
- **WHEN** `.pi/mcp.json` and the skill are inspected
- **THEN** `MCP_TOKEN` SHALL appear only as an environment-variable reference and no literal token value SHALL be present
