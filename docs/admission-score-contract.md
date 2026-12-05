# Admission score API contract

This is a separate public score catalog; it does not reuse or expose applicant records, `admission_quotas`, or legacy quota data. Persisted Drizzle schema is in `lib/db/src/schema/admission-score-catalog.ts`: `admission_scores` and `admission_score_source_hosts`.

## Public API

- `GET /api/admission-scores`: bounded page (`page` defaults to 1 and is capped at 10,000; `limit` defaults to 20 and is capped at 100) and optional `schoolId`, `programId`, `search`, `year`, canonical `methodCode`, `combinationCode`, and `type` (`FLOOR` or `CUTOFF`) filters.
- `GET /api/admission-scores/compare?ids=id1,id2,...`: compare 2–4 UUIDs, and only `CUTOFF` rows. Only records eligible for public display can be requested. Different canonical method code, scoring basis, or scale maximum is incompatible; both combination codes must be known and match unless both rows use an explicit `COMMON_THRESHOLD` scoring-basis code (optionally suffixed with a basis qualifier, e.g. `COMMON_THRESHOLD:THPT_3_SUBJECTS_PRIORITY`). Unknown combinations, including two null values, are not comparable without that explicit basis. The API rejects incompatible comparisons and never converts scores.
- Public rows are returned only when `permissionToPublish` is explicitly true and the status is `PUBLISHED` or `NOT_PUBLISHED`. A numeric `PUBLISHED` row must have an official-source verification timestamp, non-empty source title, calendar-valid source date, and a source URL whose HTTPS host is in the reviewed school host allowlist. The returned `sourceExcerpt` may be null for legacy records.

List returns `{ data, page, limit, total }`. Rows include provenance, publication status and score type so a missing / not-published score is not mistaken for zero.

## School editor API

- `GET /api/education/schools/{schoolId}/admission-scores` — school-scoped, paginated editor list, includes drafts.
- `POST /api/education/schools/{schoolId}/admission-scores` — create a draft/unverified record.
- `PUT /api/education/schools/{schoolId}/admission-scores/{id}` and `DELETE /api/education/schools/{schoolId}/admission-scores/{id}` — update/delete only within persisted education membership scope.
- `POST /api/education/schools/{schoolId}/admission-scores/{id}/review` — platform-review action for setting verification, publication status and explicit publish permission; visible to editor UI but restricted to persisted `SYSTEM_ADMIN` / `SUPER_ADMIN`. A new `PUBLISHED` or `NOT_PUBLISHED` review requires non-empty source title, date and `sourceExcerpt`. The body must include the `revision` UUID captured when review began as `expectedRevision`; stale review attempts return `409` and must be reopened from refreshed data.
- `GET /api/education/schools/{schoolId}/admission-source-hosts` — list the exact school's pending, active and disabled hosts with evidence and audit history. Persisted school editors can read but cannot review hosts.
- `POST /api/education/schools/{schoolId}/admission-source-hosts` — register a pending host with `hostname`, `evidenceUrl`, `evidenceTitle` and `evidenceExcerpt`; persisted `SYSTEM_ADMIN` / `SUPER_ADMIN` only.
- `POST /api/education/schools/{schoolId}/admission-source-hosts/{id}/review` — approve or disable a school-owned host; persisted `SYSTEM_ADMIN` / `SUPER_ADMIN` only. Each host mutation and its audit snapshot commit in one database transaction. A hostname is normalized to one exact public DNS name and rejects wildcards, IP literals, local/reserved suffixes, credentials, non-HTTPS evidence URLs, and non-default ports.
- All mutations are audited with before/after snapshots. School ID is checked against the persisted program ownership and against `requireEducationAccess`; caller-supplied identity or role is never trusted.
- `notes` preserves editorial conditions/caveats; `sourceExcerpt` stores source text supporting the score and is nullable on legacy records. Ordinary school admission editors cannot set verification, publication permission, publication status, source-host identity, or `verifiedAt`. Those fields are changed only through a separately authorized platform-review action. Trusted source hosts are platform-maintained reviewed data, not arbitrary client-supplied URL claims.

## Persisted record shape

Each record has school, program, admission year, record type (floor/cutoff), canonical method code and label, optional combination, scale maximum (up to 99,999.999, matching `numeric(8,3)`) and scoring-basis label/code, nullable numeric score, status, source URL/title/source date/excerpt, verification timestamp, explicit permission-to-publish, conditions/notes, a server-managed revision UUID, and creation/update timestamps. Content edits and review changes rotate the revision. Score rows contain no applicant information.

