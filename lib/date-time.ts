export const MADRID_TIME_ZONE = 'Europe/Madrid';

export function getTodayInMadrid(now: Date = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: MADRID_TIME_ZONE }).format(now);
}

export function formatDateOnlyInMadrid(value: string, options: Intl.DateTimeFormatOptions = {}) {
  const dateOnly = value.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOnly)) return value;

  const date = new Date(`${dateOnly}T12:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== dateOnly) return value;

  return new Intl.DateTimeFormat('es-ES', {
    ...options,
    timeZone: MADRID_TIME_ZONE,
  }).format(date);
}
