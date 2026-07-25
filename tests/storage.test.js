import test from 'node:test';
import assert from 'node:assert/strict';
import 'fake-indexeddb/auto';
import {
  loadTasksFromDatabase,
  migrateLegacyTasks,
  replaceTasksInDatabase,
} from '../src/storage.js';

function createStorage(values = {}) {
  const data = new Map(Object.entries(values));
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: key => data.delete(key),
  };
}

test('старые задачи мигрируют из localStorage в IndexedDB один раз', async () => {
  const legacy = [{ id: 'legacy-1', name: 'Старая задача', done: false }];
  const storage = createStorage({ mimory_tasks: JSON.stringify(legacy) });

  const migrated = await migrateLegacyTasks(storage);
  assert.deepEqual(migrated, legacy);
  assert.deepEqual(await loadTasksFromDatabase(), legacy);
  assert.equal(storage.getItem('mimory_tasks'), null);
  assert.ok(storage.getItem('mimory_tasks_migrated'));
});

test('полная запись задач заменяет прежнее содержимое', async () => {
  const replacement = [{ id: 'new-1', name: 'Новая задача', done: false }];
  await replaceTasksInDatabase(replacement);
  assert.deepEqual(await loadTasksFromDatabase(), replacement);
});
