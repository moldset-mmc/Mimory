import test from 'node:test';
import assert from 'node:assert/strict';
import { computeNextOccurrence } from '../src/recurrence.js';

test('месячное повторение ограничивает день концом месяца', () => {
  const task = { dt: new Date(2026, 0, 31, 9).toISOString(), rep: 'mo' };
  const next = computeNextOccurrence(task, new Date(2026, 0, 31, 10));
  assert.equal(next.getMonth(), 1);
  assert.equal(next.getDate(), 28);
  assert.equal(next.getHours(), 9);
});

test('годовое повторение 29 февраля переходит на 28 февраля', () => {
  const task = { dt: new Date(2024, 1, 29, 12).toISOString(), rep: 'yr' };
  const next = computeNextOccurrence(task, new Date(2024, 2, 1));
  assert.equal(next.getFullYear(), 2025);
  assert.equal(next.getMonth(), 1);
  assert.equal(next.getDate(), 28);
});

test('просроченное повторение переносится в будущее', () => {
  const task = { dt: new Date(2026, 0, 1, 8).toISOString(), rep: 'custom', rn: 1, ru: 'd' };
  const reference = new Date(2026, 0, 5, 12);
  const next = computeNextOccurrence(task, reference);
  assert.ok(next > reference);
  assert.equal(next.getHours(), 8);
});

test('будни пропускают субботу и воскресенье', () => {
  const friday = new Date(2026, 6, 24, 9);
  const task = { dt: friday.toISOString(), rep: 'wd' };
  const next = computeNextOccurrence(task, friday);
  assert.equal(next.getDay(), 1);
});
