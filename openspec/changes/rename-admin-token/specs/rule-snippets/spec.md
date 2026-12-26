## MODIFIED Requirements

### Requirement: Admin Authentication for Snippets
The system SHALL require a valid `MIHOMO_ADMIN_TOKEN` to perform any operation on snippets, consistent with the fragments/profiles APIs.

#### Scenario: Accessing snippet API without token
- **WHEN** the client requests `/api/snippets` without a valid `Authorization: Bearer <MIHOMO_ADMIN_TOKEN>` header
- **THEN** the API SHALL return a `401 Unauthorized` status response

#### Scenario: Accessing snippet API with valid token
- **WHEN** the client requests `/api/snippets` with a valid `Authorization: Bearer <MIHOMO_ADMIN_TOKEN>` header
- **THEN** the API SHALL return a `200 OK` status response and allow the requested operation
