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
req_file() {
  local f="$1"
  if [ -e "$REPO_ROOT/$f" ]; then info "OK: $f"; else fail "Missing: $f"; STATUS=1; fi
}

info "VSH verify (structure/config checks, no host modifications)"

for f in \
  .gitignore .gitattributes .editorconfig .env.example README.md SECURITY.md CONTRIBUTING.md CHANGELOG.md VERSION \
  docker-compose.yml opencode.json .dockerignore \
  docker/opencode/Dockerfile docker/egress-proxy/Dockerfile docker/egress-proxy/proxy.conf \
  installer/install.sh installer/preflight.sh installer/verify.sh \
  scripts/start.sh scripts/stop.sh scripts/status.sh scripts/logs.sh scripts/backup.sh; do
  req_file "$f"
done

for a in vsh-orchestrator architect frontend backend database devops security qa auditor; do
  req_file ".opencode/agents/${a}.md"
done

if command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1; then
  if docker compose -f "$REPO_ROOT/docker-compose.yml" config >/dev/null 2>&1; then
    info "docker compose config: OK"
  else
    warn "docker compose config failed (daemon/config may be unavailable; validate in ETAPA 5)"
  fi
else
  warn "Docker/Compose unavailable; skipping compose config validation"
fi

if [ -d "$REPO_ROOT/.git" ]; then
  info "Git branch: $(git -C "$REPO_ROOT" branch --show-current || true)"
  info "Git status: clean check below"
  git -C "$REPO_ROOT" status --short || true
else
  warn "Git repository not initialized"
fi

if [ "$STATUS" -eq 0 ]; then info "Verify completed: required files present"; else fail "Verify completed with missing required files"; fi
exit "$STATUS"
