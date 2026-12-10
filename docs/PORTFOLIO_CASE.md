# Case de Portfólio — VSH AI Software House

## Resumo
Implementação de uma **Software House com agentes de IA** em ambiente local, com foco em segurança, reprodutibilidade e evidência operacional.

**Repositório:** https://github.com/k3L0w/vsh-ai-software-house  
**Status:** homologação **PASS** (baseline técnico) — ver `reports/HOMOLOGATION_REPORT.md`.

## Problema
Times pequenos precisam usar agentes de IA para acelerar desenvolvimento, mas sem expor segredos, sem dar acesso irrestrito à máquina/rede e sem depender de configuração manual frágil.

## Solução entregue
- **Orquestração multiagente** (OpenCode): 1 agente primário (orquestrador) + 8 especialistas (architect, backend, frontend, database, devops, security, qa, auditor).
- **Execução isolada em Docker**: containers non-root, `read_only`, `no-new-privileges`, `cap_drop: ALL`, sem mount de `docker.sock`.
- **Egress controlado**: rede interna sem saída direta; proxy Squid com allowlist explícita (`.opencode.ai`, `.models.dev`, `generativelanguage.googleapis.com`) e deny por padrão.
- **Git-first e governança**: repositório com histórico limpo, `.env` nunca versionado, branch protection em `main` (PR obrigatório, sem force-push/delete, admins aplicados).
- **CI/CD de segurança**: GitHub Actions com gitleaks (histórico completo), shellcheck, hadolint, validação de compose/JSON, build + smoke test; scan Trivy semanal; Dependabot.
- **Custo zero para validação**: delegação real comprovada com provedor Gemini free-tier (sem cartão).

## Evidências (verificáveis)
| Evidência | Resultado |
|---|---|
| Delegação orquestrador → subagente (modelo real) | PASS (`P5_REAL_OK`, sessão filha QA) |
| Egress proxy | `generativelanguage.googleapis.com` → 200; `example.com` → 403 |
| Segredos | Gitleaks: sem leaks no histórico; `.env` local (600), não rastreado |
| Hardening | non-root, read-only, no-new-privileges, cap_drop ALL, sem docker.sock |
| CI | Build/lint/secret-scan verdes; Trivy security workflow verde |
| Idempotência | `install.sh --check/--verify/--status` e `docker compose up/build` validados |

Detalhes e comandos: `reports/HOMOLOGATION_REPORT.md` e `CHANGELOG.md`.

## Stack
- Docker / Docker Compose
- OpenCode CLI (agentes)
- Squid (egress proxy)
- GitHub Actions, Gitleaks, Hadolint, ShellCheck, Trivy, Dependabot
- Linux

## O que este case demonstra
- Capacidade de projetar ambiente de desenvolvimento com IA com **controles de segurança reais** (não só prompt).
- Operação orientada a evidência (PASS/FAIL/PENDING), não a “acho que funciona”.
- Entrega reproduzível: qualquer máquina com Docker pode subir o mesmo stack.

## Case 02 — produto real: agendamento para barbearia

O case 01 prova a base de engenharia e governança. O case 02 prova a entrega de **produto**: uma landing page de alta conversão com agenda online e painel administrativo, empacotada em Docker e validada por testes e CI.

- **Código:** `workspace/barber-demo/`
- **Case detalhado:** `docs/CASE_02_BARBEARIA.md`
- **Evidências:** 15/15 testes unitários, 18/18 verificações E2E, container non-root/read-only, persistência em volume.
- **Post pronto:** `docs/POST_LINKEDIN_CASE_02.md`
- **Prospecção:** `docs/PROSPECCAO_AGENCIAS.md`

É a ponte entre “infraestrutura homologada” e “sistema que um cliente usa no dia a dia”.
