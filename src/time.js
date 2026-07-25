export const padTwo = value => String(value).padStart(2, '0');

export function toLocalDateInput(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${padTwo(date.getMonth() + 1)}-${padTwo(date.getDate())}`;
}

export function toLocalTimeInput(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${padTwo(date.getHours())}:${padTwo(date.getMinutes())}`;
}

export function parseLocalDateTime(dateText, timeText = '00:00') {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateText || '')) return null;

  const [year, month, day] = dateText.split('-').map(Number);
  const match = /^(\d{1,2}):(\d{2})$/.exec(timeText || '00:00');
  if (!match) return null;

  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;

  const date = new Date(year, month - 1, day, hour, minute, 0, 0);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day ||
    date.getHours() !== hour ||
    date.getMinutes() !== minute
  ) {
    return null;
  }

  return date;
}

export function localDateKey(value = new Date()) {
  return toLocalDateInput(value);
}

export function isSameLocalDay(left, right) {
  return localDateKey(left) === localDateKey(right);
}

export function currentTimeZone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

export function formatLocalFileDate(value = new Date()) {
  return toLocalDateInput(value);
}

export function addLocalDays(value, amount) {
  const date = value instanceof Date ? new Date(value) : new Date(value);
  date.setDate(date.getDate() + amount);
  return date;
}
