#!/usr/bin/env node
/**
 * Smoke test ponta a ponta contra uma instância rodando.
 * Uso: BASE_URL=http://127.0.0.1:8090 ADMIN_TOKEN=demo-admin node scripts/smoke.mjs
 */

const BASE_URL = (process.env.BASE_URL ?? 'http://127.0.0.1:8090').replace(/\/$/, '');
const ADMIN_TOKEN = process.env.ADMIN_TOKEN ?? 'demo-admin';

let checks = 0;
let failed = false;
let createdId = null;
let cancelled = false;

function check(condition, label, detail = '') {
  checks += 1;
  if (!condition) {
    failed = true;
    console.error(`FAIL  ${label}${detail ? ` — ${detail}` : ''}`);
    throw new Error(label);
  }
  console.log(`PASS  ${label}`);
}

function addDays(date, days) {
  const parsed = new Date(`${date}T12:00:00Z`);
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return parsed.toISOString().slice(0, 10);
}

async function request(path, options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, options);
  const text = await response.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  return { response, body };
}

async function json(path, options = {}) {
  return request(path, {
    ...options,
    headers: { accept: 'application/json', ...(options.headers || {}) },
  });
}

async function cancelQuietly(id) {
  if (!id || cancelled) return;
  try {
    await fetch(`${BASE_URL}/api/admin/bookings/${id}`, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        'x-admin-token': ADMIN_TOKEN,
      },
      body: JSON.stringify({ status: 'cancelled' }),
    });
  } catch {
    /* melhor esforço */
  }
}

async function main() {
  console.log(`\nSmoke test em ${BASE_URL}\n`);

  const health = await json('/api/health');
  check(health.response.ok && health.body?.ok === true, 'GET /api/health');

  const page = await request('/');
  check(page.response.ok && String(page.body).includes('Navalha &amp; Ouro'), 'landing page responde');
  check(
    page.response.headers.get('content-security-policy')?.includes("default-src 'self'"),
    'CSP presente na resposta',
  );

  const publicInfo = await json('/api/public');
  check(publicInfo.response.ok && publicInfo.body?.services?.length === 3, 'GET /api/public com 3 serviços');
  check(
    publicInfo.body.lunchStart === '12:00' && publicInfo.body.lunchEnd === '14:00',
    'almoço 12h–14h configurado',
  );

  let date = null;
  let time = null;
  for (let offset = 0; offset < 14 && !time; offset += 1) {
    const candidate = addDays(publicInfo.body.today, offset);
    const availability = await json(
      `/api/availability?date=${candidate}&serviceId=corte`,
    );
    if (!availability.response.ok) continue;
    const slot = availability.body.slots?.find((item) => item.available);
    if (slot) {
      date = candidate;
      time = slot.time;
    }
  }
  check(Boolean(date && time), 'agenda tem horário livre nos próximos 14 dias', `${date} ${time}`);

  const lunch = await json(`/api/availability?date=${date}&serviceId=combo`);
  const lunchTimes = lunch.body.slots?.map((item) => item.time) ?? [];
  check(!lunchTimes.includes('12:00') && !lunchTimes.includes('13:30'), 'almoço não aparece na agenda');

  const payload = {
    name: 'Cliente Smoke Test',
    phone: '(11) 98888-7777',
    serviceId: 'corte',
    date,
    time,
    notes: 'Reserva automática do smoke test',
    consent: true,
    website: '',
  };
  const created = await json('/api/bookings', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
  check(created.response.status === 201, 'POST /api/bookings cria reserva', `status ${created.response.status}`);
  createdId = created.body.booking.id;
  check(created.body.booking.code?.length === 8, 'reserva recebe código curto');
  check(String(created.body.whatsappUrl).startsWith('https://wa.me/'), 'link de WhatsApp gerado');

  const duplicate = await json('/api/bookings', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...payload, name: 'Outro Cliente' }),
  });
  check(duplicate.response.status === 409, 'mesmo horário retorna 409 (sem overbooking)');

  const ics = await request(`/api/bookings/${createdId}/calendar.ics`);
  check(ics.response.ok && String(ics.body).includes('BEGIN:VEVENT'), 'arquivo .ics gerado');
  check(
    String(ics.body).includes(`DTSTART:${date.replace(/-/g, '')}T${time.replace(':', '')}00`),
    '.ics com data/hora corretas',
  );

  const unauthorized = await fetch(`${BASE_URL}/api/admin/bookings?date=${date}`, {
    headers: { 'x-admin-token': 'token-errado' },
  });
  check(unauthorized.status === 401, 'admin rejeita token inválido');

  const admin = await json(`/api/admin/bookings?date=${date}`, {
    headers: { 'x-admin-token': ADMIN_TOKEN },
  });
  check(admin.response.ok, 'admin lista reservas com token');
  check(
    admin.body.bookings.some((booking) => booking.id === createdId),
    'reserva aparece no painel',
  );

  const cancelResponse = await json(`/api/admin/bookings/${createdId}`, {
    method: 'PATCH',
    headers: {
      'content-type': 'application/json',
      'x-admin-token': ADMIN_TOKEN,
    },
    body: JSON.stringify({ status: 'cancelled' }),
  });
  check(cancelResponse.response.ok, 'admin cancela reserva');
  cancelled = true;

  const after = await json(`/api/availability?date=${date}&serviceId=corte`);
  const freed = after.body.slots?.find((slot) => slot.time === time);
  check(freed?.available === true, 'horário volta a ficar livre após cancelamento');

  console.log(`\n${checks} verificações OK.\n`);
}

main()
  .catch(async (error) => {
    failed = true;
    console.error(`\nErro no smoke test: ${error.message}\n`);
    await cancelQuietly(createdId);
  })
  .finally(() => {
    if (failed) process.exit(1);
  });
