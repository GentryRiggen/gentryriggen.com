"use client";

import { useEffect, useRef, useState } from "react";
import { useFocusTrap } from "@/components/game-kit/useFocusTrap";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { CHAPTERS, photoPage, starPage } from "@/lib/tattletale/book";
import { NAMES } from "@/lib/tattletale/inside/mark";
import { PLACES } from "@/lib/tattletale/inside/places";
import type { PlaceId } from "@/lib/tattletale/inside/places/types";
import { type HouseCue, SCRIPT } from "@/lib/tattletale/voice/script";
import type { TattleSound } from "../audio/tattleSound";
import { iconOf } from "../inside/places";
import Stars from "../inside/ui/Stars";
import { readAlbum } from "../photos";
import { useSave } from "../progress";
import { type FrontId, frontOf, FRONTS } from "./fronts";
import { DoorGlyph } from "./Glyphs";
import { DISPLAY, FOCUS, KEY, KEY_WORD, TEXT, THREAD } from "./style";

/** By scripts/tattletale-things.mjs. Kept for a year: changed, a new folder. */
const THINGS = "/tattletale-things/v1";

const said = (kind: string): readonly string[] | undefined =>
  SCRIPT[`what-${kind}` as HouseCue];
/** As the place calls it, and else as the house does. */
const nameOf = (place: string, kind: string): string =>
  PLACES[place as PlaceId]?.kinds[kind]?.name ??
  said(kind)?.[0].split(".")[0] ??
  kind;
const shapeOf = (place: string, kind: string): string | null =>
  place in PLACES ? iconOf(place, kind) : `${THINGS}/${place}/${kind}.webp`;

interface BookProps {
  /** The place it opens at. */
  at: FrontId;
  sound: TattleSound;
  onClose: () => void;
}

/**
 * The album of the whole game: everything there is to be, by place. What you
 * have been is a photo with its stars; the rest is a shape in the dark, and
 * says what it is when it is tapped. Nothing here says where to put it.
 */
