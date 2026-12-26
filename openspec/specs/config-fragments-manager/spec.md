# Capability: config-fragments-manager

## Purpose
Management interface (UI and APIs) for General, Proxy, and Rule configuration fragments, and profile compositions.
## Requirements
### Requirement: Admin Authentication
The system SHALL require a valid `MIHOMO_ADMIN_TOKEN` to perform any operations on fragments and profiles.

#### Scenario: Accessing dashboard without token
- **WHEN** the client requests `/api/fragments` or `/api/profiles` without a valid `Authorization: Bearer <MIHOMO_ADMIN_TOKEN>` header
- **THEN** the API SHALL return a `401 Unauthorized` status response

#### Scenario: Accessing dashboard with valid token
- **WHEN** the client requests `/api/fragments` or `/api/profiles` with a valid `Authorization: Bearer <MIHOMO_ADMIN_TOKEN>` header
- **THEN** the API SHALL return a `200 OK` status response and allow the requested operation

#### Scenario: Missing server token configuration
- **WHEN** the deployment does not define `MIHOMO_ADMIN_TOKEN`
- **THEN** every `/api/*` request SHALL fail closed with a `500` server-error response and SHALL NOT serve or mutate data

### Requirement: Managing Configuration Fragments
The system SHALL support CRUD (Create, Read, Update, Delete) operations for three categories of configuration fragments: general, proxy, and rule. The content MUST be validated as valid YAML before saving.

#### Scenario: Creating a valid fragment
- **WHEN** the admin submits a new fragment with name "my-dns", type "general", and valid YAML content
- **THEN** the system SHALL save the fragment (including raw content) in KV under key `fragment:my-dns`, and return a `200 OK` response

#### Scenario: Submitting invalid YAML content
- **WHEN** the admin submits a fragment with invalid YAML content
- **THEN** the system SHALL return a `400 Bad Request` response detailing the YAML syntax error

#### Scenario: Deleting an existing fragment
- **WHEN** the admin deletes the fragment "my-dns"
- **THEN** the system SHALL remove the key `fragment:my-dns` from KV, and return success

### Requirement: Managing Configuration Profiles
The system SHALL allow composing profiles by selecting exactly one general fragment, one proxy fragment, and one rule fragment. Each profile SHALL be associated with a unique access token.

#### Scenario: Composing a profile
- **WHEN** the admin creates a profile with name "Home-Config", selects general fragment "my-dns", selects proxy fragment "node-list", and selects rule fragment "adblock"
- **THEN** the system SHALL save this profile mapping in KV and generate a unique token mapping (`token:<token>` -> `profile:<id>`)

### Requirement: Profile Compilation and Preview
The system SHALL support compilation validation and live YAML previewing of composed profiles.

#### Scenario: Verifying compilation syntax
- **WHEN** the admin triggers the recompile check for a profile
- **THEN** the system SHALL trigger a backend compilation run and display a success status toast

#### Scenario: Previewing compiled configuration
- **WHEN** the admin triggers the preview request for a profile configuration
- **THEN** the system SHALL retrieve the dynamically merged YAML and display it inside a copyable configuration preview modal

### Requirement: YAML Syntax Highlighting in Editor
The fragment editing interface SHALL display YAML content with live syntax highlighting (distinguishing keys, values, strings, booleans, and comments) to improve readability and reduce syntax errors.

#### Scenario: Displaying syntax-highlighted YAML
- **WHEN** the admin types YAML content into the fragment editor
- **THEN** the system SHALL immediately apply syntax highlighting colors to keys, string values, booleans, comments, and numbers matching the YAML syntax rules without losing cursor focus or keyboard navigation capabilities

#### Scenario: Scrolling the YAML editor
- **WHEN** the admin scrolls down long YAML content within the editor
- **THEN** the text cursor focus remains active and the entire visible area remains clickable and editable

### Requirement: YAML Syntax Highlighting in Preview Dialog
The compiled profile preview dialog SHALL display the compiled YAML configuration with syntax highlighting to make it readable before copying or deployment.

#### Scenario: Viewing syntax-highlighted preview
- **WHEN** the admin clicks the preview button for a profile composition
- **THEN** the system SHALL render the compiled YAML content inside the preview modal with the YAML syntax highlighting applied

