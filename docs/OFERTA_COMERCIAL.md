# Oferta de Serviço — Setup de AI Software House (ambiente seguro)

## Para quem
Pequenos times, startups e desenvolvedores que querem usar agentes de IA no dia a dia de desenvolvimento **sem expor segredos nem abrir a máquina inteira**.

## O que eu entrego (pacote)
1. **Ambiente Dockerizado** com agentes de IA (orquestrador + especialistas: arquitetura, backend, frontend, dados, DevOps, segurança, QA, auditoria).
2. **Hardening de containers**: non-root, filesystem read-only, sem docker.sock, capabilities mínimas, limites de recurso.
3. **Controle de saída (egress)**: allowlist por domínio, bloqueio padrão, logs de acesso.
4. **Governança Git**: `.gitignore`/gitattributes, proteção de branch, fluxo PR, política de segredos.
5. **CI de segurança**: secret scan, lint de Dockerfiles/shell, validação de compose, build+smoke, scan de vulnerabilidades.
6. **Documentação operacional**: como subir, validar, operar, fazer backup e diagnosticar.
7. **Relatório de homologação** com evidências (PASS/FAIL por critério).

## Formato de entrega
- **Prazo típico:** 3 a 7 dias úteis (conforme escopo).
- **Entrega:** repositório Git + stack rodando + relatório de homologação + handoff.
- **Escopo fechado:** checklist acordado no início; mudanças fora do escopo viram novo item.

## O que NÃO está incluso (por padrão)
- Garantia de “segurança total” (não existe).
- Integração com sistemas internos do cliente sem acesso/credenciais fornecidos pelo cliente.
- Custos de APIs/modelos pagos (posso configurar opções gratuitas/locais quando viável).
- Operação 24/7 / SRE pós-entrega (pode ser contratado à parte).

## Pré-requisitos do cliente
- Máquina/VM Linux com Docker (ou WSL2).
- Acesso ao repositório Git.
- Chaves de API (se quiser usar provedor pago) — o cliente mantém as chaves.

## Prova
Case público com evidências: https://github.com/k3L0w/vsh-ai-software-house

Case 02 — sistema de agendamento (produto): https://github.com/k3L0w/vsh-ai-software-house/blob/main/docs/CASE_02_BARBEARIA.md

## Oferta complementar — sites e mini-sistemas

Além do setup de ambiente com IA, entrego produto digital para pequenos negócios e agências:

- Landing page de alta conversão (3–5 dias).
- Landing + agendamento online + painel administrativo (5–7 dias).
- Integrações (WhatsApp, calendário, pagamento) e manutenção mensal.

Base white-label: o case 02 pode ser adaptado com a marca, os serviços e os horários do cliente, mantendo código, testes, Docker e documentação. Para agências, o modelo é de parceria técnica nos bastidores — ver `docs/PROSPECCAO_AGENCIAS.md`.

## Como contratar (modelo)
1. Chamada curta de diagnóstico (30 min) — objetivo, restrições, provedor de modelo.
2. Proposta com escopo/valor/prazo.
3. Execução em etapas com checkpoints.
4. Entrega + homologação + handoff.

> **Nota:** valores variam por escopo e urgência. Definir após diagnóstico.
