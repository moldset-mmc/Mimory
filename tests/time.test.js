import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseLocalDateTime,
  toLocalDateInput,
  toLocalTimeInput,
} from '../src/time.js';

test('локальная дата не преобразуется через UTC', () => {
  const localDate = new Date(2026, 0, 2, 0, 30);
  assert.equal(toLocalDateInput(localDate), '2026-01-02');
  assert.equal(toLocalTimeInput(localDate), '00:30');
});

test('локальные поля создают валидный момент времени', () => {
  const value = parseLocalDateTime('2026-07-25', '14:05');
  assert.equal(value.getFullYear(), 2026);
  assert.equal(value.getMonth(), 6);
  assert.equal(value.getDate(), 25);
  assert.equal(value.getHours(), 14);
  assert.equal(value.getMinutes(), 5);
});

test('невозможная дата отклоняется', () => {
  assert.equal(parseLocalDateTime('2026-02-30', '10:00'), null);
  assert.equal(parseLocalDateTime('2026-02-20', '25:00'), null);
});
