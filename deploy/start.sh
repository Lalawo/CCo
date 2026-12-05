#!/bin/sh
# Container entry point: bring the database up to date, then start the server.
set -eu
if [ "${RUN_MIGRATIONS:-on}" != "off" ]; then
  sh "$(dirname "$0")/migrate.sh"
fi
exec node --enable-source-maps dist/index.mjs
