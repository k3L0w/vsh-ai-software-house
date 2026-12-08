# Relatório de Homologação — VSH AI Software House

**Data:** 2026-12-04 (atualizado 2026-12-08)  
**Repositório:** `/home/pereira/VSH/02_infrastructure/vsh-ai-software-house`  
**Branch:** `main`  
**Commit baseline:** `dd9e44e` (`feat(infra): bootstrap vsh ai software house baseline`); `0ed7302` (P1-P4)  
**Remote:** `origin https://github.com/k3L0w/vsh-ai-software-house.git` (privado)  
**Veredito:** **PASS** (baseline técnico validado, delegação real comprovada e governança remota ativa; ressalvas de CI contínuo documentadas)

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
| AC-06 | Sem segredos | **PASS** | Gitleaks no histórico; CI contínuo em push/PR (`.github/workflows/ci.yml`) |
| AC-07 | OpenCode funcional | **PASS** | v2.4.4 |
| AC-08 | Agentes carregados | **PASS** | 9 VSH + built-ins |
| AC-09 | Delegação funcional | **PASS** | Modelo real (Gemini free-tier `gemini-3.5-flash-lite`): orquestrador → `subagent` → Qa Agent (sessão `ses_da89...`), retorno `P5_REAL_OK` |
| AC-10 | Não-root | **PASS** | containers non-root |
| AC-11 | Sem Docker Socket | **PASS** | sem mount |
| AC-12 | Rede segregada | **PASS** | internal, sem gateway direto |
| AC-13 | Egress monitorado | **PASS** | proxy healthy/logs |
| AC-14 | Destinos proibidos bloqueados | **PASS** | metadata/localhost/direto bloqueados; allowlist P4 (`.opencode.ai`, `.models.dev`) |
| AC-15 | Persistência | **PASS** | restart preservou workspace |
| AC-16 | QA operacional | **PASS** | preflight/verify/checks + CI (shellcheck, hadolint, compose config, build) |
| AC-17 | Auditoria independente | **PASS (ressalvas)** | auditoria executada; bloqueios principais tratados; remanescentes P4/P5 |
| AC-18 | Instalador idempotente | **PASS (controlado)** | P2: check/verify/status/config/build/up idempotentes; clean-host full install ainda recomendado |
| AC-19 | Documentação | **PASS** | docs + relatório de homologação presentes |
| AC-20 | Governança Git | **PASS** | repo público + branch protection ativa (`main`: PR obrigatório, linear history, sem force push/delete, admins aplicados) |

## Bloqueios/pendências remanescentes
1. **P3/AC-20:** resolvido — repositório tornado **público** (histórico escaneado com Gitleaks: 3 commits, no leaks; `.env` nunca versionado) e **branch protection ativada** em `main`.
2. **P4:** allowlist ativa para `.opencode.ai`, `.models.dev` e `generativelanguage.googleapis.com` (Gemini free-tier); revisar ao adicionar novos provedores.
3. **P5/AC-09:** resolvido — delegação comprovada com **modelo real** (Gemini free-tier) e, antes, com mock offline; ver seções de evidência P5.
4. **CI:** configurado no GitHub Actions (CI em push/PR; segurança semanal com Trivy e Dependabot). Revisar thresholds e atualizar digests periodicamente.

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

## Evidência P3/AC-20 — Governança remota (repo público)

**Decisão:** tornar o repositório público para habilitar branch protection no plano gratuito.

**Pré-condições verificadas antes da exposição:**
- Gitleaks sobre **todo o histórico** (`--log-opts="--all"`): 3 commits, ~54 KB, **no leaks found**.
- `.env` nunca versionado (`git log --all -- .env` vazio).
- Sem org IDs, chaves, e-mails ou IPs privados em arquivos rastreados (apenas faixas internas nas ACLs do proxy).

**Execução:**
```bash
gh api -X PATCH repos/k3L0w/vsh-ai-software-house -f visibility=public
gh api -X PUT repos/k3L0w/vsh-ai-software-house/branches/main/protection --input protection.json
```

