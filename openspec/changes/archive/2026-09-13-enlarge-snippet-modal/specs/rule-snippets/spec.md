## ADDED Requirements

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
