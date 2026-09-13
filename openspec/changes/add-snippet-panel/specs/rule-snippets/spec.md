# Capability: rule-snippets

## Purpose
Management interface (UI column + API) for creating, listing, editing, and deleting plain-text rule snippets — small reusable text fragments (e.g. rule lines) that admins keep handy while building rule fragments.

## Requirements

### Requirement: Admin Authentication for Snippets
The system SHALL require a valid `ADMIN_TOKEN` to perform any operation on snippets, consistent with the fragments/profiles APIs.

#### Scenario: Accessing snippet API without token
- **WHEN** the client requests `/api/snippets` without a valid `Authorization: Bearer <ADMIN_TOKEN>` header
- **THEN** the API SHALL return a `401 Unauthorized` status response

#### Scenario: Accessing snippet API with valid token
- **WHEN** the client requests `/api/snippets` with a valid `Authorization: Bearer <ADMIN_TOKEN>` header
- **THEN** the API SHALL return a `200 OK` status response and allow the requested operation

### Requirement: Managing Rule Snippets (CRUD)
The system SHALL support CRUD (Create, Read, Update, Delete) operations for plain-text rule snippets. Each snippet SHALL have an `id`, a `name`, and free-text `content`. The content is plain text and SHALL NOT be validated as YAML (unlike fragments).

#### Scenario: Creating a snippet
- **WHEN** the admin submits a new snippet with a valid `id`, a `name`, and `content`
- **THEN** the system SHALL save the snippet in KV under key `snippet:<id>` (storing `id`, `name`, `content`, and `lastModified`), and return a `200 OK` response

#### Scenario: Reading the snippet list
- **WHEN** the admin requests `GET /api/snippets` with a valid token
- **THEN** the system SHALL return a JSON array of all stored snippets

#### Scenario: Updating an existing snippet
- **WHEN** the admin submits a `POST`/`PUT` to `/api/snippets` with an existing `id` and updated `name`/`content`
- **THEN** the system SHALL overwrite `snippet:<id>` with the new values and refreshed `lastModified`, and return a `200 OK` response

#### Scenario: Deleting a snippet
- **WHEN** the admin issues `DELETE /api/snippets?id=<id>` with a valid token
- **THEN** the system SHALL remove `snippet:<id>` from KV and return a success response

#### Scenario: Submitting a snippet without required fields
- **WHEN** the admin submits a snippet missing `id`, `name`, or `content`
- **THEN** the API SHALL return a `400 Bad Request` response describing the missing field

### Requirement: Snippet Download Link
The system SHALL provide a public download link for each snippet, mirroring the Profiles subscription-URL pattern, so its plain-text content can be fetched and saved as a file.

#### Scenario: Serving a snippet via its link
- **WHEN** a client performs a GET request to `/snippet/<id>` (where `<id>` is an existing snippet id)
- **THEN** the server SHALL return a `200 OK` response with `Content-Type: text/plain; charset=utf-8`, a `Content-Disposition: attachment; filename="<name>.txt"` header, and the snippet's `content` as the response body

#### Scenario: Requesting a link for a missing snippet
- **WHEN** a client performs a GET request to `/snippet/<id>` for a non-existent id
- **THEN** the server SHALL return a `404 Not Found` response

#### Scenario: Displaying the download link in the column
- **WHEN** the admin views a snippet in the "规则碎片 / Snippets" column
- **THEN** the system SHALL show a read-only input containing `<origin>/snippet/<id>` and a Copy button (matching the Profiles subscription-URL UI), allowing the link to be copied or opened to download the file

### Requirement: Docked Snippets Column in Dashboard
The dashboard SHALL render a docked, always-visible left column titled "规则碎片 / Snippets" (positioned between the existing sidebar nav and the main panel) that lists snippets and exposes create / edit / delete actions.

#### Scenario: Viewing the column while authenticated
- **WHEN** an authenticated admin loads the dashboard
- **THEN** the system SHALL display the "规则碎片 / Snippets" column populated with the snippet list fetched from `/api/snippets`

#### Scenario: Creating a snippet from the column
- **WHEN** the admin clicks the create action in the column and submits valid snippet data
- **THEN** the system SHALL persist the snippet via `/api/snippets` and refresh the column list

#### Scenario: Deleting a snippet from the column
- **WHEN** the admin clicks delete on a snippet in the column and confirms
- **THEN** the system SHALL delete the snippet via `/api/snippets` and refresh the column list

### Requirement: Session Expiry Handling for Snippets
The snippets column SHALL respect the same session-expiry behavior as the rest of the dashboard.

#### Scenario: Token expires while loading snippets
- **WHEN** a `GET /api/snippets` request returns `401`
- **THEN** the system SHALL log the admin out and show a session-expired toast, consistent with fragment/profile loading
