import test from 'node:test';
import assert from 'node:assert/strict';
import { parseVoiceText } from '../src/voice-parser.js';

const schedule = { mor: '07:30', lun: '13:00', eve: '19:00', nit: '00:30' };

test('русская команда разбирает завтра и точное время', () => {
  const result = parseVoiceText('Напомни позвонить врачу завтра в 14:30', {
    lang: 'ru',
    schedule,
    now: new Date(2026, 6, 20, 10),
  });
  assert.equal(result.name, 'позвонить врачу');
  assert.equal(result.date.getDate(), 21);
  assert.equal(result.date.getHours(), 14);
  assert.equal(result.date.getMinutes(), 30);
});

test('румынская команда разбирает mâine и точное время', () => {
  const result = parseVoiceText('Amintește-mi să sun medicul mâine la 14:30', {
    lang: 'ro',
    schedule,
    now: new Date(2026, 6, 20, 10),
  });
  assert.equal(result.name, 'să sun medicul');
  assert.equal(result.date.getDate(), 21);
  assert.equal(result.date.getHours(), 14);
  assert.equal(result.date.getMinutes(), 30);
});

test('румынская относительная команда понимает часы и минуты', () => {
  const result = parseVoiceText('Reamintește-mi ședința peste 2 ore și 15 minute', {
    lang: 'ro',
    schedule,
    now: new Date(2026, 6, 20, 10),
  });
  assert.equal(result.name, 'ședința');
  assert.equal(result.date.getHours(), 12);
  assert.equal(result.date.getMinutes(), 15);
});

test('румынский день недели и часть дня используют расписание', () => {
  const result = parseVoiceText('Adu-mi aminte raportul vineri seara', {
    lang: 'ro',
    schedule,
    now: new Date(2026, 6, 20, 10),
  });
  assert.equal(result.name, 'raportul');
  assert.equal(result.date.getDay(), 5);
  assert.equal(result.date.getHours(), 19);
});
