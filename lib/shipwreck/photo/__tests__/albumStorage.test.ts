import v8 from "node:v8";
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import {
  ALBUM_MAX,
  photoAlbum,
  resetAlbumDbForTests,
  type AlbumPhoto,
} from "../album";

/**
 * The album in IndexedDB (fake-indexeddb, a real IndexedDB in memory):
 * photos are kept, counted without being read, listed newest first, the
 * oldest dropped past ALBUM_MAX, and a browser with no IndexedDB fails
 * (the album then says it could not open the photos).
 */

const photo = (id: string, takenAt: number): AlbumPhoto => ({
  id,
  takenAt,
  ship: "titanic",
  name: "Titanic",
  bytes: new Uint8Array([0xff, 0xd8, takenAt & 0xff]).buffer,
  type: "image/jpeg",
});

// fake-indexeddb clones with structuredClone, which jsdom leaves out.
globalThis.structuredClone ??= <T>(value: T): T =>
  v8.deserialize(v8.serialize(value));

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
  resetAlbumDbForTests();
});

describe("the album in IndexedDB", () => {
  it("keeps a photo with its bytes and counts it", async () => {
    const album = photoAlbum();
    expect(await album.count()).toBe(0);
    await album.add(photo("a", 7));
    expect(await album.count()).toBe(1);
    const [kept] = await album.list();
    expect(kept.id).toBe("a");
    expect(new Uint8Array(kept.bytes)).toEqual(new Uint8Array([0xff, 0xd8, 7]));
  });

  it("keeps the newest ALBUM_MAX, newest first", async () => {
    const album = photoAlbum();
    for (let i = 0; i < ALBUM_MAX + 2; i++) await album.add(photo(`p${i}`, i));
    expect(await album.count()).toBe(ALBUM_MAX);
    const ids = (await album.list()).map((p) => p.id);
    expect(ids[0]).toBe(`p${ALBUM_MAX + 1}`);
    expect(ids).not.toContain("p0");
    expect(ids).not.toContain("p1");
  });

  it("deletes one", async () => {
    const album = photoAlbum();
    await album.add(photo("a", 1));
    await album.add(photo("b", 2));
    await album.remove("a");
    expect((await album.list()).map((p) => p.id)).toEqual(["b"]);
    expect(await album.count()).toBe(1);
  });

  it("counts without reading every photo", async () => {
    const album = photoAlbum();
    await album.add(photo("a", 1));
    const getAll = jest.spyOn(IDBObjectStore.prototype, "getAll");
    expect(await album.count()).toBe(1);
    expect(getAll).not.toHaveBeenCalled();
    getAll.mockRestore();
  });

  it("fails, and tries again later, with no IndexedDB", async () => {
    const real = globalThis.indexedDB;
    // @ts-expect-error: a browser with none (some private modes)
    delete globalThis.indexedDB;
    const album = photoAlbum();
    await expect(album.list()).rejects.toThrow();
    await expect(album.count()).rejects.toThrow();
    globalThis.indexedDB = real;
    expect(await album.count()).toBe(0);
  });
});
