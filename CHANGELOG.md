# Changelog

All notable changes to this project will be documented in this file.

The format is based on Keep a Changelog, and this project intends to follow Semantic Versioning once releases begin.

## [Unreleased]

### Added
- Initial repository bootstrap structure for VSH AI Software House.
- Base governance files: `.gitignore`, `.gitattributes`, `.editorconfig`, `README.md`, `SECURITY.md`, `CONTRIBUTING.md`, `CHANGELOG.md`, `VERSION`.
- Initial directory skeleton for agents, Docker, installer, scripts, workspace, monitoring, and reports.
- `.env.example` with placeholder-only configuration.
- Docker baseline: `docker-compose.yml`, `docker/opencode/Dockerfile`, `docker/egress-proxy/Dockerfile`, `docker/egress-proxy/proxy.conf`, `.dockerignore`.
- OpenCode baseline: `opencode.json` and 9 agent definitions in `.opencode/agents/`.
- Installer scripts: `installer/preflight.sh`, `installer/install.sh`, `installer/verify.sh`.
- Operational scripts: `scripts/start.sh`, `scripts/stop.sh`, `scripts/status.sh`, `scripts/logs.sh`, `scripts/backup.sh`.
- Safety defaults: non-root containers, no-new-privileges, cap_drop, internal network, egress proxy draft, no Docker socket mount.

### Changed (ETAPA 13)
- Hardened `opencode.json` with explicit deny/ask rules for secrets/sensitive paths and additional destructive shell denies.
- Pinned Docker base images by digest (node 22-bookworm-slim, ubuntu 24.04) and pinned `OPENCODE_VERSION=2.4.4` (validated).
- Egress proxy tightened to conservative domain allowlist default (`.opencode.ai`) with review-required placeholders.
- Added confirmations/`--yes` to operational scripts (`start.sh`, `stop.sh`, `logs.sh`).
- Created `reports/SECURITY_REPORTS/` and aligned documentation/status.
- Removed runtime artifact `workspace/opencode.json` (empty, root-owned).

### Added (P1-P3)
- `reports/HOMOLOGATION_REPORT.md` with consolidated AC evidence and PENDING verdict.
- P2 idempotency evidence: check/verify/status/config/build/up validated.
- P3 branch protection attempt evidence (GitHub plan limitation on private repo).

### Changed (P4)
- Egress allowlist updated to include `.models.dev` (operator policy); reconfigured and validated (opencode.ai/models.dev allowed, example.com denied).
