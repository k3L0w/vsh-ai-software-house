#!/usr/bin/env bash
set -Eeuo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
TS="$(date -u +%Y%m%dT%H%M%SZ)"
BACKUP_DIR="$REPO_ROOT/backups"
mkdir -p "$BACKUP_DIR"

# Backup repository-tracked config/docs (no secrets, no workspace data by default)
ARCHIVE="$BACKUP_DIR/vsh-infra-${TS}.tar.gz"
tar -czf "$ARCHIVE" \
  -C "$REPO_ROOT" \
  --exclude='.git' \
  --exclude='.env' \
  --exclude='workspace' \
  --exclude='monitoring/proxy' \
  --exclude='backups' \
  .

echo "Backup created: $ARCHIVE"
