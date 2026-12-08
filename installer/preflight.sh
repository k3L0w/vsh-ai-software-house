#!/usr/bin/env bash
set -Eeuo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
LOG_TS() { date -u +"%Y-%m-%dT%H:%M:%SZ"; }
log() { printf '[%s] [%s] %s\n' "$(LOG_TS)" "$1" "$2"; }
info() { log INFO "$1"; }
warn() { log WARN "$1"; }
fail() { log FAIL "$1"; }

STATUS=0
check_cmd() {
  local cmd="$1" required="$2"
  if command -v "$cmd" >/dev/null 2>&1; then
    info "Found $cmd: $(command -v "$cmd")"
  else
    if [ "$required" = "required" ]; then fail "Missing required command: $cmd"; STATUS=1; else warn "Missing optional command: $cmd"; fi
  fi
}

info "VSH preflight (read-only checks)"
info "Repo root: $REPO_ROOT"

check_cmd bash required
check_cmd git required
check_cmd docker required
check_cmd awk required
check_cmd sed required
check_cmd grep required

if command -v docker >/dev/null 2>&1; then
  docker --version || true
  if docker compose version >/dev/null 2>&1; then
    docker compose version || true
  else
    fail "Docker Compose V2 not available (docker compose)"; STATUS=1
  fi
  if docker info >/dev/null 2>&1; then
    info "Docker daemon reachable"
  else
    warn "Docker daemon not reachable. ETAPA 5+ will be blocked until resolved with authorization."
  fi
fi

if [ -d "$REPO_ROOT/.git" ]; then
  info "Git repo detected: $(git -C "$REPO_ROOT" rev-parse --show-toplevel)"
  info "Git branch: $(git -C "$REPO_ROOT" branch --show-current || true)"
else
  warn "No .git directory found at repo root"
fi

if [ -f "$REPO_ROOT/.env" ]; then
  warn ".env exists locally (ensure it is not committed and has restricted permissions)"
else
  info ".env not present; .env.example should be used as template"
fi

for p in 3128 8080 3000; do
  if ss -lnt 2>/dev/null | awk -v p=":${p}" '$4 ~ (p "$") { found = 1 } END { exit(found ? 0 : 1) }'; then
    warn "Port $p appears to be in use (verify before deployment)"
  else
    info "Port $p not currently listening"
  fi
done

if [ "$STATUS" -eq 0 ]; then
  info "Preflight completed with no required failures"
else
  fail "Preflight completed with failures"
fi
exit "$STATUS"
