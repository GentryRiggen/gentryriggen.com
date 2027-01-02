"use client";

import { useEffect, useRef, useState } from "react";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { NAMES } from "@/lib/tattletale/inside/mark";
import { hintOf } from "@/lib/tattletale/inside/words";
import type { KindId } from "@/lib/tattletale/inside/types";
import { DISPLAY, MAIN, QUIET, TEXT } from "../../ui/style";
import type { Photo } from "../engine/booth";
import Circled from "./Circled";
import { AlbumSign } from "./signs";
import Stars from "./Stars";

/** What the photo does as it goes along, for a sound or a word. */
export type Beat = "print" | "star" | "name" | "ring";

interface PrintProps {
  where: string;
  photo: Photo;
  kind: KindId;
  /** The best one of that thing so far: it has gone in the album. */
  isBest: boolean;
  /** Looked at before: there is nothing to wait for. */
  isOld: boolean;
  /** The ones before it, newest first. */
  before: readonly Photo[];
  onBeat: (beat: Beat, n: number) => void;
  onAgain: () => void;
  onReady: () => void;
}

const FIRST = 950;
const EACH = 190;
/** The better hidden you are, the longer you get to look for yourself. */
const LOOK = [0, 250, 350, 650, 1100, 1700];

/** The photo as it comes out of Gran's camera, and what it is worth. */
export default function Print({
  where,
  photo,
  kind,
  isBest,
  isOld,
  before,
  onBeat,
  onAgain,
  onReady,
}: PrintProps) {
  const { mark } = photo;
  // 0 just out; 1 to 5 stars; 6 the name; 7 her pencil.
  const [at, setAt] = useState(isOld ? 7 : -1);
  const beat = useRef(onBeat);
  const timers = useRef<number[]>([]);
  useEffect(() => {
    beat.current = onBeat;
  });
  const stop = () => {
    for (const t of timers.current) window.clearTimeout(t);
    timers.current = [];
  };
  useEffect(() => {
    if (isOld) return;
    const later = (ms: number, then: () => void) =>
      timers.current.push(window.setTimeout(then, ms));
    later(20, () => {
      setAt(0);
      beat.current("print", 0);
    });
    let ms = FIRST;
    for (let n = 1; n <= mark.name; n += 1, ms += EACH)
      later(ms, () => {
        setAt(n);
        beat.current("star", n);
      });
    later((ms += 120), () => {
      setAt(6);
      beat.current("name", mark.name);
    });
    later(ms + 350 + LOOK[mark.name], () => {
      setAt(7);
      beat.current("ring", mark.name);
    });
    return stop;
  }, [isOld, mark.name]);

  const skip = () => {
    if (at >= 7 || at < 0) return;
    stop();
    if (at < 6) onBeat("name", mark.name);
    setAt(7);
  };
  const isNamed = at >= 6;
  const isRinged = at >= 7;
  return (
    <div
      data-testid="print"
      data-at={at}
      data-total={mark.total}
      className={`absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[rgba(8,10,20,.8)] ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      {before.length > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none flex gap-3 landscape:absolute landscape:top-1/2 landscape:left-[max(0.75rem,env(safe-area-inset-left))] landscape:-translate-y-[60%] landscape:flex-col max-lg:landscape:hidden"
        >
          {before.slice(0, 3).map((p, i) => (
            <span
              key={before.length - i}
              className={`block w-32 bg-[#f6ecd7] p-1.5 pb-1 shadow-[0_6px_20px_rgba(0,0,0,.5)] ${i % 2 ? "rotate-3" : "-rotate-4"}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- taken just now, in the game */}
              <img src={p.small} alt="" className="block aspect-4/3 w-full" />
              <Stars lit={p.mark.name} className="mt-1 h-4 justify-center" />
            </span>
          ))}
        </div>
      )}
      <div
        onPointerDown={skip}
        className={`relative w-[min(92vw,calc((100dvh-13.5rem)*1.333))] max-w-4xl touch-manipulation bg-[#f6ecd7] p-[1.6%] text-[#3a2418] shadow-[0_2px_4px_rgba(0,0,0,.4),0_24px_70px_rgba(0,0,0,.65)] transition-[transform,opacity] duration-400 ease-[cubic-bezier(.2,1.3,.4,1)] motion-reduce:transition-opacity short:w-[min(70vw,calc((100dvh-8.5rem)*1.333))] ${at < 0 ? "-translate-y-10 scale-108 rotate-2 opacity-0" : "-rotate-1"}`}
      >
        <div className="relative overflow-hidden bg-[#1b1420]">
          {/* eslint-disable-next-line @next/next/no-img-element -- taken just now, in the game */}
          <img
            src={photo.picture}
            alt="How it looks from there"
            draggable={false}
            className={`block aspect-4/3 w-full transition-[filter] duration-1100 ease-out motion-reduce:transition-none ${at < 0 ? "brightness-[2.6] contrast-[.3] saturate-[.1] sepia" : ""}`}
          />
          <Circled photo={photo} why={mark.why} isOn={isRinged} />
        </div>
        <div className="flex min-h-18 items-center justify-between gap-4 px-1 pt-2 short:min-h-13 short:pt-1">
          <div
            className={`origin-left transition-[scale,opacity] duration-200 ease-[cubic-bezier(.3,1.7,.5,1)] motion-reduce:transition-none ${isNamed ? "" : "scale-150 opacity-0"}`}
          >
            <p
              role="status"
              data-testid="named"
              className={`text-4xl leading-none whitespace-nowrap max-sm:text-2xl short:text-xl ${DISPLAY}`}
            >
              {isNamed ? NAMES[mark.name] : ""}
            </p>
            <p
              className={`mt-1.5 flex items-center gap-2 text-xl leading-tight max-sm:text-base short:mt-0.5 short:text-sm ${TEXT} transition-opacity duration-300 ${isRinged ? "" : "opacity-0"}`}
            >
              {mark.why === "color" && mark.seen > 0 && (
                <svg
                  viewBox="0 0 46 24"
                  aria-hidden="true"
                  className="h-5 flex-none"
                >
                  <circle cx="33" cy="12" r="11" fill={photo.paint[1]} />
                  <circle cx="13" cy="12" r="11" fill={photo.paint[0]} />
                </svg>
              )}
              {hintOf(where, mark, kind)}
            </p>
          </div>
          <div className="flex-none text-right">
            <Stars
              lit={at > 5 ? mark.name : Math.max(0, at)}
              className="h-11 justify-end max-sm:h-7 short:h-5"
            />
            {isBest && photo.mark.name > 1 && (
              <p
                data-testid="best"
                className={`mt-1 flex items-center justify-end gap-1 text-base leading-none transition-opacity duration-300 ${TEXT} ${isRinged ? "" : "opacity-0"}`}
              >
                <AlbumSign className="size-5" />
                Best one yet
              </p>
            )}
          </div>
        </div>
      </div>
      <div
        className={`flex items-center gap-6 transition-opacity duration-300 ${isNamed ? "" : "pointer-events-none opacity-0"}`}
      >
        <button
          type="button"
          data-testid="again"
          disabled={!isNamed}
          onClick={onAgain}
          className={isOld ? MAIN : QUIET}
        >
          {isOld ? "Back" : "Try again"}
        </button>
        {!isOld && (
          <button
            type="button"
            data-testid="ready"
            disabled={!isNamed}
            onClick={onReady}
            className={MAIN}
          >
            Ready!
          </button>
        )}
      </div>
    </div>
  );
}
