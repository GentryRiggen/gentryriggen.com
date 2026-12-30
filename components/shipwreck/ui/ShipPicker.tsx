"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { shipsByGroup, type ShipGroupId } from "@/lib/shipwreck/shipGroups";
import { getShip } from "@/lib/shipwreck/ships";
import {
  fullNameOf,
  MADE_UP,
  madeUpWords,
  SAILING_TODAY,
  shortNameOf,
} from "@/lib/shipwreck/ships/names";
import type { ShipId } from "@/lib/shipwreck/ships/types";
import Icon from "./Icon";
import ShipThumb from "./ShipThumb";
import { FOCUS, ROUND } from "./styles";

/**
 * The ship picker (1.64): every ship's picture, grouped by what happens in
 * her story (`shipsByGroup`), beside or under the live 3D ship. A tap
 * swaps the ship on the stage; nothing else moves. On a phone held upright
 * it is one row to swipe, and "All ships" opens it as a full page; on every
 * other screen it is a scrolling grid. Nothing is placed by hand: a new
 * ship joins her group from her data.
 *
 * One radio group: Tab reaches the chosen ship, the arrow keys (Home, End)
 * choose the next.
 */
interface ShipPickerProps {
  ship: ShipId;
  onShip: (ship: ShipId) => void;
  /** The phone's full page of ships is open. */
  isAllOpen: boolean;
  onAllOpen: (open: boolean) => void;
  /** The ship played last, when another is on the stage. */
  lastShip?: ShipId | null;
}

export function shipLabel(id: ShipId): string {
  const s = getShip(id);
  const length = Math.round(s.loa);
  return MADE_UP.has(id)
    ? `Ship: ${fullNameOf(s)}, ${madeUpWords(id)}, ${length} metres long`
    : `Ship: ${fullNameOf(s)}, ${s.year}, ${length} metres long${SAILING_TODAY.has(id) ? ", sailing today" : ""}`;
}

/** The groups and their ships: the data never changes while the game runs. */
const GROUPS = shipsByGroup();
/** Every ship in the picker's order (the arrows' and arrow keys'). */
export const PICKER_ORDER: readonly ShipId[] = GROUPS.flatMap((g) => g.ships);

/** The ship `by` places along the picker from `from`, wrapping. */
export function shipBeside(from: ShipId, by: number): ShipId {
  const n = PICKER_ORDER.length;
  return PICKER_ORDER[(PICKER_ORDER.indexOf(from) + by + n) % n];
}

/** The radio group's own keys. */
export function pickerKeyTarget(key: string, from: ShipId): ShipId | null {
  if (key === "Home") return PICKER_ORDER[0];
  if (key === "End") return PICKER_ORDER[PICKER_ORDER.length - 1];
  if (key === "ArrowRight" || key === "ArrowDown") return shipBeside(from, 1);
  if (key === "ArrowLeft" || key === "ArrowUp") return shipBeside(from, -1);
  return null;
}

/** Scrolls `box` alone (never the page) the one way it scrolls: the phone's
 *  row sideways, the grid down. Never both: the site scrolls smoothly, and
 *  a second change would stop the first one. */
function scrollBox(box: HTMLElement, dx: number, dy: number): void {
  if (box.scrollWidth > box.clientWidth + 1) {
    if (dx !== 0) box.scrollLeft += dx;
  } else if (dy !== 0) box.scrollTop += dy;
}

/** How far to scroll so `[a, b]` is inside `[lo, hi]` (0: it is). */
function into(a: number, b: number, lo: number, hi: number): number {
  return a < lo ? a - lo : b > hi ? b - hi : 0;
}

/** Scrolls `box` until `el` is inside it. */
function reveal(box: HTMLElement, el: HTMLElement): void {
  const b = box.getBoundingClientRect();
  const e = el.getBoundingClientRect();
  const pad = 8;
  scrollBox(
    box,
    into(e.left, e.right, b.left + pad, b.right - pad),
    into(e.top, e.bottom, b.top + pad, b.bottom - pad)
  );
}

