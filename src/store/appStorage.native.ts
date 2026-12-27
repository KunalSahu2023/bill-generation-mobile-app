import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SQLite from 'expo-sqlite';
import type { StateStorage } from 'zustand/middleware';

let database: Promise<SQLite.SQLiteDatabase> | undefined;
function openDatabase() {
  if (!database) {
    database = SQLite.openDatabaseAsync('gramconnect-bills.db').then(async db => {
      await db.execAsync('CREATE TABLE IF NOT EXISTS app_state (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL)');
      return db;
    }).catch(error => { database = undefined; throw error; });
  }
  return database;
}

// Serialize writes so rapid changes cannot be saved out of order.
let pending: Promise<unknown> = Promise.resolve();
function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const result = pending.then(task);
  pending = result.catch(() => {});
  return result;
}

const appStorage: StateStorage = {
  getItem: key => enqueue(async () => {
    const db = await openDatabase();
    const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM app_state WHERE key = ?', key);
    if (row) return row.value;
    const legacy = await AsyncStorage.getItem(key);
    if (legacy !== null) {
      await db.runAsync('INSERT OR REPLACE INTO app_state (key, value) VALUES (?, ?)', key, legacy);
      await AsyncStorage.removeItem(key);
    }
    return legacy;
  }),
  setItem: (key, value) => enqueue(async () => {
    const db = await openDatabase();
    await db.runAsync('INSERT OR REPLACE INTO app_state (key, value) VALUES (?, ?)', key, value);
  }),
  removeItem: key => enqueue(async () => {
    const db = await openDatabase();
    await db.runAsync('DELETE FROM app_state WHERE key = ?', key);
    await AsyncStorage.removeItem(key);
  }),
};
export default appStorage;
