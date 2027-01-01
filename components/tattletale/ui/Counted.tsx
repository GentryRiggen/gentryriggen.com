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
      className={`pointer-events-none absolute top-0 left-0 ${SAFE_INSETS}`}
    >
      <div className="tattle-in flex h-12 items-center gap-x-4 pl-2 text-[#fbf0d9] max-[820px]:mt-10 short:mt-0 short:h-11 short:gap-x-2.5 short:pl-0">
        <p
          className={`flex items-center gap-2 text-base leading-none ${TEXT} ${SHADE}`}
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
