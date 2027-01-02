"use client";

import { useCallback, useState } from "react";
import {
  ALBUM_KEY,
  joined,
  keep,
  newAlbum,
  parseAlbum,
  type Album,
} from "@/lib/tattletale/inside/album";
import type { Mark } from "@/lib/tattletale/inside/types";
import type { KindId } from "@/lib/tattletale/inside/types";

const read = (): Album => {
  try {
    return parseAlbum(localStorage.getItem(ALBUM_KEY));
  } catch {
    return newAlbum();
  }
};
const write = (album: Album): void => {
  try {
    localStorage.setItem(ALBUM_KEY, JSON.stringify(album));
  } catch {
    // Full, or not allowed: it lasts as long as the page.
  }
};

export interface Albumed {
  album: Album;
  /** Puts it in if it is the best of that thing: true if it was. */
  offer: (where: string, kind: KindId, mark: Mark, picture: string) => boolean;
  /** That hint has been done, and needn't come again. */
  learn: (hint: string) => void;
}

/** Gran's album. Looked up again each time: another tab may have added. */
export function useAlbum(): Albumed {
  const [album, setAlbum] = useState(() =>
    typeof localStorage === "object" ? read() : newAlbum()
  );
  const change = useCallback((next: Album) => {
    write(next);
    setAlbum(next);
  }, []);
  const offer = useCallback(
    (where: string, kind: KindId, mark: Mark, picture: string) => {
      const now = keep(joined(read(), album), where, kind, mark, picture);
      if (now.isBest) change(now.album);
      return now.isBest;
    },
    [album, change]
  );
  const learn = useCallback(
    (hint: string) => {
      if (album.known.includes(hint)) return;
      const now = joined(read(), album);
      if (now.known.includes(hint)) return;
      change({ ...now, known: [...now.known, hint] });
    },
    [album, change]
  );
  return { album, offer, learn };
}
