# ADR-002 — OpenCode Native Agents

- **Status:** Accepted (ETAPA 3/4)
- **Data:** 2026-12-03

## Contexto
OpenCode suporta agentes em Markdown (`.opencode/agents/*.md`) e configuração JSONC. A especificação exige agentes especializados e fonte de verdade única.

## Decisão
Usar `.opencode/agents/` como fonte de verdade para definições de agentes. `opencode.json` conterá configurações globais (default_agent, permissões/policies base), sem duplicar definições de agentes.

## Consequências
- Positivo: alinhado à documentação OpenCode; menor duplicação; revisão clara.
- Risco: mudanças no formato OpenCode exigem validação contra docs oficiais.
