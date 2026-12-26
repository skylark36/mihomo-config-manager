## 1. Remove MCP

- [x] 1.1 Delete `functions/mcp.ts`.
- [x] 1.2 Delete `.pi/mcp.json` (and the now-empty `.pi/` directory).

## 2. Skill and Docs

- [x] 2.1 Rewrite `.agents/skills/mihomo-manager/SKILL.md` to use the REST API via curl with `MIHOMO_ADMIN_TOKEN`, preserving the endpoint table, merge semantics, and validate → save → preview workflow.
- [x] 2.2 Update `README.md`: replace the MCP section with REST-based agent access pointing at the skill.
- [x] 2.3 Update `AGENTS.md`: drop the MCP row, `MCP_TOKEN`, and the keep-tools-in-sync note; describe REST-based agent access.

## 3. Verification

- [x] 3.1 Run `npm run build` and `npm run lint`.
- [x] 3.2 Confirm no MCP references remain outside archived openspec changes.

## 4. OpenSpec

- [x] 4.1 Sync the `agent-config-access` spec to the REST-based agent surface.
- [ ] 4.2 Archive the change (awaiting explicit instruction).
