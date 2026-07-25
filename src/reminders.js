export function getDueTasks(tasks, reference = new Date(), options = {}) {
  const now = reference instanceof Date ? reference : new Date(reference);
  const beforeMs = options.beforeMs ?? 60_000;
  const afterMs = options.afterMs ?? 30_000;

  return tasks.filter(task => {
    if (!task?.id || task.done || !task.dt || task.lastNotifiedFor === task.dt) return false;
    const dueAt = new Date(task.dt);
    if (Number.isNaN(dueAt.getTime())) return false;
    const diff = dueAt - now;
    return diff >= -beforeMs && diff <= afterMs;
  });
}

export function createNotificationOptions(task, options = {}) {
  const lang = options.lang === 'ro' ? 'ro' : 'ru';
  return {
    body: options.body || (lang === 'ro' ? 'Apasă pentru a deschide sarcina' : 'Нажмите, чтобы открыть задачу'),
    icon: './icon-192.png',
    badge: './icon-192.png',
    tag: `mimory-task-${task.id}`,
    renotify: false,
    requireInteraction: Boolean(options.requireInteraction),
    data: {
      taskId: task.id,
      dueAt: task.dt,
      url: `./?taskId=${encodeURIComponent(task.id)}`,
    },
    actions: [
      { action: 'done', title: lang === 'ro' ? '✅ Efectuat' : '✅ Выполнено' },
      { action: 'snooze', title: lang === 'ro' ? '⏰ Mai târziu' : '⏰ Позже' },
    ],
  };
}

export function markTaskNotified(task, notifiedAt = new Date()) {
  task.lastNotifiedFor = task.dt;
  task.lastNotifiedAt = notifiedAt.toISOString();
  return task;
}
