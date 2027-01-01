export interface Figure {
  /** A count, or a word ("Captain"). */
  value: number | string;
  /** Out of how many, when that is known. */
  of?: number;
  label: string;
  /** The label for exactly one, where "1 planes built" would be wrong. */
  one?: string;
}

/** Reads a key of the game's save ("" when it isn't there). */
type Read = (key?: string) => string;

export interface ProgressSource {
  /** Any of these says the game has been played here. */
  keys: readonly string[];
  figures: (storage: Pick<Storage, "getItem">) => Promise<Figure[]>;
}

/** A save that can't be read, or a chunk that won't load, has no figures. */
export function lazyProgress(
  key: string | readonly string[],
  load: () => Promise<(read: Read) => Figure[]>
): ProgressSource {
  const keys = typeof key === "string" ? [key] : key;
  return {
    keys,
    async figures(storage) {
      try {
        if (keys.every((k) => storage.getItem(k) === null)) return [];
        const figuresIn = await load();
        return figuresIn((k = keys[0]) => storage.getItem(k) ?? "").filter(
          (f) => f.value !== 0
        );
      } catch {
        return [];
      }
    },
  };
}