export default function ShipPicker({
  ship,
  onShip,
  isAllOpen,
  onAllOpen,
  lastShip = null,
}: ShipPickerProps) {
  const box = useRef<HTMLDivElement>(null);
  const cards = useRef(new Map<ShipId, HTMLButtonElement>());
  const closeRef = useRef<HTMLButtonElement>(null);
  const allRef = useRef<HTMLButtonElement>(null);

  // The chosen ship's card in view: on opening, when the arrows beside the
  // ship or Last time change her, and when the phone's page opens or shuts.
  useEffect(() => {
    const card = cards.current.get(ship);
    if (box.current && card) reveal(box.current, card);
  }, [ship, isAllOpen]);

  // The phone's page takes focus when it opens and gives it back.
  const opened = useRef(false);
  useEffect(() => {
    if (isAllOpen) {
      opened.current = true;
      closeRef.current?.focus();
    } else if (opened.current) {
      opened.current = false;
      allRef.current?.focus();
    }
  }, [isAllOpen]);

  const jump = (id: ShipGroupId) => {
    const el = box.current;
    const first = GROUPS.find((g) => g.group.id === id)?.ships[0];
    if (!el || !first) return;
    // The group at the start of the row or the top of the grid (its
    // section, as its heading is sticky in the row).
    const b = el.getBoundingClientRect();
    const section = cards.current
      .get(first)
      ?.closest('[role="group"]')
      ?.getBoundingClientRect();
    if (!section) return;
    scrollBox(el, section.left - b.left - 8, section.top - b.top);
    cards.current.get(first)?.focus({ preventScroll: true });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // From the card with focus (a jump chip may have moved it).
    const at = PICKER_ORDER.find((id) => cards.current.get(id) === e.target);
    const next = pickerKeyTarget(e.key, at ?? ship);
    if (next === null) return;
    e.preventDefault();
    onShip(next);
    cards.current.get(next)?.focus({ preventScroll: true });
  };

  // The phone's row, or the grid every other screen has (and "All ships").
  const grid = isAllOpen;
  return (
    <section
      aria-label={isAllOpen ? "All ships" : "Ships"}
      data-testid="shipwreck-picker"
      data-all={isAllOpen || undefined}
      {...(isAllOpen ? { role: "dialog", "aria-modal": true } : {})}
      onKeyDown={(e) => {
        if (isAllOpen && e.key === "Escape") onAllOpen(false);
      }}
      className={
        grid
          ? `visible pointer-events-auto fixed inset-0 z-30 flex flex-col bg-slate-950 ${SAFE_TOP}`
          : "pointer-events-auto flex min-h-0 shrink-0 flex-col bg-slate-950 sm:flex-[5_1_0%] lg:w-[29rem] lg:flex-none short:w-[calc(19.5rem+max(1rem,env(safe-area-inset-right)))] max-md:short:w-[calc(10.5rem+max(1rem,env(safe-area-inset-right)))] short:flex-none"
      }
    >
      {isAllOpen && (
        <div className={`flex items-center gap-3 pb-1 ${SAFE_SIDES}`}>
          <h2 className="flex-1 text-2xl font-bold text-slate-50">All ships</h2>
          <button
            ref={closeRef}
            type="button"
            aria-label="Close all ships"
            data-testid="shipwreck-all-close"
            onClick={() => onAllOpen(false)}
            className={`${ROUND} size-12`}
          >
            <Icon name="close" className="size-6" />
          </button>
        </div>
      )}
      {!isAllOpen && (
        <div
          className={`flex flex-wrap items-center gap-2 pb-1 pt-2 ${SAFE_SIDES} lg:pl-2 lg:pt-0 short:pl-2 short:pt-0`}
        >
          <h3 className="flex-1 text-base font-bold text-slate-50 sm:text-lg short:sr-only">
            Pick a ship
          </h3>
          {lastShip && lastShip !== ship && (
            <button
              type="button"
              data-testid="shipwreck-last-ship"
              aria-label={`Last time: the ${getShip(lastShip).name}`}
              onClick={() => onShip(lastShip)}
              className={`flex min-h-12 touch-manipulation items-center gap-2 rounded-xl border border-white/25 bg-slate-800 p-1 pr-3 text-sm font-semibold text-slate-50 active:scale-95 max-md:short:flex-1 ${FOCUS}`}
            >
              <ShipThumb
                ship={lastShip}
                eager
                className="h-9 w-auto rounded-lg"
              />
              Last time
            </button>
          )}
          <button
            ref={allRef}
            type="button"
            data-testid="shipwreck-all-open"
            aria-label={`See all ${PICKER_ORDER.length} ships`}
            onClick={() => onAllOpen(true)}
            className={`flex min-h-12 touch-manipulation items-center gap-1.5 whitespace-nowrap rounded-xl border border-sky-300/60 bg-sky-950 px-3 text-sm font-bold text-sky-100 active:scale-95 max-md:short:flex-1 max-md:short:justify-center ${FOCUS}`}
          >
            <Icon name="places" className="size-5" />
            See all {PICKER_ORDER.length}
          </button>
        </div>
      )}
      {/* Jump to a group: on the page of every ship. */}
      {isAllOpen && (
        <nav
          aria-label="Jump to a group of ships"
          data-testid="shipwreck-groups"
          className={`mx-auto grid w-full max-w-5xl shrink-0 grid-cols-7 gap-1 pb-2 pt-1 sm:gap-2 ${SAFE_SIDES}`}
        >
          {GROUPS.map(({ group }) => (
            <button
              key={group.id}
              type="button"
              data-testid={`shipwreck-group-${group.id}`}
              aria-label={`Go to ${group.says}`}
              onClick={() => jump(group.id)}
              className={`flex min-h-12 touch-manipulation flex-col items-center justify-center gap-0.5 rounded-xl border border-white/15 bg-slate-800 px-0.5 text-[0.7rem] font-semibold leading-none text-slate-50 hover:bg-slate-700 active:scale-95 sm:text-xs short:text-[0.65rem] ${FOCUS}`}
            >
              <Icon
                name={group.icon}
                className="size-5 shrink-0 sm:size-6 short:size-5"
              />
              <span className="text-center">
                {group.id === "today" ? "Today" : group.word}
              </span>
            </button>
          ))}
        </nav>
      )}
      <div className="flex min-h-0 flex-1">
        <div
          ref={box}
          role="radiogroup"
          aria-label="Pick a ship"
          data-testid="shipwreck-ships"
          onKeyDown={onKeyDown}
          className={
            grid
              ? `min-h-0 flex-1 overflow-y-auto overscroll-contain ${SAFE_BOTTOM} ${SAFE_SIDES}`
              : `flex min-w-0 flex-1 gap-4 overflow-x-auto overscroll-contain pl-4 pr-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:block sm:overflow-x-hidden sm:overflow-y-auto sm:pr-4 lg:pl-2 short:block short:overflow-x-hidden short:overflow-y-auto short:pl-2 short:pr-[max(1rem,env(safe-area-inset-right))] pb-2 lg:pb-[max(0.75rem,env(safe-area-inset-bottom))] short:pb-[max(0.75rem,env(safe-area-inset-bottom))]`
          }
        >
          {GROUPS.map(({ group, ships }) => (
            <div
              key={group.id}
              role="group"
              aria-labelledby={`shipwreck-group-heading-${group.id}`}
              data-testid={`shipwreck-group-section-${group.id}`}
              className={
                grid
                  ? "pb-2"
                  : "flex shrink-0 flex-col sm:block sm:pb-2 short:block short:pb-2"
              }
            >
              <h3
                id={`shipwreck-group-heading-${group.id}`}
                className={`flex items-center gap-1.5 font-bold text-slate-50 ${
                  grid
                    ? "mx-auto max-w-5xl py-2 text-xl"
                    : "sticky left-0 w-max pb-1 text-sm sm:static sm:w-auto sm:py-1.5 sm:text-lg short:static short:w-auto short:py-1 short:text-sm"
                }`}
              >
                <Icon
                  name={group.icon}
                  className={grid ? "size-6" : "size-4 sm:size-6 short:size-4"}
                />
                {group.word}
              </h3>
              <div
                className={
                  grid
                    ? "mx-auto grid max-w-5xl grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6 short:grid-cols-5"
                    : "flex flex-1 gap-2 sm:grid sm:grid-cols-4 lg:grid-cols-3 short:grid short:grid-cols-2 max-md:short:grid-cols-1"
                }
              >
                {ships.map((id) => (
                  <ShipCard
                    key={id}
                    id={id}
                    chosen={id === ship}
                    wide={!grid}
                    onPick={() => {
                      onShip(id);
                      if (isAllOpen) onAllOpen(false);
                    }}
                    register={(el) => {
                      if (el) cards.current.set(id, el);
                      else cards.current.delete(id);
                    }}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

interface ShipCardProps {
  id: ShipId;
  chosen: boolean;
  /** A fixed width in the phone's row. */
  wide: boolean;
  onPick: () => void;
  register: (el: HTMLButtonElement | null) => void;
}

/** A ship's card: her picture over her name. The chosen one has a thick
 *  bright border, a tick and a lighter name. */
function ShipCard({ id, chosen, wide, onPick, register }: ShipCardProps) {
  return (
    <button
      ref={register}
      type="button"
      role="radio"
      aria-checked={chosen}
      tabIndex={chosen ? 0 : -1}
      aria-label={shipLabel(id)}
      data-testid={`shipwreck-ship-${id}`}
      onClick={onPick}
      className={`relative flex touch-manipulation flex-col overflow-hidden rounded-xl border-[3px] text-center active:scale-95 ${
        wide ? "w-32 shrink-0 sm:w-auto short:w-auto" : ""
      } ${
        chosen
          ? "border-sky-300 bg-sky-300 text-slate-950"
          : "border-slate-700 bg-slate-800 text-slate-50 hover:border-slate-500"
      } focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300`}
    >
      <ShipThumb ship={id} className="w-full" />
      <span className="flex min-h-7 w-full flex-1 items-center justify-center gap-1 px-1 py-0.5 text-sm font-semibold leading-tight">
        {MADE_UP.has(id) && (
          <span
            role="img"
            aria-label={`A${madeUpWords(id).slice(1)}`}
            data-testid={`shipwreck-made-up-${id}`}
            className="inline-flex shrink-0"
          >
            <Icon
              name={id === "icecream" ? "icecream" : "film-strip"}
              className="size-4"
            />
          </span>
        )}
        {shortNameOf(getShip(id))}
      </span>
      {chosen && (
        <span
          aria-hidden="true"
          data-testid="shipwreck-ship-tick"
          className="absolute right-1 top-1 grid size-7 place-items-center rounded-full border-2 border-slate-950 bg-sky-300 text-slate-950"
        >
          <Icon name="check" className="size-5" />
        </span>
      )}
    </button>
  );
}
