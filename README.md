# VSH AI Software House

Infraestrutura profissional para engenharia de software multiagente com OpenCode, Docker e governança Git-first.

## Status

- **Etapa atual:** ETAPA 14 — Homologação **PENDENTE** (ETAPAS 1-13 executadas; correções aplicadas, aguardando checkpoint commit autorizado).
- **Estado:** Stack Docker validada localmente (`vsh-egress-proxy`, `vsh-opencode` healthy no momento da validação). Sem garantias de segurança total.
- **Repositório:** Git local, branch `main`, sem remote, **sem commits** (checkpoint pendente de autorização).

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
├── workspace/             # Projetos gerenciados (Git independente por projeto)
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
