"use client";

import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { shipsByGroup, type ShipGroupId } from "@/lib/shipwreck/shipGroups";
import { getShip } from "@/lib/shipwreck/ships";
import {
  MADE_UP,
  SAILING_TODAY,
  shortNameOf,
} from "@/lib/shipwreck/ships/names";
import type { ShipId } from "@/lib/shipwreck/ships/types";
import { ALL_STICKERS } from "@/lib/shipwreck/stickers";
import { SHIPWRECK_VERSION } from "@/lib/shipwreck/version";
import Icon from "./Icon";
import ShipPicture from "./ShipPicture";
import { FOCUS } from "./styles";

/**
 * Ships (1.63): where the game opens. Every ship as a big picture card,
 * grouped by what happens in her story (`shipsByGroup`), with the game's
 * other ways to play as big icon-and-word tiles above them. A card opens her
 * own step (the title with her 3D model and Play). Nothing is placed by
 * hand: a new ship joins her group from her data.
 */
interface ShipsHomeProps {
  /** The save's chosen ship, if one was ever chosen: the Last time tile,
   *  and a mark on her card. */
  lastShip?: ShipId;
  /** Opens her step. */
  onOpenShip: (ship: ShipId) => void;
  /** Each ship's paint (the save's), for her picture's funnels. */
  liveries?: Partial<Record<ShipId, string>>;
  /** Ship crash: ram mode for the last ship, her step, the rammer row. */
  onShipCrash?: () => void;
  /** No ship crash played yet: the Ship crash tile wears "New!". */
  crashNew?: boolean;
  onChallenges?: () => void;
  onStickers?: () => void;
  stickerCount?: number;
  /** Shown once the album has a photo, or "failed" when it can't be read. */
  photoCount?: number | "failed";
  onPhotos?: () => void;
  onLineUp?: () => void;
  /** A control to give focus to on opening (the way back from somewhere). */
  focusTestId?: string | null;
}

const TILE = `pointer-events-auto relative flex min-h-20 touch-manipulation flex-col items-center justify-center gap-1 rounded-2xl border px-2 py-2 text-center text-base font-bold leading-tight shadow-lg shadow-black/40 active:scale-95 short:min-h-12 short:flex-row short:gap-2 short:px-3 short:py-1 short:text-sm ${FOCUS}`;
/** Three to a row on a phone, a fixed width from `sm`, beside each other on
 *  a short screen. */
const TILE_SIZE =
  "w-[calc((100%-1rem)/3)] sm:w-28 lg:w-32 short:w-auto short:min-w-28";

function Tile({
  testId,
  label,
  className,
  onClick,
  icon,
  word,
  children,
}: {
  testId: string;
  label: string;
  className: string;
  onClick: () => void;
  icon: ReactNode;
  word: string;
  children?: ReactNode;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      aria-label={label}
      onClick={onClick}
      className={`${TILE} ${TILE_SIZE} ${className}`}
    >
      <span aria-hidden="true" className="flex items-center">
        {icon}
      </span>
      <span>{word}</span>
      {children}
    </button>
  );
}

export function shipLabel(id: ShipId): string {
  const s = getShip(id);
  const length = Math.round(s.loa);
  return MADE_UP.has(id)
    ? `Ship: ${s.name}, a made-up ship from a film, ${length} metres long`
    : `Ship: ${s.name}, ${s.year}, ${length} metres long${SAILING_TODAY.has(id) ? ", sailing today" : ""}`;
}

/** The groups and their ships: the data never changes while the game runs. */
const GROUPS = shipsByGroup();

