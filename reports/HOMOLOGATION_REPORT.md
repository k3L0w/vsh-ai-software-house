# Relatório de Homologação — VSH AI Software House

**Data:** 2026-12-04  
**Repositório:** `/home/pereira/VSH/02_infrastructure/vsh-ai-software-house`  
**Branch:** `main`  
**Commit baseline:** `dd9e44e` (`feat(infra): bootstrap vsh ai software house baseline`)  
**Remote:** `origin https://github.com/k3L0w/vsh-ai-software-house.git` (privado)  
**Veredito:** **PENDING** (baseline técnico validado; homologação final depende de P4/P5 e governança remota)

## Resumo executivo
Infraestrutura VSH criada com Git-first, Docker isolado, egress proxy, agentes OpenCode e hardening baseline. P1-P3 executados: documentação/homologação atualizada, idempotência operacional validada, branch protection tentada (bloqueada por limitação de plano GitHub em repo privado).

## Evidências principais
- **Git:** `main`, commit `dd9e44e` publicado em origin privado; working tree limpo após commit baseline.
- **Docker/Compose:** `docker compose config` OK; build/up idempotentes; `vsh-egress-proxy` e `vsh-opencode` healthy.
- **Hardening:** non-root, read-only, no-new-privileges, cap_drop ALL, sem docker.sock, limites CPU/mem/PIDs, healthchecks, log rotation.
- **Rede/Egress:** `vsh_internal` internal; direto externo bloqueado; metadata/localhost bloqueados; allowlist P4 aplicada: `.opencode.ai`, `.models.dev` (revisar conforme provedor).
- **OpenCode:** `v2.4.4`; 9 agentes VSH + built-ins detectados.
- **Segurança:** Gitleaks no-git sem leaks; grep heurístico sem achados legíveis.
- **Persistência:** workspace preservado após restart.
- **P2 Idempotência:** `install.sh --check/--verify/--status` PASS; `docker compose config/build/up -d` PASS; stack healthy após recriação idempotente do opencode.
- **P3 Branch protection:** tentativa via `gh api` retornou **403**: “Upgrade to GitHub Pro or make this repository public to enable this feature”.

## Matriz de Critérios de Aceitação

| ID | Critério | Status | Evidência / Observação |
|---|---|---:|---|
| AC-01 | Docker funcional | **PASS** | Daemon ativo, compose funcional |
| AC-02 | Compose funcional | **PASS** | config/build/up validados |
| AC-03 | Git inicializado | **PASS** | repo no alvo |
| AC-04 | Branch principal | **PASS** | `main` |
| AC-05 | Proteção Git | **PASS** | gitignore/gitattributes/editorconfig |
| AC-06 | Sem segredos | **PASS (baseline)** | Gitleaks no leaks; CI contínuo pendente |
| AC-07 | OpenCode funcional | **PASS** | v2.4.4 |
| AC-08 | Agentes carregados | **PASS** | 9 VSH + built-ins |
| AC-09 | Delegação funcional | **PENDING** | Requer provedor/modelo/API key local (P5) |
| AC-10 | Não-root | **PASS** | containers non-root |
| AC-11 | Sem Docker Socket | **PASS** | sem mount |
| AC-12 | Rede segregada | **PASS** | internal, sem gateway direto |
| AC-13 | Egress monitorado | **PASS** | proxy healthy/logs |
| AC-14 | Destinos proibidos bloqueados | **PASS** | metadata/localhost/direto bloqueados; allowlist P4 (`.opencode.ai`, `.models.dev`) |
| AC-15 | Persistência | **PASS** | restart preservou workspace |
| AC-16 | QA operacional | **PASS (baseline)** | preflight/verify/checks; suíte dedicada pendente |
| AC-17 | Auditoria independente | **PASS (ressalvas)** | auditoria executada; bloqueios principais tratados; remanescentes P4/P5 |
| AC-18 | Instalador idempotente | **PASS (controlado)** | P2: check/verify/status/config/build/up idempotentes; clean-host full install ainda recomendado |
| AC-19 | Documentação | **PASS** | docs + relatório de homologação presentes |
| AC-20 | Governança Git | **PENDING** | commit/push ok; branch protection bloqueada por plano GitHub (403) |

## Bloqueios/pendências remanescentes
1. **P3/AC-20:** Branch protection indisponível para repo privado no plano atual (HTTP 403). Opções: tornar repo público, upgrade de plano, ou documentar risco aceito.
2. **P4:** Concluído para domínios informados (`.opencode.ai`, `.models.dev`); revisar ao adicionar novos provedores.
3. **P5/AC-09:** Teste de delegação real requer provedor/modelo/API key configurado localmente.
4. **CI:** Secret/SCA/container scan contínuos não configurados.

## Limitações
- Sem garantia de segurança total.
- HTTPS via CONNECT sem inspeção de payload.
- Testes point-in-time no ambiente atual.
- Idempotência validada em ambiente controlado, não em host limpo.

## Comandos/evidência P2 (resumo)
- `installer/install.sh --check` PASS
- `installer/install.sh --verify` PASS
- `installer/install.sh --status` PASS
- `docker compose config` PASS
- `docker compose build` PASS
- `docker compose up -d` PASS (recriação idempotente, containers healthy)

## Comando/evidência P3
- `gh api --method PUT repos/k3L0w/vsh-ai-software-house/branches/main/protection ...` -> **403** (feature requer GitHub Pro ou repo público).