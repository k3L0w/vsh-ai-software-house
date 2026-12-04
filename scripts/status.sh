#!/usr/bin/env bash
set -Eeuo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "$REPO_ROOT"

echo "== Git =="
if [ -d .git ]; then git status --short; git branch --show-current; else echo "not a git repo"; fi

echo "== Docker =="
if command -v docker >/dev/null 2>&1; then
  docker --version || true
  docker compose version || true
  if docker info >/dev/null 2>&1; then
    docker compose ps || true
  else
    echo "Docker daemon not reachable"
  fi
else
  echo "docker not found"
fi
