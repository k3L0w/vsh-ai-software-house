# Navalha & Ouro — demo de agendamento

Demo de alta conversão para barbearia: landing page, agendamento online em quatro etapas e painel interno para o barbeiro. Feita para provar que um site bonito também pode ser um sistema de verdade — com regras de agenda, persistência, testes e deploy em container.

> **Sobre a marca:** “Navalha & Ouro”, endereço, telefone, depoimentos e fotos são fictícios/ilustrativos. Nenhum dado real de cliente é usado.

![Landing page desktop](docs/screenshots/desktop.jpg)

## O que está pronto

- **Landing page** com hero, serviços, prova social, sobre, contato e CTA fixo no mobile.
- **Fluxo de reserva em 4 etapas**: serviço → dia → horário → dados. Resumo lateral sempre visível e confirmação com código.
- **Agenda real**: segunda a sábado, 08:00–17:00, almoço 12:00–14:00 configurável, slots de 30 min, antecedência mínima e janela de 30 dias.
- **Sem overbooking**: validação no servidor + fila de escrita no armazenamento.
- **Admin** em `/admin`: token de acesso, agenda por dia, receita prevista, concluir/cancelar reserva.
- **Confirmação**: link de WhatsApp e arquivo `.ics` para adicionar ao calendário.
- **Segurança**: CSP estrita, headers de proteção, honeypot anti-spam, rate limit e token comparado em tempo constante.
- **Zero dependências npm** no runtime. Node puro + JSON com escrita atômica.

| Agendamento | Confirmação | Painel |
| --- | --- | --- |
| ![Agendamento](docs/screenshots/agendamento.jpg) | ![Confirmação](docs/screenshots/confirmacao.jpg) | ![Admin](docs/screenshots/admin.jpg) |

<p align="center">
  <img src="docs/screenshots/mobile.jpg" alt="Versão mobile" width="320">
</p>

## Rodar localmente

Requisitos: Node.js 20+ (testado em Node 24).

```bash
npm start          # http://localhost:8080
npm test           # testes de regras e persistência
npm run smoke      # E2E contra uma instância rodando
```

O admin fica em `http://localhost:8080/admin`. Na demo local o token padrão é `demo-admin`.

```bash
# outra porta e dados em outro lugar
PORT=8090 DATA_FILE=/tmp/bookings.json npm start

# token forte (obrigatório em produção)
ADMIN_TOKEN="$(openssl rand -hex 24)" npm start
```

## Docker

```bash
# sobe em http://localhost:8090 com volume persistente
docker compose up --build -d

# smoke test contra o container
BASE_URL=http://127.0.0.1:8090 ADMIN_TOKEN=demo-admin npm run smoke

docker compose logs -f
docker compose down        # mantém o volume
docker compose down -v     # apaga as reservas
```

O container roda como usuário `node`, com sistema de arquivos somente leitura, `cap_drop: ALL`, `no-new-privileges` e healthcheck em `/api/health`. O único caminho gravável é o volume `/app/data`.

### Variáveis de ambiente

| Variável | Padrão | Para que serve |
| --- | --- | --- |
| `PORT` | `8080` | Porta HTTP do processo. |
| `DATA_FILE` | `<repo>/data/bookings.json` | Arquivo JSON de reservas. |
| `ADMIN_TOKEN` | `demo-admin` | Token do painel. **Defina um valor forte em produção.** |
| `CONFIG_FILE` | `config/shop.json` | JSON base da barbearia. |
| `SHOP_NAME`, `SHOP_PHONE`, `SHOP_PHONE_DISPLAY`, `SHOP_ADDRESS`, `SHOP_ADDRESS_SHORT`, `SHOP_INSTAGRAM`, `SHOP_TIMEZONE` | do JSON | Sobrescrevem os dados da loja. |
| `OPEN_TIME`, `CLOSE_TIME`, `LUNCH_START`, `LUNCH_END` | do JSON | Janela de atendimento e almoço em `HH:MM`. |
| `WORK_DAYS` | do JSON | Dias atendidos, `1,2,3,4,5,6` (0 = domingo). |
| `SLOT_MINUTES`, `MIN_LEAD_MINUTES`, `MAX_ADVANCE_DAYS` | do JSON | Granularidade, antecedência mínima e horizonte da agenda. |

Para desativar o almoço, use `LUNCH_START` e `LUNCH_END` com o mesmo valor (ex.: `12:00`/`12:00`).

## API

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/api/health` | Status do processo. |
| `GET` | `/api/public` | Configuração pública, serviços e data de hoje na timezone da loja. |
| `GET` | `/api/availability?date=AAAA-MM-DD&serviceId=corte` | Slots disponíveis/ocupados do dia. |
| `POST` | `/api/bookings` | Cria reserva; retorna código, link de WhatsApp e `.ics`. |
| `GET` | `/api/bookings/:id` | Consulta status da reserva (dados mascarados). |
| `GET` | `/api/bookings/:id/calendar.ics` | Download do evento. |
| `GET` | `/api/admin/bookings?date=AAAA-MM-DD` | Lista e resumo do dia (token). |
| `PATCH` | `/api/admin/bookings/:id` | Altera status para `done` ou `cancelled` (token). |

Token do admin via header `x-admin-token` (ou `?token=` na janela de acesso).

## Estrutura

```text
barber-demo/
├── config/shop.json        # dados da barbearia, serviços e agenda
├── src/
│   ├── server.js           # HTTP, rotas, headers, rate limit, estáticos
│   ├── booking.js          # regras de slots, validação, .ics
│   ├── config.js           # carregamento + overrides por env
│   └── store.js            # JSON atômico com fila
├── public/                 # landing, CSS, app.js e admin
├── test/                   # node:test (sem framework)
├── scripts/smoke.mjs       # E2E real contra HTTP
├── Dockerfile
└── docker-compose.yml
```

## Decisões técnicas

- **Node puro em vez de framework**: menos superfície de ataque, imagem menor e deploy sem build. O gargalo de uma barbearia é a agenda, não o framework.
- **JSON em vez de banco**: volume de dezenas de reservas/dia; escrita atômica (`tmp` + `rename`) e fila resolvem concorrência sem operar Postgres.
- **CSP sem inline**: nenhum `style=`/`onclick=` no HTML; o front é 100% `app.js`/`admin.js`, o que evita XSS por injeção de atributo.
- **Testes de regra antes de UI**: almoço, encaixe de combo de 60 min, colisão e cancelamento são testados em `node:test`.

Para trocar a marca, edite `config/shop.json` e substitua as fotos em `public/assets/`. Todo o restante (textos, preços, horários e contatos) se ajusta pela configuração.

## Licença

MIT.
