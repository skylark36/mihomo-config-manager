# Capability: rule-snippets

## Purpose
Management interface (UI and APIs) for plain-text rule snippets and their public download links.
## Requirements
### Requirement: Admin Authentication for Snippets
The system SHALL require a valid `MIHOMO_ADMIN_TOKEN` to perform any operation on snippets, consistent with the fragments/profiles APIs.

#### Scenario: Accessing snippet API without token
- **WHEN** the client requests `/api/snippets` without a valid `Authorization: Bearer <MIHOMO_ADMIN_TOKEN>` header
- **THEN** the API SHALL return a `401 Unauthorized` status response

#### Scenario: Accessing snippet API with valid token
- **WHEN** the client requests `/api/snippets` with a valid `Authorization: Bearer <MIHOMO_ADMIN_TOKEN>` header
- **THEN** the API SHALL return a `200 OK` status response and allow the requested operation

#### Scenario: Missing server token configuration
- **WHEN** the deployment does not define `MIHOMO_ADMIN_TOKEN`
- **THEN** every `/api/snippets` request SHALL fail closed with a `500` server-error response and SHALL NOT serve or mutate data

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

#### Scenario: Displaying the download link on the page
- **WHEN** the admin views a snippet on the Snippets page
- **THEN** the system SHALL show a read-only input containing `<origin>/snippet/<id>` and a Copy button (matching the Profiles subscription-URL UI), allowing the link to be copied or opened to download the file

### Requirement: Snippets Page in Dashboard Navigation
The dashboard SHALL expose a Snippets page as a sibling of the Fragments page, reachable from a sidebar navigation entry positioned directly below Fragments. Selecting it SHALL replace the main panel content with the snippets manager (mutually exclusive with the other tabs), and the dashboard SHALL NOT render a docked snippets column outside this page.

#### Scenario: Snippets nav entry placement
- **WHEN** an authenticated admin views the sidebar navigation
- **THEN** the system SHALL display a "Snippets" nav entry immediately below the "Fragments" entry, before "Setup Bindings"

#### Scenario: Opening the Snippets page
- **WHEN** the admin clicks the "Snippets" nav entry
- **THEN** the system SHALL mark that nav entry active and render the snippets manager in the main panel, replacing the previously visible page

#### Scenario: Page layout and create action
- **WHEN** the Snippets page is rendered
- **THEN** the system SHALL show a page header titled "规则碎片 / Snippets" with a "Create Snippet" button, and list snippets as cards in a grid matching the Fragments page layout

#### Scenario: No docked snippets column
- **WHEN** the admin is on any tab other than Snippets
- **THEN** the system SHALL NOT render a persistent snippets column, and the main panel SHALL occupy the width beside the sidebar only

#### Scenario: Creating a snippet from the page
- **WHEN** the admin clicks "Create Snippet" on the page and submits valid snippet data
- **THEN** the system SHALL persist the snippet via `/api/snippets` and refresh the page list

#### Scenario: Deleting a snippet from the page
- **WHEN** the admin clicks delete on a snippet card and confirms
- **THEN** the system SHALL delete the snippet via `/api/snippets` and refresh the page list

### Requirement: Session Expiry Handling for Snippets
The Snippets page SHALL respect the same session-expiry behavior as the rest of the dashboard.

#### Scenario: Token expires while loading snippets
- **WHEN** a `GET /api/snippets` request returns `401`
- **THEN** the system SHALL log the admin out and show a session-expired toast, consistent with fragment/profile loading

### Requirement: Snippet Editor Modal Sizing
The snippet create/edit modal SHALL be presented as a wide, near-full-height dialog that matches the page height, rather than a small content-sized box. Its plain-text content editor SHALL expand to fill the dialog's available height so multi-line editing is comfortable.

#### Scenario: Opening the snippet editor modal
- **WHEN** the admin opens the create or edit dialog from the Snippets page
- **THEN** the system SHALL display a dialog that is wider than the previous fixed `520px` cap and whose height fills most of the viewport (approximately `90vh`)

#### Scenario: Content editor fills the dialog height
- **WHEN** the enlarged snippet editor dialog is displayed
- **THEN** the plain-text content textarea SHALL grow to occupy the available vertical space inside the dialog (leaving the header and footer visible) instead of remaining a short fixed-height box

#### Scenario: Narrow viewport fallback
- **WHEN** the dialog is opened on a narrow viewport
- **THEN** the system SHALL keep the dialog within the screen width (approximately 95% width) while still filling most of the viewport height

#### Scenario: Short viewport keeps the footer reachable
- **WHEN** the viewport is too short to show the entire dialog
- **THEN** the system SHALL keep the dialog within the viewport and allow its content to scroll so the action buttons remain reachable
