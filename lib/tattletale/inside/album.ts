import { nameFor } from "./mark";
import { PLACES, placeOf } from "./places";
import type { KindId, Mark } from "./types";

/**
 * Gran's album, kept on this device: the best photo of you as each thing of
 * each place. A
 * picture is a room with a thing in it, never a face, and never a name.
 */
export const ALBUM_KEY = "tattletale:inside:v1";

export interface Kept {
  total: number;
  name: Mark["name"];
  /** A small JPEG, as a data URL. */
  picture: string;
}

/** Its page: Gran's things had the album to themselves once. */
export const pageOf = (where: string, kind: KindId): string => {
  const { id } = placeOf(where);
  return id === "gran" ? kind : `${id}/${kind}`;
};
const pages = (): string[] =>
  Object.values(PLACES).flatMap((p) =>
    Object.keys(p.kinds).map((k) => pageOf(p.id, k))
  );

export interface Album {
  v: 1;
  /** By `pageOf`. */
  best: Partial<Record<string, Kept>>;
  /** Hints that have been done, and don't come again. */
  known: string[];
  rounds: number;
}

export const newAlbum = (): Album => ({ v: 1, best: {}, known: [], rounds: 0 });

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Whatever can be read of it: a page that is spoilt is left out. */
export function parseAlbum(raw: string | null): Album {
  const out = newAlbum();
  if (!raw) return out;
  let all: unknown;
  try {
    all = JSON.parse(raw);
  } catch {
    return out;
  }
  if (!isRecord(all)) return out;
  if (isRecord(all.best))
    for (const kind of pages()) {
      const k = all.best[kind];
      if (!isRecord(k)) continue;
      const { total, picture } = k;
      if (
        typeof total === "number" &&
        total >= 0 &&
        total <= 100 &&
        typeof picture === "string" &&
        picture.startsWith("data:image/jpeg;base64,")
      )
        out.best[kind] = { total, picture, name: nameFor(total) };
    }
  if (Array.isArray(all.known))
    out.known = all.known.filter((k): k is string => typeof k === "string");
  if (typeof all.rounds === "number" && all.rounds >= 0)
    out.rounds = Math.floor(all.rounds);
  return out;
}

/** With this one in it, if it is the best of that thing so far. */
export function keep(
  album: Album,
  where: string,
  kind: KindId,
  mark: Mark,
  picture: string
): { album: Album; isBest: boolean } {
  const page = pageOf(where, kind);
  const was = album.best[page];
  if (was && was.total >= mark.total) return { album, isBest: false };
  return {
    isBest: true,
    album: {
      ...album,
      best: {
        ...album.best,
        [page]: { total: mark.total, name: mark.name, picture },
      },
    },
  };
}

/** Two tabs, one album: the better of each. */
export function joined(a: Album, b: Album): Album {
  const best = { ...a.best };
  for (const kind of pages()) {
    const other = b.best[kind];
    if (other && other.total > (best[kind]?.total ?? -1)) best[kind] = other;
  }
  return {
    v: 1,
    best,
    known: [...new Set([...a.known, ...b.known])],
    rounds: Math.max(a.rounds, b.rounds),
  };
}