## Development migration and official-source seeding

The additive development-only DDL is `docs/sql/admission-scores-development-additive.sql`. Do not use `drizzle-kit push` or apply this manually to production. After independently confirming that the configured `DATABASE_URL` targets the development database, apply with:

```sh
PGOPTIONS='-c app.admission_score_migration_environment=development' psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f docs/sql/admission-scores-development-additive.sql
```

The SQL aborts unless the explicit development setting is supplied and refuses databases whose name indicates production. Do not print the database URL. Seed the exact reviewed official HTTPS hostname into `admission_score_source_hosts` for the owning school (active, reviewed `verified_at` and `verified_by`) before referencing its ID from any `admission_scores.source_host_id`. A URL's existence or a school website link alone does not count as source verification. For public source records populate title/date, reviewer verification timestamp, `PUBLISHED` or evidence-backed `NOT_PUBLISHED` status, and `permission_to_publish=true`. Editors never control those review fields.

The post-merge setup reconciles these development-only tables using the guarded SQL above, then applies the idempotent source-host extension below. It refuses deployment execution, rebuilds composite library declarations, does not run Drizzle push, and does not seed or modify score records. If that setup did not complete, apply the documented development migrations only after confirming `DATABASE_URL` targets development. Production schema changes remain Publish-only.

The additive admission-source-host-management migration is `lib/db/drizzle/0001_admission_source_host_management.sql`. It adds nullable evidence fields and `source_excerpt` for existing data and is idempotent. Its opt-in development-only wrapper rejects deployments and production-named databases. After independently confirming the configured `DATABASE_URL` targets development, run from the workspace root:

```sh
NODE_ENV=development pnpm exec tsx scripts/src/admission-score-hosts-migrate.ts --apply-development
```

Do not run this wrapper in production. It is deliberately not connected to application startup or deployment. No migration is applied by routine API writes.

OpenAPI client generation is separate from database reconciliation. Once concurrent API contract edits are complete, the main agent should run `pnpm --filter @workspace/api-spec run codegen` to regenerate the client and Zod libraries; generated files are intentionally not written by this setup change.

The small host-management panel is available within the existing school admin admission-score page at `/school-admin/admission-scores`; school editors can inspect evidence/audit history there, while only platform admins see registration, approval and disable controls.

## Verification (2026-10-01)

- Development-only additive tables and the sourced seed were applied without resets or edits to existing school records. Coverage: eight 2025 THPT floor/cutoff records, four HUTECH programs; see `docs/admission-score-sources.md`. No 2026 score or unsupported unpublished claim was inserted.
- Workspace typecheck, regenerated client libraries, and frontend typecheck passed. API workflow builds and serves successfully.
- Run the 16 focused policy/boundary tests with the workspace TypeScript runner (plain `node --test` cannot resolve the generated libraries' extensionless TypeScript imports):

  ```sh
  cd scripts
  pnpm exec tsx --test ../artifacts/api-server/src/lib/admissionScorePolicy.test.js ../artifacts/api-server/src/lib/admissionScoreValidation.test.js ../artifacts/api-server/src/middlewares/educationAccessPolicy.test.js ../artifacts/api-server/src/middlewares/apiSecurityPolicy.test.js
  ```

- The two-connection stale-review race test is opt-in and uses the same row-lock/revision helper as the API route. After applying the development migration and confirming `DATABASE_URL` targets development, run:

  ```sh
  NODE_ENV=development ADMISSION_SCORE_REAL_DB_TEST=1 pnpm exec tsx --test ../artifacts/api-server/src/lib/admissionScoreRevision.integration.test.js
  ```

  This integration test was run successfully against development using two concurrent connections; it verified the reviewer waits for the content edit and rejects the stale revision. Its temporary hidden row was removed. Together with the 16 policy/boundary tests, 17 tests passed.

- Nineteen read-only HTTP checks passed for filtering, pagination, provenance, compatible comparison, floor/missing/duplicate-ID rejection and anonymous write/read denial.
- One browser pass verified lookup → filtering → selection → comparison → reload, separate floor sources, honest 2026 empty states, and mobile layouts without page overflow. Desktop and mobile screenshots rendered without runtime errors.
- Actual signed-in school/platform administrator CRUD was not exercised: role/tenant boundaries were checked by policy tests, and anonymous denial by HTTP. Production was not queried, migrated or published.