"use client";

import type { KindId } from "@/lib/tattletale/types";
import { SCRIPT } from "@/lib/tattletale/voice/script";
import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import { GlassesGlyph } from "./Glyphs";
import { DISPLAY, SHADE, TEXT } from "./style";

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
      className={`pointer-events-none absolute top-0 left-0 ${SAFE_INSETS}`}
    >
      <div className="tattle-in p-3 text-[#fbf0d9]">
        <p
          className={`flex items-center gap-1.5 text-base leading-none short:text-sm ${TEXT} ${SHADE}`}
        >
          <GlassesGlyph className="size-6 drop-shadow-[0_0_3px_rgba(8,10,20,.9)]" />
          Gran has counted
        </p>
        <ul className="flex flex-col pt-1 max-[820px]:flex-row max-[820px]:gap-3 short:flex-row short:gap-3">
          {all.map(({ kind, picture, n }) => (
            <li
              key={kind}
              className="flex items-center gap-1.5"
              aria-label={`${SCRIPT[`what-${kind}`][0].split(".")[0]}: ${n}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- drawn just now, in the game */}
              <img
                src={picture}
                alt=""
                className="size-9 object-contain drop-shadow-[0_1px_3px_rgba(8,10,20,.9)] short:size-7"
              />
              <span className={`text-2xl short:text-xl ${DISPLAY} ${SHADE}`}>
                {n}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
