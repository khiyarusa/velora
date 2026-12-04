#!/usr/bin/env bash
set -Eeuo pipefail

# Back up the AZIN PostgreSQL database from the production compose stack.
# Usage: ./scripts/backup-db.sh [backup-directory]
# Requires docker compose and a running db service.

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

BACKUP_DIR="${1:-backups}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
FILE="${BACKUP_DIR}/azin-${STAMP}.dump"
COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.production.yml}"

mkdir -p "$BACKUP_DIR"

docker compose -f "$COMPOSE_FILE" exec -T db \
  pg_dump -U azin -d azin -Fc > "$FILE"

# Keep only the 14 most recent dumps.
ls -1t "$BACKUP_DIR"/azin-*.dump 2>/dev/null | tail -n +15 | xargs -r rm -f

echo "Backup written: $FILE"
