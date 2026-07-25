function daysInMonth(year, monthIndex) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

function addMonthsClamped(date, amount) {
  const day = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + amount);
  date.setDate(Math.min(day, daysInMonth(date.getFullYear(), date.getMonth())));
}

function addYearsClamped(date, amount) {
  const month = date.getMonth();
  const day = date.getDate();
  date.setDate(1);
  date.setFullYear(date.getFullYear() + amount);
  date.setMonth(month);
  date.setDate(Math.min(day, daysInMonth(date.getFullYear(), month)));
}

function advance(date, task) {
  const amount = Math.max(1, Number(task.rn) || 1);

  if (task.rep === 'wd') {
    do date.setDate(date.getDate() + 1);
    while (date.getDay() === 0 || date.getDay() === 6);
    return;
  }

  if (task.rep === 'wk') {
    date.setDate(date.getDate() + 7);
    return;
  }

  if (task.rep === 'mo') {
    addMonthsClamped(date, 1);
    return;
  }

  if (task.rep === 'yr') {
    addYearsClamped(date, 1);
    return;
  }

  const unit = task.ru || 'd';
  if (unit === 'm') date.setMinutes(date.getMinutes() + amount);
  else if (unit === 'h') date.setHours(date.getHours() + amount);
  else if (unit === 'd') date.setDate(date.getDate() + amount);
  else if (unit === 'w') date.setDate(date.getDate() + amount * 7);
  else if (unit === 'mo') addMonthsClamped(date, amount);
  else if (unit === 'y') addYearsClamped(date, amount);
}

export function computeNextOccurrence(task, reference = new Date()) {
  if (!task?.dt || !task.rep || task.rep === 'none') return null;

  const date = new Date(task.dt);
  const referenceDate = reference instanceof Date ? reference : new Date(reference);
  if (Number.isNaN(date.getTime()) || Number.isNaN(referenceDate.getTime())) return null;

  for (let iteration = 0; iteration < 10000; iteration += 1) {
    advance(date, task);
    if (date > referenceDate) return date;
  }

  return null;
}
