// Minimal promise-based IndexedDB wrapper — no dependency, this is the
// one place in the app that must keep working with zero network and a
// small bundle. Two stores:
//   - sets: a full downloaded question set (questions + options, no
//     correct answers — those stay server-only, see submit_attempt).
//   - pendingAttempts: attempts completed while offline, queued for
//     real server-side grading once connectivity returns.

const DB_NAME = "loksewaplus-offline";
const DB_VERSION = 1;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("sets")) {
        db.createObjectStore("sets", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("pendingAttempts")) {
        db.createObjectStore("pendingAttempts", { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function isSupported() {
  return typeof indexedDB !== "undefined";
}

async function runRequest<T>(
  storeName: "sets" | "pendingAttempts",
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest,
): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const req = fn(tx.objectStore(storeName));
    tx.oncomplete = () => {
      db.close();
      resolve(req.result as T);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function idbGet<T>(store: "sets" | "pendingAttempts", key: string): Promise<T | undefined> {
  if (!isSupported()) return undefined;
  return runRequest<T | undefined>(store, "readonly", (s) => s.get(key));
}

export async function idbGetAll<T>(store: "sets" | "pendingAttempts"): Promise<T[]> {
  if (!isSupported()) return [];
  return runRequest<T[]>(store, "readonly", (s) => s.getAll());
}

export async function idbPut(store: "sets" | "pendingAttempts", value: unknown): Promise<void> {
  if (!isSupported()) return;
  await runRequest(store, "readwrite", (s) => s.put(value));
}

export async function idbDelete(store: "sets" | "pendingAttempts", key: string): Promise<void> {
  if (!isSupported()) return;
  await runRequest(store, "readwrite", (s) => s.delete(key));
}
