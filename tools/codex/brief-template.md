# Task brief: <TASK-ID>

Read `AGENTS.md` first and follow its hard rules.

## Goal
<One or two sentences: what to build.>

## References (read only these)
- `docs/06-tasks.md`: row <TASK-ID>, and §6.5
- `docs/03-SRS.md`: <FR-xxx-yy>, <ERR-xxx-yy>
- `docs/contracts/openapi.yaml`: operation(s) <operationId>
- `apps/api/prisma/schema.prisma`: model(s) <Model>

## Allowed files (create or edit only these)
- <path>
- <path>

## Acceptance criteria
- [ ] <criterion, traceable to FR>
- [ ] <each ERR returns the code/status from openapi>
- [ ] Vitest tests for the success path and each ERR above

## Notes from reviewer
<Pitfalls, helpers to reuse, things NOT to do.>

## Finish
Run `npx prettier --write` on the files you changed, then `npm run format:check`, `npm run typecheck`, `npm run lint`, `npm run test`. Do not commit. Reply in the format from `AGENTS.md`.
