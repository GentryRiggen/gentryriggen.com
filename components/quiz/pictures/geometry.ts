import type { Coin } from "@/lib/quiz/types";

// The sums behind the pictures, apart from the drawing so they can be checked.

/** Degrees clockwise from 12. The hour hand creeps on between the hours. */
export function handAngles(hour: number, minute: number) {
  return { hour: (hour % 12) * 30 + minute * 0.5, minute: minute * 6 };
}

/** A point `radius` from (`cx`, `cy`), `degrees` clockwise from the top. */
export function onCircle(
  cx: number,
  cy: number,
  radius: number,
  degrees: number
): [number, number] {
  const a = (degrees * Math.PI) / 180;
  // Rounded, so a server and a browser write the same drawing.
  const round = (n: number) => Math.round(n * 100) / 100;
  return [round(cx + radius * Math.sin(a)), round(cy - radius * Math.cos(a))];
}

/** Real diameters in millimetres, from the US Mint. */
export const COIN_MM: Record<Coin, number> = {
  penny: 19.05,
  nickel: 21.21,
  dime: 17.91,
  quarter: 24.26,
};

const GAP_MM = 3;
const ROW_MM = 112;

/** Coins laid out in rows at their true size to one another. */
export function layCoins(coins: readonly Coin[]) {
  const rows: Coin[][] = [[]];
  let used = 0;
  for (const coin of coins) {
    const size = COIN_MM[coin] + GAP_MM;
    if (used + size > ROW_MM && used > 0) {
      rows.push([]);
      used = 0;
    }
    rows[rows.length - 1].push(coin);
    used += size;
  }
  const tall = COIN_MM.quarter;
  const placed = rows.flatMap((row, r) => {
    let x = GAP_MM;
    return row.map((coin) => {
      const radius = COIN_MM[coin] / 2;
      const cx = x + radius;
      x += COIN_MM[coin] + GAP_MM;
      return { coin, radius, cx, cy: GAP_MM + tall / 2 + r * (tall + GAP_MM) };
    });
  });
  const width = Math.max(...placed.map((p) => p.cx + p.radius)) + GAP_MM;
  return { placed, width, height: GAP_MM + rows.length * (tall + GAP_MM) };
}

/** Which numbers get a label: every one, or evenly spaced ones on a long line. */
export function lineTicks(from: number, to: number) {
  const span = to - from;
  const every =
    [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000].find(
      (n) => span / n <= 12
    ) ?? Math.ceil(span / 10);
  const labelled = [from];
  for (let n = Math.ceil((from + 1) / every) * every; n < to; n += every) {
    labelled.push(n);
  }
  labelled.push(to);
  // Two labels at an uneven end would sit on each other.
  const crowded = every * 0.6;
  const labels = labelled.filter(
    (n, i) => i === 0 || n === to || (n - from >= crowded && to - n >= crowded)
  );
  const small = span <= 100 ? 1 : every;
  const ticks: number[] = [];
  for (let n = from; n <= to; n += small) ticks.push(n);
  return { labels, ticks };
}
