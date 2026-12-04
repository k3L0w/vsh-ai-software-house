# Security Policy

## Princípios

- Segurança prevalece sobre produtividade.
- Nenhum sistema é declarado 100% seguro ou livre de falhas.
- Credenciais, tokens, chaves privadas e dados sensíveis **nunca** devem ser commitados.
- Operações críticas exigem autorização humana explícita.

## Segredos e credenciais

- Use `.env` local baseado em `.env.example`.
- Não armazene segredos no Git, em imagens Docker, em logs ou em documentação.
- Não imprima valores secretos em relatórios.
- Prefira mecanismos de segredo compatíveis (ex.: Docker Secrets) quando aplicável.

## Se um segredo for exposto

1. Interromper a operação.
2. Não imprimir o conteúdo do segredo.
3. Informar localização e contexto de exposição.
4. Solicitar rotação/revogação imediata.
5. Avaliar exposição no histórico Git.
6. Propor remediação; **não reescrever histórico sem autorização explícita**.

## Hardening esperado (etapas futuras)

- Containers non-root.
- `no-new-privileges:true`.
- `cap_drop: ALL` quando compatível.
- Sem `privileged: true`.
- Sem Docker socket montado.
- Rede segregada e egress monitorado.
- Limites de CPU/memória/PIDs.
- Imagens oficiais, versões fixadas e digest quando disponível.

## Relato de vulnerabilidades

Este repositório está em bootstrap local. Vulnerabilidades e achados de segurança devem ser registrados em `reports/SECURITY_REPORTS/` (infra) ou no diretório equivalente do projeto aplicável, sem incluir segredos. Antes de publicação remota, definir canal privado de disclosure.
