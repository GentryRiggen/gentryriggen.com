import type { Coin, Picture } from "../types";

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Where the short hand is, as a child reading the clock would see it. */
function hourHand(hour: number, minute: number): string {
  if (minute === 0) return `on the ${hour}`;
  return `between the ${hour} and the ${hour === 12 ? 1 : hour + 1}`;
}

function coinWords(coins: Coin[]): string {
  const kinds = Array.from(new Set(coins));
  return kinds
    .map((kind) => {
      const n = coins.filter((coin) => coin === kind).length;
      return kind === "penny" && n > 1 ? `${n} pennies` : count(n, kind);
    })
    .join(", ");
}

/** A picture in words, for a judge that can't see it. */
export function describePicture(picture: Picture): string {
  switch (picture.kind) {
    case "numberLine":
      return `A number line from ${picture.from} to ${picture.to}, with marks at ${picture.marks.join(", ") || "no numbers"}.`;
    case "tenFrame":
      return `A ten frame: 10 boxes, ${picture.filled} of them filled.`;
    case "array":
      return `Dots in ${count(picture.rows, "row")}, ${picture.columns} in each row.`;
    case "fractionBar":
      return `A bar cut into ${count(picture.parts, "equal part")}, ${picture.shaded} of them shaded.`;
    case "clock":
      return `A clock. The short hand is ${hourHand(picture.hour, picture.minute)}. The long hand points to minute ${picture.minute}.`;
    case "coins":
      return `Coins: ${coinWords(picture.coins)}.`;
  }
}
