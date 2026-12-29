/** What can be thrown down the plug hole (1.99). */
export const THROWN_KINDS = [
  "duck",
  "piano",
  "toilet",
  "dino",
  "cow",
  "pizza",
  "sofa",
  "ball",
] as const;
export type ThrownKind = (typeof THROWN_KINDS)[number];

export const THROWN_NAMES: Readonly<Record<ThrownKind, string>> = {
  duck: "rubber duck",
  piano: "piano",
  toilet: "toilet",
  dino: "dinosaur",
  cow: "floaty cow",
  pizza: "pizza",
  sofa: "sofa",
  ball: "beach ball",
};

/** Said when the hole burps one back up. */
export const BURPED: Readonly<Record<ThrownKind, string>> = {
  duck: "BURP! It didn't want that duck.",
  piano: "BURP! Too many keys.",
  toilet: "BURP! It says that's disgusting.",
  dino: "BURP! The dinosaur bit it.",
  cow: "BURP! The cow is NOT for eating.",
  pizza: "BURP! It doesn't like the crust.",
  sofa: "BURP! Too fluffy.",
  ball: "BURP! Too bouncy.",
};

/** How often: never twice running, and never the first thing down. */
export const isBurped = (gone: number, last: number, roll: number): boolean =>
  gone > 2 && gone - last >= 4 && roll < 0.4;

/** One line for the end, about the oddest thing in the sea now. */
export function leftWords(thrown: readonly ThrownKind[]): string | null {
  const odd = thrown.filter((k) => k !== "duck");
  if (odd.length === 0) return null;
  const count = (k: ThrownKind) => odd.filter((x) => x === k).length;
  const most = [...new Set(odd)].sort((a, b) => count(b) - count(a))[0];
  const n = count(most);
  const name = THROWN_NAMES[most];
  return n === 1
    ? `There's also a ${name} in the sea now.`
    : `There are also ${n} ${name}s in the sea now.`;
}
