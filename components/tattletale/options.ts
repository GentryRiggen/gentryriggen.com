import { createStoredSetting } from "@/components/ship-builder/hooks/createStoredSetting";

/** Whether what Gran says is written, too. */
export const captions = createStoredSetting<boolean>({
  key: "tattletale:ui:captions",
  parse: (raw) => raw !== "off",
  serialize: (isOn) => (isOn ? null : "off"),
  fallback: true,
});

/** What this device has been shown once, and needn't be again. */
export const told = createStoredSetting<readonly string[]>({
  key: "tattletale:ui:told",
  parse: (raw) => (raw ? raw.split(",") : []),
  serialize: (list) => (list.length ? list.join(",") : null),
  fallback: [],
});

/** True the first time only. */
export function isFirst(what: string): boolean {
  const list = told.get();
  if (list.includes(what)) return false;
  told.set([...list, what]);
  return true;
}
