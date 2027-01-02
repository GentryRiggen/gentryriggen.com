"use client";

import { type ReactNode, useEffect, useState } from "react";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import type { PlaceSeeker } from "@/lib/tattletale/inside/places/types";
import type { Hider } from "@/lib/tattletale/inside/types";
import { DISPLAY, QUIET, SHADE, TEXT } from "../../ui/style";
import type { Exposure } from "../engine/booth";
import Next from "./Next";
import { PeekSign } from "./signs";
import Snaps, { type Snap } from "./Snaps";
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
  onOther?: () => void;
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
  onOther,
  onAlbum,
  ending,
}: TaleProps) {
  const [isOn, setIsOn] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setIsOn(true), 500);
    return () => window.clearTimeout(t);
  }, []);
  const snaps: Snap[] = [
    {
      id: "you",
      photo,
      words: "You were right here.",
      more: stars && <Stars lit={stars} className="h-6 flex-none short:h-5" />,
    },
  ];
  if (close)
    snaps.push({
      id: "close",
      photo: close,
      words: me.isFound
        ? "Got you!"
        : `${who ? `${who.they} was` : "They were"} this close!`,
    });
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
      <Snaps of={snaps} isOn={isOn} isOver={!!ending} />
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
      <div className="flex flex-wrap items-center justify-center gap-x-6">
        {!onOther && (
          <button
            type="button"
            data-testid="tale-album"
            onClick={onAlbum}
            className={QUIET}
          >
            Album
          </button>
        )}
        <Next again="Hide again" other="I'll seek" {...{ onAgain, onOther }} />
      </div>
    </div>
  );
}
