# Contributing / Governance

## Governança

- O repositório da infraestrutura é independente dos repositórios de projetos gerenciados em `workspace/`.
- Não misturar histórico da infraestrutura com histórico de produtos.
- Operações críticas exigem autorização humana explícita: commit, merge, push, tag, release, alteração de remote, reescrita de histórico, deploy/publicação, comandos destrutivos.

## Branching strategy

| Branch | Finalidade |
|---|---|
| `main` | Versão estável e validada |
| `feat/*` | Novas funcionalidades |
| `fix/*` | Correções |
| `security/*` | Correções de segurança |
| `refactor/*` | Refatorações |
| `docs/*` | Documentação |

Não criar branches desnecessárias. Não fazer merge automático em `main`.

## Conventional Commits

Formato:

```text
<type>(<scope>): <description>
```

Tipos: `feat`, `fix`, `security`, `build`, `ci`, `docs`, `refactor`, `test`, `chore`.

## Política de alterações

- Usar staging seletivo; evitar `git add .` indiscriminado quando houver arquivos não revisados.
- Não incluir segredos, artefatos temporários, logs sensíveis ou dados locais.
- Cada commit deve ter objetivo identificável e coerente.
- Antes de commit/merge/push: apresentar diff, testes, auditoria, estado Git e sugestão de mensagem.

## Validação

Mudanças relevantes devem passar por QA e auditoria independente antes de integração em `main`.
