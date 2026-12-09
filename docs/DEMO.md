# Demo — Delegação real (custo zero)

Demonstração reproduzível do fluxo **orquestrador → subagente** com modelo real (Gemini free-tier).

## Pré-requisitos
- Stack rodando (`docker compose up -d`) e `.env` local com `GEMINI_API_KEY` (não versionado).
- Egress permitindo `generativelanguage.googleapis.com`.

## Comando
```bash
cd ~/VSH/02_infrastructure/vsh-ai-software-house
docker compose exec -T opencode sh -c 'cd /workspace && opencode run --auto \
  --model google/gemini-3.5-flash-lite \
  "Use a ferramenta subagent para delegar ao agente qa a tarefa: Responda apenas P5_REAL_OK. Depois retorne o resultado final."'
```

## Resultado esperado (evidência)
```
✓ Responder P5_REAL_OK  Qa Agent
> vsh-orchestrator · gemini-3.5-flash-lite
...
Resultado Final: P5_REAL_OK
```

O orquestrador cria uma sessão filha para o agente QA, recebe o `<background-result>` e consolida a resposta.

## Evidência registrada
- Relatório: `reports/HOMOLOGATION_REPORT.md` (seção “Evidência P5 — Delegação real”).
- Commit de homologação: `12d5029` (PR #1).

## Observações
- O modelo `gemini-2.5-flash-lite` foi aposentado para novos usuários; usar `gemini-3.5-flash-lite` (free tier).
- Para trocar de provedor, ajustar allowlist do proxy + variáveis no `.env` local. Nunca commitar chaves.
