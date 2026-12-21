"use client";

/* eslint-disable @next/next/no-img-element -- pictures are data URLs made on the device */
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { starsFor } from "@/lib/wingworks/progress/unlocks";
import { GROUP_ORDER, PARTS } from "@/lib/wingworks/parts/catalog";
import type { PartGroup, PartId } from "@/lib/wingworks/parts/types";
import Icon, { GROUP_ICON, GROUP_LABEL } from "../look/icons";
import { PART_LABEL } from "../look/labels";
import { GLASS } from "../look/palette";
import { partThumb, requestPartThumbs } from "../look/partThumbs";
import useThumbs from "../look/useThumbs";

/**
 * Parts you can drag on, and both cockpits (the one in use is dimmed;
 * the other swaps in), cockpits first.
 */
export const TRAY: Record<PartGroup, PartId[]> = GROUP_ORDER.reduce(
  (acc, g) => {
    acc[g] = (Object.keys(PARTS) as PartId[])
      .filter(
        (id) => PARTS[id].group === g && (PARTS[id].mount || PARTS[id].cockpit)
      )
      .sort((a, b) => Number(!PARTS[a].cockpit) - Number(!PARTS[b].cockpit));
    return acc;
  },
  {} as Record<PartGroup, PartId[]>
);
export const TRAY_GROUPS = GROUP_ORDER.filter((g) => TRAY[g].length > 0);

interface PartsTrayProps {
  group: PartGroup;
  onGroup: (g: PartGroup) => void;
  /** A finger (or the mouse) came down on a part's tile. */
  onPartDown: (
    part: PartId,
    event: ReactPointerEvent<HTMLButtonElement>
  ) => void;
  /**
   * Enter or Space on a tile: the keyboard picks the part up (the other
   * cockpit swaps in at once; false says the swap was refused, and its
   * tile shakes).
   */
  onPartKey: (part: PartId) => boolean | void;
  /** The part being held, if any (its tile dims). */
  holding: PartId | null;
  /** The cockpit the plane is built on (its tile dims and does nothing). */
  inUse?: PartId;
  /**
   * Parts the child has (the kit, the stars' tiers, grandfathered ones).
   * A tile for any other part is locked. Left out: every part is open.
   */
  unlocked?: ReadonlySet<PartId>;
}

/** How long a refused tile shakes, ms. */
const SHAKE_MS = 450;

function Tile({
  part,
  onDown,
  onKey,
  dim,
  inUse,
  pan,
  locked,
}: {
  part: PartId;
  onDown: PartsTrayProps["onPartDown"];
  onKey: PartsTrayProps["onPartKey"];
  dim: boolean;
  inUse: boolean;
  /**
   * The row overflows: a sideways swipe scrolls it, so only an up or down
   * move drags (useBuildDrag reads `data-pan`). Otherwise the tile takes
   * every touch and a drag goes any way, as in 0.1.
   */
  pan: boolean;
  /** Not opened yet: shown dimmed with its lock and star number. */
  locked: boolean;
}) {
  const need = locked ? starsFor(part) : 0;
  const src = partThumb(part);
  // A refused keyboard swap: a short shake, as a refused drop shows red.
  const [refused, setRefused] = useState(0);
  useEffect(() => {
    if (!refused) return;
    const t = window.setTimeout(() => setRefused(0), SHAKE_MS);
    return () => window.clearTimeout(t);
  }, [refused]);
  return (
    <button
      type="button"
      data-testid={`tile-${part}`}
      data-refused={refused ? "true" : undefined}
      data-pan={pan ? "x" : undefined}
      data-locked={locked || undefined}
      aria-label={
        locked
          ? `${PART_LABEL[part]}, locked, needs ${need} stars`
          : PART_LABEL[part]
      }
      aria-disabled={locked || undefined}
      aria-current={inUse || undefined}
      onPointerDown={(e) => {
        if (!inUse && !locked) onDown(part, e);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          if (locked) setRefused((n) => n + 1);
          else if (!inUse && onKey(part) === false) setRefused((n) => n + 1);
        }
      }}
      className={`group relative flex w-[84px] shrink-0 ${
        pan ? "touch-pan-x" : "touch-none"
      } snap-start flex-col items-center gap-0.5 rounded-2xl bg-gradient-to-b from-white/90 to-[#eef1f5]/80 px-1 pt-1.5 pb-1.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.9),0_2px_8px_rgba(20,40,70,0.08)] transition focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none sm:w-[92px] ${
        locked ? "" : "active:scale-95"
      } ${dim || inUse ? "opacity-40" : ""} ${refused ? "ww-shake" : ""}`}
    >
      <span className="grid size-[62px] place-items-center sm:size-[68px]">
        {src ? (
          <img
            src={src}
            alt=""
            draggable={false}
            className={`pointer-events-none size-full object-contain drop-shadow-[0_3px_4px_rgba(20,30,50,0.18)] ${
              locked ? "opacity-40 brightness-75 grayscale" : ""
            }`}
          />
        ) : (
          <span className="size-10 animate-pulse rounded-full bg-slate-200" />
        )}
      </span>
      {locked ? (
        <span
          data-testid={`lock-${part}`}
          className="absolute top-1 right-1 flex"
        >
          <span className="flex h-6 items-center gap-1 rounded-full bg-white/85 px-2 text-xs font-semibold text-slate-600 shadow-[0_1px_4px_rgba(20,40,70,0.18)]">
            <Icon name="lock" className="size-3.5" />
            {need}
            <Icon name="star" className="size-3 text-amber-500" />
          </span>
        </span>
      ) : null}
      <span className="text-[11px] leading-tight font-medium text-slate-600">
        {PART_LABEL[part]}
      </span>
    </button>
  );
}

