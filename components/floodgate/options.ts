import { createStoredSetting } from "@/components/ship-builder/hooks/createStoredSetting";

/** Whether what is said is written, too. */
export const captions = createStoredSetting<boolean>({
  key: "floodgate:ui:captions",
  parse: (raw) => raw !== "off",
  serialize: (isOn) => (isOn ? null : "off"),
  fallback: true,
});

/** What this device has been shown or told once, and needn't be again. */
export type Told =
  | "gate"
  | "dig"
  | "pile"
  | "stone"
  | "boom"
  | "toy"
  | "years"
  | "flood"
  | "lava"
  | "tank"
  | "rock"
  | "close"
  | "depths";

export const told = createStoredSetting<readonly string[]>({
  key: "floodgate:ui:told",
  parse: (raw) => (raw ? raw.split(",") : []),
  serialize: (list) => (list.length ? list.join(",") : null),
  fallback: [],
});

/** The same, as the narrator asks for it. */
export const memory = {
  has: (what: Told): boolean => told.get().includes(what),
  add: (what: Told): void => void isFirst(what),
};

/** True the first time only. */
export function isFirst(what: Told): boolean {
  const list = told.get();
  if (list.includes(what)) return false;
  told.set([...list, what]);
  return true;
}
