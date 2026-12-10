(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const state = {
    config: null,
    serviceId: null,
    date: null,
    time: null,
    booking: null,
    submitting: false,
    availabilityRequest: 0,
    cache: new Map(),
  };

  const els = {
    header: $('[data-header]'),
    mobileCta: $('#mobile-cta'),
    servicesGrid: $('#services-grid'),
    serviceOptions: $('#service-options'),
    dateStrip: $('#date-strip'),
    dateHint: $('#date-hint'),
    slotsWrap: $('#slots-wrap'),
    form: $('#booking-form'),
    shell: $('#booking-shell'),
    confirmation: $('#confirmation'),
    confirmationCard: $('.confirmation-card'),
    confirmTitle: $('#confirm-title'),
    confirmSub: $('#confirm-sub'),
    confirmDetails: $('#confirm-details'),
    confirmWhats: $('#confirm-whats'),
    confirmIcs: $('#confirm-ics'),
    newBooking: $('#new-booking'),
    submit: $('#submit-btn'),
    banner: $('#form-banner'),
    name: $('#name'),
    phone: $('#phone'),
    notes: $('#notes'),
    consent: $('#consent'),
    website: $('#booking-form input[name="website"]'),
    summaryService: $('#summary-service'),
    summaryDuration: $('#summary-duration'),
    summaryDuration2: $('#summary-duration-2'),
    summaryDate: $('#summary-date'),
    summaryTime: $('#summary-time'),
    summaryTotal: $('#summary-total'),
  };

  const WEEKDAYS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  const WEEKDAYS_SHORT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const MONTHS_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function capitalize(text) {
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
  }

  function currency(value) {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      maximumFractionDigits: 0,
    }).format(value);
  }

  function hm(time) {
    const [hours, minutes] = time.split(':').map(Number);
    return minutes === 0 ? `${hours}h` : `${hours}h${String(minutes).padStart(2, '0')}`;
  }

  function addDays(date, days) {
    const parsed = new Date(`${date}T12:00:00Z`);
    parsed.setUTCDate(parsed.getUTCDate() + days);
    return parsed.toISOString().slice(0, 10);
  }

  function weekday(date) {
    return new Date(`${date}T12:00:00Z`).getUTCDay();
  }

  function longDate(date) {
    const parsed = new Date(`${date}T12:00:00Z`);
    return capitalize(
      new Intl.DateTimeFormat('pt-BR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        timeZone: 'UTC',
      }).format(parsed),
    );
  }

  function workdayLabel(days) {
    const sorted = [...days].sort((a, b) => a - b);
    if (sorted.length === 7) return 'Todos os dias';
    if (sorted.length === 6 && sorted[0] === 1) return 'Seg a sáb';
    if (sorted.length === 5 && sorted[0] === 1 && sorted[4] === 5) return 'Seg a sex';
    return sorted.map((day) => WEEKDAYS_SHORT[day]).join(', ');
  }

  function timeToMinutes(time) {
    const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
    return match ? Number(match[1]) * 60 + Number(match[2]) : null;
  }

  function maskPhone(value) {
    const digits = value.replace(/\D/g, '').slice(0, 11);
    if (!digits) return '';
    if (digits.length <= 2) return `(${digits}`;
    if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    if (digits.length <= 10) {
      return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    }
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }

  function service() {
    return state.config?.services.find((item) => item.id === state.serviceId) ?? null;
  }

  function cacheKey() {
    return `${state.serviceId}:${state.date}`;
  }

  function setFieldError(field, message) {
    const error = $(`#err-${field}`);
    if (error) error.textContent = message;
    const control =
      field === 'consent'
        ? els.consent
        : field === 'serviceId'
          ? els.serviceOptions
          : field === 'date'
            ? els.dateStrip
            : $(`#${field}`);
    control?.setAttribute('aria-invalid', 'true');
  }

  function clearFieldError(field) {
    const error = $(`#err-${field}`);
    if (error) error.textContent = '';
    const control =
      field === 'consent'
        ? els.consent
        : field === 'serviceId'
          ? els.serviceOptions
          : field === 'date'
            ? els.dateStrip
            : $(`#${field}`);
    control?.removeAttribute('aria-invalid');
  }

  function clearErrors() {
    $$('.field-error').forEach((error) => {
      error.textContent = '';
    });
    [els.name, els.phone, els.notes, els.consent, els.serviceOptions, els.dateStrip].forEach((control) => {
      control?.removeAttribute('aria-invalid');
    });
  }

  function showBanner(message) {
    if (!message) {
      els.banner.hidden = true;
      els.banner.textContent = '';
      return;
    }
    els.banner.textContent = message;
    els.banner.hidden = false;
  }

  function hydrateStaticContent() {
    const config = state.config;
    const whatsapp = `https://wa.me/${config.phone}?text=${encodeURIComponent(
      `Olá! Gostaria de agendar um horário na ${config.name}.`,
    )}`;
    $$('[data-whatsapp]').forEach((link) => {
      link.href = whatsapp;
    });

    $('#shop-address').textContent = config.address;
    $('#shop-address-footer').textContent = config.addressShort;
    $('#shop-phone-text').textContent = config.phoneDisplay;
    $('#shop-phone-link').href = `tel:+${config.phone}`;
    $('#shop-instagram-link').textContent = `@${config.instagram}`;
    $('#shop-instagram-link').href = `https://instagram.com/${config.instagram}`;
    $('#shop-map-link').href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(config.address)}`;
    $('#footer-year').textContent = String(new Date().getFullYear());

    const days = workdayLabel(config.workDays);
    $('#shop-hours').textContent = `${days} · ${hm(config.openTime)} às ${hm(config.closeTime)}`;
    $('#shop-lunch').textContent =
      config.lunchStart === config.lunchEnd
        ? 'Atendimento corrido'
        : `Almoço: ${hm(config.lunchStart)} às ${hm(config.lunchEnd)}`;
    $('#date-hint').textContent =
      config.lunchStart === config.lunchEnd
        ? `${days} · ${hm(config.openTime)} às ${hm(config.closeTime)}`
        : `${days} · ${hm(config.openTime)} às ${hm(config.closeTime)} · almoço ${hm(config.lunchStart)} às ${hm(config.lunchEnd)}`;
    const heroSchedule = $('#hero-hours');
    if (heroSchedule) {
      heroSchedule.textContent = `Agenda aberta · ${days}, ${hm(config.openTime)} às ${hm(config.closeTime)}`;
    }
  }

  function renderServices() {
    els.servicesGrid.textContent = '';
    els.serviceOptions.textContent = '';

    state.config.services.forEach((item) => {
      const article = el('article', 'service-card reveal');
      const media = el('div', 'service-media');
      const image = document.createElement('img');
      image.src = item.image;
      image.alt = item.imageAlt;
      image.loading = 'lazy';
      image.width = 800;
      image.height = 600;
      media.append(image, el('span', 'service-duration', `${item.durationMin} min`));

      const body = el('div', 'service-body');
      const titleRow = el('div', 'service-title-row');
      titleRow.append(el('h3', '', item.name), el('span', 'service-price', currency(item.price)));
      const description = el('p', '', item.description);
      const button = el('button', 'btn btn-ghost btn-sm', 'Agendar');
      button.type = 'button';
      button.dataset.bookService = item.id;
      button.setAttribute('aria-label', `Agendar ${item.name}`);
      body.append(titleRow, description, button);
      article.append(media, body);
      els.servicesGrid.append(article);
    });

    state.config.services.forEach((item) => {
      const label = el('label', 'service-option');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'serviceId';
      input.value = item.id;
      label.append(
        input,
        el('span', 'option-name', item.name),
        el('span', 'option-meta', `${item.durationMin} min · ${currency(item.price)}`),
      );
      els.serviceOptions.append(label);
    });

    els.servicesGrid.setAttribute('aria-busy', 'false');
    selectService(state.config.services[0]?.id, { load: false });
  }

  function renderDates() {
    els.dateStrip.textContent = '';
    const total = Math.min(14, state.config.maxAdvanceDays + 1);
    for (let index = 0; index < total; index += 1) {
      const date = addDays(state.config.today, index);
      const parsed = new Date(`${date}T12:00:00Z`);
      const button = el('button', 'date-btn');
      button.type = 'button';
      button.dataset.date = date;
      button.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-label', longDate(date));
      button.disabled = !state.config.workDays.includes(weekday(date));
      button.append(
        el('span', 'date-weekday', WEEKDAYS_SHORT[parsed.getUTCDay()]),
        el('strong', 'date-day', String(parsed.getUTCDate()).padStart(2, '0')),
        el('span', 'date-month', MONTHS_SHORT[parsed.getUTCMonth()]),
      );
      els.dateStrip.append(button);
    }
  }

  function pickInitialDate() {
    const total = Math.min(14, state.config.maxAdvanceDays + 1);
    for (let index = 0; index < total; index += 1) {
      const date = addDays(state.config.today, index);
      if (state.config.workDays.includes(weekday(date))) {
        selectDate(date, { load: false });
        return;
      }
    }
    selectDate(state.config.today, { load: false });
  }

  function selectService(serviceId, options = {}) {
    if (!state.config) return;
    if (!state.config.services.some((item) => item.id === serviceId)) return;
    state.serviceId = serviceId;
    state.time = null;
    const input = $$('input[name="serviceId"]', els.serviceOptions).find((item) => item.value === serviceId);
    if (input) input.checked = true;
    updateSummary();
    if (options.load !== false && state.date) loadAvailability();
  }

  function selectDate(date, options = {}) {
    state.date = date;
    state.time = null;
    $$('.date-btn', els.dateStrip).forEach((button) => {
      const selected = button.dataset.date === date;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    updateSummary();
    if (options.load !== false) loadAvailability();
  }

  function selectTime(time) {
    state.time = time;
    $$('.slot', els.slotsWrap).forEach((button) => {
      const selected = button.dataset.time === time;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    clearFieldError('time');
    updateSummary();
  }

  function updateSummary() {
    const current = service();
    els.summaryService.textContent = current ? current.name : 'Escolha o serviço';
    els.summaryDuration.textContent = current ? `${current.durationMin} min` : '—';
    els.summaryDuration2.textContent = current ? `${current.durationMin} min` : '—';
    els.summaryDate.textContent = state.date ? longDate(state.date) : '—';
    els.summaryTime.textContent = state.time || '—';
    els.summaryTotal.textContent = current ? currency(current.price) : '—';
    if (els.submit) {
      els.submit.disabled = state.submitting || !current || !state.date || !state.time;
    }
  }

  async function fetchAvailability(date, serviceId) {
    const response = await fetch(
      `/api/availability?date=${encodeURIComponent(date)}&serviceId=${encodeURIComponent(serviceId)}`,
      { headers: { accept: 'application/json' } },
    );
    if (!response.ok) throw new Error('Falha ao carregar horários.');
    return response.json();
  }

  function skeleton() {
    const wrap = el('div', 'slots-skeleton');
    wrap.setAttribute('aria-hidden', 'true');
    for (let index = 0; index < 8; index += 1) wrap.append(el('span'));
    return wrap;
  }

  function closedMessage(reason) {
    const messages = {
      invalid: ['Data inválida.', 'Escolha outra data acima.'],
      past: ['Essa data já passou.', 'Escolha uma data a partir de hoje.'],
      advance: ['A agenda ainda não abriu para esse dia.', 'Escolha uma data mais próxima.'],
      day_off: ['Não atendemos nesse dia.', 'Escolha de segunda a sábado.'],
    };
    return messages[reason] ?? ['Sem horários neste dia.', 'Escolha outra data acima.'];
  }

  function createSlotButton(slot) {
    const button = el('button', 'slot', slot.time);
    button.type = 'button';
    button.dataset.time = slot.time;
    button.setAttribute('aria-pressed', String(state.time === slot.time));
    if (!slot.available) {
      button.disabled = true;
      button.classList.add('is-taken');
      button.title = slot.reason === 'booked' ? 'Já reservado' : 'Horário indisponível';
    }
    if (state.time === slot.time) button.classList.add('is-selected');
    return button;
  }

  function renderSlots(data) {
    els.slotsWrap.textContent = '';
    if (data.closed) {
      const [title, hint] = closedMessage(data.reason);
      const empty = el('div', 'slots-empty');
      empty.append(el('strong', '', title), el('span', '', hint));
      els.slotsWrap.append(empty);
      return;
    }
    if (!data.slots.length) {
      const empty = el('div', 'slots-empty');
      empty.append(el('strong', '', 'Sem horários neste dia.'), el('span', '', 'Escolha outra data acima.'));
      els.slotsWrap.append(empty);
      return;
    }

    if (!data.slots.some((slot) => slot.available)) {
      const empty = el('div', 'slots-empty');
      empty.append(
        el('strong', '', 'Agenda cheia neste dia.'),
        el('span', '', 'Escolha outra data ou tente novamente mais tarde.'),
      );
      els.slotsWrap.append(empty);
    }

    const splitAt = timeToMinutes(state.config.lunchStart) ?? 12 * 60;
    const groups = [
      ['Manhã', data.slots.filter((slot) => timeToMinutes(slot.time) < splitAt)],
      ['Tarde', data.slots.filter((slot) => timeToMinutes(slot.time) >= splitAt)],
    ];
    for (const [label, slots] of groups) {
      if (!slots.length) continue;
      const wrap = el('div', 'slots-group');
      wrap.append(el('p', 'slots-group-head', label));
      const grid = el('div', 'slots-grid');
      slots.forEach((slot) => grid.append(createSlotButton(slot)));
      wrap.append(grid);
      els.slotsWrap.append(wrap);
    }
  }

  async function loadAvailability() {
    if (!state.serviceId || !state.date) return;
    const key = cacheKey();
    const requestId = (state.availabilityRequest += 1);
    clearFieldError('time');

    if (state.cache.has(key)) {
      renderSlots(state.cache.get(key));
      return;
    }

    els.slotsWrap.setAttribute('aria-busy', 'true');
    els.slotsWrap.textContent = '';
    els.slotsWrap.append(skeleton());

    try {
      const data = await fetchAvailability(state.date, state.serviceId);
      if (requestId !== state.availabilityRequest) return;
      state.cache.set(key, data);
      renderSlots(data);
    } catch {
      if (requestId !== state.availabilityRequest) return;
      els.slotsWrap.textContent = '';
      const empty = el('div', 'slots-empty');
      empty.append(
        el('strong', '', 'Não foi possível carregar a agenda.'),
        el('span', '', 'Recarregue a página ou chame no WhatsApp.'),
      );
      els.slotsWrap.append(empty);
    } finally {
      if (requestId === state.availabilityRequest) {
        els.slotsWrap.setAttribute('aria-busy', 'false');
      }
    }
  }

  async function ensureInitialAvailability() {
    const limit = Math.min(10, state.config.maxAdvanceDays + 1);
    let date = state.date;
    for (let index = 0; index < limit; index += 1) {
      const key = `${state.serviceId}:${date}`;
      if (!state.cache.has(key)) {
        try {
          state.cache.set(key, await fetchAvailability(date, state.serviceId));
        } catch {
          break;
        }
      }
      const data = state.cache.get(key);
      if (data?.slots?.some((slot) => slot.available)) {
        if (date !== state.date) selectDate(date);
        else renderSlots(data);
        return;
      }
      date = addDays(date, 1);
    }
    const current = state.cache.get(cacheKey());
    if (current) renderSlots(current);
  }

  function validateClient() {
    const errors = {};
    if (els.name.value.trim().length < 2) errors.name = 'Informe seu nome completo.';
    if (!/^\d{10,11}$/.test(els.phone.value.replace(/\D/g, ''))) {
      errors.phone = 'Informe um WhatsApp válido com DDD.';
    }
    if (!state.serviceId) errors.serviceId = 'Escolha um serviço.';
    if (!state.date) errors.date = 'Escolha uma data.';
    if (!state.time) errors.time = 'Escolha um horário.';
    if (!els.consent.checked) errors.consent = 'É preciso autorizar o contato para reservar.';
    return errors;
  }

  function showErrors(errors) {
    clearErrors();
    let firstControl = null;
    for (const [field, message] of Object.entries(errors)) {
      setFieldError(field, message);
      if (firstControl) continue;
      if (field === 'name' || field === 'phone' || field === 'notes') firstControl = $(`#${field}`);
      else if (field === 'consent') firstControl = els.consent;
      else if (field === 'serviceId') firstControl = $('input[name="serviceId"]', els.serviceOptions);
      else if (field === 'date') firstControl = $('.date-btn', els.dateStrip);
      else if (field === 'time') firstControl = $('.slot:not(:disabled)', els.slotsWrap);
    }
    firstControl?.focus({ preventScroll: false });
  }

  function showConfirmation({ booking, whatsappUrl, calendarUrl }) {
    state.booking = booking;
    state.cache.delete(cacheKey());

    const firstName = booking.name.split(' ')[0];
    els.confirmTitle.textContent = `Horário reservado, ${firstName}!`;
    els.confirmSub.textContent =
      'Anotamos seu horário. Envie a confirmação no WhatsApp para a barbearia saber que você vem.';

    const details = [
      ['Serviço', `${booking.serviceName} · ${currency(booking.price)}`],
      ['Data', longDate(booking.date)],
      ['Horário', `${booking.time} · ${booking.durationMin} min`],
      ['Código', booking.code],
    ];
    els.confirmDetails.textContent = '';
    details.forEach(([label, value]) => {
      const row = el('div');
      row.append(el('dt', '', label), el('dd', '', value));
      els.confirmDetails.append(row);
    });

    els.confirmWhats.href = whatsappUrl;
    els.confirmIcs.href = calendarUrl;
    els.shell.hidden = true;
    els.confirmation.hidden = false;
    requestAnimationFrame(() => {
      els.confirmationCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  function resetBooking() {
    state.time = null;
    state.booking = null;
    els.form.reset();
    clearErrors();
    showBanner('');
    els.shell.hidden = false;
    els.confirmation.hidden = true;
    state.cache.delete(cacheKey());
    updateSummary();
    loadAvailability();
    $('#agendar').scrollIntoView({ behavior: 'smooth', block: 'start' });
    $('input[name="serviceId"]', els.serviceOptions)?.focus({ preventScroll: true });
  }

  async function submitBooking(event) {
    event.preventDefault();
    if (state.submitting) return;
    showBanner('');
    clearErrors();

    const errors = validateClient();
    if (Object.keys(errors).length > 0) {
      showErrors(errors);
      return;
    }

    state.submitting = true;
    els.submit.disabled = true;
    els.submit.textContent = 'Confirmando…';

    const payload = {
      name: els.name.value.trim(),
      phone: els.phone.value,
      serviceId: state.serviceId,
      date: state.date,
      time: state.time,
      notes: els.notes.value,
      consent: els.consent.checked,
      website: els.website?.value ?? '',
    };

    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (response.status === 409) {
          state.time = null;
          state.cache.delete(cacheKey());
          showBanner(data.error || 'Esse horário acabou de ser reservado. Escolha outro.');
          updateSummary();
          await loadAvailability();
          els.slotsWrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }
        if (data.errors) showErrors(data.errors);
        showBanner(data.error || 'Não foi possível concluir a reserva. Tente novamente.');
        return;
      }

      showConfirmation(data);
    } catch {
      showBanner('Sem conexão com o servidor. Verifique sua internet e tente novamente.');
    } finally {
      state.submitting = false;
      els.submit.textContent = 'Confirmar agendamento';
      updateSummary();
    }
  }

  function bindEvents() {
    document.addEventListener('click', (event) => {
      const button = event.target.closest('[data-book-service]');
      if (!button) return;
      selectService(button.dataset.bookService);
      $('#agendar').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    els.serviceOptions.addEventListener('change', (event) => {
      if (event.target.name === 'serviceId') {
        selectService(event.target.value);
        clearFieldError('serviceId');
      }
    });

    els.dateStrip.addEventListener('click', (event) => {
      const button = event.target.closest('.date-btn');
      if (!button || button.disabled) return;
      selectDate(button.dataset.date);
      clearFieldError('date');
    });

    els.slotsWrap.addEventListener('click', (event) => {
      const button = event.target.closest('.slot');
      if (!button || button.disabled) return;
      selectTime(button.dataset.time);
    });

    els.phone.addEventListener('input', () => {
      els.phone.value = maskPhone(els.phone.value);
      if ($('#err-phone').textContent) clearFieldError('phone');
    });

    els.name.addEventListener('input', () => {
      if ($('#err-name').textContent) clearFieldError('name');
    });

    els.consent.addEventListener('change', () => {
      if ($('#err-consent').textContent) clearFieldError('consent');
    });

    els.form.addEventListener('submit', submitBooking);
    els.newBooking.addEventListener('click', resetBooking);

    let ticking = false;
    window.addEventListener(
      'scroll',
      () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          els.header.classList.toggle('is-scrolled', window.scrollY > 24);
          ticking = false;
        });
      },
      { passive: true },
    );
    els.header.classList.toggle('is-scrolled', window.scrollY > 24);
  }

  function setupObservers() {
    const revealTargets = $$('.reveal');
    if ('IntersectionObserver' in window) {
      const revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
      );
      revealTargets.forEach((target) => revealObserver.observe(target));

      const hero = $('.hero');
      if (hero) {
        const heroObserver = new IntersectionObserver(
          ([entry]) => {
            els.mobileCta.classList.toggle('is-visible', !entry.isIntersecting);
          },
          { threshold: 0.05 },
        );
        heroObserver.observe(hero);
      }
    } else {
      revealTargets.forEach((target) => target.classList.add('is-visible'));
      els.mobileCta.classList.add('is-visible');
    }
  }

  function disableBooking(message) {
    els.servicesGrid.setAttribute('aria-busy', 'false');
    els.slotsWrap.textContent = '';
    const empty = el('div', 'slots-empty');
    empty.append(el('strong', '', 'Agenda indisponível.'), el('span', '', message));
    els.slotsWrap.append(empty);
    showBanner(message);
    els.submit.disabled = true;
  }

  async function init() {
    bindEvents();
    try {
      const response = await fetch('/api/public', { headers: { accept: 'application/json' } });
      if (!response.ok) throw new Error('Falha ao carregar a configuração.');
      state.config = await response.json();
    } catch {
      disableBooking('Não foi possível carregar a agenda. Recarregue a página.');
      return;
    }

    hydrateStaticContent();
    renderServices();
    renderDates();
    pickInitialDate();
    await loadAvailability();
    await ensureInitialAvailability();
    updateSummary();
    setupObservers();
  }

  init();
})();
