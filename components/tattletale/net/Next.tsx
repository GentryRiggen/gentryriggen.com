import type { PlayerId } from "@/lib/tattletale/net/types";
import { GlassesGlyph } from "../ui/Glyphs";
import { GLOW, SHADE, TEXT } from "../ui/style";
import Hat, { HATS } from "./hats";

interface NextProps {
  seeker: PlayerId;
  me: PlayerId;
}

/** After a round: whose turn it is to look, before anybody taps Again!. */
export default function Next({ seeker, me }: NextProps) {
  return (
    <p
      data-testid="looks-next"
      data-seeker={seeker}
      className={`flex items-center gap-3 text-2xl text-[#fbf0d9] max-sm:text-xl short:text-lg ${TEXT} ${SHADE}`}
    >
      <span className="relative block">
        <Hat player={seeker} className={`w-11 short:w-8 ${GLOW}`} />
        <GlassesGlyph
          // safe-area-ok: on the hat
          className={`absolute -bottom-2 left-1/2 w-8 -translate-x-1/2 text-[#ffcf7a] short:w-6 ${GLOW}`}
        />
      </span>
      {seeker === me ? "You look next." : `${HATS[seeker].name} looks next.`}
    </p>
  );
}
