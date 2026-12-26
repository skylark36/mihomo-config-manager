## Why

`ADMIN_TOKEN` is a generic name that can collide with unrelated deployments or local shell variables. Prefixing it with the project name (`MIHOMO_ADMIN_TOKEN`) makes the binding unambiguous wherever it is configured (Pages project, `.dev.vars`, agent shell).

## What Changes

- **BREAKING**: rename the Pages Functions binding `ADMIN_TOKEN` → `MIHOMO_ADMIN_TOKEN` in `functions/api/_middleware.ts`.
- Update the login placeholder and setup instructions in the frontend to reference `MIHOMO_ADMIN_TOKEN`.
- Update `.dev.vars`, `README.md`, `AGENTS.md`, and the `mihomo-manager` skill to use `MIHOMO_ADMIN_TOKEN`.
- Sync the specs that name the auth binding: `config-fragments-manager`, `rule-snippets`, `agent-config-access`.

## Capabilities

### Modified Capabilities

- `config-fragments-manager`: auth binding renamed to `MIHOMO_ADMIN_TOKEN`.
- `rule-snippets`: auth binding renamed to `MIHOMO_ADMIN_TOKEN`.
- `agent-config-access`: agent REST access and skill docs reference `MIHOMO_ADMIN_TOKEN`.

## Impact

- **Changed files**: `functions/api/_middleware.ts`, `src/App.tsx`, `src/components/SetupInstructions.tsx`, `.dev.vars`, `README.md`, `AGENTS.md`, `.agents/skills/mihomo-manager/SKILL.md`, and the three capability specs.
- **Deployment action**: set `MIHOMO_ADMIN_TOKEN` on the Pages project (and in `.dev.vars` locally) before deploying; the old `ADMIN_TOKEN` binding is no longer read.
- **Unaffected**: `/api/*` routes, auth behavior, KV schema, `/sub/*`, `/snippet/*`, and the frontend UI logic.
