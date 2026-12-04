# ADR-001 — Git-First Bootstrap

- **Status:** Accepted (ETAPA 2/3)
- **Data:** 2026-12-03

## Contexto
A VSH AI Software House exige rastreabilidade integral desde o início.

## Decisão
Inicializar repositório Git local antes da implementação de componentes, com `.gitignore`, `.gitattributes`, `.editorconfig` e governança base. Sem commits/push automáticos.

## Consequências
- Positivo: histórico e auditoria desde o primeiro artefato.
- Custo: disciplina operacional adicional; aprovações humanas para operações críticas.
