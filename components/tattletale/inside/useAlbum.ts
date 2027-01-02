"use client";

import { useCallback, useState } from "react";
import {
  joined,
  keep,
  newAlbum,
  type Album,
} from "@/lib/tattletale/inside/album";
import { placeOf } from "@/lib/tattletale/inside/places";
import type { KindId, Mark } from "@/lib/tattletale/inside/types";
import { starPage } from "@/lib/tattletale/book";
import { readAlbum as read, writeAlbum as write } from "../photos";
import { earn } from "../progress";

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
      // What it was worth goes in the save, and with that in the account.
      earn(starPage(placeOf(where).id, kind), mark.name);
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
