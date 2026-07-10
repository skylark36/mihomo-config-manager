## ADDED Requirements

### Requirement: YAML Syntax Highlighting in Editor
The fragment editing interface SHALL display YAML content with live syntax highlighting (distinguishing keys, values, strings, booleans, and comments) to improve readability and reduce syntax errors.

#### Scenario: Displaying syntax-highlighted YAML
- **WHEN** the admin types YAML content into the fragment editor
- **THEN** the system SHALL immediately apply syntax highlighting colors to keys, string values, booleans, comments, and numbers matching the YAML syntax rules without losing cursor focus or keyboard navigation capabilities

### Requirement: YAML Syntax Highlighting in Preview Dialog
The compiled profile preview dialog SHALL display the compiled YAML configuration with syntax highlighting to make it readable before copying or deployment.

#### Scenario: Viewing syntax-highlighted preview
- **WHEN** the admin clicks the preview button for a profile composition
- **THEN** the system SHALL render the compiled YAML content inside the preview modal with the YAML syntax highlighting applied
