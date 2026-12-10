/**
 * Regras de agenda da barbearia — funções puras, sem dependências.
 *
 * Toda a lógica de horários trabalha com minutos desde a meia-noite e datas
 * ISO (YYYY-MM-DD) no fuso da loja. Isso evita surpresas de fuso/DST no
 * servidor e mantém os testes determinísticos.
 */

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function timeToMinutes(value) {
  if (typeof value !== 'string' || !TIME_RE.test(value)) return null;
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

export function minutesToTime(value) {
  const hours = Math.floor(value / 60);
  const minutes = value % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function isValidDate(value) {
  if (typeof value !== 'string' || !DATE_RE.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function weekdayOf(date) {
  return new Date(`${date}T12:00:00Z`).getUTCDay();
}

export function addDays(date, days) {
  const parsed = new Date(`${date}T12:00:00Z`);
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return parsed.toISOString().slice(0, 10);
}

/**
 * Data e minutos atuais no fuso da loja, independentes do fuso do host.
 */
export function shopClock(now, timeZone) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const parts = Object.fromEntries(
    formatter.formatToParts(now).map((part) => [part.type, part.value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

/**
 * Janelas de atendimento do dia, já descontando o almoço.
 * Se lunchStart === lunchEnd, o almoço está desativado.
 */
export function getWorkWindows(config) {
  const open = timeToMinutes(config.openTime);
  const close = timeToMinutes(config.closeTime);
  const lunchStart = timeToMinutes(config.lunchStart);
  const lunchEnd = timeToMinutes(config.lunchEnd);

  if (open === null || close === null || open >= close) {
    throw new Error('Horário de funcionamento inválido (openTime/closeTime).');
  }
  if (lunchStart === null || lunchEnd === null) {
    throw new Error('Horário de almoço inválido (lunchStart/lunchEnd).');
  }
  if (lunchStart === lunchEnd) {
    return [[open, close]];
  }
  if (lunchStart > lunchEnd || lunchStart <= open || lunchEnd >= close) {
    throw new Error('Almoço precisa ficar dentro do horário de funcionamento.');
  }
  return [
    [open, lunchStart],
    [lunchEnd, close],
  ];
}

function overlaps(startA, endA, startB, endB) {
  return startA < endB && startB < endA;
}

/**
 * Agenda de um dia para um serviço.
 * Slots ocupados/passados continuam na lista (desabilitados) para dar
 * transparência e senso de demanda — bom para conversão.
 */
export function availabilityFor({ date, service, bookings = [], now = new Date(), config }) {
  const clock = shopClock(now, config.timeZone);

  if (!isValidDate(date)) {
    return { date, closed: true, reason: 'invalid', slots: [] };
  }
  if (date < clock.date) {
    return { date, closed: true, reason: 'past', slots: [] };
  }
  if (date > addDays(clock.date, config.maxAdvanceDays)) {
    return { date, closed: true, reason: 'advance', slots: [] };
  }
  if (!config.workDays.includes(weekdayOf(date))) {
    return { date, closed: true, reason: 'day_off', slots: [] };
  }

  const confirmed = bookings.filter(
    (booking) => booking.date === date && booking.status === 'confirmed',
  );
  const slots = [];
  for (const [windowStart, windowEnd] of getWorkWindows(config)) {
    for (
      let start = windowStart;
      start + service.durationMin <= windowEnd;
      start += config.slotMinutes
    ) {
      const end = start + service.durationMin;
      let available = true;
      let reason = null;

      if (date === clock.date && start < clock.minutes + config.minLeadMinutes) {
        available = false;
        reason = 'past';
      } else {
        const clash = confirmed.some((booking) => {
          const bookingStart = timeToMinutes(booking.time);
          if (bookingStart === null) return false;
          return overlaps(start, end, bookingStart, bookingStart + booking.durationMin);
        });
        if (clash) {
          available = false;
          reason = 'booked';
        }
      }

      slots.push({ time: minutesToTime(start), available, reason });
    }
  }

  return { date, closed: false, reason: null, slots };
}

export function findService(config, serviceId) {
  return config.services.find((service) => service.id === serviceId) ?? null;
}

export function validateBookingInput(input, config) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: { form: 'Dados inválidos.' }, value: null };
  }

  const errors = {};
  const name = typeof input.name === 'string' ? input.name.trim().replace(/\s+/g, ' ') : '';
  if (name.length < 2) errors.name = 'Informe seu nome completo.';
  else if (name.length > 80) errors.name = 'Nome muito longo.';

  const phone = typeof input.phone === 'string' ? input.phone.replace(/\D/g, '') : '';
  if (!/^\d{10,11}$/.test(phone)) {
    errors.phone = 'Informe um WhatsApp válido com DDD.';
  }

  const serviceId = typeof input.serviceId === 'string' ? input.serviceId : '';
  if (!findService(config, serviceId)) errors.serviceId = 'Escolha um serviço.';

  const date = typeof input.date === 'string' ? input.date : '';
  if (!isValidDate(date)) errors.date = 'Escolha uma data válida.';

  const time = typeof input.time === 'string' ? input.time : '';
  if (timeToMinutes(time) === null) errors.time = 'Escolha um horário.';

  const notes = typeof input.notes === 'string' ? input.notes.trim() : '';
  if (notes.length > 280) errors.notes = 'Máximo de 280 caracteres.';

  if (input.consent !== true) errors.consent = 'É preciso autorizar o contato para reservar.';

  if (input.website) errors.form = 'Não foi possível concluir a reserva.';

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    value: { name, phone, serviceId, date, time, notes },
  };
}

export function maskPhone(phone) {
  const digits = String(phone).replace(/\D/g, '');
  if (digits.length === 11) return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  if (digits.length === 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return '—';
}

export function escapeIcs(value) {
  return String(value)
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function icsStamp(date = new Date()) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

export function buildIcs(booking, config) {
  const dtStart = `${booking.date.replace(/-/g, '')}T${booking.time.replace(':', '')}00`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//VSH AI Software House//Barber Demo//PT-BR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${booking.id}@barber-demo.local`,
    `DTSTAMP:${icsStamp()}`,
    `DTSTART:${dtStart}`,
    `DURATION:PT${booking.durationMin}M`,
    `SUMMARY:${escapeIcs(`${booking.serviceName} — ${config.name}`)}`,
    `LOCATION:${escapeIcs(config.address)}`,
    `DESCRIPTION:${escapeIcs(`Reserva ${booking.code} · ${config.name} · ${config.phoneDisplay}`)}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return `${lines.join('\r\n')}\r\n`;
}
