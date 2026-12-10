import assert from 'node:assert/strict';
import test from 'node:test';
import {
  addDays,
  availabilityFor,
  buildIcs,
  getWorkWindows,
  isValidDate,
  maskPhone,
  shopClock,
  timeToMinutes,
  validateBookingInput,
  weekdayOf,
} from '../src/booking.js';

const config = {
  name: 'Navalha & Ouro',
  timeZone: 'America/Sao_Paulo',
  openTime: '08:00',
  closeTime: '17:00',
  lunchStart: '12:00',
  lunchEnd: '14:00',
  workDays: [1, 2, 3, 4, 5, 6],
  slotMinutes: 30,
  minLeadMinutes: 30,
  maxAdvanceDays: 30,
};

const corte = { id: 'corte', name: 'Corte', durationMin: 30, price: 45 };
const combo = { id: 'combo', name: 'Corte + Barba', durationMin: 60, price: 70 };

// Segunda-feira, 08:00 em São Paulo (UTC-3).
const NOW = new Date('2026-12-14T11:00:00Z');

test('timeToMinutes valida e converte HH:MM', () => {
  assert.equal(timeToMinutes('08:30'), 510);
  assert.equal(timeToMinutes('00:00'), 0);
  assert.equal(timeToMinutes('23:59'), 1439);
  assert.equal(timeToMinutes('24:00'), null);
  assert.equal(timeToMinutes('9:00'), null);
  assert.equal(timeToMinutes('abc'), null);
});

test('isValidDate rejeita datas impossíveis', () => {
  assert.equal(isValidDate('2026-12-14'), true);
  assert.equal(isValidDate('2026-02-30'), false);
  assert.equal(isValidDate('14/12/2026'), false);
  assert.equal(weekdayOf('2026-12-14'), 1);
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
});

test('shopClock respeita o fuso da loja na virada do dia', () => {
  const clock = shopClock(new Date('2026-12-14T02:30:00Z'), 'America/Sao_Paulo');
  assert.deepEqual(clock, { date: '2026-12-13', minutes: 23 * 60 + 30 });
});

test('getWorkWindows separa manhã e tarde e aceita almoço desativado', () => {
  assert.deepEqual(getWorkWindows(config), [
    [480, 720],
    [840, 1020],
  ]);
  assert.deepEqual(
    getWorkWindows({ ...config, lunchStart: '12:00', lunchEnd: '12:00' }),
    [[480, 1020]],
  );
});

test('agenda de segunda: 14 slots, almoço livre e antecedência mínima', () => {
  const result = availabilityFor({
    date: '2026-12-14',
    service: corte,
    bookings: [],
    now: NOW,
    config,
  });

  assert.equal(result.closed, false);
  assert.equal(result.slots.length, 14);
  assert.equal(result.slots[0].time, '08:00');
  assert.equal(result.slots[0].available, false);
  assert.equal(result.slots[0].reason, 'past');
  assert.equal(result.slots[1].time, '08:30');
  assert.equal(result.slots[1].available, true);

  const times = result.slots.map((slot) => slot.time);
  assert.equal(times.includes('12:00'), false);
  assert.equal(times.includes('13:30'), false);
  assert.equal(times.at(-1), '16:30');
});

test('serviço de 60 min não atravessa o almoço', () => {
  const result = availabilityFor({
    date: '2026-12-14',
    service: combo,
    bookings: [],
    now: NOW,
    config,
  });

  const times = result.slots.map((slot) => slot.time);
  assert.equal(result.slots.length, 12);
  assert.equal(times.includes('11:30'), false);
  assert.equal(times.includes('11:00'), true);
  assert.equal(times.includes('14:00'), true);
});

test('reserva confirmada bloqueia o slot; cancelada não bloqueia', () => {
  const bookings = [
    { date: '2026-12-14', time: '09:00', durationMin: 30, status: 'confirmed' },
    { date: '2026-12-14', time: '10:00', durationMin: 30, status: 'cancelled' },
  ];
  const result = availabilityFor({
    date: '2026-12-14',
    service: corte,
    bookings,
    now: NOW,
    config,
  });

  const slot = (time) => result.slots.find((item) => item.time === time);
  assert.equal(slot('09:00').available, false);
  assert.equal(slot('09:00').reason, 'booked');
  assert.equal(slot('10:00').available, true);
});

test('domingo, data passada e além do horizonte são fechados', () => {
  const sunday = availabilityFor({
    date: '2026-12-20',
    service: corte,
    bookings: [],
    now: NOW,
    config,
  });
  assert.equal(sunday.closed, true);
  assert.equal(sunday.reason, 'day_off');

  const past = availabilityFor({
    date: '2026-12-13',
    service: corte,
    bookings: [],
    now: NOW,
    config,
  });
  assert.equal(past.reason, 'past');

  const advance = availabilityFor({
    date: '2027-01-15',
    service: corte,
    bookings: [],
    now: NOW,
    config,
  });
  assert.equal(advance.reason, 'advance');
});

test('validação de reserva aceita dados bons e barra os ruins', () => {
  const good = {
    name: '  João   da Silva ',
    phone: '(11) 99999-0000',
    serviceId: 'corte',
    date: '2026-12-14',
    time: '09:00',
    notes: 'Degradê baixo',
    consent: true,
  };
  const ok = validateBookingInput(good, { services: [corte, combo] });
  assert.equal(ok.ok, true);
  assert.equal(ok.value.name, 'João da Silva');
  assert.equal(ok.value.phone, '11999990000');

  const bad = validateBookingInput(
    { ...good, name: 'J', phone: '123', serviceId: 'x', date: '2026-02-30', time: '9h', consent: false },
    { services: [corte, combo] },
  );
  assert.equal(bad.ok, false);
  for (const field of ['name', 'phone', 'serviceId', 'date', 'time', 'consent']) {
    assert.ok(bad.errors[field], `esperava erro em ${field}`);
  }

  const honeypot = validateBookingInput({ ...good, website: 'spam' }, { services: [corte] });
  assert.equal(honeypot.ok, false);
});

test('máscara de telefone cobre fixo e celular', () => {
  assert.equal(maskPhone('11999990000'), '(11) 99999-0000');
  assert.equal(maskPhone('1133334444'), '(11) 3333-4444');
  assert.equal(maskPhone('55'), '—');
});

test('ICS é válido, escapado e usa CRLF', () => {
  const booking = {
    id: '11111111-2222-3333-4444-555555555555',
    code: 'ABC12345',
    serviceName: 'Corte',
    durationMin: 30,
    date: '2026-12-14',
    time: '09:00',
  };
  const ics = buildIcs(booking, config);
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
  assert.ok(ics.includes('DTSTART:20261214T090000\r\n'));
  assert.ok(ics.includes('DURATION:PT30M\r\n'));
  assert.ok(ics.includes('SUMMARY:Corte — Navalha & Ouro\r\n'));
  assert.ok(!ics.includes('\n\n'));
});
