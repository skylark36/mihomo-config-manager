## MODIFIED Requirements

### Requirement: Admin Authentication
The system SHALL require a valid `MIHOMO_ADMIN_TOKEN` to perform any operations on fragments and profiles.

#### Scenario: Accessing dashboard without token
- **WHEN** the client requests `/api/fragments` or `/api/profiles` without a valid `Authorization: Bearer <MIHOMO_ADMIN_TOKEN>` header
- **THEN** the API SHALL return a `401 Unauthorized` status response

#### Scenario: Accessing dashboard with valid token
- **WHEN** the client requests `/api/fragments` or `/api/profiles` with a valid `Authorization: Bearer <MIHOMO_ADMIN_TOKEN>` header
- **THEN** the API SHALL return a `200 OK` status response and allow the requested operation
