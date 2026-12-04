#!/usr/bin/env bash
set -Eeuo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "$REPO_ROOT"

YES=0
SERVICE=""
for arg in "$@"; do
  case "$arg" in
    --yes|-y) YES=1 ;;
    -h|--help) echo "Usage: $0 [service] [--yes]"; exit 0 ;;
    *) SERVICE="$arg" ;;
  esac
done

command -v docker >/dev/null 2>&1 || { echo "docker not found"; exit 1; }
docker info >/dev/null 2>&1 || { echo "Docker daemon not reachable"; exit 1; }

if [ "$YES" -ne 1 ]; then
  read -r -p "Follow VSH logs (docker compose logs -f)? [y/N]: " ans
  [[ "$ans" == "y" || "$ans" == "Y" ]] || { echo "Aborted."; exit 1; }
fi

if [ -n "$SERVICE" ]; then
  docker compose logs --tail=200 -f "$SERVICE"
else
  docker compose logs --tail=200 -f
fi
