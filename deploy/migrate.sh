#!/bin/sh
# Brings the database up to date. Safe to run on every start: each SQL file is applied once and
# recorded in cc_schema_migrations. It never drops, truncates or force-pushes anything.
set -eu

: "${DATABASE_URL:?DATABASE_URL is required}"
DIR="${MIGRATIONS_DIR:-$(dirname "$0")/../lib/db/drizzle}"
q() { psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -X -q "$@"; }

# Wait for the database (it may start a little after the app on a fresh deployment).
i=0
until q -Atc "select 1" >/dev/null 2>&1; do
  i=$((i + 1))
  if [ "$i" -ge 30 ]; then echo "migrate: cannot reach the database" >&2; exit 1; fi
  sleep 2
done

tables=$(q -Atc "select count(*) from information_schema.tables where table_schema = 'public'")
q -c "create table if not exists cc_schema_migrations (name text primary key, applied_at timestamptz not null default now())"

if [ "$tables" = "0" ]; then
  echo "migrate: empty database, creating base schema"
  q -1 -f "$DIR/0000_base_schema.sql"
fi
# The base schema is only ever for an empty database, so it is marked as done either way.
q -c "insert into cc_schema_migrations (name) values ('0000_base_schema.sql') on conflict do nothing"

for f in $(ls "$DIR" | grep -E '^[0-9]{4}_.*\.sql$' | sort); do
  done_already=$(q -Atc "select count(*) from cc_schema_migrations where name = '$f'")
  if [ "$done_already" = "0" ]; then
    echo "migrate: applying $f"
    q -f "$DIR/$f"
    q -c "insert into cc_schema_migrations (name) values ('$f')"
  fi
done
# Optional sample content, clearly labelled "[Mẫu]", so a new site is not empty. Loaded once; SEED_SAMPLE_DATA=off skips it.
if [ "${SEED_SAMPLE_DATA:-on}" != "off" ]; then
  seeded=$(q -Atc "select count(*) from cc_schema_migrations where name = 'sample-postings-1'")
  if [ "$seeded" = "0" ]; then
    echo "migrate: loading sample postings"
    q -f "$(dirname "$0")/sample-data.sql"
    q -c "insert into cc_schema_migrations (name) values ('sample-postings-1')"
  fi
  seeded=$(q -Atc "select count(*) from cc_schema_migrations where name = 'sample-internships-1'")
  if [ "$seeded" = "0" ]; then
    echo "migrate: turning on sample internship content"
    q -f "$(dirname "$0")/sample-internships.sql"
    q -c "insert into cc_schema_migrations (name) values ('sample-internships-1')"
  fi
fi
echo "migrate: database is up to date"
