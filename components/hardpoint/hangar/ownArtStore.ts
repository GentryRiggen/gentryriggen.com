import type { OwnPicture } from "./drawOwn";

/**
 * Where your Walker's own pictures are kept (0.43.0): IndexedDB, one entry
 * per look. They can always be drawn again, so anything that fails here
 * just means drawing them, or showing the shipped ones.
 */

interface Entry {
  key: string;
  pictures: OwnPicture[];
}

const DB_NAME = "hardpoint-art";
const STORE = "looks";
/** A few factions and stages of the trophy you wear: the rest go. */
const MAX_LOOKS = 6;

function request<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error ?? new Error("IndexedDB failed"));
  });
}

async function withStore<T>(
  mode: IDBTransactionMode,
  work: (store: IDBObjectStore) => Promise<T>
): Promise<T> {
  const open = indexedDB.open(DB_NAME, 1);
  open.onupgradeneeded = () => {
    open.result.createObjectStore(STORE, { keyPath: "key" });
  };
  const db = await request(open);
  try {
    return await work(db.transaction(STORE, mode).objectStore(STORE));
  } finally {
    db.close();
  }
}

export async function readLook(key: string): Promise<OwnPicture[] | null> {
  try {
    const entry = await withStore("readonly", (store) =>
      request<Entry | undefined>(store.get(key))
    );
    return entry?.pictures ?? null;
  } catch {
    return null;
  }
}

export async function writeLook(
  key: string,
  pictures: OwnPicture[]
): Promise<void> {
  try {
    await withStore("readwrite", async (store) => {
      const keys = await request(store.getAllKeys());
      const others = keys.filter((k) => k !== key);
      for (const old of others.slice(0, others.length - MAX_LOOKS + 1)) {
        await request(store.delete(old));
      }
      await request(store.put({ key, pictures } satisfies Entry));
    });
  } catch {
    // A full disk or a private window: they are drawn again next time.
  }
}
