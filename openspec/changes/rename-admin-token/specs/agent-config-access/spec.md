## MODIFIED Requirements

### Requirement: REST API as the Agent Surface
The system SHALL expose agent configuration operations only through the existing `/api/fragments`, `/api/profiles`, and `/api/snippets` endpoints and the public `/sub/<token>` and `/snippet/<id>` reads, with no dedicated MCP endpoint and no separate agent credential.

#### Scenario: Requiring the admin token for agent writes
- **WHEN** an agent calls `/api/fragments`, `/api/profiles`, or `/api/snippets` without a valid `Authorization: Bearer <MIHOMO_ADMIN_TOKEN>` header
- **THEN** the API SHALL respond `401 Unauthorized` and SHALL NOT mutate stored data

### Requirement: Guardrail Workflow Guidance
The system SHALL provide a project skill at `.agents/skills/mihomo-manager/SKILL.md` that documents the REST endpoints, request shapes, authentication, and merge semantics, and that instructs an agent to follow the safe change sequence.

#### Scenario: Preventing committed credentials
- **WHEN** the skill and README are inspected
- **THEN** `MIHOMO_ADMIN_TOKEN` SHALL appear only as an environment-variable reference and no literal token value SHALL be present
