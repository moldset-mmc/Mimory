const LANGUAGE_RULES = {
  ru: {
    prefix: /^(?:напомни|напоминание|напомнить)\s*/iu,
    hoursAndMinutes: /через\s+(\d+)\s*(?:часов?|часа|ч\.?)\s+(?:и\s+)?(\d+)\s*(?:минут[уы]?|мин)/iu,
    minutes: /через\s+(\d+)\s*(?:минут[уы]?|мин)/iu,
    hours: /через\s+(\d+)\s*(?:часов?|часа|ч\.?)/iu,
    days: /через\s+(\d+)\s*(?:дней?|дня?|д\.)/iu,
    tomorrow: /завтра/iu,
    dayAfter: /послезавтра/iu,
    weekday: /(понедельник|вторник|сред[ау]|четверг|пятниц[ау]|суббот[ау]|воскресенье)/iu,
    weekdays: {
      понедельник: 1, вторник: 2, среда: 3, среду: 3, четверг: 4,
      пятница: 5, пятницу: 5, суббота: 6, субботу: 6, воскресенье: 0,
    },
    atTime: /в\s+(?:\b|)(\d{1,2})(?::|\.)(\d{2})/iu,
    dayparts: [
      [/утром?/iu, 'mor'],
      [/(?:в\s+)?обед/iu, 'lun'],
      [/вечером?/iu, 'eve'],
      [/ночью?/iu, 'nit'],
    ],
  },
  ro: {
    prefix: /^(?:amintește-mi|aminteşte-mi|aminteste-mi|reamintește-mi|reaminteşte-mi|reaminteste-mi|adu-mi\s+aminte|memento)\s*/iu,
    hoursAndMinutes: /(?:peste|în)\s+(\d+)\s*(?:ore?|ceasuri?)\s+(?:și|şi|si)?\s*(\d+)\s*(?:minute?|min)/iu,
    minutes: /(?:peste|în)\s+(\d+)\s*(?:minute?|min)/iu,
    hours: /(?:peste|în)\s+(\d+)\s*(?:ore?|ceasuri?)/iu,
    days: /(?:peste|în)\s+(\d+)\s*(?:zile?|zi)/iu,
    tomorrow: /m[âa]ine/iu,
    dayAfter: /poim[âa]ine/iu,
    weekday: /(luni|mar[țţt]i|miercuri|joi|vineri|s[âa]mb[ăa]t[ăa]|duminic[ăa])/iu,
    weekdays: {
      luni: 1, marti: 2, marți: 2, marţi: 2, miercuri: 3, joi: 4,
      vineri: 5, sambata: 6, sâmbătă: 6, duminica: 0, duminică: 0,
    },
    atTime: /la\s+(?:ora\s+)?(\d{1,2})(?:(?::|\.)?(\d{2}))?/iu,
    dayparts: [
      [/(?:de\s+)?diminea[țţt][ăa]/iu, 'mor'],
      [/(?:la\s+)?pr[âa]nz/iu, 'lun'],
      [/(?:disear[ăa]|seara)/iu, 'eve'],
      [/(?:la\s+)?noapte/iu, 'nit'],
    ],
  },
};

function stripPattern(text, pattern) {
  return text.replace(pattern, ' ').replace(/\s{2,}/g, ' ').trim();
}

function normalizedWeekday(value) {
  return value.toLocaleLowerCase('ro-RO').normalize('NFD').replace(/\p{Diacritic}/gu, '');
}

export function parseVoiceText(rawText, options = {}) {
  const lang = options.lang === 'ro' ? 'ro' : 'ru';
  const rules = LANGUAGE_RULES[lang];
  const schedule = options.schedule || {};
  const base = options.now ? new Date(options.now) : new Date();
  const text = String(rawText || '').trim();
  let name = stripPattern(text, rules.prefix);
  let date = null;

  const hoursAndMinutes = text.match(rules.hoursAndMinutes);
  const minutes = text.match(rules.minutes);
  const hours = text.match(rules.hours);
  const days = text.match(rules.days);
  const tomorrow = text.match(rules.tomorrow);
  const dayAfter = text.match(rules.dayAfter);
  const weekday = text.match(rules.weekday);
  const atTime = text.match(rules.atTime);
  const daypart = rules.dayparts.find(([pattern]) => pattern.test(text));

  if (hoursAndMinutes) {
    date = new Date(base);
    date.setHours(date.getHours() + Number(hoursAndMinutes[1]));
    date.setMinutes(date.getMinutes() + Number(hoursAndMinutes[2]));
  } else if (minutes) {
    date = new Date(base);
    date.setMinutes(date.getMinutes() + Number(minutes[1]));
  } else if (hours) {
    date = new Date(base);
    date.setHours(date.getHours() + Number(hours[1]));
  } else if (days) {
    date = new Date(base);
    date.setDate(date.getDate() + Number(days[1]));
  } else if (dayAfter) {
    date = new Date(base);
    date.setDate(date.getDate() + 2);
  } else if (tomorrow) {
    date = new Date(base);
    date.setDate(date.getDate() + 1);
  } else if (weekday) {
    const key = normalizedWeekday(weekday[1]);
    const target = rules.weekdays[key] ?? rules.weekdays[weekday[1].toLocaleLowerCase()] ?? 1;
    date = new Date(base);
    let difference = target - date.getDay();
    if (difference <= 0) difference += 7;
    date.setDate(date.getDate() + difference);
  }

  if (date && daypart) {
    const defaultTimes = { mor: '07:30', lun: '13:00', eve: '19:00', nit: '00:30' };
    const key = daypart[1];
    const [hour, minute] = (schedule[key] || defaultTimes[key]).split(':').map(Number);
    date.setHours(hour, minute, 0, 0);
  }

  if (atTime) {
    if (!date) date = new Date(base);
    const hour = Number(atTime[1]);
    const minute = Number(atTime[2] || 0);
    if (hour <= 23 && minute <= 59) {
      date.setHours(hour, minute, 0, 0);
      if (date < base && !tomorrow && !dayAfter && !weekday) date.setDate(date.getDate() + 1);
    }
  }

  [
    rules.hoursAndMinutes, rules.minutes, rules.hours, rules.days,
    rules.dayAfter, rules.tomorrow, rules.weekday, rules.atTime,
    ...rules.dayparts.map(([pattern]) => pattern),
  ].forEach(pattern => { name = stripPattern(name, pattern); });

  name = name.replace(/^[,.\s]+|[,.\s]+$/g, '').trim() || text;
  return { name, date };
}
