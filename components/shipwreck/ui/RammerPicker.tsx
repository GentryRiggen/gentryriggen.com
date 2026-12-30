"use client";

import { useId, useRef, type KeyboardEvent } from "react";
import type { RammerKind } from "@/lib/shipwreck/ram/types";
import { SHIP_IDS, getShip } from "@/lib/shipwreck/ships";
import { MADE_UP, madeUpWords, shortNameOf } from "@/lib/shipwreck/ships/names";
import type { ShipId } from "@/lib/shipwreck/ships/types";
import Icon from "./Icon";
import ShipThumb from "./ShipThumb";

/**
 * Ram mode's "Who bumps into her?" (spec R1–R3): in the wreck tray when
 * the chosen wreck is the Hawke crash. HMS Hawke first (the story as it
 * is, the default), then every ship of the game by her picture. Her
 * own ship is greyed: she can't bump into herself. The Poseidon wears the
 * film-strip mark and says she is made up. Big buttons (64 px tall or
 * more), three to a row in the tray (an iPad mini upright), five on a
 * wide, short screen (an iPad mini on its side, so the tray fits under
 * the title without scrolling), taller on a big screen.
 */
interface RammerPickerProps {
  /** The struck ship (the chosen ship). */
  ship: ShipId;
  /** Who bumps into her (HMS Hawke, or a ship that is not her). */
  rammer: RammerKind;
  /** A choice: `"arrow"` when the arrow keys moved it (the tray stays
   *  open for the next key), missing for a tap or a click. */
  onRammer: (rammer: RammerKind, how?: "arrow") => void;
}

const OPTIONS: readonly RammerKind[] = ["hawke", ...SHIP_IDS];

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Spoken, for each choice. */
function sayOf(id: RammerKind, self: boolean): string {
  if (id === "hawke")
    return "HMS Hawke, the navy ship, bumps into her, just like the real afternoon";
  const s = getShip(id);
  if (self) return `The ${s.name}: she can't bump into herself!`;
  return MADE_UP.has(id)
    ? `The ${s.name}, ${madeUpWords(id)}, bumps into her`
    : `The ${s.name} bumps into her`;
}

/** The line under the buttons: what the choice means. */
export function rammerHelp(rammer: RammerKind): string {
  if (rammer === "hawke")
    return "HMS Hawke bumps into her, just like the real afternoon.";
  const s = getShip(rammer);
  const made = MADE_UP.has(rammer)
    ? ` The ${shortNameOf(s)} is ${madeUpWords(rammer)}.`
    : "";
  return `The ${shortNameOf(s)} bumps into her. The game's physics decides what happens!${made}`;
}

/** The arrow keys' step through the group (a radiogroup's own keys). */
const STEP: Record<string, number> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

/**
 * The choice a key moves to from `from` (an index into `OPTIONS`), past
 * her own greyed button, wrapping; null for any other key.
 */
export function rammerKeyTarget(
  key: string,
  from: number,
  ship: ShipId
): RammerKind | null {
  const open = OPTIONS.filter((id) => id !== ship);
  if (key === "Home") return open[0];
  if (key === "End") return open[open.length - 1];
  const step = STEP[key];
  if (step === undefined) return null;
  const at = Math.max(0, open.indexOf(OPTIONS[from]));
  return open[(at + step + open.length) % open.length];
}

