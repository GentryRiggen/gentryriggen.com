/**
 * The photo album (1.59): the last ALBUM_MAX photos, kept on this device
 * only, in IndexedDB (never localStorage, and never in the `shipwreck:v1`
 * save). Each photo is its JPEG bytes and a few facts for its label.
 * Nothing here ever goes over the network.
 */

export const ALBUM_MAX = 12;
const DB_NAME = "shipwreck-photos";
const DB_VERSION = 1;
const STORE = "photos";

export interface AlbumPhoto {
  /** Unique on this device. */
  id: string;
  /** When it was taken (ms since 1970). */
  takenAt: number;
  /** The ship's id (for the file name). */
  ship: string;
  /** Her name on the card, for the album's label. */
  name: string;
  /** The JPEG. */
  bytes: ArrayBuffer;
  type: string;
}

/** Where the photos are kept: IndexedDB in the game, memory in tests. */
export interface AlbumBackend {
  all(): Promise<AlbumPhoto[]>;
  /** How many photos are kept, without reading them. */
  count(): Promise<number>;
  put(photo: AlbumPhoto): Promise<void>;
  remove(id: string): Promise<void>;
}

/** Newest first. */
function newestFirst(list: AlbumPhoto[]): AlbumPhoto[] {
  return list.slice().sort((a, b) => b.takenAt - a.takenAt);
}

/** The photos to drop so at most `max` are kept (the oldest). */
export function overflowIds(list: AlbumPhoto[], max = ALBUM_MAX): string[] {
  return newestFirst(list)
    .slice(Math.max(0, max))
    .map((p) => p.id);
}

/** A short random id (no `crypto.randomUUID` before Safari 15.4). */
export function newPhotoId(now = Date.now()): string {
  const rand =
    typeof crypto !== "undefined" && "getRandomValues" in crypto
      ? Array.from(crypto.getRandomValues(new Uint32Array(2)))
          .map((n) => n.toString(36))
          .join("")
      : Math.random().toString(36).slice(2);
  return `${now.toString(36)}-${rand}`;
}

export interface Album {
  /** Newest first. */
  list(): Promise<AlbumPhoto[]>;
  /** How many photos there are (the title's button), without loading
   *  them. */
  count(): Promise<number>;
  /** Adds a photo and drops the oldest beyond ALBUM_MAX. */
  add(photo: AlbumPhoto): Promise<void>;
  remove(id: string): Promise<void>;
}

export function createAlbum(backend: AlbumBackend, max = ALBUM_MAX): Album {
  return {
    async list() {
      return newestFirst(await backend.all());
    },
    count: () => backend.count(),
    async add(photo) {
      await backend.put(photo);
      // Only read them all when there is one too many to drop.
      if ((await backend.count()) <= max) return;
      const drop = overflowIds(await backend.all(), max);
      for (const id of drop) await backend.remove(id);
    },
    remove: (id) => backend.remove(id),
  };
}

/** For tests: an album in memory. */
export function memoryBackend(): AlbumBackend {
  const photos = new Map<string, AlbumPhoto>();
  return {
    all: async () => [...photos.values()],
    count: async () => photos.size,
    put: async (p) => {
      photos.set(p.id, p);
    },
    remove: async (id) => {
      photos.delete(id);
    },
  };
}

function request<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error ?? new Error("IndexedDB failed"));
  });
}

let opening: Promise<IDBDatabase> | null = null;

/** Forgets the open database (tests: a fresh IndexedDB each time). */
export function resetAlbumDbForTests(): void {
  opening = null;
  shared = null;
}

function openDb(): Promise<IDBDatabase> {
  if (opening) return opening;
  opening = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("No IndexedDB"));
      return;
    }
    const r = indexedDB.open(DB_NAME, DB_VERSION);
    r.onupgradeneeded = () => {
      if (!r.result.objectStoreNames.contains(STORE))
        r.result.createObjectStore(STORE, { keyPath: "id" });
    };
    r.onsuccess = () => {
      const db = r.result;
      // Another tab upgrading later: let it, and open again next time.
      db.onversionchange = () => {
        db.close();
        opening = null;
      };
      resolve(db);
    };
    r.onerror = () => reject(r.error ?? new Error("IndexedDB failed"));
    r.onblocked = () => reject(new Error("IndexedDB blocked"));
  });
  // A failed open is tried again next time (private mode, a full disk).
  opening.catch(() => {
    opening = null;
  });
  return opening;
}

/** The album in this browser's IndexedDB. */
export function indexedDbBackend(): AlbumBackend {
  const run = async <T>(
    mode: IDBTransactionMode,
    work: (store: IDBObjectStore) => IDBRequest<T>
  ): Promise<T> => {
    const db = await openDb();
    const tx = db.transaction(STORE, mode);
    const result = await request(work(tx.objectStore(STORE)));
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("IndexedDB failed"));
      tx.onabort = () => reject(tx.error ?? new Error("IndexedDB aborted"));
    });
    return result;
  };
  return {
    all: () => run("readonly", (s) => s.getAll() as IDBRequest<AlbumPhoto[]>),
    count: () => run("readonly", (s) => s.count()),
    put: async (p) => {
      await run("readwrite", (s) => s.put(p));
    },
    remove: async (id) => {
      await run("readwrite", (s) => s.delete(id));
    },
  };
}

let shared: Album | null = null;

/** The game's album (one per page). */
export function photoAlbum(): Album {
  shared = shared ?? createAlbum(indexedDbBackend());
  return shared;
}
