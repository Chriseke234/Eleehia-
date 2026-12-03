/**
 * Eleehia Offline Cache & Mutation Outbox (Native IndexedDB — Zero Fragile Dependencies)
 *
 * - Caches the signed-in user's health snapshot for offline viewing.
 * - Queues offline writes (records, appointments, check-ins) in an outbox
 *   and replays them automatically when the device reconnects.
 * - Automatically wipes ALL local health data on Sign Out for device privacy.
 */

const DB_NAME = "eleehia-offline-sync-v1";
const DB_VERSION = 1;
const CACHE_STORE = "snapshots";
const OUTBOX_STORE = "outbox";

export interface QueuedMutation {
  id: string;
  endpoint: string;
  method: "POST" | "PATCH";
  payload: Record<string, unknown>;
  createdAt: string;
}

function openSyncDb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(CACHE_STORE)) {
        db.createObjectStore(CACHE_STORE, { keyPath: "key" });
      }
      if (!db.objectStoreNames.contains(OUTBOX_STORE)) {
        db.createObjectStore(OUTBOX_STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveOfflineSnapshot(
  key: string,
  data: unknown
): Promise<void> {
  const db = await openSyncDb();
  if (!db) return;
  return new Promise((resolve, reject) => {
    const tx = db.transaction(CACHE_STORE, "readwrite");
    tx.objectStore(CACHE_STORE).put({
      key,
      data,
      savedAt: new Date().toISOString(),
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function readOfflineSnapshot<T>(key: string): Promise<T | null> {
  const db = await openSyncDb();
  if (!db) return null;
  return new Promise((resolve, reject) => {
    const tx = db.transaction(CACHE_STORE, "readonly");
    const req = tx.objectStore(CACHE_STORE).get(key);
    req.onsuccess = () => {
      const row = req.result as { data?: T } | undefined;
      resolve(row?.data ?? null);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function enqueueOfflineMutation(
  endpoint: string,
  payload: Record<string, unknown>,
  method: "POST" | "PATCH" = "POST"
): Promise<QueuedMutation> {
  const mutation: QueuedMutation = {
    id: `mut-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    endpoint,
    method,
    payload,
    createdAt: new Date().toISOString(),
  };

  const db = await openSyncDb();
  if (!db) return mutation;

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(OUTBOX_STORE, "readwrite");
    tx.objectStore(OUTBOX_STORE).put(mutation);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  return mutation;
}

export async function getPendingMutations(): Promise<QueuedMutation[]> {
  const db = await openSyncDb();
  if (!db) return [];
  return new Promise((resolve, reject) => {
    const tx = db.transaction(OUTBOX_STORE, "readonly");
    const req = tx.objectStore(OUTBOX_STORE).getAll();
    req.onsuccess = () => resolve((req.result as QueuedMutation[]) ?? []);
    req.onerror = () => reject(req.error);
  });
}

export async function flushOfflineOutbox(): Promise<{
  syncedCount: number;
  remainingCount: number;
}> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    const pending = await getPendingMutations();
    return { syncedCount: 0, remainingCount: pending.length };
  }

  const pending = await getPendingMutations();
  if (pending.length === 0) {
    return { syncedCount: 0, remainingCount: 0 };
  }

  const db = await openSyncDb();
  let syncedCount = 0;

  for (const item of pending) {
    try {
      const res = await fetch(item.endpoint, {
        method: item.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item.payload),
      });
      if (res.ok || res.status === 409) {
        syncedCount += 1;
        if (db) {
          await new Promise<void>((resolve, reject) => {
            const tx = db.transaction(OUTBOX_STORE, "readwrite");
            tx.objectStore(OUTBOX_STORE).delete(item.id);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
          });
        }
      }
    } catch {
      // Stop flushing if connectivity drops mid-replay
      break;
    }
  }

  const remaining = await getPendingMutations();
  return { syncedCount, remainingCount: remaining.length };
}

/**
 * Privacy Wipe: Deletes ALL cached offline health records and queued mutations
 * immediately when the user signs out.
 */
export async function clearAllOfflineHealthData(): Promise<void> {
  const db = await openSyncDb();
  if (!db) return;
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([CACHE_STORE, OUTBOX_STORE], "readwrite");
    tx.objectStore(CACHE_STORE).clear();
    tx.objectStore(OUTBOX_STORE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
