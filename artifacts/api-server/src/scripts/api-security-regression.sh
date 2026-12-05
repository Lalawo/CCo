#!/usr/bin/env bash
set -euo pipefail

API_BASE="${API_BASE:-http://localhost:80/api}"
NON_ADMIN_CLERK_TOKEN="${NON_ADMIN_CLERK_TOKEN:-}"

status() {
  local method="$1"
  local path="$2"
  local token="${3:-}"
  local body="${4:-}"
  local args=(-sS --connect-timeout 10 --max-time 20 -o /dev/null -w '%{http_code}')
  if [[ "$method" == "HEAD" ]]; then
    args+=(--head)
  else
    args+=(-X "$method")
  fi
  if [[ -n "$token" ]]; then
    args+=(-H "Authorization: Bearer $token")
  fi
  if [[ -n "$body" ]]; then
    args+=(-H 'Content-Type: application/json' --data "$body")
  fi
  curl "${args[@]}" "$API_BASE$path"
}

expect_status() {
  local expected="$1"
  local method="$2"
  local path="$3"
  local token="${4:-}"
  local body="${5:-}"
  local actual
  actual="$(status "$method" "$path" "$token" "$body")"
  if [[ "$actual" != "$expected" ]]; then
    printf 'FAIL %s %s expected %s, received %s\n' "$method" "$path" "$expected" "$actual" >&2
    exit 1
  fi
  printf 'PASS %s %s -> %s\n' "$method" "$path" "$actual"
}

# Public directory/catalog and non-sensitive dashboard reads must remain usable.
for path in \
  /jobs /internships /companies /schools /admissions /career-fairs \
  /job-industries /site-features /dashboard/stats /dashboard/recent-jobs \
  /dashboard/recent-companies /dashboard/upcoming-career-fairs \
  /education/schools/1/programs
do
  expect_status 200 GET "$path"
done
expect_status 200 HEAD /jobs

# Anonymous access must be rejected before any legacy PII read or mutation.
for path in \
  /admin/users /admin/job-crawler /admin/province-stats \
  /candidates /applications /candidate/stats /employer/stats \
  '/school/students?schoolId=1' '/school/data-connections?schoolId=1' \
  /students/1/timeline
do
  expect_status 401 GET "$path"
done
expect_status 401 HEAD /admin/users
expect_status 401 POST /jobs '' '{}'
expect_status 401 PUT /companies/1 '' '{}'
expect_status 401 PATCH /jobs/1 '' '{}'
expect_status 401 DELETE /schools/1
# Invalid inquiry input must fail validation before any insertion.
expect_status 400 POST /admissions/1/inquiries '' '{"name":"","phone":""}'

# A real Clerk session without a server-persisted admin role stays denied.
if [[ -n "$NON_ADMIN_CLERK_TOKEN" ]]; then
  for path in /admin/users /candidates /applications /employer/stats
  do
    expect_status 403 GET "$path" "$NON_ADMIN_CLERK_TOKEN"
  done
  expect_status 403 POST /jobs "$NON_ADMIN_CLERK_TOKEN" '{}'
  expect_status 403 PUT /companies/1 "$NON_ADMIN_CLERK_TOKEN" '{}'
  expect_status 403 PATCH /jobs/1 "$NON_ADMIN_CLERK_TOKEN" '{}'
  expect_status 403 DELETE /schools/1 "$NON_ADMIN_CLERK_TOKEN"
fi