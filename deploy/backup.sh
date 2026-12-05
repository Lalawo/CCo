#!/bin/sh
# Daily database backup for the docker-compose deployment. Run from the repository folder, e.g.
#   0 2 * * * cd /opt/cco && sh deploy/backup.sh >> /var/log/cco-backup.log 2>&1
# Keeps the newest KEEP_DAYS files (default 14) in BACKUP_DIR (default ./backups).
# Copy the files to another machine or object storage as well: a backup on the same disk is not enough.
set -eu
DIR="${BACKUP_DIR:-./backups}"
KEEP="${KEEP_DAYS:-14}"
mkdir -p "$DIR"
FILE="$DIR/cco-$(date +%Y%m%d-%H%M%S).dump"
docker compose exec -T db pg_dump -U cco -d cco -Fc > "$FILE.tmp"
mv "$FILE.tmp" "$FILE"
find "$DIR" -name 'cco-*.dump' -mtime +"$KEEP" -delete
echo "backup: wrote $FILE ($(du -h "$FILE" | cut -f1))"
# Restore into an EMPTY database:  docker compose exec -T db pg_restore -U cco -d cco --no-owner < FILE