export default function ShipsHome({
  lastShip,
  onOpenShip,
  liveries = {},
  onShipCrash,
  crashNew = false,
  onChallenges,
  onStickers,
  stickerCount = 0,
  photoCount = 0,
  onPhotos,
  onLineUp,
  focusTestId = null,
}: ShipsHomeProps) {
  const scroller = useRef<HTMLDivElement>(null);

  // The way back (from her step, the challenges, the stickers...): focus
  // the card or tile it left from, so a keyboard or VoiceOver user is
  // where they were. It scrolls into view with it.
  useEffect(() => {
    if (!focusTestId) return;
    const el = scroller.current?.querySelector<HTMLElement>(
      `[data-testid="${focusTestId}"]`
    );
    if (!el) return;
    el.focus();
    el.scrollIntoView?.({ block: "nearest" });
  }, [focusTestId]);

  const jump = (id: ShipGroupId) => {
    const heading = document.getElementById(`shipwreck-group-heading-${id}`);
    if (!heading) return;
    heading.scrollIntoView?.({ block: "start" });
    heading.focus({ preventScroll: true });
  };

  const showPhotos = !!onPhotos && (photoCount === "failed" || photoCount > 0);

  return (
    <main
      data-testid="shipwreck-screen"
      data-step="ships"
      className="pointer-events-auto absolute inset-0 flex flex-col bg-slate-950/80"
    >
      {/* The name and What's new, pinned. */}
      <header
        className={`w-full shrink-0 border-b border-white/10 bg-slate-950/70 pb-2 ${SAFE_TOP} ${SAFE_SIDES}`}
      >
        <div className="relative flex items-center justify-center">
          <h1
            data-testid="shipwreck-title"
            className="text-3xl font-semibold tracking-wide text-slate-50 sm:text-4xl short:text-2xl"
          >
            Shipwreck
          </h1>
          <Link
            href="/shipwreck/versions"
            className={`absolute right-0 top-1/2 inline-flex min-h-11 -translate-y-1/2 items-center gap-1 rounded-full px-1 text-sm font-semibold text-sky-300 underline underline-offset-4 hover:text-sky-200 ${FOCUS}`}
          >
            <Icon name="sparkle" className="hidden size-5 shrink-0 sm:block" />
            What&apos;s new
            <span className="sr-only"> · v{SHIPWRECK_VERSION}</span>
          </Link>
        </div>
      </header>

      <div
        ref={scroller}
        data-testid="shipwreck-ships-home"
        className={`min-h-0 flex-1 overflow-y-auto overscroll-contain motion-reduce:scroll-auto ${SAFE_BOTTOM}`}
      >
        <div className={`mx-auto w-full max-w-6xl ${SAFE_SIDES}`}>
          {/* Other ways to play: big tiles, a picture and a word each. */}
          <nav
            aria-label="Ways to play"
            data-testid="shipwreck-modes"
            className="flex flex-wrap justify-center gap-2 pt-3 short:pt-2"
          >
            {lastShip && (
              <Tile
                testId="shipwreck-last-ship"
                label={`Last time: the ${getShip(lastShip).name}`}
                onClick={() => onOpenShip(lastShip)}
                className="border-sky-300/70 bg-sky-950/90 text-slate-50 hover:bg-sky-900"
                icon={
                  <ShipPicture
                    spec={getShip(lastShip)}
                    livery={liveries[lastShip] ?? null}
                    className="h-8 w-24 short:h-6 short:w-16"
                  />
                }
                word="Last time"
              />
            )}
            {onShipCrash && (
              <Tile
                testId="shipwreck-crash-open"
                label="Ship crash: pick a ship to bump into another"
                onClick={onShipCrash}
                className="border-orange-100 bg-orange-300 text-slate-950 hover:bg-orange-200"
                icon={
                  <>
                    <Icon name="boat" className="size-8 short:size-6" />
                    <Icon name="collision" className="size-6 short:size-5" />
                    <Icon
                      name="boat"
                      className="size-8 -scale-x-100 short:size-6"
                    />
                  </>
                }
                word="Ship crash"
              >
                {crashNew && (
                  <span
                    data-testid="shipwreck-crash-new"
                    className="absolute -right-1 -top-2 rounded-full border border-slate-950 bg-white px-2 text-xs font-bold leading-5 text-slate-950"
                  >
                    New!
                  </span>
                )}
              </Tile>
            )}
            {onChallenges && (
              <Tile
                testId="shipwreck-challenges-open"
                label="Challenges: ship crash puzzles to win stars"
                onClick={onChallenges}
                className="border-amber-100 bg-amber-300 text-slate-950 hover:bg-amber-200"
                icon={
                  <Icon
                    name="star"
                    className="size-8 fill-slate-950 short:size-6"
                  />
                }
                word="Challenges"
              />
            )}
            {onStickers && (
              <Tile
                testId="shipwreck-stickers-open-book"
                label={`Stickers: your sticker book, ${stickerCount} of ${ALL_STICKERS.length}`}
                onClick={onStickers}
                className="border-pink-100 bg-pink-300 text-slate-950 hover:bg-pink-200"
                icon={<Icon name="sticker" className="size-8 short:size-6" />}
                word="Stickers"
              >
                <span
                  data-testid="shipwreck-stickers-title-count"
                  className="rounded-full bg-slate-950 px-2 text-xs font-bold leading-5 text-pink-100"
                >
                  {stickerCount} / {ALL_STICKERS.length}
                </span>
              </Tile>
            )}
            {showPhotos && (
              <Tile
                testId="shipwreck-photos-open"
                label={
                  photoCount === "failed"
                    ? "My photos: can't open them"
                    : `My photos: ${photoCount}`
                }
                onClick={onPhotos}
                className="border-white/25 bg-slate-800 text-slate-50 hover:bg-slate-700"
                icon={<Icon name="camera" className="size-8 short:size-6" />}
                word="My photos"
              >
                {photoCount === "failed" && (
                  <span
                    aria-hidden="true"
                    className="absolute right-1 top-1 rounded-full bg-amber-300 px-2 text-sm font-bold text-slate-950"
                  >
                    !
                  </span>
                )}
              </Tile>
            )}
            {onLineUp && (
              <Tile
                testId="shipwreck-lineup-open"
                label="Line up: every ship side by side at her real size"
                onClick={onLineUp}
                className="border-sky-100 bg-sky-300 text-slate-950 hover:bg-sky-200"
                icon={<Icon name="lineup" className="size-8 short:size-6" />}
                word="Line up"
              />
            )}
          </nav>

          {/* Jump to a group: pinned while the ships scroll under it. */}
          <nav
            aria-label="Jump to a group of ships"
            data-testid="shipwreck-groups"
            className="sticky top-0 z-10 -mx-1 mt-3 grid grid-cols-6 gap-1 bg-slate-950/95 px-1 py-2 sm:flex sm:flex-wrap sm:justify-center sm:gap-2 short:mt-2 short:flex short:py-1"
          >
            {GROUPS.map(({ group }) => (
              <button
                key={group.id}
                type="button"
                data-testid={`shipwreck-group-${group.id}`}
                aria-label={`Go to ${group.says}`}
                onClick={() => jump(group.id)}
                className={`flex min-h-14 touch-manipulation flex-col items-center justify-center gap-0.5 rounded-xl border border-white/15 bg-slate-800 px-1 text-xs font-semibold leading-tight text-slate-50 hover:bg-slate-700 active:scale-95 sm:min-h-12 sm:flex-row sm:gap-2 sm:rounded-full sm:px-4 sm:text-base short:min-h-12 short:flex-row short:gap-1.5 short:rounded-full short:px-3 short:text-sm ${FOCUS}`}
              >
                <Icon
                  name={group.icon}
                  className="size-6 shrink-0 short:size-5"
                />
                <span className="text-center">{group.word}</span>
              </button>
            ))}
          </nav>

          {GROUPS.map(({ group, ships }) => (
            <section
              key={group.id}
              aria-labelledby={`shipwreck-group-heading-${group.id}`}
              data-testid={`shipwreck-group-section-${group.id}`}
              className="pb-2"
            >
              <h2
                id={`shipwreck-group-heading-${group.id}`}
                tabIndex={-1}
                // Below the pinned chips when jumped to. A jump chip moves
                // focus here, so it shows where you landed: a ring on any
                // focus (a tap too), not only a keyboard's. The page is
                // the night's dark in either theme, so the ring is too.
                className="flex scroll-mt-20 items-center gap-2 rounded-xl px-1 pb-2 pt-4 text-xl font-bold text-slate-50 outline-none focus:ring-2 focus:ring-sky-300 focus:ring-offset-2 focus:ring-offset-slate-950 dark:focus:ring-sky-300 dark:focus:ring-offset-slate-950 short:scroll-mt-14 short:pt-2 short:text-lg"
              >
                <Icon name={group.icon} className="size-7 shrink-0" />
                {group.word}
              </h2>
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 short:grid-cols-4">
                {ships.map((id) => (
                  <li key={id} className="flex">
                    <ShipCard
                      id={id}
                      last={id === lastShip}
                      livery={liveries[id] ?? null}
                      onOpen={() => onOpenShip(id)}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}

/** A ship's card: her picture over her name, big enough to tap. */
function ShipCard({
  id,
  last,
  livery,
  onOpen,
}: {
  id: ShipId;
  last: boolean;
  livery: string | null;
  onOpen: () => void;
}) {
  const s = getShip(id);
  const madeUp = MADE_UP.has(id);
  const today = SAILING_TODAY.has(id);
  return (
    <button
      type="button"
      aria-label={`${shipLabel(id)}${last ? ", played last time" : ""}`}
      data-testid={`shipwreck-ship-${id}`}
      data-last={last ? "true" : undefined}
      onClick={onOpen}
      className={`relative flex min-h-24 w-full scroll-mt-24 touch-manipulation flex-col items-center justify-center gap-2 rounded-2xl border px-3 pb-3 pt-5 text-slate-50 shadow-lg shadow-black/40 hover:bg-slate-800 active:scale-95 short:min-h-[5.5rem] short:gap-1 short:pt-4 short:scroll-mt-16 ${
        last
          ? "border-sky-300 bg-slate-900 ring-2 ring-sky-300/70"
          : "border-white/15 bg-slate-900"
      } ${FOCUS}`}
    >
      {last && (
        <span
          aria-hidden="true"
          className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-sky-300 px-2 text-xs font-bold leading-5 text-slate-950"
        >
          <Icon name="replay" className="size-3.5" />
          Last time
        </span>
      )}
      <ShipPicture
        spec={s}
        livery={livery}
        className="h-10 w-full sm:h-12 short:h-8"
      />
      <span className="flex flex-wrap items-center justify-center gap-1 text-center text-base font-semibold leading-tight sm:text-lg short:text-base">
        {madeUp && (
          <span
            role="img"
            aria-label="A made-up ship from a film"
            data-testid={`shipwreck-made-up-${id}`}
            className="inline-flex"
          >
            <Icon name="film-strip" className="size-4" />
          </span>
        )}
        {shortNameOf(s)}
      </span>
      {today && (
        <span
          role="img"
          aria-label="A real ship, sailing today"
          data-testid={`shipwreck-sailing-today-${id}`}
          className="inline-flex items-center gap-1 rounded-full bg-emerald-700 px-2 text-xs font-bold leading-5 text-white"
        >
          <Icon name="afloat" className="size-4" />
          Sailing today
        </span>
      )}
    </button>
  );
}
