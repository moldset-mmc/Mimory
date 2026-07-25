import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createNotificationOptions,
  getDueTasks,
  markTaskNotified,
} from '../src/reminders.js';

test('уведомление всегда содержит taskId', () => {
  const task = { id: 'task-42', name: 'Проверить', dt: '2026-07-25T12:00:00.000Z' };
  const options = createNotificationOptions(task, { lang: 'ru' });
  assert.equal(options.data.taskId, 'task-42');
  assert.match(options.data.url, /taskId=task-42/);
});

test('выбираются только наступившие и ещё не показанные задачи', () => {
  const now = new Date('2026-07-25T12:00:00.000Z');
  const tasks = [
    { id: 'due', dt: '2026-07-25T11:59:30.000Z', done: false },
    { id: 'future', dt: '2026-07-25T13:00:00.000Z', done: false },
    { id: 'done', dt: '2026-07-25T12:00:00.000Z', done: true },
  ];
  assert.deepEqual(getDueTasks(tasks, now).map(task => task.id), ['due']);
  markTaskNotified(tasks[0], now);
  assert.deepEqual(getDueTasks(tasks, now), []);
});
