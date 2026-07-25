import { computeNextOccurrence } from './recurrence.js';

export function generateTaskId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export function completeTask(tasks, taskId, completedAt = new Date()) {
  const task = tasks.find(item => item.id === taskId);
  if (!task || task.done) return { tasks, changed: false };

  task.done = true;
  task.completedAt = completedAt.toISOString();

  if (task.rep && task.rep !== 'none' && task.dt) {
    const nextDate = computeNextOccurrence(task, completedAt);
    if (nextDate) {
      tasks.push({
        ...task,
        id: generateTaskId(),
        done: false,
        completedAt: null,
        dt: nextDate.toISOString(),
        createdAt: completedAt.toISOString(),
        lastNotifiedFor: null,
      });
    }
  }

  return { tasks, changed: true };
}

export function snoozeTaskById(tasks, taskId, minutes = 10, reference = new Date()) {
  const task = tasks.find(item => item.id === taskId);
  if (!task || task.done) return { tasks, changed: false };

  const nextDate = new Date(reference);
  nextDate.setMinutes(nextDate.getMinutes() + minutes);
  task.dt = nextDate.toISOString();
  task.timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || task.timeZone || 'UTC';
  task.lastNotifiedFor = null;
  return { tasks, changed: true };
}
