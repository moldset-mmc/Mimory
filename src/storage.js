const DB_NAME = 'mimory';
const DB_VERSION = 1;
const TASK_STORE = 'tasks';

function requestToPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function transactionDone(transaction) {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error || new Error('IndexedDB transaction aborted'));
  });
}

export function openMimoryDatabase() {
  if (!globalThis.indexedDB) return Promise.reject(new Error('IndexedDB is unavailable'));

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(TASK_STORE)) {
        const store = database.createObjectStore(TASK_STORE, { keyPath: 'id' });
        store.createIndex('dueAt', 'dt', { unique: false });
        store.createIndex('done', 'done', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadTasksFromDatabase() {
  const database = await openMimoryDatabase();
  try {
    const transaction = database.transaction(TASK_STORE, 'readonly');
    return await requestToPromise(transaction.objectStore(TASK_STORE).getAll());
  } finally {
    database.close();
  }
}

export async function replaceTasksInDatabase(tasks) {
  const database = await openMimoryDatabase();
  try {
    const transaction = database.transaction(TASK_STORE, 'readwrite');
    const store = transaction.objectStore(TASK_STORE);
    store.clear();
    tasks.forEach(task => store.put(task));
    await transactionDone(transaction);
  } finally {
    database.close();
  }
}

export async function migrateLegacyTasks(storage = globalThis.localStorage) {
  const existing = await loadTasksFromDatabase();
  if (existing.length || !storage) return existing;

  let legacyTasks = [];
  try {
    legacyTasks = JSON.parse(storage.getItem('mimory_tasks') || '[]');
  } catch {
    legacyTasks = [];
  }

  if (!Array.isArray(legacyTasks) || !legacyTasks.length) return [];
  await replaceTasksInDatabase(legacyTasks);
  storage.removeItem('mimory_tasks');
  storage.setItem('mimory_tasks_migrated', new Date().toISOString());
  return legacyTasks;
}
