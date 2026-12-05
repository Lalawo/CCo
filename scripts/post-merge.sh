#!/usr/bin/env bash
set -Eeuo pipefail

cd "$(dirname "$0")/.."

# Post-merge runs against the development database. Refuse to run in a deploy
# process rather than risking schema changes against production.
if [[ -n "${REPLIT_DEPLOYMENT:-}" ]]; then
  echo "Post-merge development reconciliation is disabled in deployments." >&2
  exit 1
fi
if [[ "${NODE_ENV:-development}" != "development" ]]; then
  echo "Post-merge development reconciliation requires NODE_ENV=development." >&2
  exit 1
fi
if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "DATABASE_URL is required for development reconciliation." >&2
  exit 1
fi
if ! command -v psql >/dev/null 2>&1; then
  echo "psql is required for the guarded development migration." >&2
  exit 1
fi

pnpm install --frozen-lockfile

# Refresh composite-library declarations/exports; never use a global Drizzle
# push here because it can propose destructive, unrelated schema changes.
pnpm run typecheck:libs

# The SQL requires this explicit session marker and refuses production-named
# databases. Do not enable shell tracing: DATABASE_URL must never be printed.
PGOPTIONS="${PGOPTIONS:-} -c app.admission_score_migration_environment=development" \
  psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 \
  -f docs/sql/admission-scores-development-additive.sql

# Applies the idempotent evidence/source_excerpt extension with additional
# NODE_ENV, deployment, and connected-database guards.
NODE_ENV=development pnpm --filter @workspace/scripts exec tsx src/admission-score-hosts-migrate.ts --apply-development

# Programs, campuses, annual cycles, per-round details, and score-to-cycle links.
# Additive only; source/verification state remains unset for historical rows.
PGOPTIONS="${PGOPTIONS:-} -c app.education_catalog_migration_environment=development" \
  psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 \
  -f docs/sql/education-catalog-development-additive.sql

# The shared editorial CMS is separate from the official score catalog. Apply
# only its additive development schema, never preview content or seed records.
PGOPTIONS="${PGOPTIONS:-} -c app.cms_target_environment=development" \
  psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 \
  -f docs/sql/discovery-content-development-additive.sql

# School-submitted news adds private provenance and automatic-review reports.
# Existing editorial records stay platform-authored; nothing is imported.
PGOPTIONS="${PGOPTIONS:-} -c app.cms_target_environment=development" \
  psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 \
  -f docs/sql/school-admission-news-development-additive.sql

# Shared website menus and pages; no preview data is imported or published.
PGOPTIONS="${PGOPTIONS:-} -c app.cms_target_environment=development" \
  psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 \
  -f docs/sql/website-configuration-development-additive.sql
