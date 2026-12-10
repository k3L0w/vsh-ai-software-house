import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

/**
 * Persistência simples em JSON, com escrita atômica (tmp + rename) e fila
 * interna para evitar condições de corrida entre reservas simultâneas.
 * Para o volume de uma barbearia (dezenas de reservas/dia) é mais que suficiente.
 */
export class BookingStore {
  #file;
  #items = [];
  #loaded = false;
  #queue = Promise.resolve();

  constructor(file) {
    this.#file = file;
  }

  async init() {
    try {
      const raw = await readFile(this.#file, 'utf8');
      const parsed = JSON.parse(raw);
      const items = Array.isArray(parsed) ? parsed : parsed?.bookings;
      this.#items = Array.isArray(items) ? items.filter((item) => typeof item?.id === 'string') : [];
    } catch (error) {
      if (error.code !== 'ENOENT') {
        throw new Error(`Falha ao ler ${this.#file}: ${error.message}`);
      }
      this.#items = [];
    }
    this.#loaded = true;
    return this;
  }

  #assertLoaded() {
    if (!this.#loaded) throw new Error('BookingStore não inicializado.');
  }

  async list({ date } = {}) {
    this.#assertLoaded();
    return this.#items
      .filter((item) => !date || item.date === date)
      .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
  }

  async get(id) {
    this.#assertLoaded();
    return this.#items.find((item) => item.id === id) ?? null;
  }

  /**
   * Cria somente se `predicate(items)` for verdadeiro. A checagem e a escrita
   * acontecem dentro da mesma fila, então duas requisições não furam a agenda.
   */
  async createIf(record, predicate) {
    this.#assertLoaded();
    return this.#enqueue(async () => {
      if (predicate && !predicate(this.#items)) {
        const error = new Error('Conflito de agenda');
        error.code = 'CONFLICT';
        throw error;
      }
      this.#items.push(record);
      try {
        await this.#write();
      } catch (error) {
        this.#items = this.#items.filter((item) => item.id !== record.id);
        throw error;
      }
      return record;
    });
  }

  async updateIf(id, predicate, patch) {
    this.#assertLoaded();
    return this.#enqueue(async () => {
      const index = this.#items.findIndex((item) => item.id === id);
      if (index === -1) {
        const error = new Error('Reserva não encontrada');
        error.code = 'NOT_FOUND';
        throw error;
      }
      if (predicate && !predicate(this.#items[index])) {
        const error = new Error('Transição de status inválida');
        error.code = 'CONFLICT';
        throw error;
      }
      const previous = this.#items[index];
      this.#items[index] = { ...previous, ...patch, updatedAt: new Date().toISOString() };
      try {
        await this.#write();
      } catch (error) {
        this.#items[index] = previous;
        throw error;
      }
      return this.#items[index];
    });
  }

  #enqueue(task) {
    const run = this.#queue.then(task, task);
    this.#queue = run.catch(() => {});
    return run;
  }

  async #write() {
    const payload = JSON.stringify(
      { updatedAt: new Date().toISOString(), bookings: this.#items },
      null,
      2,
    );
    const temporary = `${this.#file}.${process.pid}.tmp`;
    await mkdir(dirname(this.#file), { recursive: true });
    await writeFile(temporary, payload, { mode: 0o600 });
    await rename(temporary, this.#file);
  }
}
