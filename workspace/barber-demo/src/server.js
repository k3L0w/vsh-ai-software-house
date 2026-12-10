import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { randomUUID, timingSafeEqual } from 'node:crypto';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig, publicConfig } from './config.js';
import {
  availabilityFor,
  buildIcs,
  findService,
  maskPhone,
  shopClock,
  timeToMinutes,
  validateBookingInput,
} from './booking.js';
import { BookingStore } from './store.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC_DIR = join(ROOT, 'public');
const PORT = Number(process.env.PORT ?? 8080);
const DATA_FILE = process.env.DATA_FILE
  ? resolve(process.env.DATA_FILE)
  : join(ROOT, 'data', 'bookings.json');
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'demo-admin';

const config = loadConfig();
const store = await new BookingStore(DATA_FILE).init();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.ics': 'text/calendar; charset=utf-8',
};

function securityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; " +
      "connect-src 'self'; font-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  );
}

function sendJson(res, status, body, extraHeaders = {}) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(payload);
}

function readJson(req, limit = 16 * 1024) {
  return new Promise((resolvePromise, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        const error = new Error('Corpo da requisição muito grande.');
        error.status = 413;
        reject(error);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) return resolvePromise({});
      try {
        resolvePromise(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        const error = new Error('JSON inválido.');
        error.status = 400;
        reject(error);
      }
    });
    req.on('error', reject);
  });
}

const buckets = new Map();
function rateLimit(key, limit, windowMs) {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    if (buckets.size > 5000) {
      for (const [bucketKey, bucket] of buckets) {
        if (bucket.resetAt <= now) buckets.delete(bucketKey);
      }
    }
    return true;
  }
  current.count += 1;
  return current.count <= limit;
}

function clientIp(req) {
  return req.socket.remoteAddress ?? 'unknown';
}

function providedAdminToken(req, url) {
  return req.headers['x-admin-token'] || url.searchParams.get('token') || '';
}

