import { Dices, Minus, Save } from "lucide-react";
import { useEffect, useState } from "react";
import {
  PLATE_IDS,
  PLATES,
  STOCK_SHOP,
  TOP_NUMBER,
  type LightId,
  type PlateId,
  type TintId,
} from "@/lib/tides-out/custom";
import { COLORS, type CarLook } from "@/lib/tides-out/looks";
import { DISPLAY, FOCUS } from "./kit";

/** The custom shop's own bits of the garage. */

const paint = (hex: number) => (el: HTMLElement | null) =>
  el?.style.setProperty(
    "background-color",
    `#${hex.toString(16).padStart(6, "0")}`
  );

/** Pages within a tab: a row of big pills. */
export function Subs<T extends string>({
  names,
  at,
  onPick,
}: {
  names: readonly (readonly [T, string])[];
  at: T;
  onPick: (id: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Which bit"
      className="mb-3 flex gap-1.5 short:mb-2"
    >
      {names.map(([id, name]) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === at}
          data-testid={`sub-${id}`}
          onClick={() => onPick(id)}
          className={`min-h-12 min-w-0 flex-1 touch-manipulation rounded-full border-4 px-0.5 leading-none font-extrabold active:scale-95 sm:text-lg short:min-h-11 ${names.length > 4 ? "text-[0.82rem]" : "text-base"} ${id === at ? "border-[#12343b] bg-[#ffb52e]" : "border-[#12343b]/35 bg-[#fffaf0]"} ${FOCUS}`}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

/** Round lamps to choose from: "none" is a crossed-out one. */
export function Lights<T extends LightId | TintId>({
  ids,
  of,
  at,
  none,
  testId,
  onPick,
}: {
  ids: readonly T[];
  of: (id: T) => { name: string; hex: number };
  at: T;
  none: string;
  testId: string;
  onPick: (id: T) => void;
}) {
  return (
    <ul className="grid grid-cols-4 gap-2.5 sm:grid-cols-6 landscape:grid-cols-4 lg:landscape:grid-cols-6">
      {ids.map((id) => (
        <li key={id}>
          <button
            type="button"
            aria-pressed={at === id}
            data-testid={`${testId}-${id}`}
            onClick={() => onPick(id)}
            className={`flex w-full touch-manipulation flex-col items-center rounded-2xl border-4 px-1 pt-2 pb-1 active:scale-95 ${at === id ? "border-[#f2571a] bg-[#f2571a] text-white" : "border-[#12343b] bg-[#12343b] text-[#fff3dc]"} ${FOCUS}`}
          >
            {id === "none" ? (
              <span
                className={`${DISPLAY} grid size-12 place-items-center rounded-full border-4 border-current text-3xl leading-none short:size-10`}
              >
                ×
              </span>
            ) : id === "rainbow" ? (
              <span className="size-12 rounded-full bg-[conic-gradient(#ff1f1f,#ffe21f,#24ff4a,#14f0e0,#1e5bff,#ff2fa0,#ff1f1f)] short:size-10" />
            ) : (
              <span
                ref={paint(of(id).hex)}
                className="size-12 rounded-full shadow-[inset_-6px_-6px_0_rgba(0,0,0,0.18),inset_6px_6px_0_rgba(255,255,255,0.4)] short:size-10"
              />
            )}
            <span className="grid min-h-8 place-items-center text-sm leading-none font-bold">
              {id === "none" ? none : of(id).name}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** A race number, tapped in like a telephone: the last two digits count. */
export function NumberPad({
  n,
  onPick,
}: {
  n: number;
  onPick: (n: number) => void;
}) {
  const key = `grid min-h-14 touch-manipulation place-items-center rounded-2xl border-4 border-[#12343b] bg-[#fffaf0] text-3xl active:scale-95 short:min-h-12 ${DISPLAY} ${FOCUS}`;
  return (
    <div className="flex items-center gap-3">
      <output
        aria-label="Race number"
        data-testid="race-number"
        className={`grid size-28 shrink-0 place-items-center rounded-full border-[7px] border-[#12343b] bg-white text-6xl leading-none short:size-24 ${DISPLAY}`}
      >
        {n < 0 ? "–" : n}
      </output>
      <div className="grid flex-1 grid-cols-4 gap-1.5 min-[420px]:grid-cols-6 landscape:grid-cols-4 lg:landscape:grid-cols-6">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => (
          <button
            key={d}
            type="button"
            data-testid={`digit-${d}`}
            onClick={() => onPick(n < 0 ? d : (n * 10 + d) % (TOP_NUMBER + 1))}
            className={key}
          >
            {d}
          </button>
        ))}
        <button
          type="button"
          aria-label="A surprise number"
          data-testid="digit-any"
          onClick={() => onPick(Math.floor(Math.random() * (TOP_NUMBER + 1)))}
          className={`${key} bg-[#ffb52e]`}
        >
          <Dices className="size-7" strokeWidth={2.5} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="No number"
          data-testid="digit-none"
          onClick={() => onPick(-1)}
          className={key}
        >
          <Minus className="size-7" strokeWidth={4} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export function Plates({
  at,
  onPick,
}: {
  at: PlateId;
  onPick: (id: PlateId) => void;
}) {
  return (
    <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 landscape:grid-cols-3">
      {PLATE_IDS.map((id) => (
        <li key={id}>
          <button
            type="button"
            aria-pressed={at === id}
            data-testid={`plate-${id}`}
            onClick={() => onPick(id)}
            className={`flex min-h-14 w-full touch-manipulation items-stretch overflow-hidden rounded-xl border-4 bg-[#fdf6df] text-[1.05rem] leading-none font-black tracking-wide active:scale-95 short:min-h-12 ${at === id ? "border-[#f2571a] outline outline-4 outline-[#f2571a]" : "border-[#12343b]"} ${FOCUS}`}
          >
            <span aria-hidden="true" className="w-3 shrink-0 bg-[#1565c0]" />
            <span className="grid flex-1 place-items-center px-0.5">
              {PLATES[id]}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** "My builds": four places a car's look can be put away in. */
export function Builds({
  builds,
  pictureOf,
  onKeep,
  onWear,
}: {
  builds: readonly (CarLook | null)[];
  pictureOf: (look: CarLook) => string;
  onKeep: (slot: number) => void;
  onWear: (look: CarLook) => void;
}) {
  const key = JSON.stringify(builds);
  const [pictures, setPictures] = useState<readonly string[]>([]);
  useEffect(() => {
    // Taken in the game, so only when there is something new to take.
    const list = JSON.parse(key) as (CarLook | null)[];
    const id = window.requestAnimationFrame(() =>
      setPictures(list.map((look) => (look ? pictureOf(look) : "")))
    );
    return () => window.cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 landscape:grid-cols-2">
      {builds.map((look, i) => (
        <li
          key={i}
          className="overflow-hidden rounded-2xl border-4 border-[#12343b] bg-[#fffaf0]"
        >
          <button
            type="button"
            disabled={!look}
            aria-label={
              look ? `Build ${i + 1}: put it on` : `Place ${i + 1}: empty`
            }
            data-testid={`build-${i}`}
            onClick={() => look && onWear(look)}
            className={`relative block aspect-[4/3] w-full touch-manipulation bg-[#f3dfb6] active:scale-95 ${FOCUS}`}
          >
            {look && pictures[i] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={pictures[i]}
                alt=""
                draggable={false}
                className="absolute inset-0 size-full object-cover"
              />
            ) : (
              look && (
                <span
                  ref={paint(COLORS[look.a].hex)}
                  className="absolute inset-0"
                />
              )
            )}
            <span
              className={`${DISPLAY} absolute top-1 left-1 grid size-9 place-items-center rounded-full border-4 border-[#12343b] bg-white text-lg leading-none text-[#12343b]`}
            >
              {i + 1}
            </span>
          </button>
          <button
            type="button"
            data-testid={`keep-${i}`}
            onClick={() => onKeep(i)}
            className={`flex min-h-12 w-full touch-manipulation items-center justify-center gap-1.5 border-t-4 border-[#12343b] text-lg leading-none font-extrabold active:bg-[#ffb52e] ${look ? "" : "bg-[#0b8f8a] text-white"} ${FOCUS}`}
          >
            <Save className="size-5" strokeWidth={2.75} aria-hidden="true" />
            Save
          </button>
        </li>
      ))}
    </ul>
  );
}

export const shopAt = <K extends keyof typeof STOCK_SHOP>(
  look: CarLook,
  key: K
): (typeof STOCK_SHOP)[K] =>
  (look[key] ?? STOCK_SHOP[key]) as (typeof STOCK_SHOP)[K];
