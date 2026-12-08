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

### Changed (P3/AC-20)
- Repository made public after full-history Gitleaks scan (3 commits, no leaks); `.env` never tracked.
- Branch protection enabled on `main`: PR required (0 approvals), admins enforced, linear history, conversation resolution, force-push and deletion blocked.
- Operational flow changes to branch + PR; direct pushes to `main` are rejected.

### Added (P5)
- Offline delegation evidence: orchestrator → QA subagent proven with a local OpenAI-compatible mock (5 model calls, child session `ses_...`, `<background-result kind="subagent">` round-trip). Kept as historical evidence.
- Blocking evidence recorded for real-model test: free usage limit exhausted and no OpenCode Go subscription in the workspace.
- Configuration note for v2.4.4: `OPENCODE_MODEL`/`OPENCODE_PROVIDER` are not read by the binary; model is selected via config/`--model`, while `OPENCODE_API_KEY` is honored.

### Added (P5/AC-09 — real model)
- Gemini free-tier provider enabled (no cost, no card): `GEMINI_API_KEY` / `GOOGLE_GENERATIVE_AI_API_KEY` plumbed through compose; egress allowlist extended to `generativelanguage.googleapis.com`.
- Real delegation test passed: orchestrator → `subagent` → Qa Agent (session `ses_da89...`) → `P5_REAL_OK` with `google/gemini-3.5-flash-lite`. **AC-09 = PASS.**
- Note: `gemini-2.5-flash-lite` is retired for new users; free tier uses `gemini-3.5-flash-lite`.

### Added (CI)
- GitHub Actions workflows: `ci.yml` (gitleaks full-history, shellcheck, hadolint, JSON/compose validation, image builds + smoke test) and `security.yml` (weekly Trivy fs/image scan without docker.sock).
- `dependabot.yml` for weekly GitHub Actions and Docker base-image updates.
- `.hadolint.yaml` with documented exceptions (apt/npm pinning, system user).
- Lint fixes: removed unused `MODE` in `installer/install.sh`; replaced `grep -q` pipe race in `installer/preflight.sh` (SC2337).
- Tool images pinned by digest; `actions/checkout` pinned by SHA.

### Security
- Removed npm/corepack from the opencode runtime image (not needed by the CLI), eliminating the bundled `cross-spawn` critical CVE (`CVE-2026-137199`) reported by the Trivy image scan.