function isAdmin(req, url) {
  const given = Buffer.from(String(providedAdminToken(req, url)));
  const expected = Buffer.from(ADMIN_TOKEN);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

function slotConflicts(item, time, durationMin) {
  const start = timeToMinutes(time);
  const otherStart = timeToMinutes(item.time);
  if (start === null || otherStart === null) return false;
  return start < otherStart + item.durationMin && otherStart < start + durationMin;
}

function publicBooking(booking) {
  return {
    id: booking.id,
    code: booking.code,
    name: booking.name,
    phone: maskPhone(booking.phone),
    serviceId: booking.serviceId,
    serviceName: booking.serviceName,
    durationMin: booking.durationMin,
    price: booking.price,
    date: booking.date,
    time: booking.time,
    notes: booking.notes,
    status: booking.status,
    createdAt: booking.createdAt,
  };
}

function whatsappUrl(booking) {
  const [, month, day] = booking.date.split('-');
  const message =
    `Olá! Acabei de reservar pelo site:\n\n` +
    `${booking.serviceName} · ${day}/${month} às ${booking.time}\n` +
    `Código: ${booking.code}\n\nPode confirmar?`;
  return `https://wa.me/${config.phone}?text=${encodeURIComponent(message)}`;
}

const CLOSED_MESSAGES = {
  invalid: 'Data inválida.',
  past: 'Essa data já passou.',
  advance: `A agenda abre até ${config.maxAdvanceDays} dias à frente.`,
  day_off: 'Não atendemos nesse dia.',
};

async function handleApi(req, res, url) {
  const { pathname } = url;
  const ip = clientIp(req);

  if (req.method === 'GET' && pathname === '/api/health') {
    return sendJson(res, 200, { ok: true, name: config.name, uptime: Math.round(process.uptime()) });
  }

  if (req.method === 'GET' && pathname === '/api/public') {
    if (!rateLimit(`public:${ip}`, 120, 60_000)) {
      return sendJson(res, 429, { error: 'Muitas requisições. Aguarde um instante.' });
    }
    const today = shopClock(new Date(), config.timeZone).date;
    return sendJson(res, 200, publicConfig(config, today));
  }

  if (req.method === 'GET' && pathname === '/api/availability') {
    if (!rateLimit(`availability:${ip}`, 120, 60_000)) {
      return sendJson(res, 429, { error: 'Muitas requisições. Aguarde um instante.' });
    }
    const date = url.searchParams.get('date') ?? '';
    const serviceId = url.searchParams.get('serviceId') ?? '';
    const service = findService(config, serviceId);
    if (!service) return sendJson(res, 400, { error: 'Serviço inválido.' });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return sendJson(res, 400, { error: 'Data inválida.' });
    }
    const bookings = await store.list({ date });
    const availability = availabilityFor({ date, service, bookings, config });
    return sendJson(res, 200, { ...availability, serviceId });
  }

  if (req.method === 'POST' && pathname === '/api/bookings') {
    if (!rateLimit(`booking:${ip}`, 12, 60_000)) {
      return sendJson(res, 429, { error: 'Muitas tentativas. Aguarde um minuto.' });
    }

    let body;
    try {
      body = await readJson(req);
    } catch (error) {
      return sendJson(res, error.status ?? 400, { error: error.message });
    }

    const validation = validateBookingInput(body, config);
    if (!validation.ok) {
      return sendJson(res, 400, { error: 'Confira os campos destacados.', errors: validation.errors });
    }

    const { name, phone, serviceId, date, time, notes } = validation.value;
    const service = findService(config, serviceId);
    const bookings = await store.list({ date });
    const availability = availabilityFor({ date, service, bookings, config });

    if (availability.closed) {
      return sendJson(res, 409, {
        error: CLOSED_MESSAGES[availability.reason] ?? 'Data indisponível.',
        errors: { date: 'Escolha outra data.' },
      });
    }

    const slot = availability.slots.find((candidate) => candidate.time === time);
    if (!slot || !slot.available) {
      return sendJson(res, 409, {
        error: 'Esse horário acabou de ser reservado. Escolha outro.',
        errors: { time: 'Horário indisponível.' },
      });
    }

    const now = new Date().toISOString();
    const id = randomUUID();
    const record = {
      id,
      code: id.slice(0, 8).toUpperCase(),
      name,
      phone,
      serviceId,
      serviceName: service.name,
      durationMin: service.durationMin,
      price: service.price,
      date,
      time,
      notes,
      status: 'confirmed',
      createdAt: now,
      updatedAt: now,
      consentAt: now,
      source: 'site',
    };

    try {
      await store.createIf(
        record,
        (items) =>
          !items.some(
            (item) =>
              item.date === date &&
              item.status === 'confirmed' &&
              slotConflicts(item, time, service.durationMin),
          ),
      );
    } catch (error) {
      if (error.code === 'CONFLICT') {
        return sendJson(res, 409, {
          error: 'Esse horário acabou de ser reservado. Escolha outro.',
          errors: { time: 'Horário indisponível.' },
        });
      }
      throw error;
    }

    return sendJson(res, 201, {
      booking: publicBooking(record),
      whatsappUrl: whatsappUrl(record),
      calendarUrl: `/api/bookings/${record.id}/calendar.ics`,
    });
  }

  const bookingMatch = pathname.match(/^\/api\/bookings\/([0-9a-f-]{36})$/i);
  if (req.method === 'GET' && bookingMatch) {
    const booking = await store.get(bookingMatch[1]);
    if (!booking) return sendJson(res, 404, { error: 'Reserva não encontrada.' });
    return sendJson(res, 200, {
      booking: publicBooking(booking),
      whatsappUrl: whatsappUrl(booking),
      calendarUrl: `/api/bookings/${booking.id}/calendar.ics`,
    });
  }

  const icsMatch = pathname.match(/^\/api\/bookings\/([0-9a-f-]{36})\/calendar\.ics$/i);
  if (req.method === 'GET' && icsMatch) {
    const booking = await store.get(icsMatch[1]);
    if (!booking) return sendJson(res, 404, { error: 'Reserva não encontrada.' });
    const ics = buildIcs(booking, config);
    res.writeHead(200, {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="navalha-ouro-${booking.code}.ics"`,
      'Content-Length': Buffer.byteLength(ics),
      'Cache-Control': 'no-store',
    });
    return res.end(ics);
  }

  if (req.method === 'GET' && pathname === '/api/admin/bookings') {
    if (!rateLimit(`admin:${ip}`, 60, 60_000)) {
      return sendJson(res, 429, { error: 'Muitas requisições. Aguarde um instante.' });
    }
    if (!isAdmin(req, url)) return sendJson(res, 401, { error: 'Token inválido.' });
    const date =
      url.searchParams.get('date') ?? shopClock(new Date(), config.timeZone).date;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return sendJson(res, 400, { error: 'Data inválida.' });
    }
    const bookings = await store.list({ date });
    const summary = {
      total: bookings.length,
      confirmed: bookings.filter((item) => item.status === 'confirmed').length,
      cancelled: bookings.filter((item) => item.status === 'cancelled').length,
      done: bookings.filter((item) => item.status === 'done').length,
      revenue: bookings
        .filter((item) => item.status === 'confirmed')
        .reduce((total, item) => total + item.price, 0),
    };
    return sendJson(res, 200, { date, summary, bookings });
  }

  const adminMatch = pathname.match(/^\/api\/admin\/bookings\/([0-9a-f-]{36})$/i);
  if (req.method === 'PATCH' && adminMatch) {
    if (!rateLimit(`admin:${ip}`, 60, 60_000)) {
      return sendJson(res, 429, { error: 'Muitas requisições. Aguarde um instante.' });
    }
    if (!isAdmin(req, url)) return sendJson(res, 401, { error: 'Token inválido.' });
    let body;
    try {
      body = await readJson(req);
    } catch (error) {
      return sendJson(res, error.status ?? 400, { error: error.message });
    }
    const status = body?.status;
    if (!['confirmed', 'cancelled', 'done'].includes(status)) {
      return sendJson(res, 400, { error: 'Status inválido.' });
    }
    try {
      const updated = await store.updateIf(
        adminMatch[1],
        (current) => current.status !== 'cancelled',
        { status },
      );
      return sendJson(res, 200, { booking: updated });
    } catch (error) {
      if (error.code === 'NOT_FOUND') {
        return sendJson(res, 404, { error: 'Reserva não encontrada.' });
      }
      if (error.code === 'CONFLICT') {
        return sendJson(res, 409, { error: 'Reserva cancelada não pode ser alterada.' });
      }
      throw error;
    }
  }

  return sendJson(res, 404, { error: 'Rota não encontrada.' });
}

function resolveStaticPath(pathname) {
  let path = pathname;
  if (path === '/') path = '/index.html';
  else if (path === '/admin') path = '/admin.html';

  let decoded;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    return null;
  }
  const relative = decoded.replace(/^\/+/, '');
  const full = resolve(PUBLIC_DIR, relative);
  if (full !== PUBLIC_DIR && !full.startsWith(PUBLIC_DIR + sep)) return null;
  return full;
}

function notFound(res) {
  const body = `<!doctype html>
<html lang="pt-BR">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>404 — ${config.name}</title><link rel="stylesheet" href="/styles.css"></head>
<body class="not-found"><main><p class="eyebrow">404</p><h1>Página não encontrada.</h1>
<p><a class="btn btn-gold" href="/">Voltar ao site</a></p></main></body></html>`;
  res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}

async function handleStatic(req, res, url) {
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Método não permitido.');
  }
  const filePath = resolveStaticPath(url.pathname);
  if (!filePath) return notFound(res);

  let info;
  try {
    info = await stat(filePath);
  } catch {
    return notFound(res);
  }
  if (!info.isFile()) return notFound(res);

  const etag = `W/"${info.size.toString(16)}-${Math.floor(info.mtimeMs).toString(16)}"`;
  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, { ETag: etag });
    return res.end();
  }

  const extension = extname(filePath).toLowerCase();
  const isAsset = filePath.includes(`${sep}assets${sep}`);
  res.writeHead(200, {
    'Content-Type': MIME[extension] ?? 'application/octet-stream',
    'Content-Length': info.size,
    'Cache-Control': isAsset ? 'public, max-age=86400' : 'no-cache',
    ETag: etag,
  });
  if (req.method === 'HEAD') return res.end();
  createReadStream(filePath).pipe(res);
}

const server = createServer(async (req, res) => {
  const startedAt = Date.now();
  let pathname = req.url ?? '/';
  try {
    pathname = new URL(req.url, 'http://localhost').pathname;
  } catch {
    /* mantém o valor bruto no log */
  }
  res.on('finish', () => {
    console.log(`${req.method} ${pathname} ${res.statusCode} ${Date.now() - startedAt}ms`);
  });

  securityHeaders(res);

  try {
    const url = new URL(req.url, `http://${req.headers.host ?? 'localhost'}`);
    if (url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url);
    } else {
      await handleStatic(req, res, url);
    }
  } catch (error) {
    console.error('Erro não tratado:', error);
    if (!res.headersSent) {
      sendJson(res, 500, { error: 'Erro interno. Tente novamente.' });
    } else {
      res.destroy();
    }
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`${config.name} no ar em http://localhost:${PORT}`);
  console.log(`Fuso: ${config.timeZone} · ${config.openTime}–${config.closeTime} · almoço ${config.lunchStart}–${config.lunchEnd}`);
  if (ADMIN_TOKEN === 'demo-admin') {
    console.warn('AVISO: ADMIN_TOKEN padrão (demo-admin) em uso. Defina um token forte em produção.');
  }
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    console.log(`\n${signal} recebido, encerrando...`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 5000).unref();
  });
}
