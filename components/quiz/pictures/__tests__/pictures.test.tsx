import { render } from "@testing-library/react";
import type { Coin, Picture } from "@/lib/quiz/types";
import QuizPicture from "../QuizPicture";
import {
  COIN_MM,
  handAngles,
  layCoins,
  lineTicks,
  onCircle,
} from "../geometry";

const draw = (picture: Picture) =>
  render(<QuizPicture picture={picture} label="Picture A" />).container;
const number = (element: Element, name: string) =>
  Number(element.getAttribute(name));

describe("the clock", () => {
  it.each([
    [3, 0, 90, 0],
    [12, 0, 0, 0],
    [12, 15, 7.5, 90],
    [7, 30, 225, 180],
    [11, 59, 359.5, 354],
  ])("%i:%i", (hour, minute, hourAngle, minuteAngle) => {
    expect(handAngles(hour, minute)).toEqual({
      hour: hourAngle,
      minute: minuteAngle,
    });
  });

  it("draws both hands where they belong, the hour hand shorter", () => {
    const clock = draw({ kind: "clock", hour: 3, minute: 0 });
    const hand = (name: string) => {
      const line = clock.querySelector(`[data-hand=${name}]`)!;
      return [number(line, "x2"), number(line, "y2")];
    };
    const [hx, hy] = hand("hour");
    const [mx, my] = hand("minute");
    expect(hx).toBeGreaterThan(100);
    expect(hy).toBeCloseTo(100);
    expect(mx).toBeCloseTo(100);
    expect(my).toBeLessThan(100);
    expect(100 - my).toBeGreaterThan(hx - 100);
    expect(
      [...clock.querySelectorAll("text")].map((t) => t.textContent)
    ).toEqual(Array.from({ length: 12 }, (_, i) => String(i + 1)));
  });

  it("goes clockwise from the top", () => {
    expect(onCircle(0, 0, 10, 0)).toEqual([0, -10]);
    expect(onCircle(0, 0, 10, 90)[0]).toBeCloseTo(10);
    expect(onCircle(0, 0, 10, 180)[1]).toBeCloseTo(10);
  });
});

describe("coins", () => {
  const all: Coin[] = ["dime", "penny", "nickel", "quarter"];

  it("are drawn at their real size to one another", () => {
    expect(all.map((coin) => COIN_MM[coin])).toEqual([
      17.91, 19.05, 21.21, 24.26,
    ]);
    const coins = draw({ kind: "coins", coins: all });
    const radii = [...coins.querySelectorAll("[data-coin]")].map((coin) =>
      number(coin.querySelector("circle")!, "r")
    );
    // The line round the edge takes a little off each.
    radii.forEach((r, i) => expect(r + 0.35).toBeCloseTo(COIN_MM[all[i]] / 2));
  });

  it("never overlap, and stay in the picture", () => {
    const { placed, width, height } = layCoins(Array(13).fill("quarter"));
    placed.forEach((a, i) => {
      expect(a.cx + a.radius).toBeLessThanOrEqual(width);
      expect(a.cy + a.radius).toBeLessThanOrEqual(height);
      placed.slice(i + 1).forEach((b) => {
        const apart = Math.hypot(a.cx - b.cx, a.cy - b.cy);
        expect(apart).toBeGreaterThan(a.radius + b.radius);
      });
    });
  });
});

it("draws a fraction bar in equal parts", () => {
  for (const [parts, shaded] of [
    [8, 3],
    [3, 0],
    [12, 12],
  ]) {
    const bar = draw({ kind: "fractionBar", parts, shaded });
    const drawn = [...bar.querySelectorAll("[data-part]")];
    expect(drawn).toHaveLength(parts);
    expect(bar.querySelectorAll("[data-part=shaded]")).toHaveLength(shaded);
    const widths = drawn.map((part) => number(part, "width"));
    widths.forEach((width) => expect(width).toBeCloseTo(480 / parts));
    drawn.slice(1).forEach((part, i) => {
      expect(number(part, "x")).toBeCloseTo(number(drawn[i], "x") + widths[i]);
    });
  }
});

it("fills a ten frame along the top row first", () => {
  const dots = [
    ...draw({ kind: "tenFrame", filled: 7 }).querySelectorAll("[data-counter]"),
  ];
  const top = dots.filter((dot) => dot.getAttribute("cy") === "33");
  expect([dots.length, top.length]).toEqual([7, 5]);
});

it("lays an array out in its rows and columns", () => {
  const dots = [
    ...draw({ kind: "array", rows: 4, columns: 6 }).querySelectorAll(
      "[data-counter]"
    ),
  ];
  const count = (name: string) =>
    new Set(dots.map((dot) => dot.getAttribute(name))).size;
  expect([dots.length, count("y"), count("x")]).toEqual([24, 4, 6]);
});

describe("the number line", () => {
  it("puts its marks exactly where the numbers are", () => {
    const line = draw({ kind: "numberLine", from: 0, to: 10, marks: [5, 8] });
    const labels = [...line.querySelectorAll("text")];
    expect(labels.map((l) => l.textContent)).toEqual(
      Array.from({ length: 11 }, (_, i) => String(i))
    );
    for (const mark of line.querySelectorAll("[data-mark]")) {
      const at = labels[Number(mark.getAttribute("data-mark"))];
      expect(mark.getAttribute("cx")).toBe(at.getAttribute("x"));
    }
  });

  it("has few enough labels to read, evenly spaced", () => {
    expect(lineTicks(0, 100).labels).toEqual([
      0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100,
    ]);
    for (const [from, to] of [
      [0, 20],
      [13, 41],
      [0, 1000],
      [300, 400],
      [7, 999],
    ]) {
      const { labels } = lineTicks(from, to);
      expect(labels.length).toBeLessThanOrEqual(14);
      expect(labels[0]).toBe(from);
      expect(labels[labels.length - 1]).toBe(to);
    }
  });
});

it("never says what it shows, beyond the name it was given", () => {
  const picture = draw({ kind: "clock", hour: 3, minute: 0 }).querySelector(
    "svg"
  )!;
  expect(picture.getAttribute("aria-label")).toBe("Picture A");
  expect(picture.querySelector("title")).toBeNull();
});
