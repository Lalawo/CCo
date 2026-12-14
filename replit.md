# CareerConnect.vn

Vietnam's Career Ecosystem Platform connecting universities, employers, students, and working professionals across the full career lifecycle — from admissions to senior hiring.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/jobconnect run dev` — run the frontend (dynamic port via `$PORT`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build:all` — typecheck + build all packages
- `pnpm run build` / `pnpm start` — production build of the web app and API, then migrate and serve both on PORT (default 8080); used by hosts that build the repo themselves
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Wouter, TanStack Query, Tailwind CSS, shadcn/ui
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth for all API endpoints)
- `lib/api-client-react/src/generated/` — generated React Query hooks (do not hand-edit)
- `lib/api-zod/src/generated/` — generated Zod schemas for server validation (do not hand-edit)
- `lib/db/src/schema/` — Drizzle table definitions (companies, schools, jobs, internships, candidates, applications, career-fairs)
- `artifacts/api-server/src/routes/` — Express route handlers (jobs, internships, companies, schools, candidates, applications, career-fairs, dashboard)
- `artifacts/jobconnect/src/` — React frontend pages and components

## Architecture decisions

- Contract-first API: OpenAPI spec is written first, then codegen produces both the server Zod schemas and the React Query hooks. Never hand-write types that codegen produces.
- Single shared backend: The API server at `/api` serves all platform modules. Future portals (candidate, employer, school) can be separate frontend artifacts but share the same API.
- Dashboard "wow" endpoints: `/api/dashboard/*` provides pre-aggregated data for the overview page (stats, pipeline, recent items) — avoids N+1 queries from the frontend.
- Vietnamese-first content: All user-facing copy is in Vietnamese. API schemas and code remain in English.

## Product

### Product guardrails

- `CAREERCONNECT_SYSTEM_AUDIT.md` records the Master Prompt V5 baseline, release blockers, and phased migration plan. A rendered page is not proof that its workflow is production-ready.
- Keep operational data and existing working features. Never reset/truncate the database or run forced schema push to resolve a migration conflict.
- No invented score, ranking, AI match, successful submission, testimonial, partnership or company/school identity may be presented as verified real data. Label demo/sample content explicitly; keep error/empty states rather than silently substituting mock opportunities.
- Authentication and tenant/ownership permissions must be verified by the API. Browser-selected demo roles do not authorize access to protected data.
- Public school catalogs remain browsable without login; private student/admission records remain protected. Keep the five training-management items and the distinct student/candidate portals and internship tracks.

**Phase 1 (MVP) — implemented:**
- Job listings with search/filter
- Internship listings with search/filter
- Company directory
- University/school directory
- Talent pool (candidate search)
- Application management with ATS pipeline (Applied → Screening → Interview → Offer → Hired)
- Career fairs listing
- Platform-wide dashboard with stats and pipeline breakdown
- Post job/internship form

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After any change to `lib/api-spec/openapi.yaml`, always run `pnpm --filter @workspace/api-spec run codegen` before using the updated types.
- Zod schema names from codegen use `QueryParams` (query), `Params` (path), `Body` (request body) suffixes — check `grep "^export " lib/api-zod/src/generated/api.ts` before writing routes.
- Body schema component names in OpenAPI must NOT match `<OperationIdPascal>Body` — use entity-shaped names (e.g. `JobInput` not `CreateJobBody`) to avoid TS2308 collisions.

## Pointers

- `specs/` — Spec-Driven Development: requirements with IDs, acceptance criteria, status and evidence per module, plus the gap register (`specs/90-so-khoang-lech.md`). Change the spec first, then tests, then code; update the status column in the same change.
- `docs/huong-dan-tuyen-dung-v2.md` — recruitment v2 changes, migration order (0003 → 0006) and deployment notes.

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
