#!/usr/bin/env bash
set -Eeuo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
MODE=""

LOG_TS() { date -u +"%Y-%m-%dT%H:%M:%SZ"; }
log() { printf '[%s] [%s] %s\n' "$(LOG_TS)" "$1" "$2"; }
info() { log INFO "$1"; }
warn() { log WARN "$1"; }
err()  { log ERROR "$1" >&2; }
die()  { err "$1"; exit 1; }

usage() {
  cat <<'USAGE'
VSH AI Software House installer (safe baseline)

Usage:
  ./installer/install.sh --check
  ./installer/install.sh --install
  ./installer/install.sh --verify
  ./installer/install.sh --status

Modes:
  --check    Read-only preflight checks. No host modifications.
  --install  Guided installation (requires Docker daemon and explicit confirmations). No auto-commit/push.
  --verify   Validate repository structure and compose config where possible.
  --status   Show current Docker/Git/service status (read-only).

Default behavior is conservative: no mode = show usage and exit 1.
USAGE
}

confirm() {
  local prompt="$1"
  read -r -p "$prompt [y/N]: " ans
  [[ "$ans" == "y" || "$ans" == "Y" ]]
}

require_cmd() {
  command -v "$1" >/dev/null 2>&1 || die "Missing required command: $1"
}

preflight() {
  bash "$SCRIPT_DIR/preflight.sh"
}

verify() {
  bash "$SCRIPT_DIR/verify.sh"
}

status() {
  info "Repo: $REPO_ROOT"
  if [ -d "$REPO_ROOT/.git" ]; then
    info "Git branch: $(git -C "$REPO_ROOT" branch --show-current || true)"
    git -C "$REPO_ROOT" status --short || true
  else
    warn "Not a git repository"
  fi
  if command -v docker >/dev/null 2>&1; then
    docker --version || true
    docker compose version || true
    if docker info >/dev/null 2>&1; then
      docker compose -f "$REPO_ROOT/docker-compose.yml" ps || true
    else
      warn "Docker daemon not reachable"
    fi
  else
    warn "Docker not installed"
  fi
}

install_mode() {
  info "Install mode selected (guided, non-destructive defaults)"
  require_cmd docker
  require_cmd git
  docker compose version >/dev/null 2>&1 || die "Docker Compose V2 required"
  docker info >/dev/null 2>&1 || die "Docker daemon not reachable. Resolve with explicit operator authorization before install."

  preflight || warn "Preflight reported issues; review before proceeding"

  if [ ! -f "$REPO_ROOT/.env" ]; then
    warn ".env not found. Create it from .env.example and fill required values locally."
    if confirm "Create .env from .env.example now?"; then
      cp "$REPO_ROOT/.env.example" "$REPO_ROOT/.env"
      chmod 600 "$REPO_ROOT/.env" || true
      info "Created .env (local). Review and fill values; do not commit."
    else
      warn "Continuing without .env; AI-provider-dependent tasks may remain pending."
    fi
  fi

  info "This step will build Docker images and start services defined in docker-compose.yml."
  confirm "Proceed with docker compose build?" || die "Install aborted by operator"
  docker compose -f "$REPO_ROOT/docker-compose.yml" build

  confirm "Proceed with docker compose up -d?" || die "Install aborted before start"
  docker compose -f "$REPO_ROOT/docker-compose.yml" up -d

  info "Waiting briefly for healthchecks..."
  sleep 5
  docker compose -f "$REPO_ROOT/docker-compose.yml" ps || true

  info "Install flow completed. Run --verify and review logs/status. No git commit/push performed."
}

main() {
  [ $# -eq 1 ] || { usage; exit 1; }
  case "$1" in
    --check) preflight ;;
    --install) install_mode ;;
    --verify) verify ;;
    --status) status ;;
    -h|--help) usage ;;
    *) usage; exit 1 ;;
  esac
}

trap 'err "Unexpected error on line $LINENO"' ERR
main "$@"
