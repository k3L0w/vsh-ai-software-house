import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getWorkWindows, timeToMinutes } from './booking.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const STRING_ENV = {
  SHOP_NAME: 'name',
  SHOP_TAGLINE: 'tagline',
  SHOP_PHONE: 'phone',
  SHOP_PHONE_DISPLAY: 'phoneDisplay',
  SHOP_ADDRESS: 'address',
  SHOP_ADDRESS_SHORT: 'addressShort',
  SHOP_INSTAGRAM: 'instagram',
  SHOP_TIMEZONE: 'timeZone',
  OPEN_TIME: 'openTime',
  CLOSE_TIME: 'closeTime',
  LUNCH_START: 'lunchStart',
  LUNCH_END: 'lunchEnd',
};

const NUMBER_ENV = {
  SLOT_MINUTES: 'slotMinutes',
  MIN_LEAD_MINUTES: 'minLeadMinutes',
  MAX_ADVANCE_DAYS: 'maxAdvanceDays',
};

function validateConfig(config) {
  if (typeof config.name !== 'string' || config.name.trim().length < 2) {
    throw new Error('config.name é obrigatório.');
  }
  config.phone = String(config.phone ?? '').replace(/\D/g, '');
  if (!/^\d{10,13}$/.test(config.phone)) {
    throw new Error('config.phone precisa ser um número com DDI/DDD.');
  }
  if (!config.timeZone) config.timeZone = 'America/Sao_Paulo';
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: config.timeZone });
  } catch {
    throw new Error(`config.timeZone inválido: ${config.timeZone}`);
  }

  if (timeToMinutes(config.openTime) === null || timeToMinutes(config.closeTime) === null) {
    throw new Error('openTime/closeTime precisam estar em HH:MM.');
  }
  if (timeToMinutes(config.lunchStart) === null || timeToMinutes(config.lunchEnd) === null) {
    throw new Error('lunchStart/lunchEnd precisam estar em HH:MM.');
  }

  config.workDays = [...new Set((config.workDays ?? []).map(Number))].filter(
    (day) => Number.isInteger(day) && day >= 0 && day <= 6,
  );
  if (config.workDays.length === 0) {
    throw new Error('config.workDays precisa ter ao menos um dia (0=domingo … 6=sábado).');
  }

  const integer = (value, field, min, max) => {
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
      throw new Error(`${field} precisa ser inteiro entre ${min} e ${max}.`);
    }
    return parsed;
  };
  config.slotMinutes = integer(config.slotMinutes, 'slotMinutes', 5, 120);
  config.minLeadMinutes = integer(config.minLeadMinutes, 'minLeadMinutes', 0, 24 * 60);
  config.maxAdvanceDays = integer(config.maxAdvanceDays, 'maxAdvanceDays', 0, 365);

  if (!Array.isArray(config.services) || config.services.length === 0) {
    throw new Error('config.services precisa ter ao menos um serviço.');
  }
  const seen = new Set();
  for (const service of config.services) {
    if (!/^[a-z0-9-]{2,40}$/.test(service.id ?? '')) {
      throw new Error(`Serviço com id inválido: ${service.id}`);
    }
    if (seen.has(service.id)) throw new Error(`Serviço duplicado: ${service.id}`);
    seen.add(service.id);
    if (typeof service.name !== 'string' || service.name.trim() === '') {
      throw new Error(`Serviço ${service.id} sem nome.`);
    }
    service.durationMin = integer(service.durationMin, `services.${service.id}.durationMin`, 5, 480);
    service.price = integer(service.price, `services.${service.id}.price`, 0, 100000);
    service.description = typeof service.description === 'string' ? service.description : '';
    service.image = typeof service.image === 'string' ? service.image : '';
    service.imageAlt = typeof service.imageAlt === 'string' ? service.imageAlt : service.name;
  }

  // Valida as janelas (incluindo o almoço) já na inicialização.
  getWorkWindows(config);
  return config;
}

export function loadConfig(env = process.env) {
  const configFile = env.CONFIG_FILE ? resolve(env.CONFIG_FILE) : join(ROOT, 'config', 'shop.json');
  const config = JSON.parse(readFileSync(configFile, 'utf8'));

  for (const [envKey, configKey] of Object.entries(STRING_ENV)) {
    if (env[envKey] !== undefined && env[envKey] !== '') config[configKey] = env[envKey];
  }
  for (const [envKey, configKey] of Object.entries(NUMBER_ENV)) {
    if (env[envKey] !== undefined && env[envKey] !== '') config[configKey] = Number(env[envKey]);
  }
  if (env.WORK_DAYS) {
    config.workDays = env.WORK_DAYS.split(',').map((day) => Number(day.trim()));
  }

  return validateConfig(config);
}

export function publicConfig(config, today) {
  return {
    name: config.name,
    tagline: config.tagline,
    phone: config.phone,
    phoneDisplay: config.phoneDisplay,
    address: config.address,
    addressShort: config.addressShort,
    instagram: config.instagram,
    timeZone: config.timeZone,
    openTime: config.openTime,
    closeTime: config.closeTime,
    lunchStart: config.lunchStart,
    lunchEnd: config.lunchEnd,
    workDays: config.workDays,
    slotMinutes: config.slotMinutes,
    minLeadMinutes: config.minLeadMinutes,
    maxAdvanceDays: config.maxAdvanceDays,
    today,
    services: config.services.map((service) => ({
      id: service.id,
      name: service.name,
      durationMin: service.durationMin,
      price: service.price,
      description: service.description,
      image: service.image,
      imageAlt: service.imageAlt,
    })),
  };
}

export { ROOT };
