## MODIFIED Requirements

### Requirement: YAML Syntax Highlighting in Editor
The fragment editing interface SHALL display YAML content with live syntax highlighting (distinguishing keys, values, strings, booleans, and comments) to improve readability and reduce syntax errors.

#### Scenario: Displaying syntax-highlighted YAML
- **WHEN** the admin types YAML content into the fragment editor
- **THEN** the system SHALL immediately apply syntax highlighting colors to keys, string values, booleans, comments, and numbers matching the YAML syntax rules without losing cursor focus or keyboard navigation capabilities

#### Scenario: Scrolling the YAML editor
- **WHEN** the admin scrolls down long YAML content within the editor
- **THEN** the text cursor focus remains active and the entire visible area remains clickable and editable
