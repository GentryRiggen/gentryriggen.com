"use client";

import { useState } from "react";
import { PLAYER_IDS, type PlayerId } from "@/lib/tattletale/net/types";
import { GlassesGlyph } from "../ui/Glyphs";
import { FOCUS, GLOW, SHADE, TEXT } from "../ui/style";
import Hat, { HATS } from "./hats";

interface HatRowProps {
  players: readonly PlayerId[];
  me: PlayerId;
  seeker: PlayerId;
  missing?: readonly PlayerId[];
  /** One more outline, for whoever comes next. */
  hasRoom?: boolean;
  /** The maker may say who looks. */
  onSeeker?: (player: PlayerId) => void;
}

/** The hand from the quiet games (ui/QuietPicture.tsx), showing how. */
function Finger() {
  return (
    <svg
      viewBox="-30 -4 70 96"
      aria-hidden="true"
      data-testid="finger"
      // safe-area-ok: on the hat
      className="tattle-tap pointer-events-none absolute top-1/2 left-1/2 z-10 w-11 overflow-visible short:w-9"
    >
      <path
        d="M-7 7a7 7 0 0 1 14 0v23l17 5c8 2.500 11 7 10 15l-3 24H-2c-6 0-9-3-12-8L-26 48c-4-7 4-13 10-8l9 8Z"
        className="fill-[#ffe3c4] stroke-[#5b2c22] stroke-[3.2] [stroke-linejoin:round]"
      />
      <path
        d="M8 36v9M18 38v8M27 41v6"
        className="fill-none stroke-[#5b2c22] stroke-[2.6] [stroke-linecap:round]"
      />
      <path
        d="M-5 74h38l2 13H-7Z"
        className="fill-[#d6452f] stroke-[#5b2c22] stroke-[3.2] [stroke-linejoin:round]"
      />
    </svg>
  );
}

/** Everybody who is in, as hats on the snow. The spectacles are who looks. */
export default function HatRow({
  players,
  me,
  seeker,
  missing = [],
  hasRoom = false,
  onSeeker,
}: HatRowProps) {
  const next = PLAYER_IDS.find((p) => !players.includes(p));
  const [hasPicked, setHasPicked] = useState(false);
  // A finger taps the other hat a few times, until one has been tapped.
  const shown =
    onSeeker && !hasPicked && players.length > 1
      ? players.find((p) => p !== seeker)
      : undefined;
  return (
    <div
      role="group"
      aria-label="Who is playing"
      data-testid="hats"
      className="flex items-end justify-center gap-2 sm:gap-4"
    >
      {players.map((p) => {
        const isSeeker = p === seeker && players.length > 1;
        const mayPick = onSeeker !== undefined && players.length > 1;
        const inside = (
          <>
            <span className="relative block">
              <Hat
                player={p}
                className={`w-15 short:w-12 ${GLOW} ${missing.includes(p) ? "tattle-look" : ""}`}
              />
              {(isSeeker || mayPick) && (
                // One pair, and where it could go: on any hat you tap.
                <GlassesGlyph
                  // safe-area-ok: on the hat
                  className={`absolute -bottom-2.5 left-1/2 w-10 -translate-x-1/2 transition-[color,opacity,scale] duration-200 motion-reduce:transition-none short:w-8 ${isSeeker ? "scale-115 text-[#ffcf7a]" : mayPick ? "text-[#fbf0d9] opacity-45" : ""} ${GLOW}`}
                />
              )}
              {p === shown && <Finger />}
            </span>
            <span
              className={`text-base leading-none short:text-sm ${p === me ? "text-[#ffdc98]" : "text-[#fbf0d9]"} ${TEXT} ${SHADE}`}
            >
              {p === me ? "You" : HATS[p].name}
            </span>
          </>
        );
        const look =
          "tattle-land flex min-h-16 min-w-16 flex-col items-center gap-3 short:gap-2.5";
        return mayPick ? (
          <button
            key={p}
            type="button"
            data-testid={`hat-${p}`}
            aria-pressed={isSeeker}
            aria-label={`${HATS[p].name} hat looks first`}
            onClick={() => {
              setHasPicked(true);
              onSeeker(p);
            }}
            className={`cursor-pointer touch-manipulation ${look} ${FOCUS}`}
          >
            {inside}
          </button>
        ) : (
          <div key={p} data-testid={`hat-${p}`} className={look}>
            {inside}
          </div>
        );
      })}
      {hasRoom && next !== undefined && (
        <div className="flex min-w-16 flex-col items-center gap-3 short:min-w-13">
          <Hat
            player={next}
            isEmpty
            className={`w-15 short:w-12 ${players.length === 1 ? "tattle-look" : "opacity-50"}`}
          />
          <span className="h-4 short:h-3.5" />
        </div>
      )}
    </div>
  );
}
