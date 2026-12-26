## 1. Code

- [x] 1.1 Rename the `ADMIN_TOKEN` binding to `MIHOMO_ADMIN_TOKEN` in `functions/api/_middleware.ts`.
- [x] 1.2 Update `src/App.tsx` login placeholder and `src/components/SetupInstructions.tsx` variable name to `MIHOMO_ADMIN_TOKEN`.
- [x] 1.3 Update `.dev.vars` to `MIHOMO_ADMIN_TOKEN=testtoken`.

## 2. Docs and Skill

- [x] 2.1 Update `README.md` local-run commands, endpoint table, and agent-access section.
- [x] 2.2 Update `AGENTS.md` commands, layout row, and conventions.
- [x] 2.3 Update `.agents/skills/mihomo-manager/SKILL.md` env var references and curl examples.

## 3. Verification

- [x] 3.1 Run `npm run build` and `npm run lint`.
- [x] 3.2 Confirm no `ADMIN_TOKEN` references remain outside archived openspec changes.

## 4. OpenSpec

- [x] 4.1 Sync `config-fragments-manager`, `rule-snippets`, and `agent-config-access` specs.
- [ ] 4.2 Archive the change (awaiting explicit instruction).
