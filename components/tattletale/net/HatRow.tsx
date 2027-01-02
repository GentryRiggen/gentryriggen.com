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
  return (
    <div
      role="group"
      aria-label="Who is playing"
      data-testid="hats"
      className="flex items-end justify-center gap-2 sm:gap-4"
    >
      {players.map((p) => {
        const isSeeker = p === seeker && players.length > 1;
        const inside = (
          <>
            <span className="relative block">
              <Hat
                player={p}
                className={`w-15 short:w-12 ${GLOW} ${missing.includes(p) ? "tattle-look" : ""}`}
              />
              {isSeeker && (
                <GlassesGlyph
                  // safe-area-ok: on the hat
                  className={`absolute -bottom-2.5 left-1/2 w-10 -translate-x-1/2 text-[#fbf0d9] short:w-8 ${GLOW}`}
                />
              )}
            </span>
            <span
              className={`text-base leading-none short:text-sm ${p === me ? "text-[#ffdc98]" : "text-[#fbf0d9]"} ${TEXT} ${SHADE}`}
            >
              {p === me ? "You" : HATS[p].name}
            </span>
          </>
        );
        const look =
          "tattle-land flex min-w-16 flex-col items-center gap-3 short:min-w-13 short:gap-2.5";
        return onSeeker && players.length > 1 ? (
          <button
            key={p}
            type="button"
            data-testid={`hat-${p}`}
            aria-pressed={isSeeker}
            aria-label={`${HATS[p].name} hat looks first`}
            onClick={() => onSeeker(p)}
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