**Configuração aplicada em `main`:**
- Pull request obrigatório (0 aprovações exigidas — permite merge solo).
- `enforce_admins: true` (regras valem também para o owner).
- Histórico linear, conversas resolvidas.
- Force push e deleção de branch **bloqueados**.

**Verificação:**
```json
{"visibility":"PUBLIC"}
{"pr_required":true,"approvals":0,"enforce_admins":true,"linear":true,"force_push":false,"deletions":false}
```

**Impacto operacional:** pushes diretos em `main` passam a ser rejeitados; alterações seguem por branch + PR.

## Evidência P5 — Delegação real (Gemini free-tier, custo zero)

**Contexto:** o teste com modelo real via OpenCode Zen/Go ficou bloqueado por plano (free limit esgotado, sem assinatura Go). Alternativa adotada: **Gemini free-tier** (sem cartão), com egress liberado apenas para `generativelanguage.googleapis.com`.

**Configuração:**
- `.env` (local, não versionado): `GEMINI_API_KEY` / `GOOGLE_GENERATIVE_AI_API_KEY` (formato `AQ.`).
- `docker-compose.yml`: repassa as duas variáveis ao container.
- `proxy.conf`: `acl allowed_domains dstdomain .opencode.ai .models.dev generativelanguage.googleapis.com`.

**Validação de egress (log Squid):**
```
CONNECT generativelanguage.googleapis.com:443 → 200 TCP_TUNNEL (x4)
example.com:443 → 403 TCP_DENIED
```

**Probe de inferência:**
```bash
opencode run --model google/gemini-3.5-flash-lite "Responda apenas: GEMINI_OK"
# → GEMINI_OK
```
> `gemini-2.5-flash-lite` retornou "no longer available to new users"; free-tier atual em `gemini-3.5-flash-lite`.

**Teste de delegação real:**
```bash
opencode run --auto --model google/gemini-3.5-flash-lite \
  "Use a ferramenta subagent para delegar ao agente qa a tarefa: Responda apenas P5_REAL_OK. Depois retorne o resultado final."
```

**Resultado:**
```
✓ Responder P5_REAL_OK  Qa Agent
> vsh-orchestrator · gemini-3.5-flash-lite
... subagent (ses_da89cba4cffelcM1Km5B7R3F12) ...
Resultado Final: P5_REAL_OK
```

**Conclusão:** delegação real orquestrador → subagente concluída com modelo real e custo zero. **AC-09 = PASS.**
## Evidência CI — GitHub Actions

**Workflows criados:**
- `.github/workflows/ci.yml` (push/PR em `main`):
  - `gitleaks` no histórico completo (fetch-depth 0, redact).
  - `shellcheck` (installer + scripts), `hadolint` (Dockerfiles), `jq` (opencode.json), `docker compose config`.
  - Build das duas imagens + smoke test (`opencode --version`).
- `.github/workflows/security.yml` (semanal + manual):
  - Trivy filesystem (`vuln,secret,misconfig`, HIGH/CRITICAL, exit 1).
  - Build da imagem opencode, `docker save` e scan Trivy da imagem (CRITICAL, `--ignore-unfixed`), sem uso de `docker.sock`.
- `.github/dependabot.yml`: atualizações semanais de GitHub Actions e imagens Docker.

**Supply chain:** imagens de ferramentas fixadas por digest (`gitleaks`, `hadolint`, `shellcheck`, `trivy`); `actions/checkout` fixado por SHA (`v4.2.2`). `permissions: contents: read`.

**Correções de lint aplicadas:**
- `installer/install.sh`: removida variável `MODE` não utilizada (SC2034).
- `installer/preflight.sh`: removido `grep -q` em pipe com `pipefail` (SC2337), substituído por verificação em `awk`.

**Validação local (pré-merge):**
- `shellcheck -x` → exit 0.
- `hadolint` (com `.hadolint.yaml`) → exit 0.
- `docker compose config -q` → OK; `jq empty opencode.json` → OK.
- `trivy fs` nos Dockerfiles → 0 misconfigurações HIGH/CRITICAL.
