# AGENTS.md – instructions for coding agents (Codex)

vCraft is a web platform for the Chàng Sơn fan-making village (course INT3306, team of 3). Wholesale RFQ only, **no retail**.
You work as an **implementer**. A reviewer agent (Claude) gives you a task brief, reviews your diff, and commits. Follow the brief exactly.

## Sources of truth (read in this order for a task)
1. The task brief you were given (task ID, FR IDs, allowed files, acceptance criteria).
2. `docs/06-tasks.md`: the task row and §6.5 "Đã có trong khung" (what the skeleton already provides; reuse it, do not rebuild it).
3. `docs/03-SRS.md`: the FR, ERR and NTF IDs named in the brief.
4. `docs/contracts/openapi.yaml`: the exact operation (path, params, request/response schema, error codes).
5. `apps/api/prisma/schema.prisma`: the models involved.

Docs are written in Vietnamese. Read only the sections the brief points to; do not explore unrelated files.

## Hard rules
- **Never edit the contracts**: `docs/contracts/openapi.yaml`, `apps/api/prisma/schema.prisma`. If the contract looks wrong or is missing something, STOP and report it in your final message. Do not work around it.
- **Never edit `docs/`, `CLAUDE.md`, `context.md`, `AGENTS.md`**, or CI/config files (`.github/`, `docker-compose*.yml`, `eslint.config.mjs`, `tsconfig*.json`, `package.json`, `package-lock.json`) unless the brief explicitly allows it.
- **Do not add dependencies.** Allowed stack only: React 18, Vite, TypeScript, React Router, Tailwind, react-leaflet, `qrcode` (web); Node 20, Express, Prisma, Zod, JWT + bcrypt, Multer + Sharp, Redis (api).
- **Do not hand-edit generated files**: `apps/api/src/contract/api-types.gen.ts`, `apps/web/src/shared/api/types.gen.ts`. Regenerate with `npm run gen:api-types`.
- Only touch files listed as allowed in the brief. If you need another file, say so in your final message instead of editing it.
- Do not commit, push, rebase or create branches. Leave changes in the working tree.
- Code, identifiers, comments and messages are in English. User-facing UI strings are Vietnamese.

## Conventions
- Monorepo: `apps/api` (Express + Prisma, modules in `apps/api/src/modules/<mod>`), `apps/web` (React, features in `apps/web/src/features/<mod>`). Shared helpers in each app's `src/shared`; reuse them. Follow the structure of `apps/api/src/modules/_template` for new API modules.
- **Operation without a declared 400** (standing rule, no need to stop and ask): parse query params leniently — invalid enum or page → its default (`pageQuery.catch(1)`), over-long text → truncate to the max, unknown boolean → `false` (only the exact string `true` is true; never `z.coerce.boolean()`). A malformed path id → the operation's 404 error. In Zod 4 mark optional query keys with `.optional()` explicitly, even before `.transform()`.
- Validate every request with Zod against the openapi schema. Error responses use the error codes from the SRS (`ERR-<MOD>-xx`, shared `ERR-SYS-xx`) as defined in openapi.
- Concurrency-sensitive writes (RFQ, bids) use Prisma transactions with `SELECT ... FOR UPDATE` or the `version` column, as the FR says.
- Every new endpoint or rule gets Vitest tests next to the code (`*.test.ts`), covering the success path and each ERR in the FR.
- **Feature CSS files** (`apps/web/src/features/**/*.css`) stay in the page after navigating away, so names leak between pages. Every selector must contain a `vc-` class (no bare `img`, `body`, `:root`…), and every top-level class and `@keyframes` name must be unique across all CSS files: prefix it with the component (`vc-stall-hang`, not `vc-hang`). Grep `apps/web/src` for a name before using it. `shared/ui/cssCollisions.test.ts` enforces this.

## Definition of done (run before you finish)
```
npx prettier --write <files you changed>
npm run format:check
npm run typecheck
npm run lint
npm run test
```
All must pass (CI runs `format:check` too). Format only the files you changed, never the whole repo. If a failure is outside your allowed files, do not fix it; report it.
On Windows the sandbox blocks Vitest (`spawn EPERM` while loading the config). If you see that error, do not retry or work around it: report "test not run (sandbox EPERM)" and the reviewer will run the tests.

## Final message format
1. Summary: what you implemented, with task and FR IDs.
2. Files changed.
3. Results of format:check, typecheck, lint and test.
4. Open issues: contract problems, assumptions you made, anything you could not do.
