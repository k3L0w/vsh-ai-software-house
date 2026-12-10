import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BookingStore } from '../src/store.js';

async function tempStore(t) {
  const dir = await mkdtemp(join(tmpdir(), 'barber-store-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, 'bookings.json');
  const store = await new BookingStore(file).init();
  return { store, file };
}

function record(overrides = {}) {
  return {
    id: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
    code: 'AAAAAAAA',
    name: 'Cliente Teste',
    phone: '11999990000',
    serviceId: 'corte',
    serviceName: 'Corte',
    durationMin: 30,
    price: 45,
    date: '2026-12-14',
    time: '09:00',
    status: 'confirmed',
    ...overrides,
  };
}

test('persiste, recarrega e atualiza reservas', async (t) => {
  const { store, file } = await tempStore(t);
  await store.createIf(record(), () => true);

  const raw = JSON.parse(await readFile(file, 'utf8'));
  assert.equal(raw.bookings.length, 1);

  const reloaded = await new BookingStore(file).init();
  assert.equal((await reloaded.get(record().id)).name, 'Cliente Teste');

  await reloaded.updateIf(record().id, () => true, { status: 'cancelled' });
  assert.equal((await reloaded.get(record().id)).status, 'cancelled');
});

test('predicado falso barra a criação sem gravar', async (t) => {
  const { store, file } = await tempStore(t);
  await assert.rejects(store.createIf(record(), () => false), { code: 'CONFLICT' });

  await assert.rejects(readFile(file, 'utf8'), { code: 'ENOENT' });
  assert.equal((await store.list()).length, 0);
  assert.equal(await store.get(record().id), null);
});

test('duas reservas simultâneas no mesmo slot: só uma vence', async (t) => {
  const { store } = await tempStore(t);
  const slotFree = (items) => !items.some((item) => item.time === '09:00');

  const results = await Promise.allSettled([
    store.createIf(record({ id: '11111111-1111-1111-1111-111111111111' }), slotFree),
    store.createIf(record({ id: '22222222-2222-2222-2222-222222222222' }), slotFree),
  ]);

  const fulfilled = results.filter((result) => result.status === 'fulfilled');
  const rejected = results.filter((result) => result.status === 'rejected');
  assert.equal(fulfilled.length, 1);
  assert.equal(rejected.length, 1);
  assert.equal(rejected[0].reason.code, 'CONFLICT');
  assert.equal((await store.list({ date: '2026-12-14' })).length, 1);
});

test('reserva cancelada fica final', async (t) => {
  const { store } = await tempStore(t);
  await store.createIf(record(), () => true);
  await store.updateIf(record().id, () => true, { status: 'cancelled' });

  await assert.rejects(
    store.updateIf(record().id, (current) => current.status !== 'cancelled', {
      status: 'confirmed',
    }),
    { code: 'CONFLICT' },
  );
});
