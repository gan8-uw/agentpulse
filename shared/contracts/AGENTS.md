# shared/contracts/AGENTS.md

Owners: all three · Last updated: 2026-11-06 by Gautham

These files are the only integration surface between `backend/`, `apps/dashboard/` and `apps/demo-store/`.
A wrong line here breaks someone else's code, so changes follow this process.

## Changing the contract

1. **Additive changes** (new endpoint, new optional field): the backend owner adds it to the code and to `api.md`
   in the same commit, then notes it under "Requests" in `docs/STATUS.md` for the frontend owners.
2. **Breaking changes** (rename, remove, required field, changed response shape): get a yes from the affected owners
   first. Then update `api.md`, `report.schema.json` (if relevant), backend code and the affected frontend in **one PR**.
3. Add a line to the Changelog at the bottom of `api.md`: `YYYY-MM-DD · <name> · <change>`.
4. Agents: never change these files as a side effect of other work. Only change them when the task is a contract
   change and the human asked for it.

## Files

| File | What |
| --- | --- |
| `api.md` | Every REST endpoint and MCP tool, with inputs, outputs and auth |
| `report.schema.json` | JSON Schema for agent reports; mirrored by `ReportIn` in `backend/app/models.py` |