export default function Book({ at, sound, onClose }: BookProps) {
  const stars = useSave()?.stars ?? {};
  const [photos] = useState(() => readAlbum().best);
  const [place, setPlace] = useState<FrontId>(at);
  const [big, setBig] = useState<string | null>(null);
  const [named, setNamed] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const [opener] = useState(() =>
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null
  );
  useFocusTrap(box, () => (opener?.isConnected ? opener : null));
  const close = () => {
    sound.noise("tap");
    if (big) setBig(null);
    else onClose();
  };
  const latest = useRef(close);
  useEffect(() => {
    latest.current = close;
  });
  useEffect(() => {
    back.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      latest.current();
    };
    // First: whatever is under it listens for the same key.
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);

  const { kinds } = CHAPTERS.find((c) => c.id === place)!;
  const pages = kinds.map((kind) => {
    const photo = photos[photoPage(place, kind)];
    const lit = stars[starPage(place, kind)] ?? 0;
    return { kind, lit, photo: lit ? photo?.picture : undefined };
  });
  const one = pages.find((p) => p.kind === big);

  const shape = (kind: string, className: string) => {
    const src = shapeOf(place, kind);
    return src ? (
      // eslint-disable-next-line @next/next/no-img-element -- a static export
      <img
        src={src}
        alt=""
        loading="lazy"
        draggable={false}
        className={`pointer-events-none size-full object-contain ${className}`}
      />
    ) : (
      <span className={`self-center text-base leading-tight ${TEXT}`}>
        {nameOf(place, kind)}
      </span>
    );
  };
  const print = (kind: string, photo: string | undefined) => (
    <span className="grid aspect-4/3 w-full place-items-center overflow-hidden bg-[#dcc79e]">
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element -- taken in the game
        <img
          src={photo}
          alt=""
          draggable={false}
          className="pointer-events-none size-full object-cover"
        />
      ) : (
        // Won on another device: its photo stayed there.
        <span className="grid size-full place-items-center p-[8%]">
          {shape(kind, "")}
        </span>
      )}
    </span>
  );

  return (
    <div
      ref={box}
      role="dialog"
      aria-modal="true"
      aria-label="Album"
      data-testid="album"
      className={`tattle-in absolute inset-0 z-20 flex flex-col gap-3 bg-[#33202d] text-[#fbf0d9] short:gap-1 ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex flex-none items-center gap-x-4 gap-y-2 max-md:flex-wrap short:flex-nowrap">
        <button
          ref={back}
          type="button"
          data-testid="album-close"
          onClick={close}
          className={`-mt-1.5 -ml-3 flex-none ${KEY}`}
        >
          <DoorGlyph className="size-7" />
          <span className={KEY_WORD}>Back</span>
        </button>
        <h2
          className={`min-w-0 flex-1 text-4xl leading-none max-md:text-3xl short:text-2xl ${DISPLAY}`}
        >
          {frontOf(place)!.name}
        </h2>
        <div
          role="group"
          aria-label="Places"
          className="flex min-w-0 gap-3 max-md:basis-full max-md:justify-center short:basis-auto"
        >
          {FRONTS.map((f) => (
            <button
              key={f.id}
              type="button"
              data-testid={`album-${f.id}`}
              aria-label={f.name}
              aria-pressed={f.id === place}
              onClick={() => {
                sound.noise("tap");
                sound.say(f.said, true);
                setPlace(f.id);
                setBig(null);
                setNamed(null);
              }}
              className={`relative w-22 min-w-0 flex-initial cursor-pointer touch-manipulation pb-2 transition-[scale] active:scale-95 motion-reduce:transition-none short:w-16 short:pb-1.5 ${FOCUS}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- a static export */}
              <img
                src={f.picture}
                alt=""
                width={640}
                height={400}
                draggable={false}
                className={`aspect-8/5 w-full rounded-lg object-cover ${f.id === place ? "" : "brightness-65"}`}
              />
              {f.id === place && <span className={THREAD} />}
            </button>
          ))}
        </div>
      </div>
      {one ? (
        <button
          type="button"
          data-testid="album-big"
          aria-label={`${nameOf(place, one.kind)}. Close`}
          onClick={() => setBig(null)}
          className={`m-auto w-[min(100%,34rem,calc((100dvh-14rem)*1.333))] -rotate-1 cursor-pointer bg-[#f6ecd7] p-3 text-left text-[#3a2418] shadow-[0_20px_60px_rgba(0,0,0,.5)] short:w-[min(100%,calc((100dvh-9.5rem)*1.333))] ${FOCUS}`}
        >
          {print(one.kind, one.photo)}
          <span className="flex items-center justify-between gap-3 pt-2">
            <span
              className={`text-3xl leading-none max-sm:text-2xl short:text-xl ${DISPLAY}`}
            >
              {nameOf(place, one.kind)}
            </span>
            <Stars lit={one.lit} className="h-9 max-sm:h-7 short:h-6" />
          </span>
        </button>
      ) : (
        <div
          key={place}
          className="grid min-h-0 flex-1 grid-cols-[repeat(auto-fill,minmax(8.25rem,1fr))] content-start gap-x-4 gap-y-3 overflow-y-auto overscroll-contain px-1 pt-2 pb-4 max-sm:grid-cols-3 max-sm:gap-2.5"
        >
          {pages.map(({ kind, lit, photo }, i) =>
            lit ? (
              <button
                key={kind}
                type="button"
                data-testid={`page-${kind}`}
                aria-label={`${nameOf(place, kind)}. ${NAMES[lit as keyof typeof NAMES] ?? ""}`}
                onClick={() => {
                  sound.noise("tap");
                  setBig(kind);
                }}
                className={`cursor-pointer self-start bg-[#f6ecd7] p-1.5 pb-1 shadow-[0_4px_14px_rgba(0,0,0,.4)] transition-[scale] active:scale-95 motion-reduce:transition-none ${["-rotate-1", "rotate-1", "rotate-2"][i % 3]} ${FOCUS}`}
              >
                {print(kind, photo)}
                <Stars
                  lit={lit}
                  className="mt-1 h-5 justify-center max-sm:h-4"
                />
              </button>
            ) : (
              <button
                key={kind}
                type="button"
                data-testid={`page-${kind}`}
                data-dark
                aria-label={`Not yet: ${nameOf(place, kind)}`}
                onClick={() => {
                  setNamed(kind);
                  if (said(kind)) sound.say(`what-${kind}` as HouseCue, true);
                }}
                className={`relative grid aspect-[1.1] cursor-pointer place-items-center p-2 pb-5 transition-[scale] active:scale-95 motion-reduce:transition-none ${FOCUS}`}
              >
                {shape(kind, "opacity-60 brightness-0")}
                {named === kind && (
                  <span
                    // safe-area-ok: under its own shape, inside what is padded
                    className={`absolute inset-x-0 bottom-0 text-center text-base leading-tight ${TEXT}`}
                  >
                    {nameOf(place, kind)}
                  </span>
                )}
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}
