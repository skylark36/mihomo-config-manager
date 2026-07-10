# Capability: config-generator-api

## Purpose
Public API endpoint that compiles and returns merged Mihomo configurations.

## Requirements

### Requirement: Dynamic Profile Configuration Generation
The system SHALL resolve a public subscription request using the profile's token, fetch the linked general, proxy, and rule fragments, merge them, and output the merged Mihomo config.

#### Scenario: Pulling subscription with valid token
- **WHEN** a client performs a GET request to `/sub/abcd-1234` (where `abcd-1234` is a valid profile token)
- **THEN** the server SHALL fetch the general, proxy, and rule fragments from KV, merge them, and return a `200 OK` response with `Content-Type: text/yaml; charset=utf-8` containing the merged YAML

#### Scenario: Pulling subscription with invalid token
- **WHEN** a client performs a GET request to `/sub/invalid-token`
- **THEN** the server SHALL return a `404 Not Found` response with a clear error message

### Requirement: YAML-Aware Merging Engine
The merging engine SHALL parse the fragments as YAML, merge top-level maps (like general properties, dns configurations, proxy-providers, rule-providers), and concatenate arrays (like proxies, proxy-groups, and rules) from the general, proxy, and rule fragments.

#### Scenario: Merging list arrays and object maps
- **WHEN** merging General fragment with DNS settings, Proxy fragment `P1` containing `proxies: [A, B]`, and Rule fragment `R1` containing `rules: [C]`
- **THEN** the output YAML SHALL contain:
  - The merged DNS configuration map
  - A single `proxies` key containing `[A, B]`
  - A single `rules` key containing `[C]`
  - No duplicate top-level keys
