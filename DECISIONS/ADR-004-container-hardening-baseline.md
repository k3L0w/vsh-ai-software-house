# ADR-004 — Container Hardening Baseline

- **Status:** Proposed (validar ETAPA 6)
- **Data:** 2026-12-03

## Contexto
Containers são superfície de ataque; a especificação exige segurança por padrão.

## Decisão
Baseline: non-root, `no-new-privileges:true`, `cap_drop: ALL`, sem `privileged`, sem Docker socket, read-only onde viável, tmpfs, limites CPU/mem/PIDs, healthchecks, logging com rotação, imagens fixadas/digest quando disponível.

## Consequências
- Positivo: menor privilégio e menor impacto de comprometimento.
- Custo: possíveis ajustes de capacidades/permissões para runtime específico; requer validação empírica.
