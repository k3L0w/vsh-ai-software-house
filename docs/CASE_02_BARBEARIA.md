# Case 02 — Sistema de agendamento para barbearia

**Demo pública:** `workspace/barber-demo/`

**Repositório:** https://github.com/k3L0w/vsh-ai-software-house/tree/main/workspace/barber-demo

**Status:** funcional, testado e empacotado em Docker. Marca, endereço, telefone e depoimentos são fictícios.

![Landing desktop](../workspace/barber-demo/docs/screenshots/desktop.jpg)

## O problema

Barbearia pequena perde cliente por atrito no agendamento: mensagem no WhatsApp sem resposta, horário duplicado, almoço esquecido, cliente que não confirma. Ao mesmo tempo, um site bonito que só mostra fotos não resolve a operação.

O objetivo era entregar a **vitrine e o sistema no mesmo lugar**: uma página que converte e uma agenda que o barbeiro consegue operar sem treinamento.

## A solução

Fluxo de reserva em quatro etapas, com regras de agenda validadas no servidor:

1. **Serviço** — corte, barba ou combo, com duração e preço.
2. **Dia** — segunda a sábado, com antecedência mínima e horizonte de 30 dias.
3. **Horário** — slots de 30 min, almoço 12:00–14:00 fora da agenda, horários ocupados bloqueados.
4. **Dados** — nome, WhatsApp, preferência e consentimento.

Depois da confirmação, o cliente recebe um código, um link pronto de WhatsApp e um arquivo `.ics` para o calendário. O barbeiro acessa `/admin`, informa o token e vê a agenda do dia, receita prevista e ações de concluir/cancelar. Cancelar libera o horário automaticamente.

| Agendamento | Confirmação | Painel |
| --- | --- | --- |
| ![Agendamento](../workspace/barber-demo/docs/screenshots/agendamento.jpg) | ![Confirmação](../workspace/barber-demo/docs/screenshots/confirmacao.jpg) | ![Admin](../workspace/barber-demo/docs/screenshots/admin.jpg) |

<p align="center">
  <img src="../workspace/barber-demo/docs/screenshots/mobile.jpg" alt="Versão mobile" width="300">
</p>

## Decisões que importam

- **Zero dependências npm no runtime.** Node puro para HTTP, HTML/CSS/JS sem framework, persistência em JSON com escrita atômica (`tmp` + `rename`) e fila. Para dezenas de reservas/dia, é menos superfície de ataque e menos operação do que subir um banco.
- **Sem overbooking.** A checagem de conflito e a gravação acontecem na mesma fila; duas requisições no mesmo slot retornam `409`, uma vence.
- **CSP estrita, sem inline.** Nenhum `style=` ou `onclick=`; o front carrega apenas arquivos próprios. Headers de `nosniff`, `DENY`, `Referrer-Policy` e `Permissions-Policy`.
- **Anti-spam e abuso.** Honeypot invisível, rate limit por IP, limites de payload e token de admin comparado em tempo constante.
- **Docker de produção, não de brinquedo.** Container non-root (UID 1000), filesystem read-only, `cap_drop: ALL`, `no-new-privileges`, healthcheck e volume persistente como único caminho gravável.
- **Testes antes de UI.** Regras de almoço, combo de 60 min, colisão, cancelamento e persistência cobertas por `node:test`.

## Evidências

| Verificação | Resultado |
| --- | --- |
| Testes unitários (`npm test`) | **15/15 PASS** |
| Smoke E2E (`npm run smoke`) | **18/18 PASS** — reserva, 409, `.ics`, admin, cancelamento e slot liberado |
| CI no GitHub | **verde** — [run `48443789801`](https://github.com/k3L0w/vsh-ai-software-house/actions/runs/48443789801): unit tests + Docker build + E2E smoke |
| Container | `healthy`, `user=1000(node)`, `readOnly=true`, `cap_drop=ALL` |
| Persistência | reserva sobrevive a `docker compose restart`; escrita fora do volume bloqueada |
| Responsividade | 320, 360 e 390 px sem overflow horizontal; desktop 1440 px validado |
| Console do browser | zero erros de página/rede no fluxo completo |
| Acessibilidade básica | foco visível, labels, `aria-invalid`, estados `aria-pressed`/`aria-busy`, respeito a `prefers-reduced-motion` |

Comandos reproduzíveis:

```bash
cd workspace/barber-demo
npm test
docker compose up --build -d
BASE_URL=http://127.0.0.1:8090 ADMIN_TOKEN=demo-admin npm run smoke
```

## Stack

Node.js 24 (sem dependências), HTML/CSS/JavaScript vanilla, JSON atômico, Docker/Compose, GitHub Actions (testes + build + smoke), Hadolint e Dependabot.

## O que este case demonstra

- Capacidade de levar uma ideia de negócio até **interface, API, regras, testes e deploy** sem inflar o stack.
- Cuidado com conversão (CTA, prova social, mobile, confirmação no WhatsApp) **e** com operação (admin, conflito, cancelamento).
- Entrega reproduzível: qualquer máquina com Docker sobe a mesma demo; CI valida cada mudança.
- Base reaproveitável para **white-label**: trocar marca, serviços e horários em `config/shop.json` e adaptar o visual em poucos dias.

## Próximo passo comercial

Adaptação white-label para barbearias e para agências que atendem comércio local. O escopo típico inclui marca, serviços, horários, domínio, deploy e handoff. Ver `docs/PROSPECCAO_AGENCIAS.md`.