/**
 * The parts tray: a row of group tabs (pictures) over big tiles with
 * rendered pictures of the real parts. Drag a tile onto the plane.
 */
export default function PartsTray({
  group,
  onGroup,
  onPartDown,
  onPartKey,
  holding,
  inUse,
  unlocked,
}: PartsTrayProps) {
  useThumbs();
  // Only the open group's pictures are made; the next group's follow when
  // the page is quiet, so a tab tap rarely waits.
  useEffect(() => {
    requestPartThumbs(TRAY[group]);
    const next =
      TRAY_GROUPS[(TRAY_GROUPS.indexOf(group) + 1) % TRAY_GROUPS.length];
    const timer = window.setTimeout(() => requestPartThumbs(TRAY[next]), 800);
    return () => window.clearTimeout(timer);
  }, [group]);

  // Does the row overflow? Only then does a sideways swipe scroll it.
  const row = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const check = () => setScrolls(el.scrollWidth > el.clientWidth + 1);
    check();
    window.addEventListener("resize", check);
    const watch =
      typeof ResizeObserver === "function" ? new ResizeObserver(check) : null;
    watch?.observe(el);
    return () => {
      window.removeEventListener("resize", check);
      watch?.disconnect();
    };
  }, [group]);

  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const onTabKey = (e: ReactKeyboardEvent<HTMLButtonElement>, at: number) => {
    const n = TRAY_GROUPS.length;
    const to =
      e.key === "ArrowRight"
        ? (at + 1) % n
        : e.key === "ArrowLeft"
          ? (at - 1 + n) % n
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? n - 1
              : -1;
    if (to < 0) return;
    e.preventDefault();
    onGroup(TRAY_GROUPS[to]);
    tabs.current[to]?.focus();
  };

  return (
    <div
      data-testid="parts-tray"
      className={`${GLASS} pointer-events-auto flex max-w-full min-w-0 flex-col gap-2 rounded-[22px] p-2 portrait:w-full`}
    >
      <div role="tablist" aria-label="Parts" className="flex gap-1">
        {TRAY_GROUPS.map((g, i) => {
          const on = g === group;
          return (
            <button
              key={g}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`tray-tab-${g}`}
              aria-selected={on}
              aria-controls="tray-panel"
              aria-label={GROUP_LABEL[g]}
              title={GROUP_LABEL[g]}
              tabIndex={on ? 0 : -1}
              onClick={() => onGroup(g)}
              onKeyDown={(e) => onTabKey(e, i)}
              className={`grid h-11 min-w-0 max-w-14 flex-1 place-items-center rounded-xl sm:w-12 sm:flex-none transition focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none active:scale-95 ${
                on
                  ? "bg-white text-[#2f7fd8] shadow-[0_2px_8px_rgba(20,40,70,0.12)]"
                  : "text-slate-500 hover:bg-white/50"
              }`}
            >
              <Icon name={GROUP_ICON[g]} className="size-[22px]" />
            </button>
          );
        })}
      </div>
      <div
        role="tabpanel"
        id="tray-panel"
        aria-labelledby={`tray-tab-${group}`}
        ref={row}
        data-testid="tray-row"
        className={`flex snap-x ${
          scrolls ? "touch-pan-x" : "touch-none"
        } gap-2 overflow-x-auto overscroll-x-contain p-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden`}
      >
        {TRAY[group].map((p) => (
          <Tile
            key={p}
            part={p}
            onDown={onPartDown}
            onKey={onPartKey}
            dim={holding === p}
            inUse={inUse === p}
            pan={scrolls}
            locked={unlocked ? !unlocked.has(p) : false}
          />
        ))}
      </div>
    </div>
  );
}
