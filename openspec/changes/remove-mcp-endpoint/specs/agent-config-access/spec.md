## REMOVED Requirements

### Requirement: Hosted MCP Endpoint
### Requirement: Dedicated MCP Token Authentication
### Requirement: Fragment Tools
### Requirement: Profile Tools
### Requirement: Snippet Tools
### Requirement: YAML Validation Tool
### Requirement: Subscription Preview Tool
### Requirement: Project-Local MCP Registration

## ADDED Requirements

### Requirement: REST API as the Agent Surface
The system SHALL expose agent configuration operations only through the existing `/api/fragments`, `/api/profiles`, and `/api/snippets` endpoints and the public `/sub/<token>` and `/snippet/<id>` reads, with no dedicated MCP endpoint and no separate agent credential.

#### Scenario: Requiring the admin token for agent writes
- **WHEN** an agent calls `/api/fragments`, `/api/profiles`, or `/api/snippets` without a valid `Authorization: Bearer <MIHOMO_ADMIN_TOKEN>` header
- **THEN** the API SHALL respond `401 Unauthorized` and SHALL NOT mutate stored data

#### Scenario: Public read endpoints need no token
- **WHEN** an agent requests `/sub/<token>` or `/snippet/<id>`
- **THEN** the request SHALL be served without an `Authorization` header

#### Scenario: No MCP endpoint is shipped
- **WHEN** a client requests `/mcp`
- **THEN** the deployment SHALL NOT serve an MCP endpoint

### Requirement: Fragment and Snippet Write Semantics
Agent writes SHALL pass through the same validation as the UI: fragment content SHALL be validated as YAML and rejected with `400` when invalid, while snippet content SHALL be accepted as plain text without YAML validation.

#### Scenario: Rejecting invalid fragment YAML
- **WHEN** an agent saves a fragment whose `content` is not valid YAML
- **THEN** the API SHALL respond `400` with an error message and SHALL NOT store the fragment

#### Scenario: Accepting non-YAML snippet content
- **WHEN** an agent saves a snippet with arbitrary plain-text `content`
- **THEN** the API SHALL accept and store it without YAML validation

## MODIFIED Requirements

### Requirement: Guardrail Workflow Guidance
The system SHALL provide a project skill at `.agents/skills/mihomo-manager/SKILL.md` that documents the REST endpoints, request shapes, authentication, and merge semantics, and that instructs an agent to follow the safe change sequence.

#### Scenario: Documenting merge semantics
- **WHEN** the skill is read
- **THEN** it SHALL state that `general` fragments become the base map, `proxy` fragments contribute concatenated `proxies` and `proxy-groups` arrays plus a merged `proxy-providers` map, and `rule` fragments contribute concatenated `rules` plus a merged `rule-providers` map

#### Scenario: Instructing the safe change sequence
- **WHEN** the skill is read
- **THEN** it SHALL instruct the agent to validate YAML before saving a fragment, save fragments before the profile that references them, preview `/sub/<token>` after changing a profile or any of its fragments, and check profiles before deleting a fragment

#### Scenario: Preventing committed credentials
- **WHEN** the skill and README are inspected
- **THEN** `MIHOMO_ADMIN_TOKEN` SHALL appear only as an environment-variable reference and no literal token value SHALL be present