export default function RammerPicker({
  ship,
  rammer,
  onRammer,
}: RammerPickerProps) {
  const labelId = useId();
  const buttons = useRef(new Map<RammerKind, HTMLButtonElement>());
  // Roving tab stop: Tab reaches the chosen button (HMS Hawke when her own
  // ship is the saved one), and the arrow keys choose and move from there.
  const chosen: RammerKind = rammer === ship ? "hawke" : rammer;
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const from = OPTIONS.indexOf(chosen);
    const next = rammerKeyTarget(e.key, from, ship);
    if (next === null) return;
    e.preventDefault();
    onRammer(next, "arrow");
    buttons.current.get(next)?.focus();
  };
  return (
    <div className="pointer-events-auto flex flex-col gap-1.5">
      <p
        id={labelId}
        className="text-center text-sm font-semibold text-slate-100"
      >
        Who bumps into her?
      </p>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        onKeyDown={onKeyDown}
        data-testid="shipwreck-rammers"
        className="grid grid-cols-3 gap-2 lg:[@media(max-height:800px)]:grid-cols-5"
      >
        {OPTIONS.map((id) => {
          const self = id === ship;
          const on = !self && id === rammer;
          const madeUp = id !== "hawke" && MADE_UP.has(id);
          return (
            <button
              key={id}
              ref={(el) => {
                if (el) buttons.current.set(id, el);
                else buttons.current.delete(id);
              }}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={id === chosen ? 0 : -1}
              aria-disabled={self || undefined}
              disabled={self}
              aria-label={sayOf(id, self)}
              data-testid={`shipwreck-rammer-${id}`}
              onClick={() => onRammer(id)}
              // The choice is a thick amber border and a tick; the focus ring is
              // another colour, outside it, so both show at once (1.64).
              className={`relative flex min-h-16 touch-manipulation flex-col items-center overflow-hidden rounded-xl border-[3px] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-300 ${
                self
                  ? "cursor-not-allowed border-slate-700 bg-slate-900 text-white opacity-40 grayscale"
                  : on
                    ? "border-amber-300 bg-amber-300 text-slate-950 active:scale-95"
                    : "border-slate-700 bg-slate-800 text-white hover:border-slate-500 active:scale-95"
              }`}
            >
              {id === "hawke" ? (
                <HawkePicture />
              ) : (
                <ShipThumb ship={id} className="w-full" />
              )}
              <span className="flex min-h-6 flex-1 items-center justify-center gap-1 px-1 py-0.5 text-xs font-semibold leading-tight sm:text-sm">
                {madeUp && (
                  <span
                    role="img"
                    aria-label={capital(madeUpWords(id))}
                    data-testid={`shipwreck-rammer-made-up-${id}`}
                    className="inline-flex"
                  >
                    <Icon
                      name={id === "icecream" ? "icecream" : "film-strip"}
                      className="size-3.5"
                    />
                  </span>
                )}
                {id === "hawke" ? "HMS Hawke" : shortNameOf(getShip(id))}
              </span>
              {self && (
                <span className="px-1 pb-1 text-center text-[0.65rem] leading-tight text-slate-200">
                  She can&apos;t bump into herself!
                </span>
              )}
              {on && (
                <span
                  aria-hidden="true"
                  className="absolute right-1 top-1 grid size-6 place-items-center rounded-full border-2 border-slate-950 bg-amber-300 text-slate-950"
                >
                  <Icon name="check" className="size-4" />
                </span>
              )}
            </button>
          );
        })}
      </div>
      <p
        data-testid="shipwreck-rammer-help"
        className="text-center text-xs text-slate-200"
      >
        {rammerHelp(chosen)}
      </p>
    </div>
  );
}

/**
 * HMS Hawke from the side (bow to the right): a grey cruiser's low hull
 * with her ram bow below the water, two funnels and two masts. She has no
 * ShipSpec, so a small drawing of her particulars (118 m, two funnels).
 */
function HawkePicture() {
  return (
    <svg
      viewBox="-6 -14 72 40.5"
      aria-hidden="true"
      data-testid="shipwreck-hawke-picture"
      className="aspect-video w-full"
    >
      <rect x={-6} y={-14} width={72} height={26.5} className="fill-sky-300" />
      <rect x={-6} y={12.5} width={72} height={14} className="fill-sky-700" />
      <path d="M17 1v8M43 2v7" className="stroke-slate-300" strokeWidth={0.8} />
      <rect x={24} y={3} width={3} height={6} className="fill-slate-500" />
      <rect x={31} y={3} width={3} height={6} className="fill-slate-500" />
      <rect x={19} y={7} width={20} height={3} className="fill-slate-300" />
      <path d="M2 10h56l-1.5 4.5 2 1H5.5L2 12.5z" className="fill-slate-400" />
    </svg>
  );
}
