# Post LinkedIn — Case 02: agendamento para barbearia

## Versão principal (feed)

> **Formato:** texto + carrossel de 6 imagens (`docs/linkedin/`).
>
> **Objetivo:** provar capacidade de entrega ponta a ponta e gerar conversa com barbearias e agências.

---

Site bonito não enche agenda. Agenda cheia enche.

Case 02 da VSH: uma barbearia que vende sozinha pelo site — e um painel que o barbeiro consegue usar sem manual.

O cliente escolhe corte, barba ou combo, vê só os horários livres e confirma em menos de 1 minuto. No fim, recebe um link pronto de WhatsApp e o evento para o calendário.

Por trás da vitrine, regras de verdade:

• seg a sáb, 8h–17h, com almoço 12h–14h fora da agenda;
• slots de 30 min e bloqueio de conflito — duas pessoas não pegam o mesmo horário;
• cancelamento no painel devolve o horário para a agenda;
• zero dependências npm: Node puro e JSON com escrita atômica.

E o que quase ninguém mostra no portfólio:

• 15 testes unitários + 18 verificações E2E passando;
• container non-root, filesystem read-only e healthcheck;
• CI que roda testes, build e smoke a cada mudança;
• layout validado de 320 px a 1440 px, sem overflow.

A marca é fictícia. O código é real e está aberto:
https://github.com/k3L0w/vsh-ai-software-house/tree/main/workspace/barber-demo

Se você tem uma barbearia — ou é de uma agência que atende comércio local — essa base pode virar a sua versão em poucos dias. Me chama que eu mando o checklist.

#DesenvolvimentoWeb #NodeJS #Docker #Barbearia #Agencias

---

## Primeiro comentário

```
Link direto do case: https://github.com/k3L0w/vsh-ai-software-house/blob/main/docs/CASE_02_BARBEARIA.md

Stack: Node 24, HTML/CSS/JS vanilla, Docker Compose e GitHub Actions. Sem framework e sem banco por decisão consciente: menos operação para uma barbearia, mesma garantia de agenda.
```

## Versão para agências (post curto ou comentário)

> Agências que atendem comércio local: vocês entregam marca, relacionamento e tráfego; eu entrego a parte técnica.

Case 02 da VSH: sistema de agendamento completo — landing, API, painel admin, Docker e CI — pronto para white-label.

O que isso resolve na sua operação:

• você não precisa contratar dev backend para um projeto de R$ 5–15 mil;
• entrego em escopo fechado, com código, README e deploy documentado;
• seu cliente recebe com a marca dele, sem depender de plataforma de terceiros;
• eu fico como parceiro técnico para manutenção e próximos módulos.

Case e código: https://github.com/k3L0w/vsh-ai-software-house/tree/main/workspace/barber-demo

Se tiver um projeto na fila, me manda o escopo. Respondo com prazo e faixa.

## Ordem das imagens

| # | Arquivo | Texto na imagem | Alt text |
| --- | --- | --- | --- |
| 1 | `docs/linkedin/01-capa.jpg` | “Site bonito não enche agenda. / Sistema enche.” + CASE 02 | Capa escura com o título do case. |
| 2 | `docs/linkedin/02-landing.jpg` | “Landing + agenda no mesmo lugar.” | Landing page da Navalha & Ouro no desktop. |
| 3 | `docs/linkedin/03-mobile.jpg` | “4 passos. Menos de 1 minuto.” | Fluxo de agendamento no mobile. |
| 4 | `docs/linkedin/04-admin.jpg` | “O barbeiro vê o dia inteiro.” | Painel administrativo com reservas do dia. |
| 5 | `docs/linkedin/05-evidencias.jpg` | “15 testes. 18 checks E2E. Docker non-root.” | Cartão com evidências de testes e hardening. |
| 6 | `docs/linkedin/06-ci.jpg` | “Verde de verdade. Run público, não promessa.” | Print real do run do workflow Barber Demo CI no GitHub, com testes e Docker/E2E aprovados. |

## Checklist antes de publicar

- [ ] `main` atualizada e CI verde no GitHub Actions.
- [ ] Print do run real anexado (`docs/linkedin/06-ci.jpg`, run `48443789801`).
- [ ] Link do repositório abre sem login (repo público).
- [ ] Nenhum segredo, `.env`, `data/` ou print com dado real no commit.
- [ ] Imagens em 1200×1200 px, sem texto cortado na prévia do LinkedIn.
- [ ] Primeiro comentário publicado nos primeiros 5 minutos.
- [ ] Responder todos os comentários/DMs no mesmo dia — o post é o início da conversa, não o fim.

## Métricas para acompanhar (7 dias)

| Métrica | Meta inicial |
| --- | --- |
| Impressões | 1.000+ |
| Visualizações do case (cliques) | 50+ |
| Comentários | 5+ |
| DMs de barbearias/agências | 3+ |
| Calls agendadas | 1–2 |

Se a meta de clique não vier, trocar a capa e o primeiro parágrafo — não o case.
