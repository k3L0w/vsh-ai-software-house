(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);

  const state = {
    token: sessionStorage.getItem('barber-admin-token') || '',
    today: null,
    date: null,
    bookings: [],
    loading: false,
  };

  const els = {
    gate: $('#gate'),
    panel: $('#panel'),
    gateForm: $('#gate-form'),
    gateError: $('#gate-error'),
    token: $('#token'),
    date: $('#admin-date'),
    prev: $('#prev-day'),
    next: $('#next-day'),
    todayBtn: $('#today-btn'),
    refresh: $('#refresh'),
    logout: $('#logout'),
    stats: $('#admin-stats'),
    list: $('#admin-list'),
  };

  const STATUS_LABEL = {
    confirmed: 'Confirmado',
    done: 'Concluído',
    cancelled: 'Cancelado',
  };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function currency(value) {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      maximumFractionDigits: 0,
    }).format(value);
  }

  function formatPhone(value) {
    const digits = String(value).replace(/\D/g, '');
    if (digits.length === 11) return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
    if (digits.length === 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    return digits;
  }

  function addDays(date, days) {
    const parsed = new Date(`${date}T12:00:00Z`);
    parsed.setUTCDate(parsed.getUTCDate() + days);
    return parsed.toISOString().slice(0, 10);
  }

  async function api(path, options = {}) {
    const response = await fetch(path, {
      ...options,
      headers: {
        accept: 'application/json',
        'x-admin-token': state.token,
        ...(options.body ? { 'content-type': 'application/json' } : {}),
        ...(options.headers || {}),
      },
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.error || 'Falha na requisição.');
      error.status = response.status;
      throw error;
    }
    return data;
  }

  function showGate(message = '') {
    els.gate.hidden = false;
    els.panel.hidden = true;
    els.gateError.textContent = message;
    if (message) els.token.select();
    else els.token.focus();
  }

  function showPanel() {
    els.gate.hidden = true;
    els.panel.hidden = false;
  }

  function setLoading(loading) {
    state.loading = loading;
    els.refresh.disabled = loading;
    els.date.disabled = loading;
    els.list.setAttribute('aria-busy', String(loading));
  }

  function showListError(message) {
    els.list.prepend(el('div', 'admin-error', message));
  }

  function renderStats(summary) {
    els.stats.textContent = '';
    const cards = [
      ['Reservas', summary.total, false],
      ['Confirmadas', summary.confirmed, false],
      ['Receita prevista', currency(summary.revenue), true],
      ['Canceladas', summary.cancelled, false],
    ];
    cards.forEach(([label, value, gold]) => {
      const card = el('div', `stat-card${gold ? ' is-gold' : ''}`);
      card.append(el('span', '', label), el('strong', '', String(value)));
      els.stats.append(card);
    });
  }

  function actionButton(label, action, className) {
    const button = el('button', className, label);
    button.type = 'button';
    button.dataset.action = action;
    return button;
  }

  function renderList(bookings) {
    state.bookings = bookings;
    els.list.textContent = '';

    if (bookings.length === 0) {
      const empty = el('div', 'admin-empty');
      empty.append(
        el('strong', '', 'Nenhuma reserva neste dia.'),
        el('span', '', 'Compartilhe o site da barbearia para encher a agenda.'),
      );
      els.list.append(empty);
      return;
    }

    const fragment = document.createDocumentFragment();
    bookings.forEach((booking) => {
      const row = el('article', 'booking-row');
      row.dataset.id = booking.id;

      const time = el('div', 'booking-time');
      time.append(el('strong', '', booking.time), el('span', '', `${booking.durationMin} min`));

      const main = el('div', 'booking-main');
      main.append(el('strong', '', booking.name));
      const phoneLink = document.createElement('a');
      phoneLink.href = `https://wa.me/${booking.phone}`;
      phoneLink.target = '_blank';
      phoneLink.rel = 'noopener';
      phoneLink.textContent = `${formatPhone(booking.phone)} · cód. ${booking.code}`;
      main.append(phoneLink);
      if (booking.notes) main.append(el('span', 'booking-notes', `“${booking.notes}”`));

      const service = el('div', 'booking-service');
      service.append(document.createTextNode(booking.serviceName), el('span', '', currency(booking.price)));

      const status = el('span', `status status-${booking.status}`, STATUS_LABEL[booking.status] ?? booking.status);

      const actions = el('div', 'booking-actions');
      if (booking.status === 'confirmed') {
        actions.append(
          actionButton('Concluir', 'done', 'btn btn-ghost btn-sm'),
          actionButton('Cancelar', 'cancelled', 'btn btn-danger btn-sm'),
        );
      }

      row.append(time, main, service, status, actions);
      fragment.append(row);
    });
    els.list.append(fragment);
  }

  async function load(date) {
    if (!state.token) {
      showGate();
      return;
    }
    setLoading(true);
    try {
      const data = await api(`/api/admin/bookings?date=${encodeURIComponent(date)}`);
      state.date = data.date;
      state.today = state.today ?? data.date;
      els.date.value = data.date;
      renderStats(data.summary);
      renderList(data.bookings);
      showPanel();
    } catch (error) {
      if (error.status === 401) {
        state.token = '';
        sessionStorage.removeItem('barber-admin-token');
        showGate('Token inválido ou expirado. Tente novamente.');
        return;
      }
      showPanel();
      showListError(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function updateStatus(booking, status) {
    if (status === 'cancelled') {
      const confirmed = window.confirm(
        `Cancelar a reserva de ${booking.name} às ${booking.time}? O horário volta a ficar livre.`,
      );
      if (!confirmed) return;
    }
    try {
      await api(`/api/admin/bookings/${booking.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await load(state.date);
    } catch (error) {
      showListError(error.message);
    }
  }

  function bindEvents() {
    els.gateForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const token = els.token.value.trim();
      if (!token) {
        els.gateError.textContent = 'Informe o token de acesso.';
        return;
      }
      state.token = token;
      sessionStorage.setItem('barber-admin-token', token);
      els.gateError.textContent = '';
      await load(state.date || state.today || new Date().toISOString().slice(0, 10));
    });

    els.date.addEventListener('change', () => {
      if (els.date.value) load(els.date.value);
    });

    els.prev.addEventListener('click', () => {
      if (state.date) load(addDays(state.date, -1));
    });

    els.next.addEventListener('click', () => {
      if (state.date) load(addDays(state.date, 1));
    });

    els.todayBtn.addEventListener('click', () => {
      if (state.today) load(state.today);
    });

    els.refresh.addEventListener('click', () => {
      if (state.date) load(state.date);
    });

    els.logout.addEventListener('click', () => {
      state.token = '';
      sessionStorage.removeItem('barber-admin-token');
      els.token.value = '';
      showGate();
    });

    els.list.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-action]');
      if (!button) return;
      const row = button.closest('[data-id]');
      const booking = state.bookings.find((item) => item.id === row?.dataset.id);
      if (!booking) return;
      updateStatus(booking, button.dataset.action);
    });
  }

  async function init() {
    bindEvents();
    try {
      const response = await fetch('/api/public', { headers: { accept: 'application/json' } });
      if (response.ok) {
        const publicInfo = await response.json();
        state.today = publicInfo.today;
        state.date = publicInfo.today;
        els.date.value = publicInfo.today;
      }
    } catch {
      /* segue com a data local */
    }

    if (!state.date) state.date = new Date().toISOString().slice(0, 10);
    if (!els.date.value) els.date.value = state.date;

    if (state.token) {
      els.token.value = state.token;
      await load(state.date);
    } else {
      showGate();
    }
  }

  init();
})();
