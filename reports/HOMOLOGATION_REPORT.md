# Relatório de Homologação — VSH AI Software House

**Data:** 2026-12-04 (atualizado 2026-12-08)  
**Repositório:** `/home/pereira/VSH/02_infrastructure/vsh-ai-software-house`  
**Branch:** `main`  
**Commit baseline:** `dd9e44e` (`feat(infra): bootstrap vsh ai software house baseline`); `0ed7302` (P1-P4)  
**Remote:** `origin https://github.com/k3L0w/vsh-ai-software-house.git` (privado)  
**Veredito:** **PENDING** (baseline técnico validado; homologação final depende de teste com modelo real e governança remota)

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
| AC-09 | Delegação funcional | **PARTIAL** | Delegação orquestrador→subagente comprovada offline (mock local, sem custo); inferência real bloqueada por plano/conta (P5) |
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
3. **P5/AC-09:** Delegação validada offline (mock OpenAI-compatible local, 5 chamadas registradas: título, orquestrador, subagente QA em sessão própria `ses_...`, retorno ao orquestrador). Teste com modelo real continua **bloqueado por conta**: free limit esgotado e workspace sem assinatura OpenCode Go.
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

## Evidência P5 — Delegação (offline, custo zero)

**Objetivo:** provar o encanamento de delegação orquestrador → subagente sem depender de inferência externa.

**Montagem:**
- Mock OpenAI-compatível em `127.0.0.1:8099` (dentro do container; `NO_PROXY` cobre localhost, sem sair pelo proxy).
- Config temporária em `/home/opencode/.config/opencode/opencode.json` (tmpfs, não versionada) sobrescrevendo `provider.opencode.options.baseURL`, carregada com `opencode run --standalone` (o serviço em background cacheia config).
- Script do mock e log bruto mantidos apenas localmente (`reports/p5-offline-delegation.log`, ignorado pelo Git).

**Execução:**
```bash
opencode run --standalone --auto --model opencode/deepseek-v4.1-flash-free \
  "Delegue a tarefa e retorne o resultado final."
```

**Resultado observado:**
```
✓ P5 offline delegation probe  Qa Agent
> vsh-orchestrator · deepseek-v4.1-flash-free
P5_OK
P5_SUBAGENT_OK
```

**Sequência de chamadas capturada no mock (evidência de delegação real):**
1. Geração de título (system de título, sem tools).
2. Orquestrador (`system` = "Você é o VSH Orchestrator...", 12 tools incluindo `subagent`).
3. Orquestrador com resultado de tool (`roles: system,user,assistant,tool`) — "subagent is working in background (sessionID: ses_dac32d217ffemU2H3wtMqw7l5Y)".
4. **Subagente QA** (`system` = "Você é o agente QA da VSH AI Software House..."; "You are a subagent spawned by another session") — 11 tools.
5. Orquestrador recebendo `<background-result kind="subagent" sessionID="ses_dac32d217ffemU2H3wtMqw7l5Y">`.

**Conclusão:** o fluxo de delegação, criação de sessão filha, propagação de agente e retorno ao orquestrador funcionam. AC-09 = **PARTIAL** porque o teste usou mock (sem inferência real).

**Bloqueio para PASS:** a conta não tem assinatura OpenCode Go nem créditos Zen; o pool `*-free` retorna "Free usage limit reached" (global). Evidências:
- `opencode auth list` → `OpenCode` e `OpenCode Go` via `OPENCODE_API_KEY`.
- `opencode run --model opencode/deepseek-v4.1-flash-free` → *Free usage limit reached*.
- `opencode run --model opencode-go/subq-savant-1.4-free` → *This workspace doesn't have OpenCode Go*.
- `opencode run --model opencode/flint-40b-free` → mesmo limite (não é isolado por modelo).

**Nota de configuração (v2.4.4):** `OPENCODE_MODEL`/`OPENCODE_PROVIDER` não são lidos pelo binário; o modelo vem de `opencode.json` (`model`) ou da flag `--model`. `OPENCODE_API_KEY` é lido e autentica o provider `opencode`.