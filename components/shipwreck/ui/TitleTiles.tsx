"use client";

import type { ReactNode } from "react";
import { SAFE_SIDES } from "@/lib/game-kit/safeArea";
import { ALL_STICKERS } from "@/lib/shipwreck/stickers";
import { FILM_PICTURE, GAME_PICTURES } from "@/lib/shipwreck/thumbs";
import Icon, { type IconName } from "./Icon";
import { FOCUS } from "./styles";

/** What opens from the Games tab and from My things. */
export interface GamesProps {
  onUnplug?: () => void;
  onBath?: () => void;
  onChallenges?: () => void;
  onFilm?: () => void;
  onBeach?: () => void;
  onDig?: () => void;
  onLineUp?: () => void;
}

export interface ThingsProps {
  onStickers?: () => void;
  stickerCount?: number;
  onPhotos?: () => void;
  /** How many photos, or "failed" when the album can't be read. */
  photoCount?: number | "failed";
}

/** A tab's page: over the ships, which stay as they were underneath. */
function Page({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section
      aria-label={label}
      className={`pointer-events-auto absolute inset-0 z-10 overflow-y-auto overscroll-contain bg-slate-950 pt-1 ${SAFE_SIDES} pb-4 lg:pb-[max(0.75rem,env(safe-area-inset-bottom))] short:pb-[max(0.75rem,env(safe-area-inset-bottom))]`}
    >
      <div className="mx-auto grid w-full max-w-5xl grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 short:grid-cols-3">
        {children}
      </div>
    </section>
  );
}

function Tile({
  testId,
  title,
  line,
  picture,
  icon,
  colour = "",
  onClick,
}: {
  testId: string;
  title: string;
  line: ReactNode;
  picture?: string;
  icon?: IconName;
  /** The colour behind an icon. */
  colour?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      className={`flex touch-manipulation flex-col overflow-hidden rounded-2xl border-2 border-slate-700 bg-slate-800 text-left hover:border-slate-500 active:scale-[0.98] motion-reduce:active:scale-100 ${FOCUS} focus-visible:ring-4 focus-visible:ring-amber-300`}
    >
      {picture ? (
        // eslint-disable-next-line @next/next/no-img-element -- a small static file, already sized
        <img
          src={picture}
          alt=""
          width={640}
          height={400}
          decoding="async"
          draggable={false}
          className="block aspect-[8/5] w-full bg-sky-900 object-cover"
        />
      ) : (
        <span
          aria-hidden="true"
          className={`grid aspect-[8/5] w-full place-items-center text-slate-950 ${colour}`}
        >
          {icon && <Icon name={icon} className="size-16 sm:size-20" />}
        </span>
      )}
      <span className="block px-3 pb-3 pt-2 sm:px-4">
        <span className="block text-lg font-bold leading-tight text-white sm:text-2xl lg:text-xl short:text-lg">
          {title}
        </span>
        <span className="block text-sm leading-snug text-slate-300 sm:text-base">
          {line}
        </span>
      </span>
    </button>
  );
}

/** Every other way to play: a new game is one more tile here. */
export function GamesTab({
  onUnplug,
  onBath,
  onChallenges,
  onFilm,
  onBeach,
  onDig,
  onLineUp,
}: GamesProps) {
  return (
    <Page label="Games">
      {onUnplug && (
        <Tile
          testId="shipwreck-unplug-open"
          title="Unplug!"
          line="Pull the plug on the ocean"
          picture={GAME_PICTURES.unplug}
          onClick={onUnplug}
        />
      )}
      {onBath && (
        <Tile
          testId="shipwreck-bath-open"
          title="Bath time"
          line="Sink a toy ship in the tub"
          picture={GAME_PICTURES.bath}
          onClick={onBath}
        />
      )}
      {onChallenges && (
        <Tile
          testId="shipwreck-challenges-open"
          title="Challenges"
          line="Crash puzzles to win stars"
          picture={GAME_PICTURES.challenges}
          onClick={onChallenges}
        />
      )}
      {onBeach && (
        <Tile
          testId="shipwreck-beach-title"
          title="Beach hunt"
          line="Find the toys that washed up"
          picture={GAME_PICTURES.beach}
          onClick={onBeach}
        />
      )}
      {onDig && (
        <Tile
          testId="shipwreck-dig-title"
          title="The big dig"
          line="Dig up a ship from under a farm"
          picture={GAME_PICTURES.dig}
          onClick={onDig}
        />
      )}
      {onFilm && (
        <Tile
          testId="shipwreck-film-open"
          title="Titanic, the film"
          line="Watch her last night"
          picture={FILM_PICTURE}
          onClick={onFilm}
        />
      )}
      {onLineUp && (
        <Tile
          testId="shipwreck-lineup-open"
          title="Line up"
          line="Every ship at her real size"
          picture={GAME_PICTURES.lineup}
          onClick={onLineUp}
        />
      )}
    </Page>
  );
}

/** What the player has collected. */
export function ThingsTab({
  onStickers,
  stickerCount = 0,
  onPhotos,
  photoCount = 0,
}: ThingsProps) {
  return (
    <Page label="My things">
      {onStickers && (
        <Tile
          testId="shipwreck-stickers-open-book"
          title="Stickers"
          line={
            <span data-testid="shipwreck-stickers-title-count">
              {stickerCount} / {ALL_STICKERS.length}
            </span>
          }
          icon="sticker"
          colour="bg-pink-300"
          onClick={onStickers}
        />
      )}
      {onPhotos && (
        <Tile
          testId="shipwreck-photos-open"
          title="My photos"
          line={
            photoCount === "failed"
              ? "Can't open them"
              : photoCount === 0
                ? "None yet. Snap one while a ship sinks!"
                : `${photoCount} ${photoCount === 1 ? "photo" : "photos"}`
          }
          icon="camera"
          colour="bg-sky-300"
          onClick={onPhotos}
        />
      )}
    </Page>
  );
}
