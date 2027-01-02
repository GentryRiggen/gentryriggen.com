"use client";

import type { KindId } from "@/lib/tattletale/types";
import { SCRIPT } from "@/lib/tattletale/voice/script";
import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import { GlassesGlyph } from "./Glyphs";
import { DISPLAY, GLOW, SHADE, TEXT } from "./style";

export interface CountedKind {
  kind: KindId;
  picture: string;
  n: number;
}

/** What Gran has counted tonight, out of her notebook: one more is one too many. */
export default function Counted({ all }: { all: readonly CountedKind[] }) {
  if (all.length === 0) return null;
  return (
    <div
      data-testid="counted"
      className={`pointer-events-none absolute inset-x-0 top-0 ${SAFE_INSETS}`}
    >
      {/* Evening over the top of the house, where it is a room that is behind.
          safe-area-ok: only a shade, nothing on it to read or touch. */}
      <div className="tattle-in absolute inset-x-0 top-0 h-44 bg-linear-to-b from-[#0a0f2c]/85 via-[#0a0f2c]/50 to-transparent min-[821px]:hidden short:hidden" />
      <div className="tattle-in relative mt-1.5 flex h-12 items-center gap-x-4 pl-20 text-[#fbf0d9] max-[820px]:mt-16 max-[820px]:pl-2 max-sm:mt-14 max-sm:h-auto max-sm:flex-col max-sm:items-start max-sm:pt-2.5 short:mt-14 short:h-11 short:flex-row short:items-center short:gap-x-2.5 short:pt-0 short:pl-2">
        <p
          className={`flex items-center gap-2 text-base leading-none max-sm:h-8 ${TEXT} ${SHADE}`}
        >
          <GlassesGlyph className={`size-7 ${GLOW}`} />
          <span className="short:sr-only">Gran has counted</span>
        </p>
        <ul className="flex items-center gap-3.5 short:gap-2">
          {all.map(({ kind, picture, n }) => (
            <li
              key={kind}
              className="flex items-center gap-1"
              aria-label={`${SCRIPT[`what-${kind}`][0].split(".")[0]}: ${n}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- drawn just now, in the game */}
              <img
                src={picture}
                alt=""
                className={`size-9 object-contain short:size-7 ${GLOW}`}
              />
              <span
                className={`text-2xl leading-none short:text-xl ${DISPLAY} ${SHADE}`}
              >
                {n}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
