# ADR-003 — Segregação de Rede e Egress Proxy

- **Status:** Proposed (ETAPA 3, validar ETAPA 5/6)
- **Data:** 2026-12-03

## Contexto
O container OpenCode não deve ter rota direta à internet. Destinos privados/metadata devem ser bloqueados.

## Decisão
Adotar duas redes Docker: `vsh_internal` (internal) para OpenCode<->proxy e `vsh_egress` para proxy->internet. OpenCode usa HTTP(S)_PROXY apontando para `egress-proxy`. Proxy aplica ACLs e registra conexões.

## Consequências
- Positivo: reduz SSRF/exfiltração e melhora observabilidade.
- Custo/risco: complexidade de configuração; HTTPS CONNECT limita inspeção de conteúdo; exige testes negativos.
