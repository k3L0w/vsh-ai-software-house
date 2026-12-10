# VSH AI Software House

Infraestrutura profissional para engenharia de software multiagente com OpenCode, Docker e governança Git-first.

## Status

**Homologação: PASS (baseline).** AC-09 (delegação real) validado com modelo real (Gemini free-tier). CI/segurança ativos no GitHub Actions. Ver `reports/HOMOLOGATION_REPORT.md`.

## Portfólio / Oferta
- Case 01 (infraestrutura + agentes): `docs/PORTFOLIO_CASE.md`
- Case 02 (produto: agendamento para barbearia): `docs/CASE_02_BARBEARIA.md`
- Código do case 02: `workspace/barber-demo/`
- Oferta de serviço: `docs/OFERTA_COMERCIAL.md`
- Prospecção e parceria com agências: `docs/PROSPECCAO_AGENCIAS.md`

## Visão geral

A VSH AI Software House tem como objetivo fornecer um ambiente isolado, reproduzível, versionado e auditável para desenvolvimento de software coordenado por agentes especializados no OpenCode.

Componentes planejados:

- **OpenCode Engine**: núcleo de inteligência e orquestração de agentes.
- **Workspace**: código, documentação, testes, relatórios e contexto persistente.
- **Egress Monitor**: proxy de saída com monitoramento e bloqueios.
- **Git Governance**: rastreabilidade, integridade e controle humano.

## Estrutura inicial

```text
.
├── .opencode/agents/      # Agentes OpenCode (fonte de verdade)
├── docker/                # Dockerfiles e configurações de containers
├── installer/             # Scripts de instalação/verificação
├── scripts/               # Scripts operacionais
├── workspace/             # projetos gerenciados (case 02 em barber-demo/)
├── monitoring/            # Monitoramento e observabilidade
├── reports/               # Relatórios de discovery, testes e auditoria
├── .env.example           # Exemplo de variáveis de ambiente (sem segredos)
├── CHANGELOG.md
├── CONTRIBUTING.md
├── SECURITY.md
└── VERSION
```

## Princípios

- Git-first: toda alteração rastreável.
- Segurança por padrão: menor privilégio, sem segredos no Git.
- Autonomia controlada: aprovação humana para operações críticas.
- Evidências verificáveis: nenhum sucesso declarado sem validação.

## Próximos passos

As próximas etapas (arquitetura, Docker, hardening, instalação, testes, auditoria) serão executadas somente após autorização explícita do operador.
