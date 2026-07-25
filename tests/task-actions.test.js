import test from 'node:test';
import assert from 'node:assert/strict';
import { completeTask, snoozeTaskById } from '../src/task-actions.js';

test('выполнение повторяющейся задачи создаёт следующее срабатывание', () => {
  const tasks = [{
    id: 'daily',
    name: 'Отчёт',
    dt: '2026-07-24T08:00:00.000Z',
    rep: 'custom',
    rn: 1,
    ru: 'd',
    done: false,
  }];
  const result = completeTask(tasks, 'daily', new Date('2026-07-25T12:00:00.000Z'));
  assert.equal(result.changed, true);
  assert.equal(tasks[0].done, true);
  assert.equal(tasks.length, 2);
  assert.ok(new Date(tasks[1].dt) > new Date('2026-07-25T12:00:00.000Z'));
});

test('перенос очищает отметку уже показанного срока', () => {
  const tasks = [{
    id: 'one',
    dt: '2026-07-25T12:00:00.000Z',
    lastNotifiedFor: '2026-07-25T12:00:00.000Z',
    done: false,
  }];
  const result = snoozeTaskById(tasks, 'one', 10, new Date('2026-07-25T12:00:00.000Z'));
  assert.equal(result.changed, true);
  assert.equal(tasks[0].dt, '2026-07-25T12:10:00.000Z');
  assert.equal(tasks[0].lastNotifiedFor, null);
});
