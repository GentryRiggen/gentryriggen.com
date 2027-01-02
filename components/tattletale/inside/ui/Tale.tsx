"use client";

import { type ReactNode, useEffect, useState } from "react";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import type { PlaceSeeker } from "@/lib/tattletale/inside/places/types";
import type { Hider } from "@/lib/tattletale/inside/types";
import { DISPLAY, MAIN, QUIET, SHADE, TEXT } from "../../ui/style";
import type { Exposure } from "../engine/booth";
import Circled from "./Circled";
import { PeekSign } from "./signs";
import Stars from "./Stars";

interface TaleProps {
  me: Hider;
  /** Whoever lives here, or null: a friend looked. */
  who: PlaceSeeker | null;
  photo: Exposure;
  /** What it was worth, if you had it taken. */
  stars: number | null;
  /** What she saw when she was nearest, or null: she never was. */
  close: Exposure | null;
  onAgain: () => void;
  onAlbum: () => void;
  ending?: ReactNode;
}

/** How it went: where you were all along, and how near she came. */
export default function Tale({
  me,
  who,
  photo,
  stars,
  close,
  onAgain,
  onAlbum,
  ending,
}: TaleProps) {
  const [isOn, setIsOn] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setIsOn(true), 500);
    return () => window.clearTimeout(t);
  }, []);
  const prints: [string, Exposure, string][] = [
    ["you", photo, "You were right here."],
  ];
  if (close)
    prints.push([
      "close",
      close,
      me.isFound
        ? "Got you!"
        : `${who ? `${who.they} was` : "They were"} this close!`,
    ]);
  return (
    <div
      data-testid="tale"
      data-won={!me.isFound}
      className={`absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[rgba(8,10,20,.72)] short:gap-2 ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <h2
        className={`text-center text-5xl max-sm:text-4xl short:text-3xl ${DISPLAY} ${SHADE}`}
      >
        {me.isFound
          ? who
            ? `${who.name} got you!`
            : "Found you!"
          : `${who?.they ?? "They"} never found you!`}
      </h2>
      <div className="flex items-center justify-center gap-7 portrait:flex-col portrait:gap-4">
        {prints.map(([id, p, words], i) => (
          <figure
            key={id}
            className={`w-[min(42vw,calc((100dvh-17rem)*1.2))] ${ending ? "short:w-[min(36vw,calc((100dvh-15rem)*1.2))]" : "short:w-[min(36vw,calc((100dvh-11rem)*1.2))]"} bg-[#f6ecd7] p-2 text-[#3a2418] shadow-[0_18px_50px_rgba(0,0,0,.6)] portrait:w-[min(84vw,calc((100dvh-20rem)*.58))] ${i ? "rotate-1" : "-rotate-2"}`}
          >
            <div className="relative overflow-hidden bg-[#1b1420]">
              {/* eslint-disable-next-line @next/next/no-img-element -- taken just now, in the game */}
              <img src={p.picture} alt="" className="block aspect-4/3 w-full" />
              <Circled photo={p} isOn={isOn} />
            </div>
            <figcaption
              className={`flex items-center justify-between gap-2 px-1 pt-2 text-xl leading-tight max-sm:text-lg short:text-base ${TEXT}`}
            >
              {words}
              {i === 0 && stars && (
                <Stars lit={stars} className="h-6 flex-none short:h-5" />
              )}
            </figcaption>
          </figure>
        ))}
      </div>
      {me.looks > 0 && (
        <p
          data-testid="looks"
          className={`flex items-center gap-3 text-2xl max-sm:text-xl short:text-lg ${TEXT} ${SHADE}`}
        >
          <PeekSign className="size-8 flex-none text-[#ffdc98]" />
          {who?.name ?? "They"} looked right at you,{" "}
          {me.looks === 1 ? "once" : `${me.looks} times`}.
        </p>
      )}
      {ending}
      <div className="flex items-center gap-6">
        <button
          type="button"
          data-testid="tale-album"
          onClick={onAlbum}
          className={QUIET}
        >
          Album
        </button>
        <button
          type="button"
          data-testid="next"
          onClick={onAgain}
          className={MAIN}
        >
          Again!
        </button>
      </div>
    </div>
  );
}
