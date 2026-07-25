import { createNotificationOptions, getDueTasks, markTaskNotified } from './reminders.js';
import { loadTasksFromDatabase, replaceTasksInDatabase } from './storage.js';
import { completeTask, snoozeTaskById } from './task-actions.js';

const CACHE = 'mimory-v2.1.0';
const FALLBACK_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './src/app.js',
  './src/time.js',
  './src/recurrence.js',
  './src/reminders.js',
  './src/storage.js',
  './src/task-actions.js',
  './src/voice-parser.js',
];
const injectedManifest = self.__WB_MANIFEST;
const BUILD_ASSETS = Array.isArray(injectedManifest)
  ? injectedManifest.map(entry => entry.url)
  : FALLBACK_ASSETS;

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(BUILD_ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;

  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put('./index.html', copy));
          return response;
        })
        .catch(() => caches.match('./index.html')),
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then(cached => {
      const refresh = fetch(event.request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then(cache => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || refresh;
    }),
  );
});

self.addEventListener('sync', event => {
  if (event.tag === 'check-reminders') event.waitUntil(checkReminders());
});

self.addEventListener('periodicsync', event => {
  if (event.tag === 'check-reminders') event.waitUntil(checkReminders());
});

self.addEventListener('message', event => {
  if (event.data?.type === 'tasks-updated') event.waitUntil(checkReminders());
  if (event.data?.type === 'skip-waiting') self.skipWaiting();
});

self.addEventListener('push', event => {
  event.waitUntil(handlePush(event));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(handleNotificationClick(event));
});

async function handlePush(event) {
  let payload = {};
  try {
    payload = event.data?.json() || {};
  } catch {
    payload = { body: event.data?.text() || '' };
  }

  let task = null;
  if (payload.taskId) {
    const tasks = await loadTasksFromDatabase();
    task = tasks.find(item => item.id === payload.taskId) || null;
  }

  const notificationTask = task || {
    id: payload.taskId || `push-${Date.now()}`,
    name: payload.title || 'Mimory',
    dt: payload.dueAt || null,
  };
  const title = payload.title || `Mimory — ${notificationTask.name}`;
  const options = createNotificationOptions(notificationTask, {
    lang: payload.lang,
    body: payload.body,
    requireInteraction: payload.requireInteraction,
  });
  await self.registration.showNotification(title, options);
}

async function checkReminders() {
  const tasks = await loadTasksFromDatabase();
  const dueTasks = getDueTasks(tasks, new Date(), { beforeMs: 15 * 60_000, afterMs: 60_000 });
  if (!dueTasks.length) return;

  for (const task of dueTasks) {
    await self.registration.showNotification(
      `Mimory — ${task.name}`,
      createNotificationOptions(task, {
        lang: task.lang,
        requireInteraction: true,
      }),
    );
    markTaskNotified(task);
  }

  await replaceTasksInDatabase(tasks);
}

async function handleNotificationClick(event) {
  const taskId = event.notification.data?.taskId;
  const action = event.action;
  const isTaskAction = taskId && (action === 'done' || action === 'snooze');

  if (isTaskAction) {
    const tasks = await loadTasksFromDatabase();
    const result = action === 'done'
      ? completeTask(tasks, taskId)
      : snoozeTaskById(tasks, taskId, 10);
    if (result.changed) await replaceTasksInDatabase(tasks);
  }

  const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  const target = windows[0];
  if (isTaskAction) {
    if (target) {
      target.postMessage({ type: 'tasks-updated', taskId, silent: true });
    }
    return;
  }

  if (target) {
    await target.focus();
    target.postMessage({
      type: 'tasks-updated',
      taskId,
      silent: false,
    });
    return;
  }

  const url = taskId
    ? `./?taskId=${encodeURIComponent(taskId)}`
    : event.notification.data?.url || './';
  await self.clients.openWindow(url);
}
