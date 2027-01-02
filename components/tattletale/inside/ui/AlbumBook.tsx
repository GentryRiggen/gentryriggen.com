"use client";

import { useState } from "react";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { pageOf, type Album } from "@/lib/tattletale/inside/album";
import { NAMES } from "@/lib/tattletale/inside/mark";
import { placeOf } from "@/lib/tattletale/inside/places";
import type { KindId } from "@/lib/tattletale/inside/types";
import { DISPLAY, FOCUS, QUIET, TEXT } from "../../ui/style";
import { nameOf } from "./Row";
import Stars from "./Stars";

interface AlbumBookProps {
  /** The place whose things they are. */
  where: string;
  album: Album;
  onClose: () => void;
}

/** The best photo of you as each of her things. */
export default function AlbumBook({ where, album, onClose }: AlbumBookProps) {
  const [big, setBig] = useState<KindId | null>(null);
  const one = big && album.best[pageOf(where, big)];
  const picture = (src: string, alt: string) => (
    // eslint-disable-next-line @next/next/no-img-element -- taken in the game
    <img src={src} alt={alt} className="block aspect-4/3 w-full" />
  );
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Gran's album"
      data-testid="album"
      className={`absolute inset-0 z-20 flex flex-col bg-[#3b2130] ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex items-center justify-between">
        <h2 className={`text-3xl short:text-2xl ${DISPLAY}`}>
          Gran&apos;s album
        </h2>
        <button
          type="button"
          data-testid="album-close"
          onClick={() => (big ? setBig(null) : onClose())}
          className={QUIET}
        >
          Back
        </button>
      </div>
      {one ? (
        <button
          type="button"
          onClick={() => setBig(null)}
          className={`m-auto w-[min(92vw,calc((100dvh-13rem)*1.333))] -rotate-1 cursor-pointer bg-[#f6ecd7] p-3 text-left text-[#3a2418] shadow-[0_20px_60px_rgba(0,0,0,.5)] ${FOCUS}`}
        >
          {picture(one.picture, nameOf(where, big))}
          <span className="flex items-center justify-between pt-2">
            <span className={`text-3xl short:text-2xl ${DISPLAY}`}>
              {NAMES[one.name]}
            </span>
            <Stars lit={one.name} className="h-10 short:h-7" />
          </span>
        </button>
      ) : (
        <div className="mt-2 grid flex-1 grid-cols-6 content-start gap-4 overflow-y-auto overscroll-contain px-1 pt-2 pb-4 max-lg:grid-cols-4 max-sm:grid-cols-3 max-sm:gap-3">
          {Object.keys(placeOf(where).kinds).map((kind, i) => {
            const k = album.best[pageOf(where, kind)];
            return k ? (
              <button
                key={kind}
                type="button"
                aria-label={`${nameOf(where, kind)}. ${NAMES[k.name]}`}
                onClick={() => setBig(kind)}
                className={`cursor-pointer bg-[#f6ecd7] p-1.5 pb-1 shadow-[0_4px_14px_rgba(0,0,0,.4)] transition-[scale] active:scale-95 ${i % 3 ? (i % 3 > 1 ? "rotate-1" : "-rotate-1") : "rotate-2"} ${FOCUS}`}
              >
                {picture(k.picture, "")}
                <Stars lit={k.name} className="mt-1 h-5 justify-center" />
              </button>
            ) : (
              <span
                key={kind}
                className={`grid aspect-5/4 place-items-center rounded-sm border border-dashed border-[#b98a9d]/50 px-1 text-center text-base leading-tight text-[#dcb9c6] ${TEXT}`}
              >
                {nameOf(where, kind)}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
