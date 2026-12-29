"use client";

import type { ReactNode } from "react";
import { ALL_STICKERS } from "@/lib/shipwreck/stickers";
import Icon from "./Icon";
import { FOCUS } from "./styles";

/**
 * The game's other ways to play (1.63; a slim row since 1.64, so the ship
 * stays the hero): a picture and a word each, at the top of the start
 * screen on every device.
 */
export interface ModeTilesProps {
  /** Ship crash: ram mode for the ship on screen, the rammer row. */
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
  /** Bath time (1.70): her 3D-printed toy in the tub. */
  onBath?: () => void;
  /** Pull the plug (1.96): the whole ocean goes down the hole. */
  onUnplug?: () => void;
}

/** Icon over word on a phone, icon beside word from `sm` and on a phone on
 *  its side (a small one: words only, or they push the account button off);
 *  never under 48 px tall. */
const TILE = `pointer-events-auto relative flex min-h-14 flex-auto touch-manipulation flex-col items-center justify-center gap-0.5 rounded-xl border px-1.5 text-center text-xs font-bold leading-tight active:scale-95 sm:min-h-12 sm:flex-none sm:flex-row sm:gap-1 sm:px-2 lg:gap-1.5 md:px-3 md:text-sm short:min-h-12 short:flex-initial short:flex-row short:gap-1.5 short:px-2.5 short:max-[899px]:min-w-12 short:max-[899px]:px-1.5 short:text-xs ${FOCUS} focus-visible:ring-4 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950`;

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
      className={`${TILE} ${className}`}
    >
      <span
        aria-hidden="true"
        className="flex shrink-0 items-center short:max-[899px]:hidden"
      >
        {icon}
      </span>
      <span>{word}</span>
      {children}
    </button>
  );
}

const ICON = "size-6 short:size-5";

export default function ModeTiles({
  onShipCrash,
  crashNew = false,
  onChallenges,
  onStickers,
  stickerCount = 0,
  photoCount = 0,
  onPhotos,
  onLineUp,
  onBath,
  onUnplug,
}: ModeTilesProps) {
  const showPhotos = !!onPhotos && (photoCount === "failed" || photoCount > 0);
  return (
    <nav
      aria-label="Ways to play"
      data-testid="shipwreck-modes"
      className="flex gap-1.5 sm:justify-center sm:gap-2 short:justify-start short:gap-1.5"
    >
      {onBath && (
        <Tile
          testId="shipwreck-bath-open"
          label="Bath time: sink a 3D-printed toy ship in the bath"
          onClick={onBath}
          className="border-teal-50 bg-teal-300 text-slate-950 hover:bg-teal-200"
          icon={<Icon name="duck" className={ICON} />}
          word="Bath time"
        />
      )}
      {onUnplug && (
        <Tile
          testId="shipwreck-unplug-open"
          label="Pull the plug: let all the water out of the ocean"
          onClick={onUnplug}
          className="border-cyan-50 bg-cyan-300 text-slate-950 hover:bg-cyan-200"
          icon={<Icon name="plug" className={ICON} />}
          word="Unplug!"
        />
      )}
      {onShipCrash && (
        <Tile
          testId="shipwreck-crash-open"
          label="Ship crash: pick a ship to bump into another"
          onClick={onShipCrash}
          className="border-orange-100 bg-orange-300 text-slate-950 hover:bg-orange-200"
          icon={<Icon name="collision" className={ICON} />}
          word="Ship crash"
        >
          {crashNew && (
            <span
              data-testid="shipwreck-crash-new"
              className="absolute -right-1 -top-2 rounded-full border border-slate-950 bg-white px-1.5 text-xs font-bold leading-4 text-slate-950"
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
          icon={<Icon name="star" className={`${ICON} fill-slate-950`} />}
          word="Challenges"
        />
      )}
      {onStickers && (
        <Tile
          testId="shipwreck-stickers-open-book"
          label={`Stickers: your sticker book, ${stickerCount} of ${ALL_STICKERS.length}`}
          onClick={onStickers}
          className="border-pink-100 bg-pink-300 text-slate-950 hover:bg-pink-200"
          icon={<Icon name="sticker" className={ICON} />}
          word="Stickers"
        >
          <span
            data-testid="shipwreck-stickers-title-count"
            className="hidden rounded-full bg-slate-950 px-2 text-xs font-bold leading-5 text-pink-100 lg:inline short:hidden"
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
          icon={<Icon name="camera" className={ICON} />}
          word="My photos"
        >
          {photoCount === "failed" && (
            <span
              aria-hidden="true"
              className="absolute -right-1 -top-2 rounded-full bg-amber-300 px-2 text-sm font-bold leading-5 text-slate-950"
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
          icon={<Icon name="lineup" className={ICON} />}
          word="Line up"
        />
      )}
    </nav>
  );
}
